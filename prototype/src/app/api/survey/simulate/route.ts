import { NextResponse } from "next/server";
import { simulateClientUpdate } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const state = await simulateClientUpdate();
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Simulate update failed",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
