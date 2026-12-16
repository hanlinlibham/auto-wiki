# Auto-Wiki

**让 AI 助手记住研究结论，也记住你当时为什么这么判断。**

Auto-Wiki 是给 Codex、Claude Code 等助手用的技能。读到新材料时，助手先查已有的笔记，再把新证据、修订和分歧写回本地的 Markdown 页面和 SQLite 数据库。下次换个对话，可以从上次的判断接着研究，需要核对时再回到原文。

*An agent skill for keeping a research wiki up to date without losing what was known at the time.*

[安装](#安装) · [动手复盘一次降息](skill/auto-wiki-cn/examples/payrolls/README.md) · [与 TaskKit 配合](#与-taskkit-配合) · [English](#english) · [更新记录](CHANGELOG.md) · [MIT](LICENSE)

<details open>
<summary><strong>中文使用指南</strong></summary>

## 7 月和 8 月的就业数据都上修了，回升幅度怎么反而小了？

假设你在 2024 年 9 月 18 日的美联储议息简报里写道：“8 月美国新增非农就业比 7 月多了 5.3 万人。”两周后，美国劳工统计局（BLS）修订了数据。这句话还成立吗？

| 美国非农就业月增量（季调后） | 7 月 | 8 月 | 8 月比 7 月多增 |
| --- | ---: | ---: | ---: |
| [9 月 6 日公布](https://www.bls.gov/news.release/archives/empsit_09062024.htm) | 8.9 万人 | 14.2 万人 | **5.3 万人** |
| [10 月 4 日公布](https://www.bls.gov/news.release/archives/empsit_10042024.htm) | 14.4 万人 | 15.9 万人 | **1.5 万人** |

**8 月新增就业仍然高于 7 月，但差距比原先估计的小了 3.8 万人。** 这是因为 7 月上修了 5.5 万人，而 8 月只上修了 1.7 万人。

把历次就业报告和议息声明整理进同一个 wiki，助手就能把两个容易混淆的问题分开回答：

- **回到 9 月 18 日，简报写错了吗？** 没有。7 月[初报的 11.4 万人](https://www.bls.gov/news.release/archives/empsit_08022024.htm)当时已经下修为 8.9 万人，10 月的修订还没公布。用当时的数字算，差额确实是 5.3 万人。
- **能说这就是美联储降息 50 个基点的原因吗？** 不能。[当天的声明](https://www.federalreserve.gov/newsevents/pressreleases/monetary20240918a.htm)谈到了通胀进展和风险平衡，没有把降息幅度归因于某一个月的就业数据。事后修订更不能充当当时的理由。

[9 月简报](skill/auto-wiki-cn/examples/payrolls/brief-v1.md) · [更新后的 wiki 分析页](skill/auto-wiki-cn/examples/payrolls/analysis.md) · [10 月复盘](skill/auto-wiki-cn/examples/payrolls/brief-v2.md) · [用四份公开材料试一次](skill/auto-wiki-cn/examples/payrolls/README.md)

![美国就业和货币政策的知识图谱：分析、指标和事件分别指向它们引用的来源](docs/figure/report-screenshot.png)

图中的箭头指向引用的材料。点击一份报告，能看到谁引用了它；点击指标，可以按统计月份和发布日期核对修订。图谱可以离线打开，样式、交互和 [JSON 数据](skill/auto-wiki-cn/references/storage-spec.md#可视化报告) 分开保存。下次更新资料，只需运行生成命令，不用让助手重写网页。

## 与 TaskKit 配合

我做长期研究时，会把**这次要交的稿子**和**以后还要查的依据**分开放。简报发出后遇到数据修订，原稿要保留，研究笔记却要更新。到年底写回顾时，我还想知道：哪几个判断经得起后来的检验，哪些只在当时成立？

| 要回答的问题 | 从哪里找 |
| --- | --- |
| 上次交了哪一版？下一步要核对什么？ | [TaskKit](https://github.com/abuttoncc/agent-taskkit) 的任务要求、交接记录和已交付文件 |
| 这句话最早出自哪里？新材料推翻了什么？ | Auto-Wiki 的来源页、分析页和历次观测 |
| 换一个任务写年度回顾，还要重读所有简报吗？ | 先查同一个领域的 wiki，再按需要回到当时交付的版本和原文 |

同一个工作区可以这样放：

```text
Inbox/raw/                         原始材料或带出处的笔记
wiki/macro/                        多个任务共用的宏观研究库
├── 来源/                          每份公告各有一页，保留发布日期和原文链接
├── 指标/                          美国非农就业人数
├── 事件/                          2024 年 9 月美联储降息
├── 分析/                          7 月到 8 月，就业回升了多少？
└── data.db                        每个统计月份在各次报告里的数值
projects/fed-review/               TaskKit 的议息简报任务
├── request.md                     这次简报要回答什么
├── sources.md                     这次实际引用的外部来源
├── handoffs/                      上次进度、交付记录和待查问题
└── deliverables/                  brief-v1.md、brief-v2.md
```

新开一个对话，可以这样接着做：

```text
用 TaskKit 继续 fed-review，先读上次交接，再用 auto-wiki 查 macro。
请告诉我第一版的 5.3 万是怎么算的，然后再读 10 月 4 日的新报告。
更新原来的分析页，保留当时能查到的数据。简报另存第二版，核对第一版没有变化。
```

两个工具都能单独使用。这里是助手按你的要求读写同一工作区，没有后台同步。任务按交付目标划分，wiki 按领域组织，不必每写一份报告就新建一个库。

## 安装

需要能读写本地文件、运行 Python 的助手。建议用 **Python 3.10 或更新版本**，以便使用全部工具。只用已有文件时无需搜索服务，模型是否联网取决于你的客户端。Obsidian 和 TaskKit 都是可选的。

**让助手安装**，可以直接发这段话：

```text
请从 https://github.com/hanlinlibham/auto-wiki 安装 auto-wiki。
先检查当前客户端有没有同名技能，保留已有的修改和资料。
使用维护中的 skill/auto-wiki-cn 目录，按 requirements.txt 安装依赖。
在临时目录用 bookshelf 示例做一次校验，告诉我安装位置和校验结果。
```

**自己安装**，在 macOS 或 Linux 终端执行：

```sh
git clone https://github.com/hanlinlibham/auto-wiki.git
cd auto-wiki
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
```

首次安装，把整个 [`auto-wiki-cn`](skill/auto-wiki-cn/) 目录复制为 `auto-wiki`。按客户端选择目录：[Codex](https://developers.openai.com/codex/skills/) 用 `$HOME/.agents/skills`，[Claude Code](https://code.claude.com/docs/en/skills) 用 `$HOME/.claude/skills`。如果已有 `auto-wiki` 或 `auto-wiki-cn`，先核对 [SKILL.md](skill/auto-wiki-cn/SKILL.md) 里的名称和版本，避免重复安装或覆盖本地修改。

```sh
skills="$HOME/.agents/skills"  # Claude Code 改为 "$HOME/.claude/skills"
mkdir -p "$skills"
mkdir "$skills/auto-wiki" && cp -R skill/auto-wiki-cn/. "$skills/auto-wiki/"
```

**在自己的资料目录里启动助手**，不要把个人材料放进源码仓库。保持上面的虚拟环境激活；桌面客户端若找不到依赖，请指定仓库里的 `.venv/bin/python3` 运行脚本。其他助手也可以直接读取 `SKILL.md` 和相邻的 `references/` 目录。

## 第一次使用

**已经有笔记**，先让助手看看目录结构：

```text
请用 auto-wiki survey 查看当前目录，只看目录和文件名，不读正文，不改文件。
我想按主题回顾这一年的研究，请先建议哪些材料应该放在一起，哪些容易混淆。
```

**从空目录开始**，给出一份材料和你会反复追问的问题。也可以直接试上面的[议息简报练习](skill/auto-wiki-cn/examples/payrolls/README.md)。

```text
用 auto-wiki init 建一个阅读库。我想比较不同作者对同一问题的看法。
以后我会问：谁最先提出这个观点？哪些文章只是转述？什么证据会让我改变看法？
请先给建库方案，确认后只整理我指定的第一份笔记。
```

建好后，新开对话，试着追问：“上次那条判断的原文在哪里？有没有相反证据？”能沿着回答找到具体页面和原始材料，才算用上了这个库。没有依据的问题应当明确留下来。

<details>
<summary><strong>不调用模型，先看一个已经整理好的阅读库</strong></summary>

在仓库根目录、已激活的虚拟环境中运行。下面只在临时副本中建表和生成报告：

```sh
skill="$PWD/skill/auto-wiki-cn"
demo=$(mktemp -d)
cp -R "$skill/examples/bookshelf" "$demo/bookshelf"
cd "$demo/bookshelf"
python3 "$skill/references/store.py" init wiki/books
python3 "$skill/references/precheck.py" page wiki/books --strict
python3 "$skill/references/schema.py" --report wiki/books
printf '%s\n' "$PWD/wiki/books/_report.html"
```

用浏览器打开最后输出的文件，或直接读[示例笔记](skill/auto-wiki-cn/examples/bookshelf/wiki/books/书架.md)。生成和浏览图谱都不需要模型，也不需要联网。移动时请带上同级的 `_report/` 目录。用 Obsidian 时打开整个 `bookshelf` 目录。

</details>

## 什么样的新证据会改变判断？

- **多了一篇报道**：如果三篇报道都引自同一份公告，保留转述关系，核对数字时只算一份原始依据。报道中的独立采访可以另记。
- **同一个数字变了**：先核对单位、统计范围和时间。明确的修订按发布版本保留，不能把材料发布日期、事件发生日和入库日当成同一天。
- **两份研究结论相反**：先看研究对象和样本期是否相同。确实无法判断时，并列两种说法，标记 `contested`，写清还缺什么证据。
- **年底回顾一件事**：计划、正式发布、有人实际使用，分别需要什么证明？如果只有发布公告，就写到“已发布”，不要替它补上使用效果。

这就是 Auto-Wiki 所说的“编译”：检索帮你找到原文，编译则把读过之后的比较和判断写回去。只需要读一次的材料，直接让助手总结就好。

## 八种用法

可以直接说要做什么，也可以点名模式。下表是给助手的指令，不是终端命令。

| 你想做什么 | 模式 | 做完后有什么 |
| --- | --- | --- |
| 先看看旧笔记怎样整理 | [`survey`](skill/auto-wiki-cn/references/survey-protocol.md) | 默认只读目录结构和文件元数据，给出建议，不改文件 |
| 建第一个库或增加领域 | [`init`](skill/auto-wiki-cn/references/init-protocol.md) | 确认方案后建库，有材料时用真实问题检验首轮整理结果 |
| 按清单找公开资料 | [`source`](skill/auto-wiki-cn/references/source-protocol.md) | 带出处的笔记放入 `Inbox/raw/`，不直接写入 wiki |
| 把新材料和旧判断对读 | [`ingest`](skill/auto-wiki-cn/references/ingest-protocol.md) | 更新已有页、补充来源、记录数值和分歧 |
| 只问一次 | [`query`](skill/auto-wiki-cn/references/query-protocol.md) | 回答附相关页面，说明缺少的依据 |
| 接下来都先查这个领域 | [`recall`](skill/auto-wiki-cn/SKILL.md) | 本次对话持续优先查库；新对话可重新指定 |
| 检查资料库 | [`lint`](skill/auto-wiki-cn/references/lint-protocol.md) | 默认查结构、断链和过时页面；按需再查矛盾、重复与缺口 |
| 补研究缺口 | [`deep-dive`](skill/auto-wiki-cn/SKILL.md) | 先列缺口，确认范围后再搜索，确认来源后才写入 wiki |

<details>
<summary><strong>存储、校验、领域扩展与导出</strong></summary>

- **文件**：[页面格式](skill/auto-wiki-cn/references/wiki-format.md)使用 Markdown、YAML 和 `[[双向链接]]`。每个领域有导航页、各类型的 `_index.md`、约定 `_ontology.md` 与变更日志 `log.md`。数值、状态历史、事件和关系见 [SQLite 存储说明](skill/auto-wiki-cn/references/storage-spec.md)。
- **维护**：[`precheck.py`](skill/auto-wiki-cn/references/precheck.py) 检查页面格式，不能代替事实核查。[`regen_index.py`](skill/auto-wiki-cn/references/regen_index.py) 重建导航和分类索引，大库可用 [SQLite FTS5 全文检索](skill/auto-wiki-cn/references/scaling.md)。
- **领域**：[阅读笔记](skill/auto-wiki-cn/seeds/reading-notes.md)和 [FIBO 养老金](skill/auto-wiki-cn/seeds/fibo-pensions.md)提供起步词表。可以[自定义种子](skill/auto-wiki-cn/seeds/README.md)或接入[外部校验器](skill/auto-wiki-cn/validators/fibo-mcp.md)，不用改通用技能。
- **交换**：[`export_okf.py`](skill/auto-wiki-cn/references/export_okf.py) 导出 [OKF](https://github.com/GoogleCloudPlatform/knowledge-catalog) 目录。导出结果不保留完整的历史和关系类型，不能替代备份。
- **版本**：当前维护的是中文版技能。英文使用说明见下方，[旧版英文技能](archive/README.md)已归档，停在 v0.3.0。

</details>

</details>

## English

**What did we know when we wrote the first brief?** Auto-Wiki teaches a file-capable agent to compare new sources with an existing research wiki. It keeps analysis in Markdown and observations, events and history in SQLite. You can use it without a vector database, Obsidian or TaskKit.

In the [September brief](skill/auto-wiki-cn/examples/payrolls/brief-v1.md), August payroll gains exceeded July's by **53,000 jobs**. The [October revision](skill/auto-wiki-cn/examples/payrolls/brief-v2.md) raised both estimates, but July rose more. The gap narrowed to **15,000**. Update the analysis, keep the original brief and cite the release available on the date in question.

**Install:** Follow the [shell commands above](#安装) with Python 3.10+ and the maintained [Chinese skill](skill/auto-wiki-cn/SKILL.md). For Codex, use `$HOME/.agents/skills`; for Claude Code, use `$HOME/.claude/skills`. Install the entire folder as `auto-wiki`. Launch the agent with the virtual environment active, in a separate workspace. The [English skill v0.3.0](archive/README.md) is archived, not the current release.

**Try it:** Ask the agent to run `auto-wiki survey` for a read-only inventory, or `auto-wiki init` to propose a new wiki. After you approve, have it ingest a source. Start another chat and ask which document supports a claim. [Replay the payroll example](skill/auto-wiki-cn/examples/payrolls/README.md#english-walkthrough) with four public sources, or explore the [bookshelf example](skill/auto-wiki-cn/examples/bookshelf/).

**Offline graph:** Keep `_report.html` and its adjacent `_report/` directory together. The generator reuses static CSS and JavaScript and updates only changed files. HTTP uses `data.json`; opening the report directly uses a local script wrapper of the same data.

**With [TaskKit](https://github.com/abuttoncc/agent-taskkit):** keep the brief, handoff and delivery history in `projects/fed-review/`. Keep the evidence in `wiki/macro/`, where another task can use it. The agent works with both sets of files on request; neither tool runs a background sync.

| When you want to… | Ask the agent to… |
| --- | --- |
| Start a wiki | `survey` an existing folder without reading the contents by default, or `init` a domain after confirming the plan. |
| Add material | `source` collects notes in `Inbox/raw/`. Use `ingest` to compare them with existing pages and record revisions or disputes. |
| Look something up | `query` answers once with citations. `recall` consults the wiki first throughout the conversation. |
| Review the evidence | `lint` checks structure and optionally reviews meaning. `deep-dive` proposes gaps, then requests approval before research and ingestion. |

## 设计与致谢 · Further reading

[为什么要编译](docs/why-compilation.md) · [LLM Wiki](docs/llmwiki-pattern.md) · [人物研究](docs/person-as-ontology.md) · [设计依据与参考文献](docs/design-references.md) · [归档说明](archive/README.md)

感谢 [autoresearch](https://github.com/karpathy/autoresearch)、[FIBO](https://spec.edmcouncil.org/fibo/)、[fibo-mcp](https://github.com/NeuroFusionAI/fibo-mcp)、[Nuwa Skill](https://github.com/alchaincyf/nuwa-skill) 和 [Obsidian](https://obsidian.md/) 给项目的启发。想了解另一种使用 Auto-Wiki 的工作区，参见 [Burrow](https://github.com/abuttoncc/Burrow)。
