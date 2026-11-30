---
metadata:
  edges-type: task
  edges-updated-at: '2026-11-30T14:12:44.580Z'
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
- 非目标：不是 CONTEXT.md 里那个「自下而上整理 Compose 组合树」的 dream 机制；不并入已有卡「把日复盘沉淀为 dream 机制」。
- 关联：公开大脑的日复盘 / 周复盘 skill；框架公开 skill `edges-langfuse-agent-tracing`；此前要把公开大脑复盘 skill 移到框架仓的事项。

**目标：**
Edges 能根据自己的实际运行痕迹做复盘，并把结论反馈到 skill、记忆和规则上，形成可重复的自进化闭环。运行痕迹可以来自 Langfuse 追踪，也可以只来自本地 session，或两者一起用。
