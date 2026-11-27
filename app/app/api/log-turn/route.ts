import { NextRequest, NextResponse } from "next/server";
import { insertTurn } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = String(body.sessionId || "");
    if (!sessionId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await insertTurn({
      sessionId,
      round: Number(body.round) || 0,
      dimension: String(body.dimension || ""),
      question: String(body.question || ""),
      quote: String(body.quote || ""),
      answered: String(body.answered || ""),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
