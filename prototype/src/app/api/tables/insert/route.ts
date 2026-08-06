import { NextResponse } from "next/server";
import { insertTableRow, isBrowsableTable } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

type Body = {
  table?: string;
  fields?: Record<string, string | number | null>;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const { table, fields } = body;
    if (!table || !isBrowsableTable(table) || !fields) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    await insertTableRow(table, fields);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Insert failed",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
