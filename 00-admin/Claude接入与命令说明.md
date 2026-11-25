# 用 Claude 跑完这 35 天

> 配套文件：`.claude/commands/`（五个命令）、`.mcp.json`（Playwright）、`scripts/eval-run.mjs`（批量评测）、`04-evals/评测接口约定.md`（接口合同）。
> 本文只讲怎么用，不讲原理。

---

## 〇、先分清三个模型，别混

| 用途 | 走哪条路 | 配在哪 |
|---|---|---|
| **写代码**（Claude Code 读写仓库） | Anthropic 协议端点，国产厂商兼容 | `.claude/settings.local.json` |
| **产品运行时**（app 里那四步流程调模型） | OpenAI 兼容接口 · 原生多模态（Qwen-VL-Max / GLM-4.5V，支持贴图） | `app/.env.local` |
| **评测判官**（D18 打分） | 复用产品模型即可，可单独指定更强的一档 | `app/.env.local` 的 `JUDGE_MODEL_NAME` |

必须分开的原因：D18 的指标只能在「提示词版本」变化时动。写代码的模型和跑产品的模型混在一起，指标一变你就说不清是谁带来的。

---

## 一、装 Claude Code（10 分钟，只做一次）

前提你已经满足了：Node v26.13.1（`D:\DevTools\nodejs`）、Git 2.53（`D:\Git`，Claude Code 在 Windows 上要用它的 bash）。

```bash
npm i -g @anthropic-ai/claude-code
claude --version
```

**两个坑：**

- 必须在**普通 cmd / PowerShell / VS Code 终端**里装。WorkBuddy 会话里会优先命中它自带的 Node（`C:\Users\程阳阳\.workbuddy\binaries\node`），装到那里去等于白装。
- `npm` 卡住就先 `npm config set registry https://registry.npmmirror.com`。

---

## 二、填密钥（只改 4 行）

打开 `.claude/settings.local.json`，把 `ANTHROPIC_AUTH_TOKEN` 换成你的 key。三组现成值，选一组：

| 厂商 | `ANTHROPIC_BASE_URL` | `ANTHROPIC_MODEL` |
|---|---|---|
| **Kimi（默认）** | `https://api.moonshot.cn/anthropic` | `kimi-k2.7-code` |
| 智谱 GLM | `https://open.bigmodel.cn/api/anthropic` | `glm-5.2` |
| DeepSeek | `https://api.deepseek.com/anthropic` | `deepseek-v4.1-flash` |

> 地址与模型名以厂商**当期文档**为准，各家改过路径。填错的表现是 404 或「model not found」，不是扣费。

**为什么默认 Kimi**：Claude Code 的内置联网搜索是**服务端工具**，只有部分厂商实现了。实测 Moonshot 国内、DeepSeek、MiniMax 支持；GLM 和 Qwen 按量付费会**静默忽略**——工具还在、模型还在调，返回空结果，你根本不会发现。做访谈归纳和查资料时这一条很致命。

---

## 三、启动

```bash
cd C:\Users\程阳阳\Desktop\vibe_pm
claude
```

**一定在 `vibe_pm` 根目录，不是 `app/`**（工具清单第 4 条）。在 `app/` 启动它读不到 `CLAUDE.md`，写出来的代码会跟规则清单对不上。

进去先看两件事：

- `/status` —— 模型是不是你填的那个
- `/mcp` —— `playwright` 有没有连上（第一次会下载浏览器，约 1–3 分钟）

---

## 四、五个命令，按阶段用

| 阶段 | 命令 | 你怎么说 | 产出 | 验收 |
|---|---|---|---|---|
| D2–D4 | `/interview` | `/interview 02-interview/raw/01.txt P2` | `raw/02.md`、`共性归纳.md` | 六字段齐、原话逐字、没编 |
| D5–D7 | `/rules` | `/rules v1` | 规则清单 v1、一页纸 PRD、`app/lib/rules.ts` | 每条规则都能在 raw 里搜到原话 |
| D8–D11 | `/scaffold` | `/scaffold 内存版` | 四步流程能本地跑 | 陌生人 5 分钟走完四步 |
| D13–D24 | `/eval` | `/eval v1` | `runs/*.jsonl`、指标表 | 40 条全跑，不是挑几条 |
| D26–D30 | `/funnel` | `/funnel 7天` | `试用数据.md` | 能说出流失卡在哪个节点 |

命令背后是 `.claude/commands/*.md`，想改判断标准就直接改那些文件——它们就是给你的产品规则写的说明书。

---

## 五、每天开工的一句话

```
读 CLAUDE.md 和 00-admin/进度表.md。今天是 D__，我要做 ____，产出到 ____。
先告诉我你打算动哪些文件，我确认后再写。
```

最后半句很重要：不先说就动手，它会在你没注意的时候重构掉昨天刚验收过的部分。

---

## 六、卡住了怎么办

| 症状 | 多半是 | 动作 |
|---|---|---|
| 401 / 404 | key 或 base url 错 | 核对上表；`/status` 看模型名 |
| 反复读同一个文件、工具调用打转 | 模型 tool use 能力弱 | 换 Kimi / GLM 的 coding 档，别用便宜的 chat 档写代码 |
| 内置搜索返回空 | 该厂商没实现服务端搜索 | 换 Kimi，或加一个搜索 MCP |
| 它开始加登录、加 PDF 上传 | 没读 CLAUDE.md 的不做清单 | 直接说「不做清单里的东西，撤销」 |
| `npm run dev` 起不来 | 端口或依赖 | 换 3001；`rm -rf node_modules` 后重装 |
| 评测数字好得离谱 | 只跑了部分样本 / 判官偷懒 | 看 `runs/*.jsonl` 行数是不是 40 |

---

## 七、现在（D3）就该做的三件事

1. **装 Claude Code + 填 key + 拿一场已有转写跑 `/interview`** —— 访谈还在进行中，这是唯一有即时收益的动作。
2. **D15 之前把 `04-evals/评分卡-模板.csv` 重做**：现在表头是「针对性/有效性/可操作性」三指标，手册已经改成四指标（命中率/引用率/重复率/可操作性），两边对不上，D18 会算不出数。
3. **决策日志补一条**：为什么产品用国产模型。这条面试会被问（成本、合规、可替换性），现在写只要三行，35 天后要回忆。

---

## 八、口径冲突：需要你拍板

三份文档互相打架，代码只能选一套。我按主手册实现了，你确认或改：

| 冲突 | 手册 | 其他文档 | 我取的 | 影响 |
|---|---|---|---|---|
| 四维命名 | 边界前提 / 数据口径 / 归因 / 个人贡献 | 规则清单：A 背景 / B 贡献 / C 口径 / D 归因边界 | **A/B/C/D** | 评测脚本、CSV、rules.ts 共用这个枚举，改一次要全改 |
| 指标 | 四指标 | 评分卡 CSV：三指标 | **四指标** | D15 前重做 CSV |
| 访谈人数 | 12 人 | 进度表：6 人下限、饱和即停 | **进度表** | 简历按实际数字写，别写 12 |
| 样本覆盖 | 8 专业 × 5 | 进度表：5 专业 × 8 | **8 专业 × 5** | 专业覆盖是面试卖点 |

---

## 九、已验证 / 未验证

**已实际验证**：`scripts/eval-run.mjs` 语法通过、`--mock` 离线跑通 3 条样本并产出 JSONL 与指标文件、`--score` 在缺少 key 时按预期逐条报错而不中断、`.claude/*.json` 与 `.mcp.json` 均为合法 JSON。

**未验证（缺条件，不是猜的）**：

- 真实厂商端点的连通与模型名 —— 没有你的 key，无法测
- Playwright MCP 首次拉取 —— 需要联网跑一次 `/mcp`
- `app/` 里的 Next.js 脚手架与 `/api/eval-run` —— `app/` 目前是空目录，D8 才动工；接口合同已写死在 `04-evals/评测接口约定.md`，实现时按它对表
