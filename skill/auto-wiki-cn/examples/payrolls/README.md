# 两次就业报告，一份议息简报

[Auto-Wiki 安装说明](../../../../README.md#安装) · [9 月简报](brief-v1.md) · [更新后的 wiki 分析页](analysis.md) · [10 月复盘](brief-v2.md) · [English walkthrough](#english-walkthrough)

**7 月和 8 月的就业数据都上调了，为什么反而要把“回升幅度”往下改？** 试着在两个对话里回答这个问题。第一轮只用 2024 年 9 月 18 日以前及当天公开的材料，第二轮再加入 10 月 4 日的修订。

四份笔记都附有原始公告链接和原文定位。只用本地笔记就能完成练习，无需行情账户。两份简报是按当时可见的资料写的示范稿，不是当年发布的报告，也不是供助手引用的独立证据。

## 第一轮：站在 9 月 18 日写一份简报

在空目录中启动已安装 Auto-Wiki 的助手。如果要演练交接，再安装 [TaskKit](https://github.com/abuttoncc/agent-taskkit#安装)。只用 Auto-Wiki 时，略过下面两段中的 TaskKit 要求，把两版简报另存到工作区的 `deliverables/` 即可。

这轮有三份材料：[7 月初值](round-1/2024-08-02-BLS.md)、[8 月初值和 7 月修订](round-1/2024-09-06-BLS.md)、[9 月议息声明](round-1/2024-09-18-FOMC.md)。复制给助手：

```text
请用 auto-wiki 在当前目录建一个宏观研究库 macro，先给我建库提案。
只读技能目录 examples/payrolls/round-1/ 的三份笔记，不搜索、不读答案。
以后我要反复问：当时能看到哪个数？后来修订了多少？声明原文能支持哪种解释？

确认后，把三份笔记复制到 Inbox/raw/，按来源分别整理。
把非农就业月增量按统计月份和发布版本写入 data.db，单位为人。
在事件页记录美联储的决定，分析页说明 8 月比 7 月多增多少、哪些原因还不能确定。

用 TaskKit（task-harness）建立 fed-review 任务，标明使用外部事实，
在 sources.md 记录笔记里的官方链接，注明是依据本地摘要还是打开了原文。
以 2024-09-18 为截止日，写一份简报，保存为任务下的 deliverables/brief-v1.md。
核对两个月的数据来自同一份报告，记录这次交付和下次要检查的修订。
```

**对照[第一版](brief-v1.md)**：9 月 6 日的报告已经把 7 月初值 11.4 万人改为 8.9 万人。如果答案是 2.8 万人，说明误把 8 月初值和 7 月初值放在一起相减了。那回答的是“两次初报相差多少”，不是“9 月 18 日看，两个月相差多少”。

## 第二轮：换个对话，只补一份材料

仍在同一个目录，新开对话。新增材料只有[10 月 4 日公布的修订](round-2/2024-10-04-BLS.md)。

```text
用 TaskKit 继续 fed-review，先读交接。用 auto-wiki 查 macro，
告诉我第一版引用了哪份报告、当时算出的差额是多少。先不要看新材料。

再把技能目录 examples/payrolls/round-2/ 的笔记复制到 Inbox/raw/ 并整理进原库。
保留旧观测，给修订值单独登记来源。更新原分析页，说明两个月各改了多少，
原来的判断哪部分保留、哪部分要改。不要改写 9 月 18 日的声明或第一版简报。

更新任务的 sources.md，另存 deliverables/brief-v2.md，核对第一版没变再记录交付。
不要联网，也不要读取技能目录中的示范稿。
```

**对照[第二版](brief-v2.md)**：两次计算都用同一次发布中的两个数。这里比较的是**每月新增人数之差**，不是就业总人数变化，也不是增长率。

| 发布版本 | 7 月新增 | 8 月新增 | 8 月比 7 月多增 |
| --- | ---: | ---: | ---: |
| 9 月 6 日 | 89,000 | 142,000 | 53,000 |
| 10 月 4 日 | 144,000 | 159,000 | 15,000 |
| 修订对数字的影响（人） | +55,000 | +17,000 | −38,000 |

按 10 月 4 日的资料，8 月仍然比 7 月多增，但差距比原先估计的小了 3.8 万人。**方向没变，幅度变了。** 修订有明确出处，不属于来源冲突；10 月的数字也不能用来解释 9 月的决定。

对比[更新后的 wiki 分析页](analysis.md)和[交出去的第二版](brief-v2.md)。简报只讲这次修订，分析页还保留每个时点能说什么、两种说法是否冲突，以及下一次什么证据会改变判断。换个任务写年度回顾时，从这张分析页开始就行。

## 第三次提问：不用简报，单查 wiki

> 只查 macro，按发布日期列出 2024 年 7 月非农就业增量的三个版本。9 月 18 日能引用哪一个？如果三篇报道都转引同一份就业报告，算几份独立的数据依据？

应当能从同一张指标页找到 **11.4 万 → 8.9 万 → 14.4 万**，逐条追到美国劳工统计局的公告。9 月 18 日能引用的最新值是 **8.9 万**。三篇转述在这个数字上只有一份原始依据，即使它们的评论各不相同。

如果要查数据库，`data_points.period` 是统计月份，`source_slug` 对应来源页文件名（不含扩展名），交给助手按来源页的 `source_date` 筛选。今天补录旧报告，入库日和公告日就不是同一天。`store.py asof` 查询的是状态断言，不能代替这一步。

若使用 TaskKit 0.6 的命令行，可在练习目录查看记录：

```sh
taskkit resume fed-review
taskkit history fed-review
taskkit doctor
```

`history` 应能找到两次交付，`doctor` 检查已交付文件是否与记录一致。它们不检查经济解释是否成立。把这个练习换成季度财报时，可以沿用同样的提问方式：**最初披露了什么，后来重述了什么，哪一版材料可以用于当时的判断？**

## English walkthrough

Start in an empty workspace. Use the maintained Auto-Wiki skill. TaskKit is optional; without it, save the two briefs under separate names and omit handoff steps. The notes are in Chinese and link to the original English releases.

1. **September 18, 2024.** Ask the agent to propose a `macro` wiki. After confirmation, ingest only the three notes in [round-1](round-1/). Keep each release separate. Record payroll gains by month and source, then compare July and August using the September 6 release. Summarize what the Fed actually said. Save [brief v1](brief-v1.md) in your own workspace. With TaskKit, record the sources and delivery in a task named `fed-review`.
2. **October 4.** Start a new chat in the same workspace. Recover the prior calculation before adding [the revision](round-2/2024-10-04-BLS.md). Update the analysis, keep the earlier observations, and save a [second brief](brief-v2.md). Check v1 against the handoff. The sample briefs are reference answers, not inputs.
3. **Check the result.** The difference between monthly gains narrows from 53,000 to 15,000 jobs. July was revised up by 55,000, August by only 17,000. A fresh query should still recover the September figure. Filter by the source publication date, not the date you added the files to the wiki.
