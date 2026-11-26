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
    return <p className="text-sm text-gray-500">报告生成中…</p>;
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
    <div className="space-y-5">
      <header>
        <h2 className="text-xl font-bold">报告</h2>
      </header>

      <section>
        <h3 className="mb-2 text-sm font-medium text-gray-600">四维打分</h3>
        <div className="grid grid-cols-4 gap-2">
          {DIMS.map((d) => (
            <div key={d} className="rounded-lg bg-white p-3 text-center">
              <div className="text-2xl font-bold">{report.scores?.[d] ?? "—"}</div>
              <div className="text-xs text-gray-500">{dimensionLabels[d] || d}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium text-gray-600">漏洞清单</h3>
        <ul className="space-y-3">
          {(report.holes || []).map((h, i) => (
            <li key={i} className="rounded-lg bg-white p-3 text-sm">
              <span className="mr-2 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                {dimensionLabels[h.dimension] || h.dimension}
              </span>
              <span className="font-medium">{h.hole}</span>
              {(h.shouldInclude?.length ?? 0) > 0 && (
                <p className="mt-1 text-gray-600">
                  应含要素：{(h.shouldInclude || []).join("、")}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium text-gray-600">下一轮建议</h3>
        <ul className="list-disc pl-5 text-sm">
          {(report.nextRound || []).map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={copy}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white"
        >
          {copied ? "已复制" : "一键复制全文"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
        >
          再来一次
        </button>
      </div>

      <p className="text-xs text-gray-400">会话 ID：{sessionId}</p>
    </div>
  );
}
