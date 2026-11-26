import { NextRequest, NextResponse } from "next/server";
import { runAsk } from "@/lib/coach";
import type { Block, TurnInput } from "@/lib/prompt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const material = String(body.material || "").trim();
    const blocks: Block[] = Array.isArray(body.blocks) ? body.blocks : [];
    const history: TurnInput[] = Array.isArray(body.history) ? body.history : [];
    const round = Number(body.round) || 1;
    const images = Array.isArray(body.images)
      ? body.images.filter((s: unknown): s is string => typeof s === "string")
      : [];
    if (!material && images.length === 0) {
      return NextResponse.json({ error: "材料为空" }, { status: 400 });
    }

    const result = await runAsk(material, blocks, history, round, images);
    if (result.done) {
      return NextResponse.json({ done: true, reason: result.reason });
    }
    if (!result.question) {
      return NextResponse.json({ error: "追问失败：模型未返回问题" }, { status: 422 });
    }
    return NextResponse.json({
      done: false,
      question: result.question,
      dimension: result.dimension,
      quote: result.quote,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "追问失败" },
      { status: 500 },
    );
  }
}
