import { NextRequest, NextResponse } from "next/server";
import { runBlocks } from "@/lib/coach";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const material = String(body.material || "").trim();
    const major = String(body.major || "");
    const images = Array.isArray(body.images)
      ? body.images.filter((s: unknown): s is string => typeof s === "string")
      : [];
    if (!material && images.length === 0) {
      return NextResponse.json({ error: "材料为空" }, { status: 400 });
    }

    const blocks = await runBlocks(material, major, images);
    if (blocks.length === 0) {
      return NextResponse.json({ error: "切块失败：模型未返回块" }, { status: 422 });
    }
    return NextResponse.json({ blocks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "切块失败" },
      { status: 500 },
    );
  }
}
