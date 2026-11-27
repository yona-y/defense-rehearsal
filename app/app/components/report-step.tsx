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
  rail: React.ReactNode;
}

const DIMS = ["A_背景", "B_贡献", "C_口径", "D_归因边界"];

const SCORE_COLOR: Record<number, string> = {
  1: "text-danger",
  3: "text-amber-700",
  5: "text-green-700",
};

const DIM_PRIORITY: Record<string, number> = {
  B_贡献: 0,
  D_归因边界: 0,
  C_口径: 1,
  A_背景: 2,
};

const DIM_COLOR: Record<string, string> = {
  B_贡献: "border-danger/60 text-danger",
  D_归因边界: "border-danger/60 text-danger",
  C_口径: "border-amber-600/60 text-amber-700",
  A_背景: "border-green-600/60 text-green-700",
};

export default function ReportStep({ report, sessionId, dimensionLabels, onReset, rail }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (!report) {
    return (
      <p className="text-[15px] text-ink-700">正在整理这一轮的问题…</p>
    );
  }
  const data = report;
  const sortedHoles = [...(data.holes || [])].sort(
    (a, b) => (DIM_PRIORITY[a.dimension] ?? 3) - (DIM_PRIORITY[b.dimension] ?? 3),
  );

  function buildText() {
    const lines: string[] = ["漏洞清单（按严重度排序）"];
    sortedHoles.forEach((h, i) => {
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
    } catch {
      // ignore
    }
  }

  function buildHtml() {
    const holesHtml = sortedHoles
      .map((h, i) => {
        const items = (h.shouldInclude || []).map((x) => `<li>${x}</li>`).join("");
        return `<h3>${i + 1}. ${dimensionLabels[h.dimension] || h.dimension}</h3><p>${h.hole}</p>${
          items ? `<p><strong>应含要素：</strong></p><ol>${items}</ol>` : ""
        }`;
      })
      .join("");
    const nextHtml = (data.nextRound || []).map((n) => `<li>${n}</li>`).join("");
    return `<html><head><meta charset="utf-8"><style>body{font-family:sans-serif;line-height:1.8;max-width:720px;margin:24px auto}h1{font-size:22px}h2{font-size:18px;margin-top:24px}h3{font-size:15px;margin-top:16px}</style></head><body><h1>答辩预演 · 漏洞清单</h1>${holesHtml}<h2>下一轮建议</h2><ol>${nextHtml}</ol></body></html>`;
  }

  function exportWord() {
    const blob = new Blob(["﻿" + buildHtml()], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "答辩预演-漏洞清单.doc";
    a.click();
    URL.revokeObjectURL(url);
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

      {rail}

      <section className="card-ink p-6 sm:p-8">
        <div className="grid grid-cols-4 divide-x divide-ash-400">
          {DIMS.map((d) => {
            const score = data.scores?.[d];
            return (
              <div key={d} className="px-1 text-center first:pl-0 last:pr-0">
                <div
                  className={`font-serif-cn text-[2.25rem] leading-none ${
                    typeof score === "number" ? SCORE_COLOR[score] || "" : ""
                  }`}
                >
                  {score ?? "—"}
                </div>
                <div className="mt-2 whitespace-nowrap text-[12px] text-ink-700 sm:text-[13px]">
                  {dimensionLabels[d] || d}
                </div>
                <div className="mt-3 flex justify-center gap-1" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-1 w-3 rounded-[2px] ${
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
        <h3 className="mb-3 text-[15px] font-medium text-ink-900">漏洞清单</h3>
        <ul className="space-y-3">
          {sortedHoles.map((h, i) => (
            <li key={i} className="card-paper p-4">
              <div className="flex gap-3">
                <span className="font-serif-cn text-[1.4rem] leading-none text-ink-700">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-[2px] border px-2 py-0.5 text-[13px] font-medium ${DIM_COLOR[h.dimension] || "border-ash-600/60 text-ink-700"}`}>
                      {dimensionLabels[h.dimension] || h.dimension}
                    </span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-900">{h.hole}</p>
                  {(h.shouldInclude?.length ?? 0) > 0 && (
                    <div className="mt-3 border-t border-ash-400 pt-2">
                      <p className="text-[15px] font-medium text-accent">应含要素</p>
                      <ol className="mt-1.5 space-y-1">
                        {(h.shouldInclude || []).map((item, j) => (
                          <li key={j} className="flex gap-2 text-[15px] leading-relaxed text-ink-900">
                            <span className="text-ink-700">{j + 1}.</span>
                            <span className="min-w-0 flex-1">{item}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-9">
        <h3 className="mb-3 text-[15px] font-medium text-ink-900">下一轮先补</h3>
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
        <div className="relative flex-1">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="focus-ring w-full rounded-[8px] bg-accent px-4 py-2.5 text-[15px] text-paper-100 transition-colors hover:bg-accent-deep"
          >
            导出清单
          </button>
          {menuOpen && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-[8px] border border-line-strong bg-white shadow-sm">
              <button
                type="button"
                onClick={() => {
                  copy();
                  setMenuOpen(false);
                }}
                className="block w-full px-4 py-2.5 text-left text-[14px] text-ink-900 transition-colors hover:bg-surface"
              >
                复制文本
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  setMenuOpen(false);
                }}
                className="block w-full px-4 py-2.5 text-left text-[14px] text-ink-900 transition-colors hover:bg-surface"
              >
                导出 PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWord();
                  setMenuOpen(false);
                }}
                className="block w-full px-4 py-2.5 text-left text-[14px] text-ink-900 transition-colors hover:bg-surface"
              >
                导出 Word
              </button>
            </div>
          )}
        </div>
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
