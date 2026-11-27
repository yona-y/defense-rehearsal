import { NextRequest, NextResponse } from "next/server";
import { upsertSession } from "@/lib/db";
import { PROMPT_VERSION } from "@/lib/rules";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await upsertSession({
      id,
      major: body.major ? String(body.major) : undefined,
      materialLen: typeof body.materialLen === "number" ? body.materialLen : undefined,
      blocksSelected: typeof body.blocksSelected === "number" ? body.blocksSelected : undefined,
      turnsDone: typeof body.turnsDone === "number" ? body.turnsDone : undefined,
      promptVersion: PROMPT_VERSION,
      finished: Boolean(body.finished),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
