import { NextResponse } from "next/server";
import {
  isBrowsableTable,
  updateChangeEvent,
  updateFeatureVersion,
  updateSurveyFeature,
  updateSurveyVariation,
} from "@/lib/surveyRepo";

export const dynamic = "force-dynamic";

type Body = {
  table?: string;
  id?: string;
  variationId?: string;
  featureId?: string;
  fields?: Record<string, string | number | null>;
};

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const { table, fields } = body;
    if (!table || !isBrowsableTable(table) || !fields) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    if (table === "survey_features") {
      if (!body.id) {
        return NextResponse.json({ error: "id required" }, { status: 400 });
      }
      await updateSurveyFeature(body.id, fields);
    } else if (table === "survey_variations") {
      if (!body.id) {
        return NextResponse.json({ error: "id required" }, { status: 400 });
      }
      await updateSurveyVariation(body.id, fields);
    } else if (table === "change_events") {
      if (!body.id) {
        return NextResponse.json({ error: "id required" }, { status: 400 });
      }
      await updateChangeEvent(body.id, fields);
    } else if (table === "survey_feature_versions") {
      if (!body.variationId || !body.featureId) {
        return NextResponse.json(
          { error: "variationId + featureId required" },
          { status: 400 }
        );
      }
      await updateFeatureVersion(body.variationId, body.featureId, fields);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Update failed",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
