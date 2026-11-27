"use client";

import { useRef, useState } from "react";

const SAMPLE = `项目：基于随机森林的校园快递需求预测系统（课程大作业）
研究问题：预测各站点未来一周的快递需求量，指导排班。
方法：用过去 90 天的历史订单数据，构造工作日/节假日/天气等特征，训练随机森林回归模型。
关键数字：测试集上平均绝对百分比误差 MAPE 降到 12%，比移动平均基线低 8 个百分点。
结论：模型能更准地预测需求，可以用于排班优化。
个人贡献：数据清洗和特征工程主要是我做，模型训练和调参是两个人一起调的。`;

const MAJORS = ["机械", "自动化", "材料", "电子", "计算机", "工业工程", "其他"];

const MAX_IMAGES = 9;

const FIELD =
  "w-full rounded-[8px] border border-line-strong bg-white px-3.5 py-2.5 text-[15px] text-ink-900 placeholder:text-ink-700/85 focus-ring";

interface Props {
  loading: boolean;
  error: string;
  onSubmit: (payload: { material: string; images: string[]; major: string }) => void;
  rail: React.ReactNode;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function InputStep({ loading, error, onSubmit, rail }: Props) {
  const [major, setMajor] = useState("");
  const [customMajor, setCustomMajor] = useState("");
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [zoom, setZoom] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [showSample, setShowSample] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;
    const free = MAX_IMAGES - images.length;
    const accepted = files.slice(0, Math.max(free, 0));
    const overflow = files.length - accepted.length;
    if (accepted.length > 0) {
      Promise.all(accepted.map(fileToDataUrl)).then((urls) => {
        setImages((prev) => [...prev, ...urls]);
      });
    }
    setNotice(overflow > 0 ? `最多 ${MAX_IMAGES} 张，已忽略 ${overflow} 张` : "");
  }

  function removeImage(i: number) {
    setImages((prev) => prev.filter((_, idx) => idx !== i));
  }

  function moveImage(from: number, to: number) {
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function handlePaste(e: React.ClipboardEvent) {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      e.preventDefault();
      handleFiles(files);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }

  function handleSubmit() {
    const finalMajor = major === "其他" ? customMajor.trim() : major;
    onSubmit({ material: text.trim(), images, major: finalMajor });
  }

  const majorReady = major !== "" && (major !== "其他" || customMajor.trim() !== "");
  const canSubmit = (text.trim().length > 0 || images.length > 0) && majorReady;

  return (
    <div className="animate-rise">
      <header className="mb-8">
        <h1 className="font-serif-cn text-[1.9rem] leading-tight tracking-[0.01em] text-ink-900 sm:text-[2.15rem]">
          答辩预演 · 针对你的材料精确追问
        </h1>
        <p className="mt-3 max-w-[34rem] text-[17px] text-ink-700">
          把答不上来，留在预演里。
        </p>
      </header>

      {rail}

      <section
        className="card-paper p-5 sm:p-7"
        onPaste={handlePaste}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <div className="mb-5">
          <label htmlFor="major" className="mb-1.5 block text-[15px] font-medium text-ink-800">
            材料所属领域
          </label>
          <p className="text-[12px] text-[#8C867C]">按材料内容选即可，不必与你的专业一致</p>
          <select
            id="major"
            value={major}
            onChange={(e) => {
              setMajor(e.target.value);
              if (e.target.value !== "其他") setCustomMajor("");
            }}
            className={`${FIELD} mt-1.5`}
          >
            <option value="" disabled>
              请选择
            </option>
            {MAJORS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          {major === "其他" && (
            <input
              type="text"
              value={customMajor}
              onChange={(e) => setCustomMajor(e.target.value)}
              placeholder="请输入材料所属领域"
              className={`${FIELD} mt-1.5`}
            />
          )}
        </div>

        <div className="mb-5">
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="material" className="text-[15px] font-medium text-ink-800">
              项目材料
              <span className="ml-2 font-normal text-ink-700">粘贴文字</span>
            </label>
            <button
              type="button"
              onClick={() => setShowSample((v) => !v)}
              className="focus-ring text-[13px] text-ink-700 underline decoration-ash-600 underline-offset-4 hover:text-ink-800"
            >
              {showSample ? "收起示例" : "看示例"}
            </button>
          </div>
          {showSample && (
            <div className="mb-3 rounded-[8px] border border-ash-400 bg-surface p-4">
              <span className="mb-2 block text-[13px] font-medium text-ink-900">示例材料（只读）</span>
              <pre className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink-700">{SAMPLE}</pre>
            </div>
          )}
          <textarea
            id="material"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            maxLength={2000}
            placeholder="研究问题、方法、关键数字、结论、个人贡献……（最多 2000 字）"
            className={FIELD}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label className="text-[15px] font-medium text-ink-800">
              截图 / 照片
              <span className="ml-2 font-normal text-ink-700">可选，最多 {MAX_IMAGES} 张</span>
            </label>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="focus-ring text-[13px] text-ink-700 underline decoration-ash-600 underline-offset-4 hover:text-ink-800"
            >
              选择图片
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              handleFiles(e.target.files || []);
              e.target.value = "";
            }}
            className="hidden"
          />

          {images.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-line-strong px-4 py-8 text-center text-[15px] text-ink-700">
              图纸 / 数据表 / PPT 截图 / 公式推导等，或 Ctrl+V 粘贴
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {images.map((src, i) => (
                <li
                  key={i}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== i) moveImage(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`group relative aspect-square overflow-hidden rounded-[8px] border border-ash-400 bg-surface ${
                    dragIndex === i ? "opacity-50" : ""
                  }`}
                >
                  <img
                    src={src}
                    alt={`第 ${i + 1} 张截图`}
                    onClick={() => setZoom(src)}
                    draggable={false}
                    className="h-full w-full cursor-zoom-in object-cover"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-ink-900/70 px-1.5 py-0.5 text-[11px] text-paper-100">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    aria-label={`删除第 ${i + 1} 张`}
                    className="focus-ring absolute right-1.5 top-1.5 hidden h-6 w-6 items-center justify-center rounded-full bg-ink-900/70 text-[14px] leading-none text-paper-100 group-hover:flex"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {notice && (
          <p className="mt-4 text-[13px] text-ink-700">{notice}</p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-5 border-l-2 border-danger bg-danger-soft px-3 py-2 text-[13px] text-ink-900"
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
      </section>

      {zoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/80 p-6"
          onClick={() => setZoom(null)}
        >
          <img
            src={zoom}
            alt="放大查看"
            className="max-h-full max-w-full rounded-[8px] object-contain"
          />
        </div>
      )}
    </div>
  );
}
