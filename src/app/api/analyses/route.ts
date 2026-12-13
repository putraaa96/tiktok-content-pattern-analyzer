import { NextRequest, NextResponse } from "next/server";
import { frameworkRepo, jobRepo, metricRepo, videoRepo } from "@/lib/db/repositories";
import { saveUploadedVideo, removeFileQuietly } from "@/lib/storage";
import { probeVideo } from "@/lib/video";
import { canonicalizeTikTokUrl, safeError, sha256File } from "@/lib/utils";
import { runAnalysisJob } from "@/lib/analysis/runner";
import { makeAnalysisIdempotencyKey } from "@/lib/analysis/identity";
import { env } from "@/lib/env";
import { analysisContextSha256, hasProvidedMetrics, parseUserWinningContext } from "@/lib/analysis/context";
import { acquireTikTokVideo } from "@/lib/tiktok-media";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let video: Record<string, unknown>;
    let duplicate = false;
    let source: Record<string, unknown>;
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      source = Object.fromEntries(form.entries());
      const file = form.get("video");
      if (!(file instanceof File)) return NextResponse.json({ error: "File video wajib dipilih" }, { status: 400 });
      const saved = await saveUploadedVideo(file);
      try {
        const metadata = await probeVideo(saved.path);
        const hash = await sha256File(saved.path);
        const existingVideo = videoRepo.findByHash(hash);
        if (existingVideo) {
          await removeFileQuietly(saved.path);
          video = existingVideo;
          duplicate = true;
        } else {
          video = videoRepo.createUpload({ originalName: saved.originalName, localPath: saved.path, fileHash: hash, mimeType: saved.mimeType, metadata });
        }
      } catch (error) {
        await removeFileQuietly(saved.path);
        throw error;
      }
    } else {
      const body = await request.json() as Record<string, unknown> & { url?: string };
      source = body;
      if (!body.url) return NextResponse.json({ error: "URL TikTok wajib diisi" }, { status: 400 });
      const canonicalUrl = canonicalizeTikTokUrl(body.url);
      video = videoRepo.findByCanonicalUrl(canonicalUrl) || videoRepo.createUrl(canonicalUrl);
      if (!video.local_path || !(await hasUsableVideo(String(video.local_path)))) {
        const previousPath = video.local_path ? String(video.local_path) : null;
        const saved = await acquireTikTokVideo(canonicalUrl);
        try {
          const metadata = await probeVideo(saved.path);
          const hash = await sha256File(saved.path);
          const existing = videoRepo.findByHash(hash);
          if (existing && String(existing.id) !== String(video.id)) {
            await removeFileQuietly(saved.path);
            video = existing;
          } else {
            video = videoRepo.attachMedia(String(video.id), { originalName: saved.originalName, localPath: saved.path, mimeType: saved.mimeType, fileHash: hash, metadata });
            if (previousPath && previousPath !== saved.path) await removeFileQuietly(previousPath);
          }
        } catch (error) {
          await removeFileQuietly(saved.path);
          throw error;
        }
      }
    }
    const frameworkVersionId = typeof source.frameworkVersionId === "string" && source.frameworkVersionId.trim()
      ? source.frameworkVersionId.trim()
      : null;
    const framework = frameworkVersionId ? frameworkRepo.getSelectableVersion(frameworkVersionId) : null;
    if (frameworkVersionId && !framework) {
      return NextResponse.json({ error: "Framework tidak tersedia atau belum mempunyai contract yang disetujui" }, { status: 400 });
    }
    let userWinningContext = parseUserWinningContext(source);
    if (hasProvidedMetrics(userWinningContext.providedMetrics)) {
      const metricSnapshotId = metricRepo.add(String(video.id), userWinningContext.providedMetrics);
      userWinningContext = { ...userWinningContext, metricSnapshotId };
    }
    const analysisContextHash = analysisContextSha256(userWinningContext);
    const idempotencyKey = makeAnalysisIdempotencyKey({
      videoId: String(video.id), frameworkVersionId, mode: "quick", model: env.vikeyModel, analysisContextHash,
    });
    const job = jobRepo.create(
      String(video.id),
      frameworkVersionId,
      "quick",
      idempotencyKey,
      JSON.stringify({ userWinningContext }),
    );
    if (!["COMPLETED", "QUICK_COMPLETED"].includes(String(job.status))) setTimeout(() => void runAnalysisJob(String(job.id)), 10);
    return NextResponse.json({ job, duplicate }, { status: 202 });
  } catch (error) {
    return NextResponse.json({ error: safeError(error) }, { status: 400 });
  }
}

async function hasUsableVideo(filePath: string): Promise<boolean> {
  try {
    await (await import("node:fs/promises")).access(filePath);
    const metadata = await probeVideo(filePath);
    return metadata.width > 0 && metadata.height > 0;
  } catch { return false; }
}
