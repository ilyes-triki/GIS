"use client";

import { useSurvey } from "@/context/SurveyContext";
import { formatDateTime } from "@/lib/formatDate";

export function ChangeFeed() {
  const { changeEvents } = useSurvey();
  const sorted = [...changeEvents].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );

  return (
    <article className="flex h-full flex-col border border-[var(--border)] bg-[var(--panel)]">
      <header className="border-b border-[var(--border)] px-4 py-2">
        <h2 className="text-sm font-semibold text-[var(--ink)]">Change feed</h2>
        <p className="text-xs text-[var(--muted)]">
          What changed · where · when
        </p>
      </header>
      <ul className="max-h-72 flex-1 space-y-2 overflow-y-auto p-3">
        {sorted.map((ev) => (
          <li
            key={ev.id}
            className="border-l-2 border-[var(--teal)] bg-[var(--panel-2)] px-3 py-2"
          >
            <p className="text-sm text-[var(--ink)]">{ev.what}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              <span className="font-medium text-[var(--ink)]">Where:</span>{" "}
              {ev.where}
            </p>
            <p className="text-xs text-[var(--muted)]">
              <span className="font-medium text-[var(--ink)]">When:</span>{" "}
              {formatDateTime(ev.at)} UTC
            </p>
          </li>
        ))}
      </ul>
    </article>
  );
}
