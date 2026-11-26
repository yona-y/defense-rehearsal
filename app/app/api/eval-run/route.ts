import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { runBlocks, runAsk, runReport } from "@/lib/coach";
import { PROMPT_VERSION } from "@/lib/rules";
import type { Block, TurnInput } from "@/lib/prompt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const material = String(body.material || "").trim();
    const major = String(body.major || "");
    const promptVersion = String(body.promptVersion || PROMPT_VERSION);
    const maxRounds = Math.min(Number(body.maxRounds) || 4, 6);
    const answers: string[] = Array.isArray(body.answers)
      ? body.answers.map((a: unknown) => String(a))
      : [];
    if (!material) {
      return NextResponse.json({ error: "材料为空" }, { status: 400 });
    }
    if (answers.length < maxRounds) {
      return NextResponse.json({ error: `answers 长度不足 ${maxRounds}` }, { status: 422 });
    }

    const blocks = await runBlocks(material, major);
    if (blocks.length === 0) {
      return NextResponse.json({ error: "切块失败：模型未返回块" }, { status: 422 });
    }

    const history: TurnInput[] = [];
    const turns: {
      round: number;
      dimension: string;
      question: string;
      quote: string;
      missing: string[];
      answered: string;
    }[] = [];

    for (let i = 0; i < maxRounds; i++) {
      const r = await runAsk(material, blocks, history, i + 1, undefined, true);
      if (!r.question) {
        return NextResponse.json(
          { error: `第 ${i + 1} 轮追问失败：模型未返回问题` },
          { status: 422 },
        );
      }
      let quote = r.quote;
      if (quote && !material.includes(quote)) {
        quote = "";
      }
      const turn: TurnInput = {
        question: r.question,
        answer: answers[i] || "",
        dimension: r.dimension,
        quote,
      };
      history.push(turn);
      turns.push({
        round: i + 1,
        dimension: r.dimension,
        question: r.question,
        quote,
        missing: r.missing,
        answered: answers[i] || "",
      });
    }

    const report = await runReport(material, history);

    return NextResponse.json({
      sessionId: randomUUID(),
      promptVersion,
      blocks,
      turns,
      report,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "评测失败" },
      { status: 500 },
    );
  }
}
