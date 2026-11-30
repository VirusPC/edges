---
metadata:
  edges-type: task
  edges-updated-at: '2026-11-30T17:37:55.841Z'
  edges-title: 结合运行监控与日复盘，让 Edges 自进化
  edges-tasks-status: backlog
  edges-task-priority: none
name: 结合运行监控与日复盘让_edges_自进化
description: >-
  把 Agent 运行痕迹和日复盘收成一条闭环，让 Edges 能根据实际跑出来的情况改进自己。痕迹可以来自 Langfuse，也可以只来自本地
  session。
---

**背景：**
2026-11-30，在 edges#140 合入、0.7.0 发布之后，peng cheng 提出：把 Edges 里已有的 Langfuse Agent 客户端监控 skill 和日复盘 skill 结合起来，共同构成一个让 Edges 系统自进化的系统，并要求先记录成任务卡、先不展开设计。随后补充：做法要灵活，不一定依赖 Langfuse，也可以依赖本地 session 会话。
- 现状：框架里已有把编码 Agent / Grok Bot 会话追踪进（自建）Langfuse 的 skill；公开大脑里已有日复盘、周复盘例程（回看对话并沉淀候选）。两者目前基本是分开的。Routine 模块已经有稳定的 name 属性：入口是 `routines/<name>/INDEX.md`，frontmatter 里的 `name` 为必填、稳定的小写 kebab-case，创建后不可更改。
- 约束：Langfuse 只是一种可选的证据来源，不是前置条件；本地 session 会话同样可以作为输入。
- 设计：2026-11-30 至 2026-12-01 的九轮 grill 已结束，这张卡就是 Edges 的 dream 机制（受控自进化第一期）。dream 是按主机调度的复盘机制：一条 dream 例程只负责一台主机，每天按例程时刻跑，路径由用户在 Session 与 Langfuse 中显式二选一，产出开 PR 的改进候选，不自动合并。详见 ADR 0061；ADR 0034 Decision #7 已由 ADR 0061 修订。
- 技能包装：观察、复盘和创建例程分成三个对外公开 skill，作为附加技能包，不并进作为基础能力的 edges，也不融成一个 skill。对外将是 edges、edges-onboarding、edges-observe、edges-dream，以及只创建 dream 例程的 edges-create-dream-routine。单独用这个名字，是为了突出整个自进化循环。edges-observe 接替 edges-langfuse-agent-tracing，负责写入运行痕迹并按时间窗读出，两个后端由例程二选一；下次发版硬切断旧名，不留别名。edges-dream 可单独加载跑一次，例程按时刻调用不是唯一用法；它调用 observe 取痕迹，做路径内去重，出改进候选，并走现有笔记和任务出口。创建 dream 例程不塞进 edges-dream，也不是通用书写例程的入口。公开大脑日复盘不是第四个节点，是已在跑的一条例程，以后改为调用 edges-dream。人合并候选 PR 才算采纳。
- 结果落点：原始痕迹只留主机本地、不进 git，框架另定本地目录约定，不把 `/workspace/daily-scan/` 当框架约定。当天复盘正文和清单写在例程所在仓库的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/` 下，例如 `.edges/dream/daily-conversation-deposit/2026-12-01T05-00-00+08-00/`。时间为该次运行的开始时刻，用该例程所负责主机的本地时区，并在目录名里写出偏移；把 ISO 8601 里的冒号改成连字符，以便做目录名。改进候选、笔记、任务仍写被改对象的原路径并开到所属仓。公开大脑现有 `retrospectives/daily` 第一期要搬进对应 routine 目录；已有按日文章没有精确开始时刻时，用当时日程 05:00（Asia/Shanghai）补成同样格式，例如 `2026-11-15T05-00-00+08-00`；原处留下说明或重定向；接入后正文不再写回旧路径。
- 并入的卡：2026-12-01 起，框架仓 Project Memory 项目下的「把日复盘沉淀为 dream 机制」（2026-11-17）并入本卡。那张卡的背景是：日复盘是 Grok Bot 上的一个助手例程，每天 05:00（Asia/Shanghai）回看过去 24 小时各助手的对话，按仓库根 AGENTS.md 判断哪些该沉淀为笔记、任务或记忆，先交人确认再入库，成果原先写在公开大脑的每日复盘目录下；它只是个人用法，没有沉淀进框架。那张卡的目标是把这套做法提炼成框架里通用的 dream，任何作用域都能按同一套规则定期回看材料、整理并经 PR 入库，日复盘改为调用这套机制。它留下的三个待定问题已在本卡的 grill 里答完：日复盘的对话输入与原 dream 定义里的组合树材料怎么合，答案是第一期只做复盘，组合树整理留到以后；dream 放进框架核心，由附加技能包提供 edges-observe、edges-dream 和 edges-create-dream-routine；与其他 dream 卡的关系见下一条。
- 已覆盖的卡：同一项目下的「dream — 自动整理对话记忆并产生知识」（2026-09-27）要的是对话记忆到可复用知识的出口。第一期由 dream 例程继续沿用日复盘现有的笔记与任务路径承担这一出口，不另做一套，那张卡已注明由本卡第一期覆盖后关闭。
- 非目标：第一期不做从工作空间 Compose 入口自下而上整理组合树和提升，那是 dream 以后可以做的事；不以「主分支没有新提交」跳过运行；不把公开大脑里「建立产物间自动流转的 dream 机制」（2026-11-15）并进本卡，那张卡留在大脑仓，等框架 edges-dream 可调用后再接；不把整份日复盘 skill 搬进框架作为前置；不把观察、复盘和创建例程融成一个 skill；不把这三个附加 skill 并进 edges；不把 edges-create-dream-routine 做成通用书写例程的入口。
- 关联：ADR 0061、ADR 0034、ADR 0054（随包入口将在实现和发版时一并修订）；公开大脑的日复盘 / 周复盘 skill；将由 edges-observe 接替的 `edges-langfuse-agent-tracing`；此前要把公开大脑复盘 skill 移到框架仓的事项。

**目标：**
Edges 能根据自己的实际运行痕迹做复盘，并把结论反馈到 skill、记忆和规则上，形成可重复的自进化闭环。运行痕迹可以来自 Langfuse 追踪，也可以只来自本地 session；两路都用时，由同一仓库里的不同 dream 例程分别承担。

**动作：**
在框架仓实现并随包提供三个附加公开 skill：edges-observe 接替 edges-langfuse-agent-tracing，负责写入运行痕迹并按时间窗读出，Langfuse 与本地 session 是两个后端；edges-dream 可单独加载跑一次，也可由例程按时刻调用，它调用 observe 取痕迹，在路径内部去重，提出改进候选，并走现有笔记和任务出口；edges-create-dream-routine 只负责在仓库里创建 dream 例程，必须让用户显式选择主机、时刻和路径，路径不预选也没有 both，生成的例程调用 edges-dream。下次发版时硬切断旧名 edges-langfuse-agent-tracing，不留别名；发 npm 须另经用户点头，本设计阶段不发版。复盘正文和清单写在例程所在仓库的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/` 下，时间为该次运行的开始时刻，用该例程所负责主机的本地时区并写出偏移，把冒号改成连字符。改进候选、笔记和任务仍写在被改对象的原路径，并开到所属仓库的 main，不自动合并。把公开大脑每天 05:00（Asia/Shanghai）的日复盘例程经 PR 改为调用已发布版本的 edges-dream，由用户显式选一条路径，时刻保持 05:00；把它现有 `retrospectives/daily` 下的历史文章一并搬进对应 routine 目录，已有按日文章没有精确开始时刻时，用当时日程 05:00 补成同样格式，例如 `2026-11-15T05-00-00+08-00`，并在原处留下说明或重定向。在至少两台主机上真实跑通两条路径：一条走 Session，一条走 Langfuse，连续自动跑三天，并至少产生一份合规的改进候选 PR，核对第二天不会对未合并的同一改进重复开 PR。实现和发版时同步修订 ADR 0054 与随包技能说明。

**完成标准：**
- [ ] 三个新的公开 skill（edges-observe、edges-dream、edges-create-dream-routine）进入一个已发布的框架版本。edges-observe 要有接入与按时间窗拉取的约定测试。用 edges-create-dream-routine 在真实仓库里创建一条 dream 例程，必须显式选主机、时刻和路径，路径不预选也没有 both。edges-dream 用自动化测试覆盖缺口记录和路径内去重。发 npm 须另经用户点头，本设计阶段不发版。
- [ ] 至少两台主机、两条例程，一条 Session、一条 Langfuse，各自真实读到来源（Langfuse 路径要能拉到 observe 写入的痕迹），连续自动跑三天。
- [ ] 至少一份真实候选 PR 通过四项核对：写在原路径、开到所属仓 main、没有被自动合并、当日清单引用了它；第二天不对未合并的同一改进重复开 PR。
- [ ] 公开大脑 05:00 日复盘经 PR 改为调用已发布版本的 edges-dream，显式选一条路径，时刻仍是 05:00；正文写到 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`，例如 `2026-12-01T05-00-00+08-00`；历史从 `retrospectives/daily` 一并搬家，缺开始时刻的按当时日程 05:00（Asia/Shanghai）补成同样格式，例如 `2026-11-15T05-00-00+08-00`，并在原处留下说明或重定向。接入后真实产出至少一份当日复盘（引用候选或写明没有候选），这条可算两条例程之一。
