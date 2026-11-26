"use client";

import { useState } from "react";
import { MATERIAL_TYPES, type Block, type MaterialType } from "@/lib/prompt";

interface Props {
  blocks: Block[];
  loading: boolean;
  error: string;
  onConfirm: (selected: Block[]) => void;
  onBack: () => void;
}

const RISK_STYLE: Record<string, { pill: string; edge: string }> = {
  高: { pill: "bg-risk-high text-danger", edge: "border-l-danger" },
  中: { pill: "bg-risk-mid text-amber-700", edge: "border-l-amber-600" },
  低: { pill: "bg-risk-low text-green-700", edge: "border-l-green-600" },
};

const FIELD =
  "w-full rounded-[8px] border border-line-strong bg-white px-3.5 py-2.5 text-[14px] text-ink-900 focus-ring";

export default function BlocksStep({ blocks, loading, error, onConfirm, onBack }: Props) {
  const [draft, setDraft] = useState<Block[]>(() => blocks.map((b) => ({ ...b })));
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

  function updateType(i: number, type: MaterialType) {
    setDraft((prev) => prev.map((b, idx) => (idx === i ? { ...b, type } : b)));
  }

  function updateText(i: number, text: string) {
    setDraft((prev) => prev.map((b, idx) => (idx === i ? { ...b, text } : b)));
  }

  const chosen = draft.filter((_, i) => selected.has(i));

  return (
    <div className="animate-rise">
      <header className="mb-7">
        <h2 className="font-serif-cn text-[1.6rem] leading-tight tracking-[0.01em] text-ink-900">
          系统把材料拆成了这几块
        </h2>
        <p className="mt-2.5 text-[15px] text-ink-700">
          核对类型和原文，改对后再勾选要练的块。
        </p>
      </header>

      <ul className="space-y-3">
        {draft.map((b, i) => {
          const style = RISK_STYLE[b.risk] || RISK_STYLE["低"];
          const isOn = selected.has(i);
          return (
            <li
              key={i}
              className={`card-paper border-l-2 p-4 transition-all ${style.edge} ${
                isOn ? "ring-1 ring-ink-900/25" : "opacity-70 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => toggle(i)}
                  className="focus-ring h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                />
                <select
                  value={b.type}
                  onChange={(e) => updateType(i, e.target.value as MaterialType)}
                  className="focus-ring rounded-[6px] border border-line-strong bg-white px-2 py-1 text-[13px] text-ink-900"
                >
                  {MATERIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <span className={`rounded-[2px] px-2 py-px text-[11px] ${style.pill}`}>
                  {b.risk}
                </span>
              </div>
              <textarea
                value={b.text}
                onChange={(e) => updateText(i, e.target.value)}
                rows={2}
                placeholder={b.text.trim() ? undefined : "材料未提及"}
                className={`${FIELD} mt-2.5 ${b.text.trim() ? "" : "placeholder:text-danger"}`}
              />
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
