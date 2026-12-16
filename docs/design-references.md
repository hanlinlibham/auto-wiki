# 设计依据与参考文献 · Design notes

[返回首页](../README.md) · [English](#design-rationale)

Auto-Wiki 的出发点是一个可以在日常研究中检验的假设：同一问题会反复出现，第一次读材料时就把结论、依据和分歧整理好，下一次就不必从头比较。这个假设适合持续更新的课题；对只读一次的材料，维护页面的成本未必划算。

以下是项目对相关思想的借鉴。表中的设计选择由项目作出，不是原作者对软件实现的要求。

| 来源 | 在项目中的用法 | 文献 |
|---|---|---|
| 蒯因：存在＝约束变项的值 | 建页前先说明它能回答哪个问题 | W. V. O. Quine, "On What There Is," *Rev. Metaphys.*, vol. 2, no. 5, pp. 21–38, 1948. |
| 克里普克：刚性指称 | 明年同名仍指同一对象才算实体；描述不是名字 | S. A. Kripke, *Naming and Necessity*. Cambridge, MA, USA: Harvard Univ. Press, 1980.（1970 讲演） |
| 塞尔：制度事实 | 用具体事件记录机构身份的变化 | J. R. Searle, *The Construction of Social Reality*. New York, NY, USA: Free Press, 1995. |
| Guarino & Welty：元性质（OntoClean） | 区分机构本身与它在某项安排中承担的角色 | N. Guarino and C. Welty, "Evaluating ontological decisions with OntoClean," *Commun. ACM*, vol. 45, no. 2, pp. 61–65, Feb. 2002. |
| 西德尔：四维持存（工程同源：双时态数据库） | 退役不删除：旧结论是时间轴上的一段，封存不销毁 | T. Sider, *Four-Dimensionalism: An Ontology of Persistence and Time*. Oxford, U.K.: Oxford Univ. Press, 2001. |
| 波普尔：可证伪 + 世界3 | 说明什么证据会推翻判断；把分析与底层事实分开 | K. R. Popper, *Logik der Forschung*. Wien, Österreich: Julius Springer, 1934.〔德文原版〕<br>K. R. Popper, *Objective Knowledge: An Evolutionary Approach*. Oxford, U.K.: Clarendon Press, 1972. |
| Rissanen：最短描述长度（MDL） | 新页必须引入新的独立方向，否则并回旧页 | J. Rissanen, "Modeling by shortest data description," *Automatica*, vol. 14, no. 5, pp. 465–471, Sep. 1978. |

## Design rationale

The working hypothesis behind Auto-Wiki is that writing down a comparison once can save repeated work when a question comes up again. The design choices below are the project's interpretation of these works, not implementation rules prescribed by their authors.

| Source | How it lands here | Reference |
|---|---|---|
| Quine: to be is to be the value of a bound variable | A page is created only if you can name the query it answers | W. V. O. Quine, "On What There Is," *Rev. Metaphys.*, vol. 2, no. 5, pp. 21–38, 1948. |
| Kripke: rigid designation | An entity must still denote the same thing under the same name next year | S. A. Kripke, *Naming and Necessity*. Cambridge, MA, USA: Harvard Univ. Press, 1980. (Lectures 1970.) |
| Searle: institutional facts | Identity changes of institutional entities require an event to stamp them | J. R. Searle, *The Construction of Social Reality*. New York, NY, USA: Free Press, 1995. |
| Guarino & Welty: meta-properties (OntoClean) | Institutions and roles must not be conflated; anti-rigid roles cannot subsume rigid types | N. Guarino and C. Welty, "Evaluating ontological decisions with OntoClean," *Commun. ACM*, vol. 45, no. 2, pp. 61–65, Feb. 2002. |
| Sider: four-dimensional persistence (engineering analogue: bitemporal databases) | Retire, never delete: a superseded conclusion is a temporal part, sealed rather than destroyed | T. Sider, *Four-Dimensionalism: An Ontology of Persistence and Time*. Oxford, U.K.: Oxford Univ. Press, 2001. |
| Popper: falsifiability + World 3 | Claims state what would refute them; analysis pages are derived views, safe to delete | K. R. Popper, *Logik der Forschung*. Wien, Österreich: Julius Springer, 1934. [German original]<br>K. R. Popper, *Objective Knowledge: An Evolutionary Approach*. Oxford, U.K.: Clarendon Press, 1972. |
| Rissanen: minimum description length | A new page must add an independent dimension, otherwise it merges back | J. Rissanen, "Modeling by shortest data description," *Automatica*, vol. 14, no. 5, pp. 465–471, Sep. 1978. |

For related work on compiling logical knowledge bases, see A. Darwiche and P. Marquis, “A knowledge compilation map,” *J. Artif. Intell. Res.*, vol. 17, pp. 229–264, 2002. Auto-Wiki uses “compilation” to describe a research workflow, not an implementation of that formalism.
