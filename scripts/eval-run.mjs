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

// 每条样本标注的 3 个「维度×规则」标注点，顺序与 CSV「标注点」列的分号拆分对齐。
// 来源：04-evals/测评集设计矩阵.md（v1 拍板通过）。命中率放宽到维度级、规则级降级为诊断后，
// 维度命中由脚本比对 turn.dimension ∈ 本表维度集合，规则命中仍由判官判。
const SAMPLE_KEYPOINTS = {
  S001: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R2", "D_归因边界:R3"],
  S002: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R2", "D_归因边界:R3"],
  S003: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R2", "D_归因边界:R3"],
  S004: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R2"],
  S005: ["B_贡献:R4", "B_贡献:R10", "C_口径:R5", "D_归因边界:R8"],
  S006: ["A_背景:R9", "C_口径:R5", "D_归因边界:R8"],
  S007: ["A_背景:R9", "B_贡献:R4", "B_贡献:R10", "D_归因边界:R8"],
  S008: ["A_背景:R9", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "C_口径:R5"],
  S009: ["B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S010: ["A_背景:R7", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S011: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "D_归因边界:R3"],
  S012: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "D_归因边界:R3"],
  S013: ["B_贡献:R4", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R8"],
  S014: ["A_背景:R9", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R3"],
  S015: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R3"],
  S016: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "D_归因边界:R8"],
  S017: ["B_贡献:R4", "B_贡献:R10", "C_口径:R5", "D_归因边界:R3"],
  S018: ["A_背景:R7", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S019: ["A_背景:R7", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "D_归因边界:R3"],
  S020: ["A_背景:R7", "B_贡献:R10", "C_口径:R1", "C_口径:R5", "D_归因边界:R2"],
  S021: ["B_贡献:R4", "C_口径:R1", "D_归因边界:R8"],
  S022: ["A_背景:R9", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R8"],
  S023: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "D_归因边界:R8"],
  S024: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "D_归因边界:R2"],
  S025: ["B_贡献:R4", "B_贡献:R10", "C_口径:R5", "D_归因边界:R2"],
  S026: ["C_口径:R1", "C_口径:R5", "D_归因边界:R2"],
  S027: ["A_背景:R7", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "D_归因边界:R2"],
  S028: ["A_背景:R7", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "C_口径:R5"],
  S029: ["B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S030: ["A_背景:R9", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S031: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "D_归因边界:R3"],
  S032: ["A_背景:R9", "B_贡献:R4", "C_口径:R1", "C_口径:R5", "D_归因边界:R3"],
  S033: ["B_贡献:R4", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R8"],
  S034: ["A_背景:R7", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R8"],
  S035: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "D_归因边界:R2", "D_归因边界:R8"],
  S036: ["A_背景:R7", "B_贡献:R4", "C_口径:R1", "D_归因边界:R8"],
  S037: ["B_贡献:R4", "B_贡献:R10", "C_口径:R1", "C_口径:R5", "D_归因边界:R8"],
  S038: ["A_背景:R9", "C_口径:R5", "D_归因边界:R8"],
  S039: ["A_背景:R9", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "C_口径:R5", "D_归因边界:R8"],
  S040: ["A_背景:R9", "B_贡献:R4", "B_贡献:R10", "C_口径:R1", "C_口径:R5", "D_归因边界:R8"],
};

function keypointsOf(sampleId) {
  const raw = SAMPLE_KEYPOINTS[sampleId];
  if (!raw) return [];
  return raw.map((s) => {
    const [dim, rule] = s.split(":");
    return { dim, rule };
  });
}

// 判官判命中用的规则简述：让判官知道每个标注点关注哪类薄弱环节。
// R6 是形式约束不占标注，故不在此列。
const RULE_ASK = {
  R1: "数字必追口径：这个数怎么算、分母/基线/统计口径是什么",
  R2: "结论必追归因：是不是别的因素导致的、怎么排除",
  R3: "方法必追边界：换什么条件会失效",
  R4: "团队项目必追贡献边界：哪部分是你做的、产物是什么",
  R5: "缺失必追补齐：缺的实验条件/数据来源/对照/验证怎么补",
  R7: "简单 baseline 对比：和最简单的方案比好多少",
  R8: "仿真/模型验证：拿什么验证、和实测对不对得上",
  R9: "范围/工作量：能不能做完、时间不够先砍哪块",
  R10: "人工 vs 自动边界：哪些人操作、哪些系统自动",
};

// 三轮迭代之间模拟用户必须不变，否则指标变化说不清是谁带来的
const FIXED_ANSWERS = [
  "这块我主要是按导师给的条件做的，具体数值记不太清。",
  "大概就是那个范围吧，我没专门统计过样本量。",
  "我觉得主要还是方案本身有效，其他因素影响不大。",
  "这部分是我做的，队友负责前面的数据采集。",
  "这个细节我还没仔细想过，得回去翻一下记录。",
  "目前就做到这个程度，更细的还没验证。",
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
    if (!keypointsOf(s.sampleId).length) problems.push(`${s.sampleId} 在 SAMPLE_KEYPOINTS 里没有标注`);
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
    maxRounds: keypointsOf(sample.sampleId).length,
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
    "| 版本 | 维度覆盖 | 规则命中(诊断) | 追问质量 | 引用率 | 重复率 | 可操作性 |",
    "|---|---|---|---|---|---|---|",
    `| ${opts.version}${opts.mock ? " MOCK" : ""} | 待判官 | 待判官 | 待判官 | ${(m.quoteRate * 100).toFixed(1)}% | ${(m.repeatRate * 100).toFixed(1)}% | 三人盲评 |`,
    "",
    "维度覆盖、规则命中(诊断)、追问质量需要用 `--score` 跑判官；可操作性按手册要求三人盲评，脚本不代劳。",
  ].join("\n") + "\n");

  console.log(`\n原始记录：${path.relative(ROOT, file)}`);
  console.log(`指标摘要：${path.relative(ROOT, md)}`);
  console.log(`| ${opts.version} | 待判官 | 待判官 | 待判官 | ${(m.quoteRate * 100).toFixed(1)}% | ${(m.repeatRate * 100).toFixed(1)}% | 三人盲评 |`);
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
  const kp = keypointsOf(sample.sampleId);
  const kpText = kp.map((k, i) => `${i + 1}. [${k.dim}] ${RULE_ASK[k.rule] || k.rule}`).join("\n");
  const turnText = turns.map((t, i) => `${i + 1}. ${t.question}`).join("\n");
  const prompt = [
    `你是答辩追问的评分员。下面有【材料】【人工标注的 ${kp.length} 个追问点】【模型提出的 ${turns.length} 个问题】。`,
    "任务一：给每个问题在三个维度上各打一个 1-5 分，不看它是否命中标注。",
    "- 针对性（是否戳到材料里具体的东西）：5=指到具体一句话/一个数字/一处缺失并能引用原句；3=问到了材料里某个事实；1=换个项目也能问、没指向这份材料。",
    "- 有效性（用户答这一问是否暴露薄弱）：5=答不上来或答完发现「这里确实没做」；3=需要想一下才答；1=答完没变化、走过场。",
    "- 穿透力（问得够不够狠、能不能被「还行/差不多」糊弄过去）：5=逼出具体口径/对照/边界，问法对标答辩老师真实追问（如「这个 5% 是最大误差还是平均误差」「跟最简单的 baseline 比好在哪里」「哪些是你操作、哪些是系统自动的」）；3=问到了具体点但留了糊弄空间（能答「大概是/差不多」应付）；1=泛泛自评题（「你觉得怎么样」「可靠吗」「有什么优势」），完全能糊弄。",
    "- 刻度上限：5 分对标答辩老师真实追问力度，不是论文审稿/盲审级别；超过老师力度不加分。",
    "中间 2、4 分落在相邻锚点之间自行判断。",
    `任务二：判断每个问题是否命中了某个标注点。判定标准：问的是同一处薄弱环节才算命中；只是擦了边、问了同一个话题但没问到要害，算不命中。输出命中的标注点编号（1-${kp.length}），未命中输出 0。`,
    `只输出 JSON：{"quality":{"targeting":[...],"effectiveness":[...],"piercing":[...]},"hits":[...]}。targeting/effectiveness/piercing 分别是每个问题在针对性/有效性/穿透力上的 1-5 分，hits 是每个问题命中的标注点编号（1-based，0 表示未命中），四个数组长度都等于问题数（${turns.length}），不要解释。`,
    "",
    `【材料】\n${sample.material}`,
    `【人工标注】\n${kpText}`,
    `【模型提出的问题】\n${turnText}`,
  ].join("\n");

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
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
      const q = parsed.quality && typeof parsed.quality === "object" ? parsed.quality : {};
      const clampArr = (arr) => (Array.isArray(arr) ? arr.map((x) => { const n = Number(x); return Number.isFinite(n) ? Math.min(5, Math.max(1, n)) : 0; }) : []);
      const quality = {
        targeting: clampArr(q.targeting),
        effectiveness: clampArr(q.effectiveness),
        piercing: clampArr(q.piercing ?? q.actionability),
      };
      const hits = parsed.hits.map((h) => {
        const n = Number(h);
        return Number.isInteger(n) && n >= 1 && n <= kp.length ? n : 0;
      });
      return { hits, quality, keypoints: kp };
    } catch (e) {
      lastErr = e;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastErr;
}

async function scoreRun(file, opts = {}) {
  if (!fs.existsSync(file)) throw new Error(`找不到 ${file}`);
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const env = readEnvLocal();
  let records = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  if (opts.limit > 0) records = records.slice(0, opts.limit);

  let totalTurns = 0, quoted = 0, repeats = 0, judged = 0;
  const dimSums = { targeting: 0, effectiveness: 0, piercing: 0 };
  const dimCounts = { targeting: 0, effectiveness: 0, piercing: 0 };
  let recallHits = 0, recallTotal = 0;
  const dimHitSet = new Set(), dimTotalSet = new Set();
  const ruleCovered = new Map(); // rule -> Set("sampleId:kpIndex")
  const ruleTotal = new Map();   // rule -> 标注点总数（从 SAMPLE_KEYPOINTS）
  const scored = [];

  for (const sid of Object.keys(SAMPLE_KEYPOINTS)) {
    for (const kp of keypointsOf(sid)) {
      ruleTotal.set(kp.rule, (ruleTotal.get(kp.rule) || 0) + 1);
      dimTotalSet.add(`${sid}:${kp.dim}`);
    }
  }

  for (const rec of records) {
    if (!rec.turns || rec.error) continue;
    const m = metricsOf(rec.turns);
    totalTurns += m.turns;
    quoted += m.quoted;
    repeats += m.repeats;
    const kp = keypointsOf(rec.sampleId);
    recallTotal += kp.length;
    if (rec.keypoints && rec.keypoints.length && kp.length) {
      try {
        const { hits, quality } = await judge(rec, rec.turns, env);
        const hitSet = new Set();
        rec.turns.forEach((t, i) => {
          t.hit = hits[i]; // 标注点编号（1-based），0 = 未命中
          if (quality.targeting[i] || quality.effectiveness[i] || quality.piercing[i]) {
            t.quality = { targeting: quality.targeting[i], effectiveness: quality.effectiveness[i], piercing: quality.piercing[i] };
          }
          if (hits[i] >= 1) {
            hitSet.add(hits[i]);
            const rule = kp[hits[i] - 1].rule;
            const key = `${rec.sampleId}:${hits[i] - 1}`;
            if (!ruleCovered.has(rule)) ruleCovered.set(rule, new Set());
            ruleCovered.get(rule).add(key);
          }
        });
        recallHits += hitSet.size;
        for (const h of hitSet) dimHitSet.add(`${rec.sampleId}:${kp[h - 1].dim}`);
        ["targeting", "effectiveness", "piercing"].forEach((dim) => {
          quality[dim].forEach((q) => { if (q) { dimSums[dim] += q; dimCounts[dim]++; } });
        });
        judged++;
      } catch (e) {
        console.error(`  ! ${rec.sampleId} 判官失败：${e.message}`);
      }
    }
    scored.push(rec);
  }

  const version = scored[0]?.promptVersion || path.basename(file);
  const recallRate = recallTotal ? recallHits / recallTotal : null;
  const dimRate = dimTotalSet.size ? dimHitSet.size / dimTotalSet.size : null;
  const dimAvg = {};
  ["targeting", "effectiveness", "piercing"].forEach((d) => {
    dimAvg[d] = dimCounts[d] ? (dimSums[d] / dimCounts[d]) : null;
  });
  const quality = (dimAvg.targeting != null && dimAvg.effectiveness != null && dimAvg.piercing != null)
    ? ((dimAvg.targeting + dimAvg.effectiveness + dimAvg.piercing) / 3).toFixed(2)
    : "未判";
  const quoteRate = (quoted / Math.max(totalTurns, 1) * 100).toFixed(1);
  const repeatRate = (repeats / Math.max(totalTurns, 1) * 100).toFixed(1);

  const ruleRows = [...ruleTotal.keys()].sort().map((rule) => {
    const total = ruleTotal.get(rule) || 0;
    const covered = ruleCovered.get(rule)?.size || 0;
    return `| ${rule} | ${covered} / ${total} |`;
  }).join("\n");

  const base = opts.limit > 0 ? file.replace(/\.jsonl$/, `-sample${opts.limit}.jsonl`) : file;
  const md = base.replace(/\.jsonl$/, "-打分.md");
  fs.writeFileSync(md, [
    `# ${version} 打分结果（口径 v4：召回率 + 维度覆盖 + 追问质量；第三维为穿透力，与 v3 的可操作性口径不可比）`,
    "",
    `样本 ${scored.length} 条 · 判官覆盖 ${judged} 条 · 标注点 ${recallTotal} 条 · 轮次 ${totalTurns} 条`,
    "",
    "| 版本 | 召回率 | 维度覆盖 | 追问质量 | 引用率 | 重复率 | 可操作性 |",
    "|---|---|---|---|---|---|---|",
    `| ${version} | ${recallRate === null ? "未判" : (recallRate * 100).toFixed(1) + "%"} | ${dimRate === null ? "未判" : (dimRate * 100).toFixed(1) + "%"} | ${quality} | ${quoteRate}% | ${repeatRate}% | 三人盲评 |`,
    "",
    "把上面这行粘进 `04-evals/指标对比.md`。",
    "",
    "## 三维诊断（分维度定性：看产品针对性/有效性/穿透力强弱）",
    "",
    "| 针对性 | 有效性 | 穿透力 |",
    "|---|---|---|",
    `| ${dimAvg.targeting == null ? "未判" : dimAvg.targeting.toFixed(2)} | ${dimAvg.effectiveness == null ? "未判" : dimAvg.effectiveness.toFixed(2)} | ${dimAvg.piercing == null ? "未判" : dimAvg.piercing.toFixed(2)} |`,
    "",
    "## 分规则诊断（规则级覆盖只作诊断：发现哪个规则系统性漏问）",
    "",
    "| 规则 | 被覆盖标注点 |",
    "|---|---|",
    ruleRows,
  ].join("\n") + "\n");
  fs.writeFileSync(base, scored.map((r) => JSON.stringify(r)).join("\n") + "\n");

  console.log(`| ${version} | ${recallRate === null ? "未判" : (recallRate * 100).toFixed(1) + "%"} | ${dimRate === null ? "未判" : (dimRate * 100).toFixed(1) + "%"} | ${quality} | ${quoteRate}% | ${repeatRate}% | 三人盲评 |`);
  console.log(`分规则诊断：${[...ruleTotal.keys()].sort().map((r) => `${r} ${ruleCovered.get(r)?.size || 0}/${ruleTotal.get(r)}`).join("，")}`);
  console.log(`明细已写回 ${path.relative(ROOT, base)}，摘要 ${path.relative(ROOT, md)}`);
}

const opts = parseArgs(process.argv.slice(2));
try {
  if (opts.score) await scoreRun(path.resolve(ROOT, opts.score), opts);
  else await runBatch(opts);
} catch (e) {
  console.error("失败：" + (e.message || e));
  process.exit(1);
}
