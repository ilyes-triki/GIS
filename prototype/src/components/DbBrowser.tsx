"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BROWSABLE_TABLES, type BrowsableTable } from "@/lib/tables";

type Row = Record<string, unknown>;

const EDITABLE_BY_TABLE: Record<BrowsableTable, string[]> = {
  survey_features: [
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ],
  survey_variations: ["label", "summary", "version"],
  change_events: ["what", "where_label", "feature_id", "variation_id"],
  survey_feature_versions: [
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ],
};

/** Fields shown in the Add form (includes primary keys). */
const INSERT_FIELDS: Record<BrowsableTable, string[]> = {
  survey_features: [
    "id",
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ],
  survey_variations: ["id", "version", "label", "summary"],
  change_events: ["id", "what", "where_label", "feature_id", "variation_id"],
  survey_feature_versions: [
    "variation_id",
    "feature_id",
    "name",
    "kind",
    "capture_date",
    "resolution_cm",
    "laser_layer",
    "status",
    "operator",
    "site_group",
    "geom_wkt",
  ],
};

function defaultInsertDraft(table: BrowsableTable): Record<string, string> {
  const stamp = Date.now().toString(36);
  const today = new Date().toISOString().slice(0, 10);

  if (table === "survey_features") {
    return {
      id: `manual-${stamp}`,
      name: `Manual site ${stamp.slice(-4).toUpperCase()}`,
      kind: "footprint",
      capture_date: today,
      resolution_cm: "2.5",
      laser_layer: "lidar-dsm-v2",
      status: "processing",
      operator: "Manual",
      site_group: "Manual Entry",
      geom_wkt:
        "POLYGON((10.75 34.70, 10.78 34.70, 10.78 34.72, 10.75 34.72, 10.75 34.70))",
    };
  }
  if (table === "survey_variations") {
    return {
      id: `var-manual-${stamp}`,
      version: "",
      label: "Manual variation",
      summary: "Inserted from Database tables tab",
    };
  }
  if (table === "change_events") {
    return {
      id: `chg-manual-${stamp}`,
      what: "Manual change event",
      where_label: "Manual Entry",
      feature_id: "",
      variation_id: "",
    };
  }
  return {
    variation_id: "",
    feature_id: `feat-${stamp}`,
    name: `Manual snapshot ${stamp.slice(-4).toUpperCase()}`,
    kind: "footprint",
    capture_date: today,
    resolution_cm: "2.5",
    laser_layer: "lidar-dsm-v2",
    status: "processing",
    operator: "Manual",
    site_group: "Manual Entry",
    geom_wkt: "POINT(10.76 34.71)",
  };
}

function cellValue(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function toFields(
  draft: Record<string, string>
): Record<string, string | number | null> {
  const fields: Record<string, string | number | null> = {};
  for (const [k, v] of Object.entries(draft)) {
    if (k === "resolution_cm" || k === "version") {
      fields[k] = v === "" ? null : Number(v);
    } else {
      fields[k] = v;
    }
  }
  return fields;
}

export function DbBrowser({ onDataChanged }: { onDataChanged?: () => void }) {
  const [table, setTable] = useState<BrowsableTable>("survey_features");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [addDraft, setAddDraft] = useState<Record<string, string>>(() =>
    defaultInsertDraft("survey_features")
  );

  const load = useCallback(async (t: BrowsableTable) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    setEditingKey(null);
    try {
      const res = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table: t }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error);
      setRows((data.rows as Row[]) ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(table);
    setAdding(false);
    setAddDraft(defaultInsertDraft(table));
  }, [table, load]);

  const columns = useMemo(() => {
    if (!rows.length) {
      // Still show useful headers when empty so Add form context is clear
      return INSERT_FIELDS[table];
    }
    return Object.keys(rows[0]);
  }, [rows, table]);

  function rowKey(row: Row): string {
    if (table === "survey_feature_versions") {
      return `${row.variation_id}::${row.feature_id}`;
    }
    return String(row.id);
  }

  function startEdit(row: Row) {
    const key = rowKey(row);
    setEditingKey(key);
    setAdding(false);
    const next: Record<string, string> = {};
    for (const col of EDITABLE_BY_TABLE[table]) {
      next[col] = cellValue(row[col]);
    }
    setDraft(next);
    setMessage(null);
  }

  function startAdd() {
    setEditingKey(null);
    setAdding(true);
    setAddDraft(defaultInsertDraft(table));
    setMessage(null);
    setError(null);
  }

  async function saveRow(row: Row) {
    setSaving(true);
    setError(null);
    try {
      const fields = toFields(draft);
      const body: Record<string, unknown> = { table, fields };
      if (table === "survey_feature_versions") {
        body.variationId = row.variation_id;
        body.featureId = row.feature_id;
      } else {
        body.id = row.id;
      }

      const res = await fetch("/api/tables/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error);

      setMessage("Saved to PostGIS");
      setEditingKey(null);
      await load(table);
      onDataChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function insertRow() {
    setSaving(true);
    setError(null);
    try {
      const fields = toFields(addDraft);
      const res = await fetch("/api/tables/insert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, fields }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error);

      setMessage("Inserted into PostGIS");
      setAdding(false);
      await load(table);
      onDataChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row: Row) {
    const label =
      table === "survey_feature_versions"
        ? `${row.variation_id} / ${row.feature_id}`
        : String(row.id ?? row.name ?? "this row");

    const extra =
      table === "survey_variations"
        ? "\n\nThis also deletes related rows in survey_feature_versions (CASCADE)."
        : "";

    if (
      !window.confirm(
        `Delete ${label} from ${table}?${extra}\n\nThis cannot be undone.`
      )
    ) {
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const body: Record<string, unknown> = { table };
      if (table === "survey_feature_versions") {
        body.variationId = row.variation_id;
        body.featureId = row.feature_id;
      } else {
        body.id = row.id;
      }

      const res = await fetch("/api/tables/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error);

      setMessage("Deleted from PostGIS");
      setEditingKey(null);
      await load(table);
      onDataChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="border border-[var(--border)] bg-[var(--panel)] p-4">
        <h2 className="text-sm font-semibold text-[var(--ink)]">
          Live PostGIS tables
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Browse real rows in Docker Postgres. Add, edit, or delete — changes
          hit PostGIS immediately (geometry as WKT text).
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {BROWSABLE_TABLES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTable(t)}
              className={`px-3 py-1.5 text-xs font-medium ${
                table === t
                  ? "bg-[var(--teal)] text-white"
                  : "bg-[var(--panel-2)] text-[var(--ink)] hover:bg-[var(--teal-soft)]"
              }`}
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={startAdd}
            className="bg-[var(--teal)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--teal-dark)]"
          >
            Add row
          </button>
          <button
            type="button"
            onClick={() => void load(table)}
            className="ml-auto px-3 py-1.5 text-xs font-medium text-[var(--teal)] underline-offset-2 hover:underline"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <p className="border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p className="border border-[var(--teal)] bg-[var(--teal-soft)] px-3 py-2 text-sm text-[var(--teal-dark)]">
          {message}
        </p>
      )}

      {adding && (
        <div className="border border-[var(--border)] bg-[var(--panel)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Insert into {table}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void insertRow()}
                className="bg-[var(--teal)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Insert
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-3 py-1.5 text-xs text-[var(--muted)] hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {INSERT_FIELDS[table].map((field) => (
              <label key={field} className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--muted)]">{field}</span>
                <input
                  className="border border-[var(--border)] bg-white px-2 py-1.5 text-[var(--ink)]"
                  value={addDraft[field] ?? ""}
                  onChange={(e) =>
                    setAddDraft((d) => ({ ...d, [field]: e.target.value }))
                  }
                  placeholder={
                    field === "geom_wkt"
                      ? "POINT(...) or POLYGON((...))"
                      : field === "version"
                        ? "next version number"
                        : undefined
                  }
                />
              </label>
            ))}
          </div>
          {table === "survey_feature_versions" && (
            <p className="mt-2 text-xs text-[var(--muted)]">
              <code>variation_id</code> must already exist in{" "}
              <code>survey_variations</code>.
            </p>
          )}
        </div>
      )}

      <div className="overflow-auto border border-[var(--border)] bg-[var(--panel)]">
        {loading ? (
          <p className="p-4 text-sm text-[var(--muted)]">Loading from PostGIS…</p>
        ) : rows.length === 0 ? (
          <p className="p-4 text-sm text-[var(--muted)]">
            No rows — use <strong>Add row</strong> to insert one.
          </p>
        ) : (
          <table className="min-w-full border-collapse text-left text-xs">
            <thead className="bg-[var(--panel-2)] text-[var(--muted)]">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c}
                    className="whitespace-nowrap border-b border-[var(--border)] px-2 py-2 font-medium"
                  >
                    {c}
                  </th>
                ))}
                <th className="border-b border-[var(--border)] px-2 py-2">
                  actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const key = rowKey(row);
                const editing = editingKey === key;
                return (
                  <tr key={key} className="align-top hover:bg-[var(--panel-2)]">
                    {columns.map((c) => {
                      const editable =
                        editing && EDITABLE_BY_TABLE[table].includes(c);
                      return (
                        <td
                          key={c}
                          className="max-w-[220px] border-b border-[var(--border)] px-2 py-1.5"
                        >
                          {editable ? (
                            <input
                              className="w-full min-w-[100px] border border-[var(--border)] bg-white px-1 py-0.5 text-[var(--ink)]"
                              value={draft[c] ?? ""}
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  [c]: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            <span className="break-all text-[var(--ink)]">
                              {cellValue(row[c])}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap border-b border-[var(--border)] px-2 py-1.5">
                      {editing ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void saveRow(row)}
                            className="font-medium text-[var(--teal)] hover:underline disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="text-[var(--muted)] hover:underline"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="font-medium text-[var(--teal)] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void deleteRow(row)}
                            className="font-medium text-[#a33b2c] hover:underline disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-[var(--muted)]">
        Tip: after adding/editing/deleting in <code>survey_features</code>,
        switch to the Dashboard tab — the map reloads from PostGIS.
      </p>
    </section>
  );
}
