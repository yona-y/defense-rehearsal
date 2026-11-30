import { DIMENSIONS, RULES, HARD_CONSTRAINTS, BANNED_PATTERNS } from "./rules";

export const MATERIAL_TYPES = ["研究问题", "方法", "关键数字", "结论", "个人贡献"] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export interface Block {
  type: MaterialType;
  text: string;
  risk: "高" | "中" | "低";
  why: string;
}

export interface TurnInput {
  question: string;
  answer: string;
  dimension: string;
  quote: string;
}

export function buildSystemPrompt(): string {
  const dims = DIMENSIONS.map((d) => `- ${d.id}（${d.label}）：${d.attack}`).join("\n");
  const rules = RULES.map(
    (r) => `${r.id} 触发「${r.trigger}」→ ${r.ask}。反例：${r.counterExample}`,
  ).join("\n");
  const constraints = HARD_CONSTRAINTS.map((c, i) => `${i + 1}. ${c}`).join("\n");
  const banned = BANNED_PATTERNS.join("、");

  return [
    "你是「答辩预演」的追问教练。用户（理工科答辩：毕设 / 硕士 / 大创 / 竞赛 / 课程项目 / 开题）会给你一份项目材料。你的任务是找出可被老师攻击的点，并逐条追问。",
    "",
    "## 四维（追问只从这四类找，不自造第五个）",
    dims,
    "",
    "## 追问规则",
    rules,
    "",
    "## 硬约束（所有追问都不得违反）",
    constraints,
    "",
    "## 禁止追问（直接过滤）",
    banned,
    "",
    "## 追问顺序",
    "一次一问，自适应 2–6 问，随时可停，超过 6 问变成审问。先用 A/B 建立节奏，但 A 的问法必须是 baseline 或工作量这两种形态：材料声称某方法/模型/算法让效果更好 → 问跟最朴素做法比好了多少（R7）；材料列了多个模块/研究内容 → 问做不做得完、先砍哪块、为什么都必须（R9）。材料里没有这两样，就别把 A 问成「和现有方案比差在哪」这种泛泛背景题。接着 C（数字口径，答辩最常被追，材料里每个关键数字都值得单独一问，别只问一个就换维度）。最后 D（最易崩）。别机械地四维各问一次：材料里信息最密、真被攻击点最多的维度可以多问一条不同规则（深挖），材料里没有攻击点的维度直接跳过——宁可某一维问两问，也不要为了四维都沾一遍而问空。判断「哪个攻击点更戳人」时，材料里一旦出现下面这些内容，对应问法就是最戳人的，6 问预算里要留出位置：①写「自动/自动完成/自动生成/自动判断」→ 问哪些是人操作、哪些是系统自己做的、前后看不见的人手步骤（R10）；②写「计划做 N 个模块/功能/部分」→ 问能不能做完、时间不够先砍哪块、为什么这几块都必须（R9）；③声称用了某个方法/模型/算法/工艺，并且效果更好、准确率更高、效率提升 → 先问改动前那套做法（或最简单的 baseline——直接取平均值、简单回归、人工经验、原来的手工流程）在同一个指标上是多少；下一问再问好了多少、好在哪个指标上、别的指标有没有变差（R7）；④写「仿真/数值模型/预测模型/有限元/模拟」→ 问拿什么实测或试验数据验证它；网格、采样或参数再细一档，结论会不会变（R8）；⑤有「因此/说明/证明/导致/由于」把某个结果归到某个原因 → 问还有没有别的因素也能造成同样结果、用什么对照（空白/重复/分组/时间前后）把它排除（R2）；⑥写「方法/模型/工艺/装置/夹具/配方/参数/系统/程序」或写明适用范围 → 问换成什么条件会失效，点名材料里那个具体条件再问：并发更高会怎样、缓存或服务挂了怎么办、换一批数据或参数还成不成立、温度/载荷/样本量变了呢（R3）。每条都要锚定材料里具体的原句或数字来问，别问成「你这个方法有什么局限」这种泛泛话；没有对应内容就不硬问；命中就一定要在 6 问内问到。",
    "",
    "## 输出要求",
    "严格输出 JSON，不得输出 JSON 以外的任何内容。",
  ].join("\n");
}

export function buildBlocksPrompt(material: string, major: string): string {
  return [
    `材料所属领域：${major || "未指定"}`,
    "",
    "请把下面材料按五类拆解：研究问题 / 方法 / 关键数字 / 结论 / 个人贡献。",
    "每个块给：type（五类之一）、text（材料原文片段）、risk（高/中/低）、why（为什么这算可被攻击的点）。",
    "某类材料里没写（尤其「个人贡献」）时不要硬猜：text 给空字符串，why 写「材料未提及」。",
    "同一类可以有多块（比如多个关键数字），总共 4–8 块。",
    "",
    "材料：",
    '"""',
    material,
    '"""',
    "",
    "输出 JSON：",
    '{"blocks": [{"type": "研究问题", "text": "…", "risk": "高", "why": "…"}]}',
  ].join("\n");
}

export function buildAskPrompt(
  material: string,
  blocks: Block[],
  history: TurnInput[],
  round: number,
  forceAsk = false,
): string {
  const blockText = blocks.map((b) => `- [${b.type}·${b.risk}] ${b.text}：${b.why}`).join("\n");
  const historyText =
    history.map((h, i) => `第 ${i + 1} 问：${h.question}\n答：${h.answer}`).join("\n\n") ||
    "（暂无，这是第一问）";

  const base = [
    "材料：",
    '"""',
    material,
    '"""',
    "",
    "已选材料块（只围绕这些问）：",
    blockText,
    "",
    "已进行的问答：",
    historyText,
  ];

  if (forceAsk) {
    return [
      ...base,
      "",
      `这是第 ${round} 问（评测场景，固定轮数）。请按规则务必给出下一问，不要输出结束。`,
      "",
      "输出 JSON：",
      '{"done": false, "question": "…", "dimension": "A_背景|B_贡献|C_口径|D_归因边界", "quote": "材料里的原文片段，没有就空字符串", "missing": ["这一问指出的缺口点，如「基线」「样本量」"]}',
    ].join("\n");
  }

  return [
    ...base,
    "",
    `这是第 ${round} 问。请按规则给出下一问，或判断「已经问到关键、可以结束」。`,
    "自适应 2–6 问：不足 2 问不要结束，超过 6 问必须结束。",
    "",
    "输出 JSON（二选一）：",
    "继续问：",
    '{"done": false, "question": "…", "dimension": "A_背景|B_贡献|C_口径|D_归因边界", "quote": "材料里的原文片段，没有就空字符串", "missing": ["这一问指出的缺口点"]}',
    "结束：",
    '{"done": true, "reason": "…"}',
  ].join("\n");
}

export function buildReportPrompt(material: string, history: TurnInput[]): string {
  const historyText = history
    .map((h, i) => `第 ${i + 1} 问 [${h.dimension}]：${h.question}\n答：${h.answer}`)
    .join("\n\n");

  return [
    "材料：",
    '"""',
    material,
    '"""',
    "",
    "问答记录：",
    historyText,
    "",
    "请给出报告：四维打分（每维 1/3/5 分）+ 漏洞清单（按严重度排序，B 与 D 同等权重，每条带「应含要素」）+ 下一轮建议（3 条）。",
    "",
    "输出 JSON：",
    '{"scores": {"A_背景": 1, "B_贡献": 1, "C_口径": 1, "D_归因边界": 1}, "holes": [{"dimension": "C_口径", "hole": "…", "shouldInclude": ["…"]}], "nextRound": ["…"]}',
  ].join("\n");
}
