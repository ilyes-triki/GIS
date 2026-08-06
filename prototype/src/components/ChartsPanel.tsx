"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSurvey } from "@/context/SurveyContext";
import type { SurveyStatus } from "@/types/survey";

const STATUS_COLORS: Record<SurveyStatus, string> = {
  ready: "#2f6f4e",
  processing: "#c48a1a",
  review: "#2b5c8a",
  issue: "#a33b2c",
};

export function ChartsPanel() {
  const { features, variations } = useSurvey();

  const statusData = (["ready", "processing", "review", "issue"] as SurveyStatus[]).map(
    (status) => ({
      name: status,
      count: features.features.filter((f) => f.properties.status === status)
        .length,
      fill: STATUS_COLORS[status],
    })
  );

  const variationData = variations.map((v) => ({
    name: `v${v.version}`,
    features: v.features.features.length,
    changed: v.changedFeatureIds.length,
  }));

  return (
    <section className="grid gap-3 lg:grid-cols-2">
      <article className="border border-[var(--border)] bg-[var(--panel)] p-4">
        <h2 className="text-sm font-semibold text-[var(--ink)]">
          Status breakdown
        </h2>
        <p className="mb-3 text-xs text-[var(--muted)]">
          Live feature statuses (footprints + scan points)
        </p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                dataKey="count"
                nameKey="name"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-1 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
          {statusData.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5"
                style={{ background: s.fill }}
              />
              {s.name}: {s.count}
            </li>
          ))}
        </ul>
      </article>

      <article className="border border-[var(--border)] bg-[var(--panel)] p-4">
        <h2 className="text-sm font-semibold text-[var(--ink)]">
          Variations over time
        </h2>
        <p className="mb-3 text-xs text-[var(--muted)]">
          Feature count per stored variation
        </p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={variationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#d7d2c8" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="features" fill="#1f5f5b" name="Features" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
}
