"use client";

import { useEffect, useState } from "react";
import type { TurnInput } from "@/lib/prompt";

interface Question {
  question: string;
  dimension: string;
  quote: string;
}

interface Props {
  question: Question | null;
  history: TurnInput[];
  loading: boolean;
  error: string;
  onAnswer: (answer: string) => void;
  onFinish: () => void;
}

const DIMENSION_LABELS: Record<string, string> = {
  A_背景: "背景",
  B_贡献: "贡献",
  C_口径: "口径",
  D_归因边界: "归因边界",
};

const STORAGE_KEY = "defense-coach-draft";

export default function AskStep({ question, history, loading, error, onAnswer, onFinish }: Props) {
  const [draft, setDraft] = useState<string>(() =>
    typeof window !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) || "" : "",
  );

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, draft);
  }, [draft]);

  function submit() {
    const answer = draft.trim();
    if (!answer) return;
    onAnswer(answer);
    setDraft("");
  }

  const round = history.length + 1;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-bold">逐条追问</h2>
        <span className="text-sm text-gray-500">第 {round} 问 / 最多 6 问</span>
      </header>

      {question && (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          {question.dimension && (
            <span className="mb-2 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
              {DIMENSION_LABELS[question.dimension] || question.dimension}
            </span>
          )}
          <p className="text-lg font-medium">{question.question}</p>
          {question.quote && (
            <p className="mt-2 border-l-2 border-gray-200 pl-2 text-sm text-gray-500">
              原文：{question.quote}
            </p>
          )}
        </div>
      )}

      {loading && <p className="text-sm text-gray-500">思考中…</p>}

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
        }}
        rows={4}
        placeholder="在这里回答…（Ctrl/Cmd+Enter 提交）"
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onFinish}
          disabled={history.length === 0 || loading}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
        >
          结束并看报告
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim() || loading || !question}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          提交回答
        </button>
      </div>

      {history.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-medium text-gray-600">上一轮问答</h3>
          <ul className="space-y-3">
            {history.map((h, i) => (
              <li key={i} className="rounded-lg bg-white p-3 text-sm">
                <p className="font-medium">第 {i + 1} 问：{h.question}</p>
                <p className="mt-1 text-gray-600">答：{h.answer}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
