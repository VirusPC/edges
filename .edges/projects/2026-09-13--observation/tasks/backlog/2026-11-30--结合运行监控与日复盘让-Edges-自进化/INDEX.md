---
metadata:
  edges-type: task
  edges-updated-at: '2026-11-30T16:52:42.143Z'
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
- 现状：框架里已有把编码 Agent / Grok Bot 会话追踪进（自建）Langfuse 的 skill；公开大脑里已有日复盘、周复盘例程（回看对话并沉淀候选）。两者目前基本是分开的。
- 约束：Langfuse 只是一种可选的证据来源，不是前置条件；本地 session 会话同样可以作为输入。
- 设计：2026-11-30 至 2026-12-01 的 grill 已确认，这张卡就是 Edges 的 dream 机制（受控自进化第一期）。dream 是按主机调度的复盘机制：一条 dream 例程只负责一台主机，每天按例程时刻跑，调用框架随包的 dream skill，路径由用户在 Session 与 Langfuse 中显式二选一，产出开 PR 的改进候选，不自动合并。详见 ADR 0061；ADR 0034 Decision #7 已由 ADR 0061 修订。
- 并入的卡：2026-12-01 起，框架仓 Project Memory 项目下的「把日复盘沉淀为 dream 机制」（2026-11-17）并入本卡。那张卡的背景是：日复盘是 Grok Bot 上的一个助手例程，每天 05:00（Asia/Shanghai）回看过去 24 小时各助手的对话，按仓库根 AGENTS.md 判断哪些该沉淀为笔记、任务或记忆，先交人确认再入库，成果在公开大脑的每日复盘目录下；它只是个人用法，没有沉淀进框架。那张卡的目标是把这套做法提炼成框架里通用的 dream，任何作用域都能按同一套规则定期回看材料、整理并经 PR 入库，日复盘改为调用这套机制。它留下的三个待定问题已在本卡的 grill 里答完：日复盘的对话输入与原 dream 定义里的组合树材料怎么合，答案是第一期只做复盘，组合树整理留到以后；dream 放进框架核心，由框架提供 dream skill 和创建 dream 例程的 skill；与其他 dream 卡的关系见下一条。
- 已覆盖的卡：同一项目下的「dream — 自动整理对话记忆并产生知识」（2026-09-27）要的是对话记忆到可复用知识的出口。第一期由 dream 例程继续沿用日复盘现有的笔记与任务路径承担这一出口，不另做一套，那张卡已注明由本卡第一期覆盖后关闭。
- 非目标：第一期不做从工作空间 Compose 入口自下而上整理组合树和提升，那是 dream 以后可以做的事；不以「主分支没有新提交」跳过运行；不把公开大脑里「建立产物间自动流转的 dream 机制」（2026-11-15）并进本卡，那张卡留在大脑仓，等框架 dream skill 可调用后再接；不把整份日复盘 skill 搬进框架作为前置。
- 关联：ADR 0061、ADR 0034；公开大脑的日复盘 / 周复盘 skill；框架公开 skill `edges-langfuse-agent-tracing`；此前要把公开大脑复盘 skill 移到框架仓的事项。

**目标：**
Edges 能根据自己的实际运行痕迹做复盘，并把结论反馈到 skill、记忆和规则上，形成可重复的自进化闭环。运行痕迹可以来自 Langfuse 追踪，也可以只来自本地 session；两路都用时，由同一仓库里的不同 dream 例程分别承担。
