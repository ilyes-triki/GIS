'use client';

import { useSurvey } from '@/context/SurveyContext';

export function SimulateControls() {
  const { simulateUpdate, autoSimulate, setAutoSimulate } = useSurvey();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => void simulateUpdate()}
        className="bg-[var(--teal)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--teal-dark)]"
      >
        Simulate client update
      </button>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--ink)]">
        <input
          type="checkbox"
          checked={autoSimulate}
          onChange={(e) => setAutoSimulate(e.target.checked)}
          className="accent-[var(--teal)]"
        />
        Auto every 5s
      </label>
      <p className="text-xs text-[var(--muted)]">
        Random PostGIS change: add/delete feature, reshape polygon, or update
        attrs → then store a new variation
      </p>
    </div>
  );
}
