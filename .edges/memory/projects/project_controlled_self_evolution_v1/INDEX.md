---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化、日复盘与运行痕迹闭环时打开：Session 与 Langfuse
  是两条独立沉淀路径，不跨源合并；候选写在所属仓库原路径并开 PR 采纳；框架随包 skill 做捕获与候选，日复盘调用它。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-11-30T23:18:28+08:00'
---

受控自进化第一期：日复盘做闭环捕获，出口是 skill、记忆或规则、例程定义的改进候选；框架代码只记任务。候选写在被改文件所属仓库的原路径，开到该仓 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，但是两条独立沉淀路径（每台主机的 agent Session 一条，整体 Langfuse 一条），不对两路做跨源合并；理想是二选一，需要时可以组合，由用户决定。第一期只跟日复盘每天同一轮捕获；时刻可指定，框架默认本地 04:00，现有 05:00 例程不必改。必须先写成框架随包 skill，日复盘再调用它：skill 负责扩大后的捕获、路径内部去重和提出候选。核心是改框架，不是改公开大脑。

**Why:** 2026-11-30 peng cheng 在 grill 前三轮确认了这些取舍。第三轮明确否决把对得上的同一运行自动合成一条：Session 沉淀和 Langfuse 沉淀应保持独立。框架 skill 里的「去重」只作用于同一条路径内部，以及已经落盘或已在未合并 PR 里的候选。若只留在对话里，后续 Agent 仍可能按「同一运行只算一次」去合并两路，或把框架文件写进大脑仓。

**How to apply:** 设计或实现这张观察项目任务卡时，按 ADR 0061 和术语表里的「运行痕迹」「闭环捕获」「Harness 改进候选」执行。不要并入 dream 或「把日复盘沉淀为 dream 机制」。不要把整份日复盘 skill 搬家当作本卡前置。不要对 Session 与 Langfuse 做跨源合并。Langfuse 不是前置条件。用户如何配置来源组合、是否允许两条路径分开触发，以及完成标准，等后续 grill 轮次补进同一 ADR。若翻案，更新本条同一 slug，并修订 ADR 0061。
