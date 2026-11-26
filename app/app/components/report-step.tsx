"use client";

import { useState } from "react";

export interface ReportData {
  scores: Record<string, number>;
  holes: { dimension: string; hole: string; shouldInclude: string[] }[];
  nextRound: string[];
}

interface Props {
  report: ReportData | null;
  sessionId: string;
  dimensionLabels: Record<string, string>;
  onReset: () => void;
}

const DIMS = ["A_背景", "B_贡献", "C_口径", "D_归因边界"];

export default function ReportStep({ report, sessionId, dimensionLabels, onReset }: Props) {
  const [copied, setCopied] = useState(false);

  if (!report) {
    return (
      <p className="text-[15px] text-ink-700">正在整理这一轮的问题…</p>
    );
  }
  const data = report;

  function buildText() {
    const lines: string[] = ["漏洞清单（按严重度排序）"];
    (data.holes || []).forEach((h, i) => {
      lines.push(
        `${i + 1}. [${dimensionLabels[h.dimension] || h.dimension}] ${h.hole} —— 建议补：${(
          h.shouldInclude || []
        ).join("、")}`,
      );
    });
    lines.push("");
    lines.push("下一轮建议");
    (data.nextRound || []).forEach((n, i) => lines.push(`${i + 1}. ${n}`));
    return lines.join("\n");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="animate-rise">
      <header className="mb-7">
        <h2 className="font-serif-cn text-[1.6rem] leading-tight tracking-[0.01em] text-ink-900">
          这一轮，你被问住的地方
        </h2>
        <p className="mt-2.5 text-[15px] text-ink-700">
          分低的维度不是你的短板，是下一轮最值得补的地方。
        </p>
      </header>

      <section className="card-ink p-5 sm:p-6">
        <div className="grid grid-cols-4 divide-x divide-ash-400">
          {DIMS.map((d) => {
            const score = data.scores?.[d];
            return (
              <div key={d} className="px-1 text-center first:pl-0 last:pr-0">
                <div className="font-serif-cn text-[1.75rem] leading-none">
                  {score ?? "—"}
                </div>
                <div className="mt-1.5 whitespace-nowrap text-[10px] text-ink-700 sm:text-[11px]">
                  {dimensionLabels[d] || d}
                </div>
                <div className="mt-2.5 flex justify-center gap-[3px]" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-[3px] w-2 rounded-[2px] ${
                        typeof score === "number" && i < score
                          ? "bg-accent"
                          : "bg-track"
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-9">
        <h3 className="mb-3 text-[13px] text-ink-700">漏洞清单</h3>
        <ul className="space-y-3">
          {(data.holes || []).map((h, i) => (
            <li key={i} className="card-paper p-4">
              <div className="flex flex-wrap items-start gap-2">
                <span className="rounded-[2px] border border-ash-600/60 px-2 py-px text-[11px] text-ink-700">
                  {dimensionLabels[h.dimension] || h.dimension}
                </span>
                <span className="min-w-0 flex-1 text-[15px] leading-relaxed text-ink-900">
                  {h.hole}
                </span>
              </div>
              {(h.shouldInclude?.length ?? 0) > 0 && (
                <p className="mt-2 border-t border-ash-400 pt-2 text-[13.5px] text-ink-700">
                  应含要素：{(h.shouldInclude || []).join("、")}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-9">
        <h3 className="mb-3 text-[13px] text-ink-700">下一轮先补</h3>
        <ol className="space-y-2.5">
          {(data.nextRound || []).map((n, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink-800">
              <span className="font-serif-cn text-ink-700">{i + 1}</span>
              <span className="min-w-0 flex-1">{n}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex gap-3">
        <button
          type="button"
          onClick={copy}
          className="focus-ring flex-1 rounded-[8px] bg-accent px-4 py-2.5 text-[15px] text-paper-100 transition-colors hover:bg-accent-deep"
        >
          {copied ? "已复制" : "复制这份清单"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="focus-ring rounded-[8px] border border-line-strong px-4 py-2.5 text-[14px] text-ink-800 transition-colors hover:bg-surface"
        >
          再来一次
        </button>
      </div>

      <p className="mt-8 text-[11px] text-ink-700/85">会话 {sessionId}</p>
    </div>
  );
}
