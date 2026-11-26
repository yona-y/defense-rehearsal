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

interface Props {
  loading: boolean;
  error: string;
  onSubmit: (payload: { material: string; image?: string; major: string }) => void;
}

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
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">把你的项目材料贴进来</h1>
        <p className="mt-1 text-sm text-gray-500">
          AI 会找出老师最可能攻击的点，然后一条一条追问你。
        </p>
      </header>

      <div>
        <label className="mb-1 block text-sm font-medium">专业方向</label>
        <select
          value={major}
          onChange={(e) => setMajor(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
        >
          {MAJORS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2">
        {(["text", "form", "image"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              mode === m
                ? "bg-blue-600 text-white"
                : "border border-gray-300 bg-white text-gray-700"
            }`}
          >
            {m === "text" ? "文字粘贴" : m === "form" ? "五栏表单" : "贴图"}
          </button>
        ))}
      </div>

      {mode === "text" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">项目材料（300–3000 字）</label>
            <button
              type="button"
              onClick={() => setText(SAMPLE)}
              className="text-sm text-blue-600 hover:underline"
            >
              看示例
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="粘贴你的项目材料：研究问题、方法、关键数字、结论、个人贡献…"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      {mode === "form" && (
        <div className="space-y-3">
          {FORM_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-sm font-medium">{f.label}</label>
              <textarea
                value={form[f.key] || ""}
                onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                rows={2}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      )}

      {mode === "image" && (
        <div className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="block text-sm"
          />
          {image && (
            <img src={image} alt="预览" className="max-h-64 rounded-lg border border-gray-200" />
          )}
          <textarea
            value={imageCaption}
            onChange={(e) => setImageCaption(e.target.value)}
            rows={3}
            placeholder="（可选）给这张图补一句说明，比如「这是我们的仿真结果对比图」"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={loading || !canSubmit}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white disabled:opacity-50"
      >
        {loading ? "切块中…" : "开始切块"}
      </button>
    </div>
  );
}
