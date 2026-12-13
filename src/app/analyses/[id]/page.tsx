import { notFound } from "next/navigation";
import Link from "next/link";
import { analysisRepo } from "@/lib/db/repositories";
import type { AnalysisResult } from "@/lib/types";
import { formatTime } from "@/lib/utils";
import { DeepAnalysisButton } from "@/components/deep-analysis-button";
import { VideoMetadataEditor } from "@/components/video-metadata-editor";
import { PrintButton } from "@/components/print-button";
import { ScoreBreakdown } from "@/components/score-breakdown";

export const dynamic = "force-dynamic";

const COMPOSITING_LABELS: Record<
  AnalysisResult["productionBlueprint"]["compositing"]["mode"],
  string
> = {
  native_scene: "Lokasi asli",
  likely_green_screen: "Kemungkinan green screen",
  cutout_overlay: "Cutout / overlay",
  picture_in_picture: "Picture in picture",
  screen_recording: "Rekaman layar",
  broll_montage: "Montase B-roll",
  hybrid: "Hybrid",
  unknown: "Belum dapat ditentukan",
};

export default async function AnalysisPage({
  params,
}: {
  params: Promise<{
    id: string;
  }>;
}) {
  const { id } = await params;

  const analysis =
    analysisRepo.get(id);

  if (!analysis) {
    notFound();
  }

  const result =
    analysis.result as AnalysisResult;

  const production =
    result.productionBlueprint;

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">
            {String(analysis.mode)} analysis · schema{" "}
            {result.schemaVersion}
          </div>

          <h1>
            {String(
              analysis.original_name ||
              "Hasil Analisis",
            )}
          </h1>

          <p>{result.summary}</p>
        </div>

        <div className="row">
          <Link
            className="button"
            href={`/replication/new?analysisId=${id}`}
          >
            Buat Replikasi AI
          </Link>

          <PrintButton />

          {analysis.mode === "quick" && (
            <DeepAnalysisButton
              videoId={String(
                analysis.video_id,
              )}
              analysisId={id}
            />
          )}
        </div>
      </header>

      <section className="grid grid-3">
        <div className="card row">
          <div
            className="score"
            style={{
              "--score":
                result.contentScore.total,
            } as React.CSSProperties}
          >
            <strong>
              {result.contentScore.total}
            </strong>
          </div>

          <div>
            <div className="muted small">
              Content Score
            </div>

            <strong>
              Rubric{" "}
              {
                result.contentScore
                  .rubricVersion
              }
            </strong>

            <p className="small">
              Metrik performa tidak masuk skor.
            </p>
          </div>
        </div>

        <div className="card">
          <div className="muted small">
            Funnel
          </div>

          <h2>
            {
              result.creativeAnatomy
                .funnel.primary
            }

            {result.creativeAnatomy
              .funnel.secondary
              ? ` + ${result.creativeAnatomy.funnel.secondary}`
              : ""}
          </h2>

          <span className="badge">
            Confidence{" "}
            {
              result.creativeAnatomy
                .funnel.confidence
            }
          </span>
        </div>

        <div className="card">
          <div className="muted small">
            Framework
          </div>

          <h3>
            {result.frameworkContext.applied
              ? result.frameworkContext
                  .frameworkName
              : "Tanpa framework"}
          </h3>

          <p className="small">
            {result.frameworkContext.applied
              ? "Seluruh penjelasan memakai contract framework yang dipilih."
              : "Analisis kreatif umum."}
          </p>
        </div>
      </section>

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <div className="row between">
          <div>
            <div className="eyebrow">
              Production blueprint
            </div>

            <h2>
              Bedah Teknik Visual
            </h2>

            <p className="small">
              Periksa hasil deteksi visual sebelum
              membuat replikasi AI.
            </p>
          </div>

          <div className="row">
            <span className="badge">
              {
                COMPOSITING_LABELS[
                  production.compositing.mode
                ]
              }
            </span>

            <span className="badge">
              Confidence{" "}
              {
                production.compositing
                  .confidence
              }
            </span>
          </div>
        </div>

        {production.compositing.mode ===
          "unknown" && (
          <div
            className="error"
            style={{
              marginBottom: 14,
            }}
          >
            Teknik compositing belum dapat
            dipastikan. Jangan menganggap video
            memakai green screen tanpa bukti
            visual.
          </div>
        )}

        <div className="grid grid-2">
          <article className="evidence">
            <span className="muted small">
              Format utama
            </span>

            <h3>
              {production.dominantFormat}
            </h3>

            <p>
              <strong>
                Visual hook:
              </strong>{" "}
              {production.visualHook}
            </p>

            <p>
              <strong>
                Fungsi background:
              </strong>{" "}
              {production.backgroundRole}
            </p>
          </article>

          <article className="evidence">
            <span className="muted small">
              Komposisi produksi
            </span>

            <p>
              <strong>
                Posisi subjek:
              </strong>{" "}
              {production.subjectLayout}
            </p>

            <p>
              <strong>Kamera:</strong>{" "}
              {production.cameraGrammar}
            </p>

            <p>
              <strong>Lighting:</strong>{" "}
              {production.lighting}
            </p>

            <p>
              <strong>Editing:</strong>{" "}
              {production.editingGrammar}
            </p>
          </article>
        </div>

        <div
          className="grid grid-2"
          style={{
            marginTop: 14,
          }}
        >
          <div>
            <h3>Petunjuk visual</h3>

            {production.compositing
              .visualCues.length ? (
              <ul>
                {production.compositing
                  .visualCues
                  .map(
                    (
                      item,
                      index,
                    ) => (
                      <li
                        key={`${item}-${index}`}
                      >
                        {item}
                      </li>
                    ),
                  )}
              </ul>
            ) : (
              <p className="muted">
                Tidak ada petunjuk visual yang
                cukup.
              </p>
            )}

            {production.compositing
              .evidenceIds.length ? (
              <div className="row">
                {production.compositing
                  .evidenceIds
                  .map((evidenceId) => (
                    <span
                      className="badge"
                      key={evidenceId}
                    >
                      {evidenceId}
                    </span>
                  ))}
              </div>
            ) : null}
          </div>

          <div>
            <h3>
              Pola visual yang perlu konsisten
            </h3>

            {production
              .continuityInvariants
              .length ? (
              <ul>
                {production
                  .continuityInvariants
                  .map(
                    (
                      item,
                      index,
                    ) => (
                      <li
                        key={`${item}-${index}`}
                      >
                        {item}
                      </li>
                    ),
                  )}
              </ul>
            ) : (
              <p className="muted">
                Belum ada pola continuity yang
                teridentifikasi.
              </p>
            )}
          </div>
        </div>

        <details
          className="contract-detail"
          style={{
            marginTop: 14,
          }}
        >
          <summary>
            Timeline visual sumber (
            {result.timeline.length} shot)
          </summary>

          <div
            className="stack"
            style={{
              marginTop: 12,
            }}
          >
            {result.timeline.map(
              (
                shot,
                index,
              ) => (
                <article
                  className="evidence"
                  key={`${shot.startSecond}-${shot.endSecond}-${index}`}
                >
                  <div className="row">
                    <span className="badge">
                      {formatTime(
                        shot.startSecond,
                      )}
                      –
                      {formatTime(
                        shot.endSecond,
                      )}
                    </span>

                    <span className="badge">
                      {
                        shot.evidenceStatus
                      }
                    </span>

                    <span className="badge">
                      {shot.pacing}
                    </span>
                  </div>

                  <p>
                    <strong>
                      Visual:
                    </strong>{" "}
                    {shot.visual}
                  </p>

                  <p>
                    <strong>
                      Struktur shot:
                    </strong>{" "}
                    {shot.shotStructure}
                  </p>

                  <p>
                    <strong>
                      Produk:
                    </strong>{" "}
                    {shot.productPresence}
                  </p>

                  <p className="small">
                    <strong>
                      Fungsi:
                    </strong>{" "}
                    {
                      shot.narrativeFunction
                    }
                    {" · "}
                    <strong>
                      Transisi:
                    </strong>{" "}
                    {shot.transition ||
                      "—"}
                  </p>

                  {shot.evidenceIds
                    .length ? (
                    <div className="row">
                      {shot.evidenceIds.map(
                        (
                          evidenceId,
                        ) => (
                          <span
                            className="badge"
                            key={evidenceId}
                          >
                            {evidenceId}
                          </span>
                        ),
                      )}
                    </div>
                  ) : null}
                </article>
              ),
            )}

            {!result.timeline.length && (
              <p className="muted">
                Timeline visual belum tersedia.
              </p>
            )}
          </div>
        </details>
      </section>

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <div className="row between">
          <div>
            <div className="eyebrow">
              Winning assessment
            </div>

            <h2>
              {result
                .userWinningContext
                .declaredWinning
                ? "Mengapa video ini kemungkinan menang"
                : "Potensi winning kreatif"}
            </h2>
          </div>

          <span className="badge">
            {
              result.winningPotential
                .verdict
            }
          </span>
        </div>

        <p>
          {
            result.winningPotential
              .summary
          }
        </p>

        {result.winningPotential
          .positiveSignals.length ? (
          <div
            className="row"
            style={{
              marginBottom: 12,
            }}
          >
            {result.winningPotential
              .positiveSignals
              .map(
                (
                  signal,
                  index,
                ) => (
                  <span
                    className="badge"
                    key={`${signal}-${index}`}
                  >
                    {signal}
                  </span>
                ),
              )}
          </div>
        ) : null}

        <div className="grid grid-2">
          {result.winningPotential
            .supportingFactors
            .map(
              (
                factor,
                index,
              ) => (
                <article
                  className="evidence"
                  key={index}
                >
                  <div className="row between">
                    <strong>
                      {factor.title}
                    </strong>

                    <span className="badge">
                      {
                        factor.confidence
                      }
                    </span>
                  </div>

                  <p>
                    {
                      factor
                        .whyItMayContribute
                    }
                  </p>

                  <p className="small">
                    <strong>
                      Pola yang bisa dibawa:
                    </strong>{" "}
                    {
                      factor
                        .transferablePattern
                    }
                  </p>

                  <p className="small">
                    <strong>
                      Jangan disalin:
                    </strong>{" "}
                    {factor.doNotCopy}
                  </p>

                  {factor.frameworkRefs
                    .length ? (
                    <div className="row">
                      {factor.frameworkRefs.map(
                        (reference) => (
                          <span
                            className="badge"
                            key={reference}
                          >
                            {reference}
                          </span>
                        ),
                      )}
                    </div>
                  ) : null}
                </article>
              ),
            )}
        </div>

        <p className="small">
          <strong>Catatan:</strong>{" "}
          {
            result.winningPotential
              .caveat
          }{" "}
          {
            result.performanceContext
              .note
          }
        </p>
      </section>

      <section
        className="grid grid-2"
        style={{
          marginTop: 18,
        }}
      >
        <div className="card">
          <h2>Creative anatomy</h2>

          <div className="stack">
            <div>
              <span className="muted small">
                Hook
              </span>

              <h3>
                {
                  result.creativeAnatomy
                    .hook.text
                }
              </h3>

              <p>
                {
                  result.creativeAnatomy
                    .hook.reason
                }
              </p>
            </div>

            <div className="grid grid-2">
              <div>
                <span className="muted small">
                  Format
                </span>

                <h3>
                  {
                    result
                      .creativeAnatomy
                      .format
                  }
                </h3>
              </div>

              <div>
                <span className="muted small">
                  Angle
                </span>

                <h3>
                  {
                    result
                      .creativeAnatomy
                      .angle
                  }
                </h3>
              </div>
            </div>

            <div>
              <span className="muted small">
                CTA
              </span>

              <h3>
                {
                  result.creativeAnatomy
                    .cta
                }
              </h3>
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Score breakdown</h2>

          <ScoreBreakdown
            analysisId={id}
            contentScore={
              result.contentScore
            }
          />
        </div>
      </section>

      {result.frameworkAnalysis
        .length > 0 && (
        <section
          className="card"
          style={{
            marginTop: 18,
          }}
        >
          <h2>
            Analisis per konstruk framework
          </h2>

          <div className="stack">
            {result.frameworkAnalysis.map(
              (item) => (
                <article
                  className="evidence"
                  key={item.constructId}
                >
                  <div className="row between">
                    <strong>
                      {
                        item.constructName
                      }
                    </strong>

                    <span className="badge">
                      {
                        item.evidenceStatus
                      }
                    </span>
                  </div>

                  <p>{item.findings}</p>

                  <p className="small">
                    <strong>
                      Rekomendasi:
                    </strong>{" "}
                    {
                      item.recommendation
                    }
                  </p>

                  {item.missingData
                    .length ? (
                    <p className="small">
                      <strong>
                        Data belum tersedia:
                      </strong>{" "}
                      {item.missingData.join(
                        ", ",
                      )}
                    </p>
                  ) : null}
                </article>
              ),
            )}
          </div>
        </section>
      )}

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <h2>
          Evidence bertimestamp
        </h2>

        <div className="grid grid-2">
          {result.evidence.map(
            (item) => (
              <div
                className="evidence"
                key={item.id}
              >
                <div className="row">
                  <span className="badge">
                    {formatTime(
                      item.timestampStart,
                    )}
                    –
                    {formatTime(
                      item.timestampEnd,
                    )}
                  </span>

                  <span className="badge">
                    {item.source}
                  </span>

                  <span className="badge">
                    {item.status}
                  </span>
                </div>

                <strong>
                  {item.quote}
                </strong>

                <p className="small">
                  Mendukung:{" "}
                  {item.supports}
                </p>
              </div>
            ),
          )}
        </div>

        {!result.evidence.length && (
          <p>
            Evidence belum tersedia.
          </p>
        )}
      </section>

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <h2>
          Pola yang dapat direplikasi
        </h2>

        <div className="grid grid-2">
          {result.patternsToReplicate.map(
            (
              item,
              index,
            ) => (
              <article
                className="evidence"
                key={index}
              >
                <strong>
                  {item.pattern}
                </strong>

                <p>{item.why}</p>
              </article>
            ),
          )}
        </div>
      </section>

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <h2>Brief adaptasi</h2>

        {result.briefs.map(
          (
            brief,
            index,
          ) => (
            <article
              className="brief"
              key={index}
            >
              <div className="row between">
                <h2>
                  {index + 1}.{" "}
                  {brief.title}
                </h2>

                <span className="badge">
                  {brief.pattern}
                </span>
              </div>

              <h3>Hook</h3>
              <p>{brief.hook}</p>

              <div className="grid grid-2">
                <div>
                  <h3>Shots</h3>

                  <ol>
                    {brief.shots.map(
                      (
                        line,
                        lineIndex,
                      ) => (
                        <li
                          key={
                            lineIndex
                          }
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ol>
                </div>

                <div>
                  <h3>
                    Voice over
                  </h3>

                  <ol>
                    {brief.voiceOver.map(
                      (
                        line,
                        lineIndex,
                      ) => (
                        <li
                          key={
                            lineIndex
                          }
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ol>
                </div>
              </div>

              <p>
                <strong>
                  Pacing:
                </strong>{" "}
                {brief.pacing}
                {" · "}
                <strong>
                  Transition:
                </strong>{" "}
                {brief.transition}
              </p>

              <p>
                <strong>
                  Retention:
                </strong>{" "}
                {brief.retention}
                {" · "}
                <strong>CTA:</strong>{" "}
                {brief.cta}
              </p>
            </article>
          ),
        )}
      </section>

      <section
        className="grid grid-2"
        style={{
          marginTop: 18,
        }}
      >
        <div className="card">
          <h2>Transkrip</h2>

          <div className="stack">
            {result.transcript.map(
              (
                line,
                index,
              ) => (
                <div
                  className="row"
                  key={index}
                >
                  <span className="badge">
                    {formatTime(
                      line.start,
                    )}
                  </span>

                  <span>
                    {line.text}
                  </span>
                </div>
              ),
            )}
          </div>
        </div>

        <div className="card">
          <h2>Keterbatasan</h2>

          <ul>
            {result.limitations.map(
              (
                line,
                index,
              ) => (
                <li key={index}>
                  {line}
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      <section
        className="card"
        style={{
          marginTop: 18,
        }}
      >
        <h2>
          Tag dan metrik manual
        </h2>

        <VideoMetadataEditor
          videoId={String(
            analysis.video_id,
          )}
        />
      </section>
    </>
  );
}