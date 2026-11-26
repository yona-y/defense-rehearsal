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

const RISK_COLOR: Record<string, string> = {
  高: "bg-red-50 text-red-600",
  中: "bg-amber-50 text-amber-600",
  低: "bg-green-50 text-green-600",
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
    <div className="space-y-5">
      <header>
        <h2 className="text-xl font-bold">这些是可能被追问的点</h2>
        <p className="mt-1 text-sm text-gray-500">勾选你想练的块（可以只练一块），默认全选。</p>
      </header>

      <ul className="space-y-3">
        {blocks.map((b, i) => (
          <li key={i}>
            <label
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${
                selected.has(i) ? "border-blue-400 bg-blue-50/50" : "border-gray-200 bg-white"
              }`}
            >
              <input
                type="checkbox"
                checked={selected.has(i)}
                onChange={() => toggle(i)}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      RISK_COLOR[b.risk] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {b.risk}
                  </span>
                  <span className="font-medium">{b.title}</span>
                </div>
                <p className="mt-1 text-sm text-gray-600">{b.why}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
        >
          重新录入
        </button>
        <button
          type="button"
          onClick={() => onConfirm(chosen)}
          disabled={chosen.length === 0 || loading}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          开始追问（{chosen.length} 块）
        </button>
      </div>
    </div>
  );
}
