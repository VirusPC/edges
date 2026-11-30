---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化、日复盘与运行痕迹闭环时打开：第一期是受控自进化；日复盘做闭环捕获并只跟每天同一轮跑；出口是
  skill、记忆或规则、例程的改进候选，由开到 main 的 PR 采纳；必须先写成框架随包 skill。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-11-30T23:06:36+08:00'
---

受控自进化第一期：日复盘做闭环捕获，出口是 skill、记忆或规则、例程定义的改进候选；框架代码只记任务。候选写成文件并开到 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，缺一就在「范围」写缺口。第一期只跟日复盘每天同一轮捕获。必须先写成框架随包 skill，日复盘再调用它；核心是改框架，不是改公开大脑。

**Why:** 2026-11-30 peng cheng 在 grill 前两轮确认了这些取舍。第一轮：落地已有术语「受控自进化」，日复盘继续承担捕获并扩大输入，第一期只提出 harness 改进候选。第二轮：采纳路径沿用日复盘现有的 PR 审阅；两路来源对等；每天只跟日复盘跑同一轮，不另开例程，也不把随时补跑写成完成标准；实现必须先写成框架随包 skill。若只留在对话里，后续 Agent 会把这张卡做成 dream、跳过捕获直接改代码，或把实现写进公开大脑而不是框架。重复痕迹、默认定时、候选文件路径与所属仓库、框架 skill 的职责边界尚未定下。

**How to apply:** 设计或实现这张观察项目任务卡时，按 ADR 0061 和术语表里的「运行痕迹」「闭环捕获」「Harness 改进候选」执行。不要并入 dream 或「把日复盘沉淀为 dream 机制」。不要把整份日复盘 skill 搬家当作本卡前置。Langfuse 不是前置条件。尚未定下的细节等后续 grill 轮次补进同一 ADR。若翻案，更新本条同一 slug，并修订 ADR 0061。
