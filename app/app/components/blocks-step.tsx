"use client";

import { useState } from "react";
import type { Block } from "@/lib/prompt";

interface Props {
  blocks: Block[];
  loading: boolean;
  error: string;
  onConfirm: (selected: Block[]) => void;
  onBack: () => void;
}

const RISK_STYLE: Record<string, { pill: string; edge: string }> = {
  高: { pill: "bg-risk-high text-accent", edge: "border-l-accent" },
  中: { pill: "bg-risk-mid text-accent", edge: "border-l-accent/55" },
  低: { pill: "bg-risk-low text-ink-700", edge: "border-l-accent/25" },
};

export default function BlocksStep({ blocks, loading, error, onConfirm, onBack }: Props) {
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(blocks.map((_, i) => i)),
  );

  function toggle(i: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  const chosen = blocks.filter((_, i) => selected.has(i));

  return (
    <div className="animate-rise">
      <header className="mb-7">
        <h2 className="font-serif-cn text-[1.6rem] leading-tight tracking-[0.01em] text-ink-900">
          这些是可能被追问的点
        </h2>
        <p className="mt-2.5 text-[15px] text-ink-700">
          勾选你想练的，可以只练一块。颜色越深，越可能被问住。
        </p>
      </header>

      <ul className="space-y-3">
        {blocks.map((b, i) => {
          const style = RISK_STYLE[b.risk] || RISK_STYLE["低"];
          const isOn = selected.has(i);
          return (
            <li key={i}>
              <label
                className={`card-paper flex cursor-pointer gap-3.5 border-l-2 p-4 transition-all ${style.edge} ${
                  isOn
                    ? "ring-1 ring-ink-900/25"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => toggle(i)}
                  className="focus-ring mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-[2px] px-2 py-px text-[11px] ${style.pill}`}
                    >
                      {b.risk}
                    </span>
                    <span className="text-[15px] text-ink-900">{b.title}</span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-700">{b.why}</p>
                </div>
              </label>
            </li>
          );
        })}
      </ul>

      {error && (
        <p
          role="alert"
          className="mt-5 border-l-2 border-danger bg-danger-soft px-3 py-2 text-[13px] text-ink-900"
        >
          {error}
        </p>
      )}

      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="focus-ring rounded-[8px] border border-line-strong px-4 py-2.5 text-[14px] text-ink-800 transition-colors hover:bg-surface"
        >
          重新录入
        </button>
        <button
          type="button"
          onClick={() => onConfirm(chosen)}
          disabled={chosen.length === 0 || loading}
          className="focus-ring flex-1 rounded-[8px] bg-accent px-4 py-2.5 text-[15px] text-paper-100 transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:border disabled:border-line-strong disabled:bg-disabled disabled:text-ash-600"
        >
          开始追问（{chosen.length} 块）
        </button>
      </div>
    </div>
  );
}
