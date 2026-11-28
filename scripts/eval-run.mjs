#!/usr/bin/env node
/**
 * 批量评测跑批器 —— 答辩预演项目 D13–D24
 *
 *   node scripts/eval-run.mjs --version v1 --limit 2          # 小样验证
 *   node scripts/eval-run.mjs --version v1                    # 全量 40 条
 *   node scripts/eval-run.mjs --score 04-evals/runs/v1-xxx.jsonl
 *   node scripts/eval-run.mjs --version v1 --mock             # 离线自检，不花钱
 *
 * 合同见 04-evals/评测接口约定.md：POST /api/eval-run
 * 零依赖，Node ≥ 18（用内置 fetch）。
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const RUNS_DIR = path.join(ROOT, "04-evals", "runs");
const DEFAULT_SAMPLES = path.join(ROOT, "04-evals", "测评集-40.csv");
const DIMENSIONS = new Set(["A_背景", "B_贡献", "C_口径", "D_归因边界"]);

// 三轮迭代之间模拟用户必须不变，否则指标变化说不清是谁带来的
const FIXED_ANSWERS = [
  "这块我主要是按导师给的条件做的，具体数值记不太清。",
  "大概就是那个范围吧，我没专门统计过样本量。",
  "我觉得主要还是方案本身有效，其他因素影响不大。",
  "这部分是我做的，队友负责前面的数据采集。",
];

function parseArgs(argv) {
  const out = { version: "v1", limit: 0, concurrency: 3, api: "http://localhost:3000/api/eval-run", mock: false, score: null, samples: DEFAULT_SAMPLES };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--version") out.version = argv[++i];
    else if (a === "--limit") out.limit = Number(argv[++i] || 0);
    else if (a === "--concurrency") out.concurrency = Math.max(1, Number(argv[++i] || 3));
    else if (a === "--api") out.api = argv[++i];
    else if (a === "--mock") out.mock = true;
    else if (a === "--score") out.score = argv[++i];
    else if (a === "--samples") out.samples = argv[++i];
    else if (a === "--help" || a === "-h") { printHelp(); process.exit(0); }
  }
  return out;
}

function printHelp() {
  console.log(`用法：
  node scripts/eval-run.mjs --version v1 [--limit N] [--concurrency 3] [--samples 路径]
  node scripts/eval-run.mjs --score 04-evals/runs/v1-20260101-120000.jsonl
  node scripts/eval-run.mjs --version v1 --mock       离线自检`);
}

function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); if (row.some((v) => v.trim() !== "")) rows.push(row); }
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));
}

function pick(obj, names, fallback = "") {
  for (const n of names) if (obj[n] !== undefined && obj[n] !== "") return obj[n];
  return fallback;
}

function loadSamples(file) {
  if (!fs.existsSync(file)) throw new Error(`找不到样本集：${path.relative(ROOT, file)}`);
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  return rows.map((r, i) => ({
    sampleId: pick(r, ["样本ID", "id", "样本编号"], `S${String(i + 1).padStart(3, "0")}`),
    major: pick(r, ["专业", "专业/岗位", "major"]),
    type: pick(r, ["材料类型", "材料类型(毕设/大创/竞赛/实习)", "type"]),
    material: pick(r, ["材料", "项目材料", "material"]),
    keypoints: pick(r, ["标注点", "标准答案", "keypoints"]).split(/[;；]/).map((s) => s.trim()).filter(Boolean),
    note: pick(r, ["备注"]),
  }));
}

function validateSamples(samples) {
  const problems = [];
  const ids = new Set();
  samples.forEach((s) => {
    if (!s.sampleId || ids.has(s.sampleId)) problems.push(`样本ID 缺失或重复：${s.sampleId}`);
    ids.add(s.sampleId);
    if (!s.material) problems.push(`${s.sampleId} 没有材料正文`);
    if (s.keypoints.length < 3) problems.push(`${s.sampleId} 标注点只有 ${s.keypoints.length} 条（要求 3 条）`);
    if (/示例|勿用于正式/.test(s.note)) problems.push(`${s.sampleId} 是示例数据，不能用于正式评测`);
  });
  return problems;
}

function mockResponse(sample, version) {
  const firstSentence = (sample.material.match(/[^。；\n]{8,40}/) || ["材料片段"])[0];
  const dims = ["A_背景", "B_贡献", "C_口径", "D_归因边界"];
  return {
    sessionId: `mock-${sample.sampleId}`,
    promptVersion: version,
    blocks: [{ id: 1, title: "MOCK 块", risk: "高", why: "离线自检用" }],
    turns: dims.map((d, i) => ({
      round: i + 1,
      dimension: d,
      question: `MOCK：关于「${firstSentence}」，你能说明一下判断依据吗？`,
      quote: i % 2 === 0 ? firstSentence : "",
      missing: [],
      answered: FIXED_ANSWERS[i],
    })),
    report: { scores: { A_背景: 3, B_贡献: 3, C_口径: 3, D_归因边界: 3 }, holes: [], nextRound: [] },
  };
}

async function callEval(api, sample, version) {
  const body = {
    sampleId: sample.sampleId,
    major: sample.major,
    type: sample.type,
    material: sample.material,
    promptVersion: version,
    maxRounds: 4,
    answers: FIXED_ANSWERS,
  };
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 180_000);
      const res = await fetch(api, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
      }
      const json = await res.json();
      if (!Array.isArray(json.turns) || json.turns.length === 0) throw new Error("响应里没有 turns");
      const bad = json.turns.find((t) => !DIMENSIONS.has(t.dimension));
      if (bad) throw new Error(`dimension 取值非法：${bad.dimension}`);
      return json;
    } catch (e) {
      lastErr = e;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastErr;
}

function metricsOf(turns) {
  const n = turns.length || 1;
  const quoted = turns.filter((t) => typeof t.quote === "string" && t.quote.trim().length >= 2).length;
  const seen = new Map();
  let repeats = 0;
  turns.forEach((t) => {
    const c = seen.get(t.dimension) ?? 0;
    if (c >= 1) repeats++;
    seen.set(t.dimension, c + 1);
  });
  return { turns: turns.length, quoted, repeats, quoteRate: quoted / n, repeatRate: repeats / n };
}

// 按样本分别统计再汇总：跨样本的同名维度不算重复，
// 否则 3 条样本各问一遍 A 会被误算成「重复提问」。
function aggregate(records) {
  let turns = 0, quoted = 0, repeats = 0;
  for (const r of records) {
    const m = metricsOf(r.turns || []);
    turns += m.turns; quoted += m.quoted; repeats += m.repeats;
  }
  const n = Math.max(turns, 1);
  return { turns, quoteRate: quoted / n, repeatRate: repeats / n };
}

function stamp() {
  const d = new Date();
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function toCsv(records) {
  const head = ["样本ID", "专业", "prompt版本", "轮次", "维度", "问题", "引用原文", "命中"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [head.join(",")];
  records.forEach((r) => {
    (r.turns || []).forEach((t, i) => {
      lines.push([r.sampleId, r.major, r.promptVersion, t.round ?? i + 1, t.dimension, t.question, t.quote, t.hit === undefined ? "" : t.hit].map(esc).join(","));
    });
  });
  return lines.join("\n");
}

async function runBatch(opts) {
  const samples = loadSamples(opts.samples);
  const problems = validateSamples(samples);
  const blocking = problems.filter((p) => !/示例数据/.test(p));
  if (blocking.length) {
    console.error("样本集有问题，先修再跑：");
    blocking.slice(0, 20).forEach((p) => console.error("  - " + p));
    if (!opts.mock) process.exit(1);
  }
  if (problems.length && opts.mock) {
    console.log(`（自检模式：${problems.length} 条样本告警已忽略）`);
  }

  const list = opts.limit > 0 ? samples.slice(0, opts.limit) : samples;
  if (!list.length) throw new Error("样本集是空的");

  fs.mkdirSync(RUNS_DIR, { recursive: true });
  const file = path.join(RUNS_DIR, `${opts.version}-${opts.mock ? "MOCK-" : ""}${stamp()}.jsonl`);
  const out = fs.createWriteStream(file, { flags: "a" });

  console.log(`版本 ${opts.version}${opts.mock ? "（MOCK）" : ""} · ${list.length} 条 · 并发 ${opts.concurrency}`);

  let done = 0, failed = 0;
  const records = [];
  const queue = [...list];

  async function worker() {
    while (queue.length) {
      const s = queue.shift();
      try {
        const json = opts.mock ? mockResponse(s, opts.version) : await callEval(opts.api, s, opts.version);
        const rec = { sampleId: s.sampleId, major: s.major, type: s.type, promptVersion: json.promptVersion || opts.version, turns: json.turns, blocks: json.blocks, report: json.report, keypoints: s.keypoints };
        records.push(rec);
        out.write(JSON.stringify(rec) + "\n");
        done++;
      } catch (e) {
        failed++;
        const rec = { sampleId: s.sampleId, error: String(e.message || e) };
        out.write(JSON.stringify(rec) + "\n");
        console.error(`  ✗ ${s.sampleId}: ${String(e.message || e).slice(0, 160)}`);
      }
      process.stdout.write(`\r  进度 ${done + failed}/${list.length}（失败 ${failed}）`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(opts.concurrency, list.length) }, worker));
  out.end();
  process.stdout.write("\n");

  const allTurns = records.flatMap((r) => r.turns || []);
  const m = aggregate(records);
  const md = path.join(RUNS_DIR, path.basename(file, ".jsonl") + "-指标.md");
  fs.writeFileSync(md, [
    `# ${opts.version} 指标${opts.mock ? "（MOCK，仅验证管道）" : ""}`,
    "",
    `样本 ${records.length} 条 · 轮次 ${m.turns} 条 · 失败 ${failed} 条`,
    "",
    "| 版本 | 命中率 | 追问质量 | 引用率 | 重复率 | 可操作性 |",
    "|---|---|---|---|---|---|",
    `| ${opts.version}${opts.mock ? " MOCK" : ""} | 待判官 | 待判官 | ${(m.quoteRate * 100).toFixed(1)}% | ${(m.repeatRate * 100).toFixed(1)}% | 三人盲评 |`,
    "",
    "命中率与追问质量需要用 `--score` 跑判官；可操作性按手册要求三人盲评，脚本不代劳。",
  ].join("\n") + "\n");

  console.log(`\n原始记录：${path.relative(ROOT, file)}`);
  console.log(`指标摘要：${path.relative(ROOT, md)}`);
  console.log(`| ${opts.version} | 待判官 | 待判官 | ${(m.quoteRate * 100).toFixed(1)}% | ${(m.repeatRate * 100).toFixed(1)}% | 三人盲评 |`);
  if (failed) console.log(`\n注意：${failed} 条失败，先看错误信息，不要直接拿这批数字当基线。`);
}

function readEnvLocal() {
  const p = path.join(ROOT, "app", ".env.local");
  if (!fs.existsSync(p)) return {};
  return Object.fromEntries(
    fs.readFileSync(p, "utf8").split(/\r?\n/)
      .filter((l) => l && !l.trim().startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      })
  );
}

async function judge(sample, turns, env) {
  const key = env.MODEL_API_KEY;
  if (!key) throw new Error("app/.env.local 里没有 MODEL_API_KEY，无法跑判官");
  const base = (env.MODEL_BASE_URL || "https://api.deepseek.com/v1").replace(/\/$/, "");
  const model = env.JUDGE_MODEL_NAME || env.MODEL_NAME || "deepseek-chat";
  const prompt = [
    "你是答辩追问的评分员。下面有【材料】【人工标注的三个关键追问点】【模型提出的四个问题】。",
    "任务一：逐条判断每个问题是否命中了任一标注点。判定标准：问的是同一处薄弱环节才算命中；只是擦了边、问了同一个话题但没问到要害，算不命中。",
    "任务二：给每个问题独立打一个质量分（1-5）。标准：能否戳到材料里真实的薄弱处、是否具体可答、是否锚定原文，不看它是否命中标注。5=很戳人，3=还行，1=泛泛/复述/答非所问。",
    '只输出 JSON：{"hits":[true,false,false,true],"quality":[5,4,3,4]}，两个数组长度都等于问题数，不要解释。',
    "",
    `【材料】\n${sample.material}`,
    `【人工标注】\n${sample.keypoints.map((k, i) => `${i + 1}. ${k}`).join("\n")}`,
    `【模型提出的问题】\n${turns.map((t, i) => `${i + 1}. ${t.question}`).join("\n")}`,
  ].join("\n");

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0, response_format: { type: "json_object" } }),
  });
  if (!res.ok) throw new Error(`判官调用失败 HTTP ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  if (!Array.isArray(parsed.hits)) throw new Error("判官没有返回 hits 数组");
  const quality = Array.isArray(parsed.quality)
    ? parsed.quality.map((q) => { const n = Number(q); return Number.isFinite(n) ? Math.min(5, Math.max(1, n)) : 0; })
    : [];
  return { hits: parsed.hits.map(Boolean), quality };
}

async function scoreRun(file) {
  if (!fs.existsSync(file)) throw new Error(`找不到 ${file}`);
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const env = readEnvLocal();
  const records = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

  let totalTurns = 0, totalHits = 0, quoted = 0, repeats = 0, judged = 0, totalQuality = 0, qualityTurns = 0;
  const scored = [];

  for (const rec of records) {
    if (!rec.turns || rec.error) continue;
    const m = metricsOf(rec.turns);
    totalTurns += m.turns;
    const seen = new Map();
    rec.turns.forEach((t) => {
      const c = seen.get(t.dimension) ?? 0;
      if (c >= 1) repeats++;
      seen.set(t.dimension, c + 1);
      if (typeof t.quote === "string" && t.quote.trim().length >= 2) quoted++;
    });
    if (rec.keypoints && rec.keypoints.length) {
      try {
        const { hits, quality } = await judge(rec, rec.turns, env);
        rec.turns.forEach((t, i) => { t.hit = !!hits[i]; if (quality[i]) t.quality = quality[i]; });
        totalHits += hits.filter(Boolean).length;
        quality.forEach((q) => { if (q) { totalQuality += q; qualityTurns++; } });
        judged++;
      } catch (e) {
        console.error(`  ! ${rec.sampleId} 判官失败：${e.message}`);
      }
    }
    scored.push(rec);
  }

  const version = scored[0]?.promptVersion || path.basename(file);
  const hitRate = judged ? totalHits / totalTurns : null;
  const quality = qualityTurns ? (totalQuality / qualityTurns).toFixed(2) : "未判";
  const md = file.replace(/\.jsonl$/, "-打分.md");
  fs.writeFileSync(md, [
    `# ${version} 打分结果`,
    "",
    `样本 ${scored.length} 条 · 判官覆盖 ${judged} 条 · 轮次 ${totalTurns} 条`,
    "",
    "| 版本 | 命中率 | 追问质量 | 引用率 | 重复率 | 可操作性 |",
    "|---|---|---|---|---|---|",
    `| ${version} | ${hitRate === null ? "未判" : (hitRate * 100).toFixed(1) + "%"} | ${quality} | ${(quoted / Math.max(totalTurns, 1) * 100).toFixed(1)}% | ${(repeats / Math.max(totalTurns, 1) * 100).toFixed(1)}% | 三人盲评 |`,
    "",
    "把上面这行粘进 `04-evals/指标对比.md`。",
  ].join("\n") + "\n");
  fs.writeFileSync(file, scored.map((r) => JSON.stringify(r)).join("\n") + "\n");

  console.log(`| ${version} | ${hitRate === null ? "未判" : (hitRate * 100).toFixed(1) + "%"} | ${quality} | ${(quoted / Math.max(totalTurns, 1) * 100).toFixed(1)}% | ${(repeats / Math.max(totalTurns, 1) * 100).toFixed(1)}% | 三人盲评 |`);
  console.log(`明细已写回 ${path.relative(ROOT, file)}，摘要 ${path.relative(ROOT, md)}`);
}

const opts = parseArgs(process.argv.slice(2));
try {
  if (opts.score) await scoreRun(path.resolve(ROOT, opts.score));
  else await runBatch(opts);
} catch (e) {
  console.error("失败：" + (e.message || e));
  process.exit(1);
}
