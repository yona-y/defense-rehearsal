# 用 Claude 跑完这 35 天

> 配套文件：`.claude/commands/`（五个命令）、`.mcp.json`（Playwright）、`scripts/eval-run.mjs`（批量评测）、`04-evals/评测接口约定.md`（接口合同）。
> 本文只讲怎么用，不讲原理。

---

## 〇、先分清三个模型，别混

| 用途 | 走哪条路 | 配在哪 |
|---|---|---|
| **写代码**（Claude Code 读写仓库） | Anthropic 协议端点，经本地代理走 DeepSeek | 全局 `~/.claude/settings.json`（项目里**不要**再写） |
| **产品运行时**（app 里那四步流程调模型） | OpenAI 兼容接口（DeepSeek / 通义 / GLM 都行） | `app/.env.local` |
| **评测判官**（D18 打分） | 复用产品模型即可，可单独指定更强的一档 | `app/.env.local` 的 `JUDGE_MODEL_NAME` |

必须分开的原因：D18 的指标只能在「提示词版本」变化时动。写代码的模型和跑产品的模型混在一起，指标一变你就说不清是谁带来的。

第一行那个「项目里不要写」不是风格问题：项目的 `.claude/settings.local.json` 优先级高于全局，一旦在里面写了 base url，全局的代理通道就被顶掉。

---

## 一、客户端：你用的是桌面版，跳过安装

Claude Code 桌面版 = Claude 桌面应用里的 **Code** 标签。不用装 Node、不用 `npm i -g`、不用开终端。

命令行版只在这两种情况下才需要：要在脚本里批量调它，或者桌面版起不了本地服务。真装了也别两边混着跑——它们读同一份 `CLAUDE.md`、同一套 `.claude/`，但会话记录不共享，容易在两处改同一个文件。

---

## 二、模型接入：已经通了，别动

你现在的链路：

```
Claude 桌面版 → 全局 ~/.claude/settings.json → ANTHROPIC_BASE_URL = http://127.0.0.1:15721（本地代理）→ DeepSeek
```

**不要在项目的 `.claude/settings.local.json` 里写 `ANTHROPIC_BASE_URL` / `ANTHROPIC_AUTH_TOKEN` / `ANTHROPIC_MODEL`。** 项目配置优先级高于全局，写进去就把上面这条链路顶掉，症状是 401 或「model not found」——而你会以为是 key 过期。

项目里那份文件现在只留一个开关（`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`），就是为这个。

只有换厂商时才需要动配置，而且改**全局**文件，不改项目：

| 厂商 | `ANTHROPIC_BASE_URL` | `ANTHROPIC_MODEL` |
|---|---|---|
| **DeepSeek（当前）** | 由本地代理转发，无需填厂商地址 | 由代理路由 |
| Kimi（备选） | `https://api.moonshot.cn/anthropic` | `kimi-k2.7-code` |
| 智谱 GLM（备选） | `https://open.bigmodel.cn/api/anthropic` | `glm-5.2` |

> 地址与模型名以厂商**当期文档**为准，各家改过路径。填错的表现是 404 或「model not found」，不是扣费。

**为什么不再默认 Kimi**：当初选它是为了内置联网搜索——Claude Code 的搜索是**服务端工具**，要厂商自己实现，Moonshot 和 DeepSeek 都支持，GLM / Qwen 按量付费会**静默忽略**（工具在、模型在调、返回空结果）。你已经跑通 DeepSeek，别为这一条换通道；真发现「搜索永远返回空」，再临时切 Kimi 做访谈归纳。

---

## 三、启动（桌面版三步）

1. 打开 Claude 桌面应用 → 左侧边栏点 **Code**
2. 输入框下面那一行，从左往右配：
   - **环境**：选 `Local`（不要选 Cloud —— Cloud 是从 GitHub 克隆仓库，你本地这份没推上去，它看不到）
   - **文件夹**：点 `Open folder…` → 选 `C:\Users\程阳阳\Desktop\vibe_pm` → 弹「Trust this workspace?」点 **Trust**
   - **权限模式**：`Plan`（理由见第五节）
   - **模型**：默认那个，不动
3. 输入框打 `/status` 回车确认模型名；再打 `/mcp` 看 `playwright` 连上没有（第一次下浏览器 1–3 分钟）

**文件夹一定选 `vibe_pm` 根目录，不是 `app/`。** 选错它读不到 `CLAUDE.md`，写出来的代码跟规则清单对不上，而且它不会提醒你。

会话语义只有一条：**一个会话 = 一份上下文**。左侧栏可以同时开好几个会话互不干扰；隔天的活别硬接昨天的会话，新开一个、把进度表丢给它更干净。

---

## 四、五个命令，按阶段用

| 阶段 | 命令 | 你怎么说 | 产出 | 验收 |
|---|---|---|---|---|
| D2–D4 | `/interview` | `/interview 02-interview/raw/P01.md P1` | `raw/P01.md`（六字段）、`共性归纳.md` | 六字段齐、原话逐字、没编 |
| D5–D7 | `/rules` | `/rules v1` | 规则清单 v1、一页纸 PRD、`app/lib/rules.ts` | 每条规则都能在 raw 里搜到原话 |
| D8–D11 | `/scaffold` | `/scaffold 内存版` | 四步流程能本地跑 | 陌生人 5 分钟走完四步 |
| D13–D24 | `/eval` | `/eval v1` | `runs/*.jsonl`、指标表 | 40 条全跑，不是挑几条 |
| D26–D30 | `/funnel` | `/funnel 7天` | `试用数据.md` | 能说出流失卡在哪个节点 |

桌面版在输入框打 `/` 就会列出这五个，参数跟在命令后面，例如 `/interview 02-interview/raw/P01.md P1`。

命令背后是 `.claude/commands/*.md`，想改判断标准就直接改那些文件——它们就是给你的产品规则写的说明书。**但改之前先按 CLAUDE.md 的 STOP 清单问一句**，这五个文件是每天验收的尺子，随手改会让前后的产出不可比。

---

## 五、提示词怎么写（桌面版）

桌面版没有暗箱：`Plan` 模式下它只读文件、只出方案，方案下面是 **Accept / Revise / Reject** 三个按钮。界面已经替你做了「先说再做」，但**提示词的边界仍然要自己写**——边界写不清，方案本身就是歪的。

一条提示词三段，缺一段就返工：

```
【做什么】读 CLAUDE.md 和 00-admin/进度表.md。今天是 D4 下午，做共性归纳。
【边界】只读 02-interview/raw/ 下已有记录，不新建访谈；只写 02-interview/共性归纳.md 一个文件；
       归不进 A/B/C/D 四类的放「未归类」，不要硬塞。
【验收】每类列出人次 + 原话引用；最后一行给「判定：通过 / 收窄场景 / 换题」及依据。
       不要动 03-prd/ 下任何文件。
```

每天开工的固定版：

```
读 CLAUDE.md 和 00-admin/进度表.md。今天是 D__，我要做 ____，产出到 ____。
先告诉我你打算读哪些文件、写哪些文件，我确认后你再动手。
```

三个动作撑起全部协作：

- **接受**：点 Accept，或说「按这个做，第一段做完停下来给我看文件清单」
- **纠正**：点 Revise，或在它跑的时候直接发一句更正——它会做完当前动作再调整，不用先按停止
- **撤销**：说「撤销刚才的改动，回到上一个 commit」；顺便用 diff 面板逐条看它改了什么，比让它贴代码靠谱

输入框两个符号要会用：`@` 选文件（比手打路径准），`/` 弹命令。

---

## 六、卡住了怎么办

| 症状 | 多半是 | 动作 |
|---|---|---|
| 401 / 404 | 项目里写了 base url / token，把全局代理顶掉了 | 删掉 `.claude/settings.local.json` 里的 `ANTHROPIC_*` 三行；`/status` 看模型名 |
| 界面弹「Billing issue / Add credits with Gateway」 | 上游 402 Insufficient Balance，**DeepSeek 账户余额为 0**，不是 Anthropic 账单 | 去 platform.deepseek.com 充值；或在 cc-switch 里切到有余额的供应商，再点 Check again。日志在 `~/.cc-switch/logs/cc-switch.log` |
| 模型名和预期不一致 | 全局文件与代理的模型映射不同 | 改全局 `~/.claude/settings.json`，别改项目 |
| 反复读同一个文件、工具调用打转 | 模型 tool use 能力弱 | 换更强的 coding 档，别用便宜的 chat 档写代码 |
| 内置搜索返回空 | 当前通道没实现服务端搜索 | 临时切 Kimi，或加一个搜索 MCP |
| 它开始加登录、加 PDF 上传 | 没读 CLAUDE.md 的不做清单 | 直接说「不做清单里的东西，撤销」 |
| `npm run dev` 起不来 | 端口或依赖 | 换 3001；`rm -rf node_modules` 后重装 |
| 评测数字好得离谱 | 只跑了部分样本 / 判官偷懒 | 看 `runs/*.jsonl` 行数是不是 40 |

---

## 七、现在（D4）就该做的三件事

1. **把 6 份 docx 转成 md** —— `02-interview/raw/理工科/P01–P06.docx` 是 Word 文件，`/interview` 按 `raw/*.md` 找，读不了 docx。不转，命令第一次跑就会卡在这里。
2. **D4 下午的共性归纳** —— 阶段一的收口。`共性归纳.md` 不出来，D5 的规则只能靠想象写，D18 的评测就变成自证。
3. **D15 前重做评分卡** —— `04-evals/评分卡-模板.csv` 还是三指标，手册已改四指标（命中率/引用率/重复率/可操作性），两边对不上，D18 算不出数。

---

## 八、口径冲突：需要你拍板

三份文档互相打架，代码只能选一套。我按主手册实现了，你确认或改（这四条已同步到 `03-prd/待议.md` 的 C1–C4，拍板后在那张表里改状态）。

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

- 真实厂商端点的连通与模型名 —— 你的桌面版已经跑通 DeepSeek（经本地代理），本文档不再重复验证；只有换厂商时要自己核一次 `/status`
- Playwright MCP 首次拉取 —— 需要联网跑一次 `/mcp`
- `app/` 里的 Next.js 脚手架与 `/api/eval-run` —— `app/` 目前是空目录，D8 才动工；接口合同已写死在 `04-evals/评测接口约定.md`，实现时按它对表
