"use client";

import { useRef, useState } from "react";

const SAMPLE = `项目：基于随机森林的校园快递需求预测系统（课程大作业）
研究问题：预测各站点未来一周的快递需求量，指导排班。
方法：用过去 90 天的历史订单数据，构造工作日/节假日/天气等特征，训练随机森林回归模型。
关键数字：测试集上平均绝对百分比误差 MAPE 降到 12%，比移动平均基线低 8 个百分点。
结论：模型能更准地预测需求，可以用于排班优化。
个人贡献：数据清洗和特征工程主要是我做，模型训练和调参是两个人一起调的。`;

const MAJORS = ["机械", "自动化", "材料", "电子", "计算机", "工业工程", "其他"];

const FORM_FIELDS = [
  { key: "question", label: "研究问题" },
  { key: "method", label: "方法" },
  { key: "number", label: "关键数字" },
  { key: "conclusion", label: "结论" },
  { key: "contribution", label: "个人贡献" },
];

type Mode = "text" | "form" | "image";

const MODES: { id: Mode; label: string }[] = [
  { id: "text", label: "文字粘贴" },
  { id: "form", label: "五栏表单" },
  { id: "image", label: "贴图" },
];

interface Props {
  loading: boolean;
  error: string;
  onSubmit: (payload: { material: string; image?: string; major: string }) => void;
}

const FIELD =
  "w-full rounded-[8px] border border-line-strong bg-white px-3.5 py-2.5 text-[15px] text-ink-900 placeholder:text-ink-700/85 focus-ring";

export default function InputStep({ loading, error, onSubmit }: Props) {
  const [mode, setMode] = useState<Mode>("text");
  const [major, setMajor] = useState("机械");
  const [text, setText] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});
  const [image, setImage] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleSubmit() {
    let material = "";
    let img = "";
    if (mode === "text") {
      material = text;
    } else if (mode === "form") {
      material = FORM_FIELDS.map(
        (f) => `${f.label}：${form[f.key]?.trim() || "（未填）"}`,
      ).join("\n");
    } else {
      material = imageCaption;
      img = image;
    }
    onSubmit({ material: material.trim(), image: img, major });
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  }

  const canSubmit =
    mode === "text"
      ? text.trim().length > 0
      : mode === "form"
        ? Object.values(form).some((v) => v?.trim())
        : image.length > 0;

  return (
    <div className="animate-rise">
      <header className="mb-8">
        <h1 className="font-serif-cn text-[1.9rem] leading-tight tracking-[0.01em] text-ink-900 sm:text-[2.15rem]">
          把材料贴进来，我替老师问你
        </h1>
        <p className="mt-3 max-w-[34rem] text-[15px] text-ink-700">
          它会挑出最可能被攻击的地方，一条条追问，最后告诉你答辩前该补哪几处。
        </p>
      </header>

      <section className="card-paper p-5 sm:p-7">
        <div className="mb-5">
          <label htmlFor="major" className="mb-1.5 block text-[13px] text-ink-800">
            专业方向
          </label>
          <select
            id="major"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
            className={FIELD}          >
            {MAJORS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-5 flex gap-6 border-b border-ash-400" role="tablist">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(m.id)}
                className={`focus-ring -mb-px border-b-2 pb-2 text-[14px] transition-colors ${
                  active
                    ? "border-ink-900 text-ink-900"
                    : "border-transparent text-ink-700 hover:text-ink-800"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {mode === "text" && (
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="material" className="text-[13px] text-ink-800">
                项目材料
                <span className="ml-2 font-normal text-ink-700">300–3000 字</span>
              </label>
              <button
                type="button"
                onClick={() => setText(SAMPLE)}
                className="focus-ring text-[13px] text-ink-700 underline decoration-ash-600 underline-offset-4 hover:text-ink-800"
              >
                看示例
              </button>
            </div>
            <textarea
              id="material"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={11}
              placeholder="研究问题、方法、关键数字、结论、个人贡献……"
              className={FIELD}
            />
          </div>
        )}

        {mode === "form" && (
          <div className="space-y-4">
            {FORM_FIELDS.map((f) => (
              <div key={f.key}>
                <label
                  htmlFor={`field-${f.key}`}
                  className="mb-1.5 block text-[13px] text-ink-800"
                >
                  {f.label}
                </label>
                <textarea
                  id={`field-${f.key}`}
                  value={form[f.key] || ""}
                  onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                  rows={2}
                  className={FIELD}
                />
              </div>
            ))}
          </div>
        )}

        {mode === "image" && (
          <div className="space-y-3">
            <label htmlFor="shot" className="block text-[13px] text-ink-800">
              截图或照片
            </label>
            <input
              id="shot"
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="focus-ring block w-full text-[13px] text-ink-700 file:mr-3 file:rounded-[8px] file:border file:border-line-strong file:bg-surface file:px-3 file:py-1.5 file:text-[13px] file:text-ink-800"
            />
            {image && (
              <img
                src={image}
                alt="已选择的截图预览"
                className="max-h-64 rounded-[8px] border border-ash-400"
              />
            )}
            <textarea
              id="caption"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              rows={3}
              placeholder="（可选）补一句这张图是什么，比如「仿真结果对比图」"
              className={FIELD}
            />
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 border-l-2 border-accent bg-accent/[0.06] px-3 py-2 text-[13px] text-ink-900"
          >
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || !canSubmit}
          className="focus-ring mt-6 w-full rounded-[8px] bg-accent px-4 py-3 text-[15px] text-paper-100 transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:border disabled:border-line-strong disabled:bg-disabled disabled:text-ash-600"
        >
          {loading ? "正在挑可攻击的点…" : "开始切块"}
        </button>
        {mode === "text" && (
          <p className="mt-2 text-[12px] text-ash-600">至少输入 100 字</p>
        )}
      </section>
    </div>
  );
}
