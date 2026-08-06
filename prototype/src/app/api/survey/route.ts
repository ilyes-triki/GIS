import { NextResponse } from "next/server";
import { getSurveyState } from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getSurveyState();
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error:
          "Cannot reach PostGIS. Is Docker container gis-demo-postgis running?",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
