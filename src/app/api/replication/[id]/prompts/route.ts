import { NextResponse } from "next/server";
import { assetRepo, replicationRepo } from "@/lib/db/repositories";
export const dynamic = "force-dynamic";

// Dipakai script Flow: prompt berurutan per variant + ID aset yang harus dilampirkan.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = replicationRepo.get(id);
  if (!project || project.workflow_mode !== "ai") return NextResponse.json({ error: "Project AI replication tidak ditemukan" }, { status: 404 });
  const asset = (assetId: unknown) => {
    const row = assetId ? assetRepo.get(String(assetId)) : undefined;
    return row ? { id: row.id, name: row.name, kind: row.kind, mimeType: row.mime_type, archived: Boolean(row.archived_at), fileUrl: `/api/assets/${row.id}/file` } : null;
  };
  const variants = project.variants
    .slice().sort((a, b) => Number(a.variant_order) - Number(b.variant_order))
    .map((variant) => ({
      variantId: String(variant.id),
      variantOrder: Number(variant.variant_order),
      conceptTitle: String(variant.concept_title),
      assignedAngle: String(variant.assigned_angle),
      assets: { talent: asset(variant.talent_asset_id), product: asset(variant.product_asset_id) },
      segments: project.generationSegments
        .filter((segment) => String(segment.variant_id) === String(variant.id))
        .sort((a, b) => Number(a.segment_order) - Number(b.segment_order))
        .map((segment) => ({
          segmentId: String(segment.id),
          segmentOrder: Number(segment.segment_order),
          durationSeconds: Number(segment.expected_duration),
          prompt: String(segment.generation_prompt),
          negativePrompt: String(segment.negative_prompt),
          voiceOver: String(segment.voice_over || ""),
          textOverlay: String(segment.text_overlay || ""),
        })),
    }));
  return NextResponse.json({ projectId: id, name: String(project.name), expectedWidth: Number(project.expected_width), expectedHeight: Number(project.expected_height), variants });
}
