---
description: 用访谈原话把追问规则清单升到 v1，并同步 app/lib/rules.ts（D5–D7）
argument-hint: [版本号，默认 v1]
allowed-tools: Read, Write, Edit, Glob, Grep
---

把 `03-prd/追问规则清单.md` 从假设版升级成**有原话支撑**的版本，并同步成代码常量。目标版本：${ARGUMENTS:-v1}

## 步骤

1. 读全部 `02-interview/raw/*.md` 和 `02-interview/共性归纳.md`。先统计四类各有多少人次，把数字写出来。
2. 逐条检查现有 R1–R10：**每条必须挂上至少 2 条真实原话引用**（标 `P3：「…」`）。
   - 找不到原话支撑的规则：标 `⚠️ 无原话支撑`，并说明是哪一类证据不足，**不要删掉它假装不存在**。
   - 原话指向了清单里没有的新规则：新增一条，同样要原话。
3. 每条规则补正例 / 反例。反例必须是「模型真的会这么问」的句子，不是编出来的稻草人。
4. 评分卡判定句：每个维度给 5 / 3 / 1 分的判定句，要求**换一个人打分结果基本一致**。写不出来就说明这一维还不能度量，标出来。
5. 写 `03-prd/一页纸PRD.md`：问题、用户、四功能、不做清单、四维定义、验收指标、技术选型及「为什么不用 RAG / Agent」。
6. 生成 `app/lib/rules.ts`：

```ts
export const PROMPT_VERSION = "v1";
export type Dimension = "A_背景" | "B_贡献" | "C_口径" | "D_归因边界";
export const DIMENSIONS: { id: Dimension; label: string; attack: string }[] = [...];
export const RULES: { id: string; trigger: string; ask: string; counterExample: string; evidence: string[] }[] = [...];
export const BANNED_PATTERNS = ["你觉得", "有什么创新", "意义是什么", "还有补充吗"];
```

`evidence` 里放原话引用（`P3：「…」`），方便面试时反查。

## 硬规则

- 原话引用必须能在 raw 文件里搜到。**编造一条原话，这一版就作废。**
- 不改 `02-interview/` 下的任何文件。
- 维度只允许 A/B/C/D 四个值（与评测脚本、CSV 表头共用一套枚举，加第五个会让 D18 的统计对不上）。
- 一次只问一个、必须引用上一句原文、四轮内同一维度不重复、追问前先正确识别对象结构 —— 这四条是硬约束，写进 rules.ts，不要只写在 md 里。

## 验收

跑 `npx tsc --noEmit`（若 app 已有 package.json）。然后自查：把 rules.ts 和清单 md 逐条对照，两边条目数必须相等。
