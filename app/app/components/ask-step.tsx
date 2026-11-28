"use client";

import { useEffect, useState } from "react";
import type { TurnInput } from "@/lib/prompt";
import { MAX_ROUNDS } from "@/lib/rules";

interface Question {
  question: string;
  dimension: string;
  quote: string;
}

interface Props {
  question: Question | null;
  history: TurnInput[];
  pending: "question" | "report";
  loading: boolean;
  error: string;
  onAnswer: (answer: string) => void;
  onFinish: () => void;
  dimensionLabels: Record<string, string>;
  rail: React.ReactNode;
}

const STORAGE_KEY = "defense-coach-draft";

export default function AskStep({ question, history, pending, loading, error, onAnswer, onFinish, dimensionLabels, rail }: Props) {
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
    <div>
      {rail}

      <div className="mb-5 flex items-baseline justify-between">
        <p className="text-[13px] text-ink-700">
          {pending === "report" ? (
            "正在整理报告"
          ) : (
            <>
              第 {round} 问
              {question?.dimension && (
                <span className="text-ink-700"> · {dimensionLabels[question.dimension] || question.dimension}</span>
              )}
            </>
          )}
        </p>
        <p className="text-[13px] text-ink-700">最多 {MAX_ROUNDS} 问</p>
      </div>

      <div className="mb-7 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: MAX_ROUNDS }).map((_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-[2px] ${
              i < history.length
                ? "bg-ink-900"
                : i === history.length
                  ? "bg-ash-600"
                  : "bg-track"
            }`}
          />
        ))}
      </div>

      <div className="relative">
        <div key={round} className="card-ink animate-rise relative p-6 sm:p-7">
          {question ? (
            <>
              <p className="text-[19px] leading-[1.7] text-ink-900">
                {question.question}
              </p>
              {question.quote && (
                <p className="mt-4 border-l-2 border-accent/35 pl-3 text-[13.5px] text-ink-700">
                  原文：{question.quote}
                </p>
              )}
            </>
          ) : (
            <p className="text-[15px] text-ink-700">
              {pending === "report" ? "正在根据你的回答整理漏洞清单和下一轮建议…" : "老师在想下一个问题…"}
            </p>
          )}
        </div>
      </div>

      <div className="card-paper mt-8 p-5">
        <label htmlFor="answer" className="mb-2 block text-[15px] text-ink-800">
          你的回答
        </label>
        <textarea
          id="answer"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          rows={4}
          placeholder="想到哪说到哪，答不上来就写「这块我没想过」——那也是有用的信息。"
          className="w-full rounded-[8px] border border-line-strong bg-white px-3.5 py-2.5 text-[15px] text-ink-900 placeholder:text-ink-700/85 focus-ring"
        />

        {error && (
          <p
            role="alert"
            className="mt-4 border-l-2 border-danger bg-danger-soft px-3 py-2 text-[13px] text-ink-900"
          >
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={onFinish}
            disabled={history.length === 0 || loading}
            className="focus-ring rounded-[8px] border border-line-strong px-4 py-2.5 text-[14px] text-ink-800 transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:text-ash-600"
          >
            结束并看报告
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim() || loading || !question}
            className="focus-ring flex-1 rounded-[8px] bg-accent px-4 py-2.5 text-[15px] text-paper-100 transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:border disabled:border-line-strong disabled:bg-disabled disabled:text-ash-600"
          >
            提交回答
          </button>
        </div>
        <p className="mt-3 text-[12px] text-ink-700/85">Ctrl / Cmd + Enter 提交</p>
      </div>

      {history.length > 0 && (
        <section className="mt-10">
          <h3 className="mb-3 text-[15px] font-medium text-ink-900">已经问过的</h3>
          <ul className="space-y-3">
            {history.map((h, i) => (
              <li key={i} className="card-paper p-4">
                <p className="text-[14px] leading-relaxed text-ink-900">
                  <span className="mr-2 text-ink-700">{i + 1}</span>
                  {h.question}
                </p>
                <p className="mt-2 border-t border-ash-400 pt-2 text-[13.5px] leading-relaxed text-ink-700">
                  {h.answer}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
