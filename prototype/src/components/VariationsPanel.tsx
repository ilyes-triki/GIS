"use client";

import { useSurvey } from "@/context/SurveyContext";
import { formatDateTime } from "@/lib/formatDate";

export function VariationsPanel() {
  const {
    variations,
    selectedVariationId,
    selectVariation,
  } = useSurvey();

  const sorted = [...variations].sort((a, b) => b.version - a.version);
  const selected = variations.find((v) => v.id === selectedVariationId);

  return (
    <article className="border border-[var(--border)] bg-[var(--panel)]">
      <header className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Variations
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Every manual store keeps a full snapshot
          </p>
        </div>
        {selectedVariationId && (
          <button
            type="button"
            onClick={() => selectVariation(null)}
            className="text-xs font-medium text-[var(--teal)] underline-offset-2 hover:underline"
          >
            Back to live
          </button>
        )}
      </header>

      <div className="grid gap-0 md:grid-cols-2">
        <ul className="max-h-72 overflow-y-auto border-b border-[var(--border)] md:border-b-0 md:border-r">
          {sorted.map((v) => {
            const active = v.id === selectedVariationId;
            return (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => selectVariation(v.id)}
                  className={`w-full px-4 py-3 text-left transition-colors ${
                    active
                      ? "bg-[var(--teal-soft)]"
                      : "hover:bg-[var(--panel-2)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)]">
                      v{v.version} — {v.label}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-[var(--muted)]">
                      {v.features.features.length} feats
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {formatDateTime(v.storedAt)} UTC
                  </p>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="p-4 text-sm text-[var(--ink)]">
          {selected ? (
            <>
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
                Selected variation
              </p>
              <h3 className="mt-1 font-semibold">
                v{selected.version} — {selected.label}
              </h3>
              <p className="mt-2 text-[var(--muted)]">{selected.summary}</p>
              <p className="mt-3 text-xs text-[var(--muted)]">
                Changed feature IDs:
              </p>
              <ul className="mt-1 list-inside list-disc text-xs">
                {selected.changedFeatureIds.map((id) => (
                  <li key={id}>{id}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[var(--accent)]">
                Map now shows this snapshot. Click “Back to live” to return.
              </p>
            </>
          ) : (
            <p className="text-[var(--muted)]">
              Select a variation to inspect its summary and load that snapshot
              on the map. Live view is active by default.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
