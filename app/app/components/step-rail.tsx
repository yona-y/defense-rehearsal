export type Stage = "input" | "blocks" | "ask" | "report";

const STEPS: { id: Stage; label: string }[] = [
  { id: "input", label: "录入" },
  { id: "blocks", label: "切块" },
  { id: "ask", label: "追问" },
  { id: "report", label: "报告" },
];

export default function StepRail({ stage }: { stage: Stage }) {
  const current = STEPS.findIndex((s) => s.id === stage);

  return (
    <nav aria-label="流程进度" className="mb-10 flex gap-2">
      {STEPS.map((step, i) => {
        const active = i === current;
        const done = i < current;
        return (
          <div key={step.id} className="flex-1">
            <div
              className={`h-[3px] rounded-[2px] ${
                active ? "bg-ink-900" : done ? "bg-ink-700" : "bg-track"
              }`}
            />
            <span
              className={`mt-2 block text-[13px] tracking-wide ${
                active ? "font-medium text-ink-900" : "text-ink-800/70"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </nav>
  );
}
