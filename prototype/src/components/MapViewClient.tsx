"use client";

import dynamic from "next/dynamic";

/** Leaflet needs `window` — load the map only on the client. */
export const MapViewClient = dynamic(
  () => import("./MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] items-center justify-center border border-[var(--border)] bg-[var(--panel)] text-sm text-[var(--muted)]">
        Loading map…
      </div>
    ),
  }
);
