import { NextRequest, NextResponse } from "next/server";
import { runReport } from "@/lib/coach";
import type { TurnInput } from "@/lib/prompt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const material = String(body.material || "").trim();
    const history: TurnInput[] = Array.isArray(body.history) ? body.history : [];
    const image = typeof body.image === "string" ? body.image : "";
    if (!material && !image) {
      return NextResponse.json({ error: "材料为空" }, { status: 400 });
    }

    const report = await runReport(material, history, image);
    return NextResponse.json(report);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "报告失败" },
      { status: 500 },
    );
  }
}
