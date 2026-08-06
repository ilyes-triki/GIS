import { NextResponse } from "next/server";
import {
  BROWSABLE_TABLES,
  getTableRows,
  isBrowsableTable,
} from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ tables: BROWSABLE_TABLES });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { table?: string };
    const table = body.table;
    if (!table || !isBrowsableTable(table)) {
      return NextResponse.json({ error: "Unknown table" }, { status: 400 });
    }
    const rows = await getTableRows(table);
    return NextResponse.json({ table, rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Failed to load table",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
