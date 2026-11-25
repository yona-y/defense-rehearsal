---
description: 查五个漏斗节点的流失，输出一段能写进简历的结论（D26–D30）
argument-hint: [天数范围，默认全部；或写「周报」]
allowed-tools: Read, Write, Edit, Bash, Glob
---

分析试用漏斗。范围：${ARGUMENTS:-全部数据}

## 一、先确认表结构

读 `app/lib/db.ts`（或 `app/api/**` 里的建表语句）确认实际字段。预期 `sessions` 至少有：

```sql
id, major, material_len, blocks_selected, turns_done,
report_viewed_at, created_at, finished_at, prompt_version
```

字段名对不上就以实际为准，**不要改表结构来迁就这段 SQL**。

## 二、跑这条

```sql
with s as (
  select * from sessions
  where created_at >= now() - interval '7 days'
)
select
  count(*)                                                          as 打开页面,
  count(*) filter (where material_len > 0)                          as 完成材料输入,
  count(*) filter (where blocks_selected > 0)                       as 完成选块,
  count(*) filter (where finished_at is not null)                           as 答完追问,
  count(*) filter (where report_viewed_at is not null)              as 看到报告,
  round(100.0 * count(*) filter (where finished_at is not null) / nullif(count(*),0), 1) as 追问完成率,
  round(avg(turns_done), 2)                                         as 平均轮数,
  avg(extract(epoch from (finished_at - created_at))/60)::numeric(10,1) as 平均时长分钟
from s;
```

再按天拆一次，看是不是某天突然掉（当天改过东西 = 因果证据）：

```sql
select date_trunc('day', created_at)::date as 日期, count(*) as 会话,
       count(*) filter (where finished_at is not null) as 完成
from sessions group by 1 order by 1;
```

## 三、归因，不许写「用户不认真」

按流失位置对号入座：

| 卡在哪 | 八成的原因 | 改一个地方 |
|---|---|---|
| 打开→材料输入 | 首屏要求太多、没有示例 | 加「看示例」一键填充 |
| 材料→选块 | 切块看不懂、风险等级没解释 | 每块加一句「为什么这算风险」 |
| 选块→追问 | 追问太长、要打字、没有进度感 | 显示轮次 + 输入草稿保存 |
| 追问→报告 | 报告太长、没有可复制的东西 | 报告首屏放「三条最该补的」 |

## 四、产出

写 `04-evals/试用数据.md`：漏斗表 + 按天表 + 一段结论（≤5 行），格式：

> N 人打开，M 人答完追问，完成率 X%。流失主要在「选块→追问」（从 A 掉到 B）。改法：___。改后 5 人验证完成率 B→C。

**数字按实际填。** 不到 20 人就写实际人数，简历里跟着改，不要写「20 人验证」。
