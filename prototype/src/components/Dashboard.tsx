"use client";

import { useState } from "react";
import { SurveyProvider, useSurvey } from "@/context/SurveyContext";
import { StatsCards } from "@/components/StatsCards";
import { ChartsPanel } from "@/components/ChartsPanel";
import { MapViewClient } from "@/components/MapViewClient";
import { ChangeFeed } from "@/components/ChangeFeed";
import { VariationsPanel } from "@/components/VariationsPanel";
import { SimulateControls } from "@/components/SimulateControls";
import { DbBrowser } from "@/components/DbBrowser";

type Tab = "dashboard" | "database";

function DashboardBody() {
  const { loading, error, refresh } = useSurvey();

  if (loading) {
    return (
      <p className="text-sm text-[var(--muted)]">Loading survey from PostGIS…</p>
    );
  }

  if (error) {
    return (
      <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
        <p className="font-semibold">Cannot load PostGIS data</p>
        <p className="mt-1">{error}</p>
        <p className="mt-2 text-xs">
          Check that Docker container <code>gis-demo-postgis</code> is running,
          then refresh.
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-3 text-[var(--teal)] underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <StatsCards />
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <MapViewClient />
        </div>
        <div className="lg:col-span-2">
          <ChangeFeed />
        </div>
      </div>
      <ChartsPanel />
      <VariationsPanel />
    </>
  );
}

function AppShell() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const { refresh } = useSurvey();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--teal)]">
                GIS admin prototype
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                Drone &amp; laser layer store
              </h1>
              <p className="mt-1 max-w-xl text-sm text-[var(--muted)]">
                View · manage · log · keep every variation — data from local
                PostGIS (Docker)
              </p>
            </div>
            {tab === "dashboard" && <SimulateControls />}
          </div>

          <nav className="flex gap-1 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={() => setTab("dashboard")}
              className={`px-4 py-2 text-sm font-medium ${
                tab === "dashboard"
                  ? "border-b-2 border-[var(--teal)] text-[var(--teal)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setTab("database")}
              className={`px-4 py-2 text-sm font-medium ${
                tab === "database"
                  ? "border-b-2 border-[var(--teal)] text-[var(--teal)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              Database tables
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5">
        {tab === "dashboard" ? (
          <DashboardBody />
        ) : (
          <DbBrowser onDataChanged={() => void refresh()} />
        )}
      </main>

      <footer className="border-t border-[var(--border)] px-4 py-3 text-center text-xs text-[var(--muted)]">
        Interview demo · PostGIS via Docker · see EXPLANATIONS.md
      </footer>
    </div>
  );
}

export function Dashboard() {
  return (
    <SurveyProvider>
      <AppShell />
    </SurveyProvider>
  );
}
