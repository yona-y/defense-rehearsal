"use client";

import { useCallback, useEffect, useState } from "react";
import InputStep from "./input-step";
import BlocksStep from "./blocks-step";
import AskStep from "./ask-step";
import ReportStep, { type ReportData } from "./report-step";
import StepRail from "./step-rail";
import type { Block, TurnInput } from "@/lib/prompt";
import { DIMENSIONS, MAX_ROUNDS } from "@/lib/rules";

type Stage = "input" | "blocks" | "ask" | "report";

interface Question {
  question: string;
  dimension: string;
  quote: string;
}

const DIMENSION_LABELS: Record<string, string> = Object.fromEntries(
  DIMENSIONS.map((d) => [d.id, d.label]),
);

function fireLog(path: string, body: unknown) {
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

export default function CoachFlow() {
  const [stage, setStage] = useState<Stage>("input");
  const [material, setMaterial] = useState("");
  const [major, setMajor] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [selectedBlocks, setSelectedBlocks] = useState<Block[]>([]);
  const [history, setHistory] = useState<TurnInput[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [pending, setPending] = useState<"question" | "report">("question");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sessionId] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2),
  );

  useEffect(() => {
    fireLog("/api/log-session", { id: sessionId });
  }, [sessionId]);

  const runBlocks = useCallback(
    async (payload: { material: string; images?: string[]; major: string }) => {
      setMaterial(payload.material);
      setMajor(payload.major);
      setImages(payload.images || []);
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/blocks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "切块失败");
        setBlocks(data.blocks || []);
        setStage("blocks");
        fireLog("/api/log-session", {
          id: sessionId,
          major: payload.major,
          materialLen: payload.material.length,
          blocksSelected: (data.blocks || []).length,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "切块失败");
      } finally {
        setLoading(false);
      }
    },
    [sessionId],
  );

  const runReport = useCallback(
    async (hist: TurnInput[], mat: string, imgs: string[]) => {
      setPending("report");
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ material: mat, images: imgs, history: hist }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "报告失败");
        setReport(data);
        setStage("report");
        fireLog("/api/log-session", {
          id: sessionId,
          turnsDone: hist.length,
          finished: true,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "报告失败");
      } finally {
        setLoading(false);
      }
    },
    [sessionId],
  );

  const askNext = useCallback(
    async (hist: TurnInput[], mat: string, imgs: string[], sel: Block[]) => {
      const round = hist.length + 1;
      if (round > MAX_ROUNDS) {
        await runReport(hist, mat, imgs);
        return;
      }
      setPending("question");
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            material: mat,
            images: imgs,
            blocks: sel,
            history: hist,
            round,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "追问失败");
        if (data.done) {
          await runReport(hist, mat, imgs);
        } else {
          setQuestion({ question: data.question, dimension: data.dimension, quote: data.quote });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "追问失败");
      } finally {
        setLoading(false);
      }
    },
    [runReport],
  );

  const startAsk = useCallback(
    (sel: Block[]) => {
      setSelectedBlocks(sel);
      setHistory([]);
      setQuestion(null);
      setPending("question");
      setStage("ask");
      void askNext([], material, images, sel);
    },
    [material, images, askNext],
  );

  const handleAnswer = useCallback(
    (answer: string) => {
      if (!question) return;
      const turn: TurnInput = {
        question: question.question,
        answer,
        dimension: question.dimension,
        quote: question.quote,
      };
      const newHist = [...history, turn];
      setHistory(newHist);
      setQuestion(null);
      fireLog("/api/log-turn", {
        sessionId,
        round: newHist.length,
        dimension: turn.dimension,
        question: turn.question,
        quote: turn.quote,
        answered: turn.answer,
      });
      void askNext(newHist, material, images, selectedBlocks);
    },
    [question, history, material, images, selectedBlocks, askNext, sessionId],
  );

  const handleFinish = useCallback(() => {
    if (history.length === 0) return;
    void runReport(history, material, images);
  }, [history, material, images, runReport]);

  const reset = useCallback(() => {
    setStage("input");
    setBlocks([]);
    setSelectedBlocks([]);
    setHistory([]);
    setQuestion(null);
    setPending("question");
    setReport(null);
    setError("");
  }, []);

  const rail = <StepRail stage={stage} />;

  let content: React.ReactNode;
  if (stage === "input") {
    content = <InputStep loading={loading} error={error} onSubmit={runBlocks} rail={rail} />;
  } else if (stage === "blocks") {
    content = (
      <BlocksStep
        blocks={blocks}
        loading={loading}
        error={error}
        onConfirm={startAsk}
        onBack={reset}
        rail={rail}
      />
    );
  } else if (stage === "ask") {
    content = (
      <AskStep
        question={question}
        history={history}
        pending={pending}
        loading={loading}
        error={error}
        onAnswer={handleAnswer}
        onFinish={handleFinish}
        dimensionLabels={DIMENSION_LABELS}
        rail={rail}
      />
    );
  } else {
    content = (
      <ReportStep
        report={report}
        sessionId={sessionId}
        dimensionLabels={DIMENSION_LABELS}
        onReset={reset}
        rail={rail}
      />
    );
  }

  return <>{content}</>;
}
