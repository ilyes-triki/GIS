import { NextResponse } from "next/server";
import { deleteTableRow, isBrowsableTable } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

type Body = {
  table?: string;
  id?: string;
  variationId?: string;
  featureId?: string;
};

export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const { table } = body;
    if (!table || !isBrowsableTable(table)) {
      return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    }

    await deleteTableRow({
      table,
      id: body.id,
      variationId: body.variationId,
      featureId: body.featureId,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Delete failed",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
