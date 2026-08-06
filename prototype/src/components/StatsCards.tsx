"use client";

import { useSurvey } from "@/context/SurveyContext";
import { formatDateTime } from "@/lib/formatDate";
import type { SurveyStatus } from "@/types/survey";

function countByStatus(status: SurveyStatus) {
  return (features: ReturnType<typeof useSurvey>["features"]) =>
    features.features.filter((f) => f.properties.status === status).length;
}

export function StatsCards() {
  const { features, variations, viewingHistoric } = useSurvey();
  const sites = features.features.filter(
    (f) => f.properties.kind === "footprint"
  ).length;
  const scans = features.features.filter(
    (f) => f.properties.kind === "scan_point"
  ).length;
  const issues = countByStatus("issue")(features);
  const latest = variations[variations.length - 1];

  const cards = [
    { label: "Survey sites", value: String(sites), hint: "flight footprints" },
    { label: "Scan points", value: String(scans), hint: "laser sample pts" },
    { label: "Open issues", value: String(issues), hint: "needs attention" },
    {
      label: "Latest variation",
      value: `v${latest?.version ?? "—"}`,
      hint: latest ? `${formatDateTime(latest.storedAt)} UTC` : "none yet",
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map((c) => (
        <article
          key={c.label}
          className="border border-[var(--border)] bg-[var(--panel)] px-4 py-3"
        >
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            {c.label}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {c.value}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{c.hint}</p>
        </article>
      ))}
      {viewingHistoric && (
        <p className="col-span-full text-sm text-[var(--accent)]">
          Viewing a historic variation — stats above still reflect the live
          store. Map/panel below show the selected snapshot.
        </p>
      )}
    </section>
  );
}
