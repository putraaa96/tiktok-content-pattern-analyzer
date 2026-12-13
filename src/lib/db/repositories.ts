import "server-only";
import { db, transaction } from "@/lib/db";
import type { AnalysisMode, AnalysisResult, JobStatus, VideoMetadata } from "@/lib/types";
import { id, nowIso, safeJson } from "@/lib/utils";
import { canTransition } from "@/lib/jobs";
import {
  ANALYSIS_PROMPT_VERSION,
  ANALYSIS_PROVIDER,
  ANALYSIS_RUBRIC_VERSION,
  ANALYSIS_SCHEMA_VERSION,
  makeAnalysisCacheKey,
} from "@/lib/analysis/identity";
import { enableFramework } from "@/lib/frameworks/status";
import { getSelectableFrameworkVersion, listSelectableFrameworkVersions } from "@/lib/frameworks/selectable";
import { frameworkContractSchema } from "@/lib/frameworks/contracts";
import { normalizeAnalysis } from "@/lib/analysis/schema";
import { normalizeUserWinningContext } from "@/lib/analysis/context";
import type { ReplicationAngle, ReplicationPlanBatch } from "@/lib/replication/planner-schema";
import { aggregateAiProjectStatus } from "@/lib/replication/media-validation";

export type SqlValue = string | number | bigint | Uint8Array | null;
export type Row = Record<string, SqlValue>;

export const videoRepo = {
  findByHash(hash: string) {
    return db.prepare("SELECT * FROM videos WHERE file_hash = ?").get(hash) as Row | undefined;
  },
  findByCanonicalUrl(url: string) {
    return db.prepare("SELECT * FROM videos WHERE canonical_url = ?").get(url) as Row | undefined;
  },
  get(videoId: string) {
    return db.prepare("SELECT * FROM videos WHERE id = ?").get(videoId) as Row | undefined;
  },
  createUpload(input: { originalName: string; localPath: string; fileHash: string; mimeType: string; metadata: VideoMetadata }) {
    const videoId = id("vid_");
    const now = nowIso();
    db.prepare(`INSERT INTO videos
      (id,source_type,original_name,local_path,file_hash,mime_type,size_bytes,duration_seconds,width,height,format,created_at,updated_at,media_expires_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,datetime(?, '+24 hours'))`)
      .run(videoId, "upload", input.originalName, input.localPath, input.fileHash, input.mimeType,
        input.metadata.sizeBytes, input.metadata.duration, input.metadata.width, input.metadata.height,
        input.metadata.format, now, now, now);
    return this.get(videoId)!;
  },
  createUrl(canonicalUrl: string) {
    const videoId = id("vid_");
    const now = nowIso();
    db.prepare(`INSERT INTO videos (id,source_type,source_url,canonical_url,created_at,updated_at) VALUES (?,?,?,?,?,?)`)
      .run(videoId, "tiktok_url", canonicalUrl, canonicalUrl, now, now);
    return this.get(videoId)!;
  },
  attachMedia(videoId: string, input: { originalName: string; localPath: string; fileHash: string; mimeType: string; metadata: VideoMetadata }) {
    const now = nowIso();
    db.prepare(`UPDATE videos SET original_name=?,local_path=?,file_hash=?,mime_type=?,size_bytes=?,duration_seconds=?,width=?,height=?,format=?,updated_at=?,media_expires_at=datetime(?, '+24 hours') WHERE id=?`)
      .run(input.originalName, input.localPath, input.fileHash, input.mimeType, input.metadata.sizeBytes, input.metadata.duration,
        input.metadata.width, input.metadata.height, input.metadata.format, now, now, videoId);
    return this.get(videoId)!;
  },
  list(input: { query?: string; funnel?: string; tag?: string; limit?: number } = {}) {
    const conditions: string[] = [];
    const values: SqlValue[] = [];
    if (input.query) {
      conditions.push("(v.original_name LIKE ? OR v.caption LIKE ? OR v.creator_name LIKE ?)");
      const q = `%${input.query}%`;
      values.push(q, q, q);
    }
    if (input.funnel) {
      conditions.push("COALESCE(json_extract(a.result_json, '$.creativeAnatomy.funnel.primary'),json_extract(a.result_json, '$.funnel.primary')) = ?");
      values.push(input.funnel);
    }
    if (input.tag) {
      conditions.push("EXISTS (SELECT 1 FROM video_tags vt JOIN tags t ON t.id=vt.tag_id WHERE vt.video_id=v.id AND t.name=?)");
      values.push(input.tag);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    values.push(input.limit ?? 100);
    return db.prepare(`SELECT v.*, a.id analysis_id, a.mode analysis_mode, a.result_json, a.created_at analysis_created_at,
      j.status job_status FROM videos v
      LEFT JOIN analyses a ON a.id=(SELECT id FROM analyses WHERE video_id=v.id ORDER BY created_at DESC LIMIT 1)
      LEFT JOIN analysis_jobs j ON j.id=a.job_id
      ${where} ORDER BY v.created_at DESC LIMIT ?`).all(...values) as Row[];
  }
};

export const jobRepo = {
  get(jobId: string) {
    return db.prepare(`SELECT j.*, v.original_name, v.source_url, a.id analysis_id
      FROM analysis_jobs j JOIN videos v ON v.id=j.video_id
      LEFT JOIN analyses a ON a.job_id=j.id WHERE j.id=?`).get(jobId) as Row | undefined;
  },
  create(videoId: string, frameworkVersionId: string | null, mode: AnalysisMode, idempotencyKey: string, analysisContextJson: string | null = null) {
    const existing = db.prepare("SELECT * FROM analysis_jobs WHERE idempotency_key=?").get(idempotencyKey) as Row | undefined;
    if (existing) return existing;
    const jobId = id("job_");
    const now = nowIso();
    const status: JobStatus = mode === "deep" ? "DEEP_QUEUED" : "QUEUED";
    db.prepare(`INSERT INTO analysis_jobs
      (id,video_id,framework_version_id,mode,status,stage_message,idempotency_key,created_at,updated_at,analysis_context_json)
      VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(jobId, videoId, frameworkVersionId, mode, status, "Menunggu diproses", idempotencyKey, now, now, analysisContextJson);
    return this.get(jobId)!;
  },
  transition(jobId: string, to: JobStatus, progress: number, message: string) {
    return transaction(() => {
      const current = this.get(jobId);
      if (!current) throw new Error("Job tidak ditemukan");
      const from = current.status as JobStatus;
      if (from !== to && !canTransition(from, to)) throw new Error(`Transisi job tidak valid: ${from} → ${to}`);
      const now = nowIso();
      const started = current.started_at || (!["QUEUED", "DEEP_QUEUED"].includes(to) ? now : null);
      const completed = ["COMPLETED", "FAILED"].includes(to) ? now : null;
      db.prepare(`UPDATE analysis_jobs SET status=?,progress=?,stage_message=?,started_at=?,completed_at=?,updated_at=?,error_code=NULL,error_message_safe=NULL WHERE id=?`)
        .run(to, progress, message, started, completed, now, jobId);
      return this.get(jobId)!;
    });
  },
  fail(jobId: string, code: string, message: string) {
    const now = nowIso();
    db.prepare(`UPDATE analysis_jobs SET status='FAILED',progress=100,error_code=?,error_message_safe=?,completed_at=?,updated_at=? WHERE id=?`)
      .run(code, message, now, now, jobId);
  },
  incrementAttempt(jobId: string) {
    db.prepare("UPDATE analysis_jobs SET attempt_count=attempt_count+1,updated_at=? WHERE id=?").run(nowIso(), jobId);
  },
  recent(limit = 20) {
    return db.prepare(`SELECT j.*,v.original_name,a.id analysis_id FROM analysis_jobs j
      JOIN videos v ON v.id=j.video_id LEFT JOIN analyses a ON a.job_id=j.id
      ORDER BY j.created_at DESC LIMIT ?`).all(limit) as Row[];
  }
};

export const frameworkRepo = {
  list() {
    return db.prepare(`SELECT f.*,fv.id version_id,fv.version,fv.status version_status,fv.source_name
      FROM frameworks f LEFT JOIN framework_versions fv ON fv.id=(SELECT id FROM framework_versions WHERE framework_id=f.id ORDER BY version DESC LIMIT 1)
      ORDER BY f.created_at DESC`).all() as Row[];
  },
  listVersions() {
    return db.prepare(`SELECT f.*,fv.id version_id,fv.version,fv.status version_status,fv.source_name,
      fv.contract_sha256,fv.approved_at
      FROM frameworks f JOIN framework_versions fv ON fv.framework_id=f.id
      ORDER BY f.created_at DESC,fv.version DESC`).all() as Row[];
  },
  listSelectableVersions() {
    return listSelectableFrameworkVersions(db) as unknown as Row[];
  },
  getSelectableVersion(versionId: string) {
    return getSelectableFrameworkVersion(db, versionId) as unknown as Row | undefined;
  },
  getActiveVersion() {
    return db.prepare(`SELECT fv.*,f.name framework_name FROM framework_versions fv JOIN frameworks f ON f.id=fv.framework_id
      WHERE f.status='active' AND fv.status='ready' ORDER BY f.updated_at DESC,fv.version DESC LIMIT 1`).get() as Row | undefined;
  },
  getVersion(versionId: string) {
    return db.prepare(`SELECT fv.*,f.name framework_name FROM framework_versions fv JOIN frameworks f ON f.id=fv.framework_id WHERE fv.id=?`).get(versionId) as Row | undefined;
  },
  create(name: string, description: string, content: string, sourceName: string) {
    const frameworkId = id("fw_");
    const versionId = id("fwv_");
    const now = nowIso();
    transaction(() => {
      db.prepare("INSERT INTO frameworks (id,name,description,status,created_at,updated_at) VALUES (?,?,?,?,?,?)")
        .run(frameworkId, name, description, "draft", now, now);
      db.prepare(`INSERT INTO framework_versions
        (id,framework_id,version,source_name,content,status,created_at,updated_at,approved_at)
        VALUES (?,?,?,?,?,'ready',?,?,?)`)
        .run(versionId, frameworkId, 1, sourceName, content, now, now, null);
    });
    return frameworkId;
  },
  enable(frameworkId: string) {
    return transaction(() => {
      const now = nowIso();
      const enabled = enableFramework(db, frameworkId, now);
      if (enabled) {
        db.prepare(`UPDATE framework_versions SET approved_at=COALESCE(approved_at,?),updated_at=COALESCE(updated_at,?)
          WHERE id=(SELECT id FROM framework_versions WHERE framework_id=? AND status='ready' ORDER BY version DESC LIMIT 1)`)
          .run(now, now, frameworkId);
      }
      return enabled;
    });
  },
  /** @deprecated Compatibility alias; activation is no longer exclusive. */
  activate(frameworkId: string) {
    return this.enable(frameworkId);
  }
};

export const analysisRepo = {
  get(idValue: string) {
    const row = db.prepare(`SELECT a.*,v.original_name,v.source_url,v.duration_seconds,v.width,v.height,v.local_path,
      j.framework_version_id source_framework_version_id,j.analysis_context_json job_analysis_context_json,
      fv.contract_json framework_contract_json,f.name framework_name FROM analyses a JOIN videos v ON v.id=a.video_id
      JOIN analysis_jobs j ON j.id=a.job_id LEFT JOIN framework_versions fv ON fv.id=j.framework_version_id
      LEFT JOIN frameworks f ON f.id=fv.framework_id WHERE a.id=?`).get(idValue) as Row | undefined;
    if (!row) return undefined;
    const contractCandidate = safeJson(String(row.framework_contract_json || ""), null);
    const contractParsed = frameworkContractSchema.safeParse(contractCandidate);
    const contextCandidate = safeJson<Record<string, unknown>>(String(row.analysis_context_json || row.job_analysis_context_json || "{}"), {});
    const result = normalizeAnalysis(safeJson(row.result_json as string, {}), {
      mode: row.mode === "deep" ? "deep" : "quick",
      frameworkVersionId: row.source_framework_version_id ? String(row.source_framework_version_id) : null,
      frameworkName: row.framework_name ? String(row.framework_name) : null,
      frameworkContractSha256: row.framework_contract_sha256 ? String(row.framework_contract_sha256) : null,
      frameworkContract: contractParsed.success ? contractParsed.data : null,
      userWinningContext: normalizeUserWinningContext(contextCandidate.userWinningContext || contextCandidate),
    });
    return { ...row, result } as Row & { result: AnalysisResult };
  },
  findCache(cacheKey: string) {
    return db.prepare("SELECT * FROM analyses WHERE cache_key=?").get(cacheKey) as Row | undefined;
  },
  create(input: {
    jobId: string; videoId: string; mode: AnalysisMode; result: AnalysisResult; model: string;
    inputTokens: number; outputTokens: number; thinkingTokens?: number; latencyMs: number; estimatedCostUsd: number; cacheKey: string;
    frameworkContractSha256?: string | null; analysisContextJson?: string | null;
  }) {
    const analysisId = id("ana_");
    const now = nowIso();
    db.prepare(`INSERT INTO analyses
      (id,job_id,video_id,mode,prompt_version,schema_version,rubric_version,provider,model,result_json,input_tokens,output_tokens,latency_ms,estimated_cost_usd,cache_key,created_at,framework_contract_sha256,analysis_context_json,thinking_tokens)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(analysisId, input.jobId, input.videoId, input.mode, ANALYSIS_PROMPT_VERSION, ANALYSIS_SCHEMA_VERSION,
        ANALYSIS_RUBRIC_VERSION, ANALYSIS_PROVIDER, input.model, JSON.stringify(input.result), input.inputTokens,
        input.outputTokens, input.latencyMs, input.estimatedCostUsd, input.cacheKey, now,
        input.frameworkContractSha256 || null, input.analysisContextJson || null, input.thinkingTokens || 0);
    this.syncTags(input.videoId, input.result.tags);
    return this.get(analysisId)!;
  },
  updateResult(analysisId: string, result: AnalysisResult) {
    db.prepare("UPDATE analyses SET result_json=? WHERE id=?").run(JSON.stringify(result), analysisId);
    return this.get(analysisId);
  },
  syncTags(videoId: string, names: string[]) {
    transaction(() => {
      for (const raw of names.slice(0, 20)) {
        const name = raw.trim().toLowerCase().slice(0, 50);
        if (!name) continue;
        const existing = db.prepare("SELECT id FROM tags WHERE name=?").get(name) as { id: string } | undefined;
        const tagId = existing?.id || id("tag_");
        if (!existing) db.prepare("INSERT INTO tags (id,name,source,created_at) VALUES (?,?,?,?)").run(tagId, name, "ai", nowIso());
        db.prepare("INSERT OR IGNORE INTO video_tags (video_id,tag_id) VALUES (?,?)").run(videoId, tagId);
      }
    });
  },
  list(limit = 100) {
    return db.prepare(`SELECT a.*,v.original_name,COALESCE(json_extract(a.result_json,'$.creativeAnatomy.funnel.primary'),json_extract(a.result_json,'$.funnel.primary')) funnel,
      json_extract(a.result_json,'$.contentScore.total') content_score
      FROM analyses a JOIN videos v ON v.id=a.video_id ORDER BY a.created_at DESC LIMIT ?`).all(limit) as Row[];
  }
};

export const telemetryRepo = {
  record(input: { jobId?: string; entityType?: string; entityId?: string; event: string; model?: string; inputTokens?: number; outputTokens?: number; thinkingTokens?: number; latencyMs?: number; cost?: number; errorCode?: string }) {
    db.prepare(`INSERT INTO ai_events
      (id,job_id,event_name,provider,model,input_tokens,output_tokens,latency_ms,estimated_cost_usd,error_code,created_at,entity_type,entity_id,thinking_tokens)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id("evt_"), input.jobId || null, input.event, ANALYSIS_PROVIDER, input.model || null,
        input.inputTokens || 0, input.outputTokens || 0, input.latencyMs || 0, input.cost || 0, input.errorCode || null, nowIso(),
        input.entityType || null, input.entityId || null, input.thinkingTokens || 0);
  },
  monthUsage() {
    return db.prepare(`SELECT COALESCE(SUM(input_tokens),0) input_tokens,COALESCE(SUM(output_tokens),0) output_tokens,
      COALESCE(SUM(thinking_tokens),0) thinking_tokens,COALESCE(SUM(estimated_cost_usd),0) estimated_cost_usd,COUNT(*) events
      FROM ai_events WHERE created_at >= datetime('now','start of month')`).get() as Row;
  }
};

export function makeCacheKey(videoHash: string, frameworkVersionId: string | null, mode: AnalysisMode, model: string, frameworkContractSha256?: string | null, analysisContextHash?: string | null): string {
  return makeAnalysisCacheKey({ videoHash, frameworkVersionId, mode, model, frameworkContractSha256, analysisContextHash });
}

export function dashboardStats() {
  const totals = db.prepare(`SELECT
    (SELECT COUNT(*) FROM videos) videos,
    (SELECT COUNT(*) FROM analyses) analyses,
    (SELECT COUNT(*) FROM analysis_jobs WHERE status='FAILED') failed_jobs,
    (SELECT COUNT(*) FROM frameworks WHERE status='active') active_frameworks`).get() as Row;
  const funnel = db.prepare(`SELECT COALESCE(json_extract(result_json,'$.creativeAnatomy.funnel.primary'),json_extract(result_json,'$.funnel.primary')) name,COUNT(*) value FROM analyses GROUP BY name`).all() as Row[];
  return { totals, funnel, usage: telemetryRepo.monthUsage(), recentJobs: jobRepo.recent(8) };
}

export const collectionRepo = {
  list() {
    return db.prepare(`SELECT c.*,COUNT(cv.video_id) video_count FROM collections c LEFT JOIN collection_videos cv ON cv.collection_id=c.id GROUP BY c.id ORDER BY c.updated_at DESC`).all() as Row[];
  },
  create(name: string, description = "") {
    const collectionId = id("col_"); const now = nowIso();
    db.prepare("INSERT INTO collections (id,name,description,created_at,updated_at) VALUES (?,?,?,?,?)").run(collectionId,name,description,now,now);
    return collectionId;
  },
  addVideo(collectionId: string, videoId: string) {
    db.prepare("INSERT OR IGNORE INTO collection_videos (collection_id,video_id) VALUES (?,?)").run(collectionId,videoId);
    db.prepare("UPDATE collections SET updated_at=? WHERE id=?").run(nowIso(),collectionId);
  }
};

export const tagRepo = {
  forVideo(videoId:string){return db.prepare(`SELECT t.* FROM tags t JOIN video_tags vt ON vt.tag_id=t.id WHERE vt.video_id=? ORDER BY t.name`).all(videoId) as Row[];},
  replaceManual(videoId:string,names:string[]){transaction(()=>{db.prepare(`DELETE FROM video_tags WHERE video_id=? AND tag_id IN (SELECT id FROM tags WHERE source='manual')`).run(videoId);for(const raw of names){const name=raw.trim().toLowerCase().slice(0,50);if(!name)continue;let row=db.prepare("SELECT id FROM tags WHERE name=?").get(name) as {id:string}|undefined;if(!row){const tagId=id("tag_");db.prepare("INSERT INTO tags (id,name,source,created_at) VALUES (?,?,?,?)").run(tagId,name,"manual",nowIso());row={id:tagId};}db.prepare("INSERT OR IGNORE INTO video_tags (video_id,tag_id) VALUES (?,?)").run(videoId,row.id);}});return this.forVideo(videoId);}
};

export const metricRepo = {
  add(videoId:string,input:{views?:number|null;likes?:number|null;comments?:number|null;shares?:number|null;followers?:number|null;orders?:number|null;gmv?:number|null;postedAt?:string|null}){const snapshotId=id("met_");db.prepare(`INSERT INTO metric_snapshots (id,video_id,views,likes,comments,shares,followers,posted_at,captured_at,orders,gmv) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(snapshotId,videoId,input.views??null,input.likes??null,input.comments??null,input.shares??null,input.followers??null,input.postedAt||null,nowIso(),input.orders??null,input.gmv??null);return snapshotId;},
  forVideo(videoId:string){return db.prepare("SELECT * FROM metric_snapshots WHERE video_id=? ORDER BY captured_at DESC").all(videoId) as Row[];}
};

export const replicationRepo = {
  list() {
    return db.prepare(`SELECT rp.*,
      (SELECT COUNT(*) FROM replication_segments rs WHERE rs.project_id=rp.id) segment_count,
      (SELECT COUNT(*) FROM replication_segments rs WHERE rs.project_id=rp.id AND rs.validation_status='valid') valid_count,
      (SELECT COUNT(*) FROM replication_variants rv WHERE rv.project_id=rp.id) variant_count,
      (SELECT COUNT(*) FROM replication_variants rv WHERE rv.project_id=rp.id AND rv.status='completed') completed_variant_count,
      (SELECT COUNT(*) FROM replication_generation_segments rgs JOIN replication_variants rv ON rv.id=rgs.variant_id WHERE rv.project_id=rp.id) planned_segment_count
      FROM replication_projects rp ORDER BY rp.updated_at DESC`).all() as Row[];
  },
  get(projectId: string) {
    const project = db.prepare("SELECT * FROM replication_projects WHERE id=?").get(projectId) as Row | undefined;
    if (!project) return undefined;
    const segments = db.prepare("SELECT * FROM replication_segments WHERE project_id=? ORDER BY segment_order").all(projectId) as Row[];
    const variants=db.prepare("SELECT * FROM replication_variants WHERE project_id=? ORDER BY variant_order").all(projectId) as Row[];
    const generationSegments=variants.length?db.prepare(`SELECT rgs.* FROM replication_generation_segments rgs
      JOIN replication_variants rv ON rv.id=rgs.variant_id WHERE rv.project_id=? ORDER BY rv.variant_order,rgs.segment_order`).all(projectId) as Row[]:[];
    return { ...project, segments, variants, generationSegments } as Row & { segments: Row[];variants:Row[];generationSegments:Row[] };
  },
  create(input: { name:string; videoId?:string; analysisId?:string; durations:number[]; instructions?:string[] }) {
    const projectId=id("rep_"); const now=nowIso();
    transaction(()=>{
      db.prepare(`INSERT INTO replication_projects (id,video_id,analysis_id,name,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`)
        .run(projectId,input.videoId||null,input.analysisId||null,input.name,"draft",now,now);
      input.durations.forEach((duration,index)=>db.prepare(`INSERT INTO replication_segments (id,project_id,segment_order,expected_duration,instruction) VALUES (?,?,?,?,?)`)
        .run(id("seg_"),projectId,index+1,duration,input.instructions?.[index]||""));
    });
    return this.get(projectId)!;
  },
  createAi(input:{projectId:string;videoId:string;analysisId:string;name:string;productName:string;productImagePath:string;productImageSha256:string;productImageMimeType:string;usp:string;verifiedFacts:string[];targetAudience:string;additionalContext:string;durationSeconds:number;variantCount:number;selectedAngles:ReplicationAngle[];plannerModel:string;plannerPromptVersion:string;plannerSchemaVersion:string}){
    const now=nowIso();
    db.prepare(`INSERT INTO replication_projects
      (id,video_id,analysis_id,name,status,created_at,updated_at,workflow_mode,product_name,product_image_path,product_image_sha256,product_image_mime_type,usp,verified_facts_json,target_audience,additional_context,target_duration_seconds,requested_variants,selected_angles_json,plan_status,planner_model,planner_prompt_version,planner_schema_version)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(input.projectId,input.videoId,input.analysisId,input.name,"draft",now,now,"ai",input.productName,input.productImagePath,input.productImageSha256,input.productImageMimeType,input.usp,JSON.stringify(input.verifiedFacts),input.targetAudience,input.additionalContext,input.durationSeconds,input.variantCount,JSON.stringify(input.selectedAngles),"planning",input.plannerModel,input.plannerPromptVersion,input.plannerSchemaVersion);
    return this.get(input.projectId)!;
  },
  saveAiPlan(projectId:string,plan:ReplicationPlanBatch){
    const now=nowIso(); transaction(()=>{
      db.prepare("DELETE FROM replication_variants WHERE project_id=?").run(projectId);
      for(const variant of plan.variants){const variantId=id("var_");db.prepare(`INSERT INTO replication_variants
        (id,project_id,variant_order,assigned_angle,concept_title,differentiation_key,variation_signature_json,continuity_bible_json,plan_json,status,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,'planned',?,?)`).run(variantId,projectId,variant.variantOrder,variant.assignedAngle,variant.conceptTitle,variant.differentiationKey,JSON.stringify(variant.variationSignature),JSON.stringify(variant.continuityBible),JSON.stringify(variant),now,now);
        for(const segment of variant.segments)db.prepare(`INSERT INTO replication_generation_segments
          (id,variant_id,segment_order,start_second,end_second,expected_duration,purpose,construct_refs_json,source_pattern_refs_json,visual_direction,shot_sequence_json,voice_over,text_overlay,audio_direction,transition_to_next,end_state,generation_prompt,negative_prompt)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id("gseg_"),variantId,segment.segmentOrder,segment.startSecond,segment.endSecond,segment.durationSeconds,segment.purpose,JSON.stringify(segment.constructRefs),JSON.stringify(segment.sourcePatternRefs),segment.visualDirection,JSON.stringify(segment.shotSequence),segment.voiceOver,segment.textOverlay,segment.audioDirection,segment.transitionToNext,segment.endState,segment.generationPrompt,segment.negativePrompt);
      }
      db.prepare("UPDATE replication_projects SET status='ready',plan_status='ready',plan_json=?,error_message_safe=NULL,updated_at=? WHERE id=?").run(JSON.stringify(plan),now,projectId);
    });return this.get(projectId)!;
  },
  failAiPlan(projectId:string,error:string){db.prepare("UPDATE replication_projects SET status='failed',plan_status='failed',error_message_safe=?,updated_at=? WHERE id=?").run(error,nowIso(),projectId);},
  getAiUploadTarget(projectId:string,variantId:string,segmentId:string){
    return db.prepare(`SELECT rp.id project_id,rp.workflow_mode,rp.expected_width,rp.expected_height,rp.status project_status,
      rv.id variant_id,rv.variant_order,rv.status variant_status,rv.output_path variant_output_path,
      rgs.id segment_id,rgs.segment_order,rgs.expected_duration,rgs.uploaded_path,rgs.validation_status
      FROM replication_projects rp JOIN replication_variants rv ON rv.project_id=rp.id
      JOIN replication_generation_segments rgs ON rgs.variant_id=rv.id
      WHERE rp.id=? AND rv.id=? AND rgs.id=?`).get(projectId,variantId,segmentId) as Row|undefined;
  },
  updateAiSegment(segmentId:string,input:{path:string;duration:number;width:number;height:number;format:string;valid:boolean;message:string}){
    db.prepare(`UPDATE replication_generation_segments SET uploaded_path=?,actual_duration=?,width=?,height=?,format=?,validation_status=?,validation_message=? WHERE id=?`)
      .run(input.path,input.duration,input.width,input.height,input.format,input.valid?"valid":"invalid",input.message,segmentId);
  },
  invalidateAiVariant(variantId:string){db.prepare("UPDATE replication_variants SET status='uploading',output_path=NULL,error_message_safe=NULL,updated_at=? WHERE id=?").run(nowIso(),variantId);},
  refreshAiUploadStatuses(projectId:string){
    return transaction(()=>{const now=nowIso();const variants=db.prepare(`SELECT rv.id,rv.status,COUNT(rgs.id) total_count,
        SUM(CASE WHEN rgs.validation_status='valid' AND rgs.uploaded_path IS NOT NULL THEN 1 ELSE 0 END) valid_count,
        SUM(CASE WHEN rgs.uploaded_path IS NOT NULL THEN 1 ELSE 0 END) uploaded_count
        FROM replication_variants rv LEFT JOIN replication_generation_segments rgs ON rgs.variant_id=rv.id
        WHERE rv.project_id=? GROUP BY rv.id`).all(projectId) as Array<Row>;
      for(const variant of variants){if(["rendering","completed"].includes(String(variant.status)))continue;const total=Number(variant.total_count||0);const valid=Number(variant.valid_count||0);const uploaded=Number(variant.uploaded_count||0);const status=total>0&&valid===total?"ready":uploaded>0?"uploading":"planned";db.prepare("UPDATE replication_variants SET status=?,updated_at=? WHERE id=?").run(status,now,variant.id);}
      const statuses=(db.prepare("SELECT status FROM replication_variants WHERE project_id=?").all(projectId) as Array<{status:string}>).map((row)=>row.status);
      const projectStatus=aggregateAiProjectStatus(statuses);
      db.prepare("UPDATE replication_projects SET status=?,error_message_safe=NULL,updated_at=? WHERE id=?").run(projectStatus,now,projectId);
      return this.get(projectId)!;
    });
  },
  getAiVariant(projectId:string,variantId:string){return db.prepare(`SELECT rv.*,rp.workflow_mode,rp.expected_width,rp.expected_height,rp.status project_status
    FROM replication_variants rv JOIN replication_projects rp ON rp.id=rv.project_id WHERE rp.id=? AND rv.id=?`).get(projectId,variantId) as Row|undefined;},
  getAiVariantSegments(variantId:string){return db.prepare("SELECT * FROM replication_generation_segments WHERE variant_id=? ORDER BY segment_order").all(variantId) as Row[];},
  claimAiVariantRender(projectId:string,variantId:string){return transaction(()=>{const now=nowIso();const result=db.prepare(`UPDATE replication_variants SET status='rendering',error_message_safe=NULL,updated_at=?
      WHERE id=? AND project_id=? AND status IN ('ready','failed')`).run(now,variantId,projectId);if(Number(result.changes)!==1)return false;db.prepare("UPDATE replication_projects SET status='rendering',error_message_safe=NULL,updated_at=? WHERE id=?").run(now,projectId);return true;});},
  completeAiVariant(projectId:string,variantId:string,outputPath:string){const now=nowIso();db.prepare("UPDATE replication_variants SET status='completed',output_path=?,error_message_safe=NULL,updated_at=? WHERE id=? AND project_id=?").run(outputPath,now,variantId,projectId);return this.refreshAiFinalStatuses(projectId);},
  failAiVariant(projectId:string,variantId:string,error:string){const now=nowIso();db.prepare("UPDATE replication_variants SET status='failed',output_path=NULL,error_message_safe=?,updated_at=? WHERE id=? AND project_id=?").run(error,now,variantId,projectId);return this.refreshAiFinalStatuses(projectId);},
  refreshAiFinalStatuses(projectId:string){const now=nowIso();const variants=db.prepare("SELECT status,error_message_safe FROM replication_variants WHERE project_id=? ORDER BY variant_order").all(projectId) as Array<{status:string;error_message_safe:string|null}>;const status=aggregateAiProjectStatus(variants.map((item)=>item.status));const error=status==="failed"?(variants.find((item)=>item.status==="failed")?.error_message_safe||"Finalisasi salah satu variant gagal"):null;db.prepare("UPDATE replication_projects SET status=?,error_message_safe=?,updated_at=? WHERE id=?").run(status,error,now,projectId);return this.get(projectId)!;},
  updateSegment(segmentId:string,input:{path:string;duration:number;width:number;height:number;format:string;valid:boolean;message:string}){
    db.prepare(`UPDATE replication_segments SET uploaded_path=?,actual_duration=?,width=?,height=?,format=?,validation_status=?,validation_message=? WHERE id=?`)
      .run(input.path,input.duration,input.width,input.height,input.format,input.valid?"valid":"invalid",input.message,segmentId);
  },
  setStatus(projectId:string,status:string,outputPath?:string,error?:string){
    db.prepare("UPDATE replication_projects SET status=?,output_path=?,error_message_safe=?,updated_at=? WHERE id=?")
      .run(status,outputPath||null,error||null,nowIso(),projectId);
  }
};

export type AssetKind = "talent" | "product";
export interface AssetRow { id: string; kind: AssetKind; name: string; file_path: string; mime_type: string; size_bytes: number; sha256: string; archived_at: string | null; created_at: string }

export const assetRepo = {
  list(kind?: AssetKind, includeArchived = false): AssetRow[] {
    const where = [kind ? "kind=?" : "1=1", includeArchived ? "1=1" : "archived_at IS NULL"].join(" AND ");
    const statement = db.prepare(`SELECT * FROM assets WHERE ${where} ORDER BY created_at DESC`);
    return (kind ? statement.all(kind) : statement.all()) as unknown as AssetRow[];
  },
  get(assetId: string): AssetRow | undefined {
    return db.prepare("SELECT * FROM assets WHERE id=?").get(assetId) as unknown as AssetRow | undefined;
  },
  create(row: { id: string; kind: AssetKind; name: string; filePath: string; mimeType: string; sizeBytes: number; sha256: string }): void {
    db.prepare("INSERT INTO assets (id,kind,name,file_path,mime_type,size_bytes,sha256,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .run(row.id, row.kind, row.name, row.filePath, row.mimeType, row.sizeBytes, row.sha256, nowIso());
  },
  rename(assetId: string, name: string): boolean {
    return Number(db.prepare("UPDATE assets SET name=? WHERE id=? AND archived_at IS NULL").run(name, assetId).changes) > 0;
  },
  // Semua variant pada project memakai set aset yang sama saat dibuat.
  assignToProject(projectId: string, talentAssetId: string | null, productAssetId: string): void {
    db.prepare("UPDATE replication_variants SET talent_asset_id=?, product_asset_id=? WHERE project_id=?").run(talentAssetId, productAssetId, projectId);
  },
  // Arsip, bukan hapus: riwayat replikasi lama tetap menunjuk ke file yang masih ada.
  archive(assetId: string): boolean {
    return Number(db.prepare("UPDATE assets SET archived_at=? WHERE id=? AND archived_at IS NULL").run(nowIso(), assetId).changes) > 0;
  },
};
