import { chatJson } from "./llm";
import {
  buildSystemPrompt,
  buildBlocksPrompt,
  buildAskPrompt,
  buildReportPrompt,
  type Block,
  type TurnInput,
} from "./prompt";

const DIMENSIONS = ["A_背景", "B_贡献", "C_口径", "D_归因边界"];

export interface AskResult {
  done: boolean;
  question: string;
  dimension: string;
  quote: string;
  missing: string[];
  reason: string;
}

export async function runBlocks(material: string, major: string, images?: string[]): Promise<Block[]> {
  const data = await chatJson<{ blocks?: Block[] }>(
    buildSystemPrompt(),
    buildBlocksPrompt(material, major),
    images,
  );
  return Array.isArray(data?.blocks) ? data.blocks.slice(0, 8) : [];
}

export async function runAsk(
  material: string,
  blocks: Block[],
  history: TurnInput[],
  round: number,
  images?: string[],
  forceAsk = false,
): Promise<AskResult> {
  const data = await chatJson<{
    done?: boolean;
    question?: string;
    dimension?: string;
    quote?: string;
    missing?: string[];
    reason?: string;
  }>(buildSystemPrompt(), buildAskPrompt(material, blocks, history, round, forceAsk), images);

  if (data?.done) {
    return { done: true, question: "", dimension: "", quote: "", missing: [], reason: data.reason || "" };
  }

  const question = String(data?.question || "").trim();
  const dimension = DIMENSIONS.includes(data?.dimension || "") ? (data.dimension as string) : "";
  const quote = String(data?.quote || "");
  const missing = Array.isArray(data?.missing) ? data.missing.map(String) : [];
  return { done: false, question, dimension, quote, missing, reason: "" };
}

export async function runReport(
  material: string,
  history: TurnInput[],
  images?: string[],
): Promise<{
  scores: Record<string, number>;
  holes: { dimension: string; hole: string; shouldInclude: string[] }[];
  nextRound: string[];
}> {
  const data = await chatJson<{
    scores?: Record<string, number>;
    holes?: { dimension: string; hole: string; shouldInclude: string[] }[];
    nextRound?: string[];
  }>(buildSystemPrompt(), buildReportPrompt(material, history), images);

  return {
    scores: data?.scores || {},
    holes: data?.holes || [],
    nextRound: data?.nextRound || [],
  };
}
