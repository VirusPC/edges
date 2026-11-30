---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化、日复盘与运行痕迹闭环时打开：复盘例程一条只负责一台主机，同一仓库可有多条；Session 与 Langfuse
  是两条独立沉淀路径；候选写在所属仓库原路径并开 PR 采纳；框架提供带复盘能力的 skill 和创建例程的 skill。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-12-01T00:34:32+08:00'
---

受控自进化第一期：闭环捕获由复盘例程承担，出口是 skill、记忆或规则、例程定义的改进候选；框架代码只记任务。候选写在被改文件所属仓库的原路径，开到该仓 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，但是两条独立沉淀路径（每台主机的 agent Session 一条，整体 Langfuse 一条），不对两路做跨源合并；理想是二选一，需要时可以组合，由用户决定。框架提供带复盘能力的 skill，以及一个能在当前仓库里创建复盘例程的 skill；创建出的例程调用前者。一条复盘例程只负责一台主机，只处理这台主机上能读到的 agent session；同一仓库可以有多条，分别对应不同主机和时刻。每条例程可配置 session、langfuse 或 both，新建时框架默认只开 Session。时刻可指定，框架默认本地 04:00，现有公开大脑 05:00 例程不必改。核心是改框架，不是改公开大脑。现有日复盘是其中一条复盘例程，继续写笔记、任务和当日复盘，并调用带复盘能力的 skill。

**Why:** 2026-11-30 至 2026-12-01 peng cheng 在 grill 前四轮确认了这些取舍。第四轮虽形式上保留「仍由日复盘同一轮调用」，但明确纠正：Session 可来自不同主机，不同主机上可以有不同 routine；应有一个 skill 在当前仓库里创建 routine，该 routine 调用带复盘能力的 skill；仓库里可以有多条面向不同主机、时刻的例程；一条 routine 只负责一台机子。若只留在对话里，后续 Agent 仍可能按「单一日复盘覆盖所有主机」或「同一次运行远程汇集各机 session」去实现。

**How to apply:** 设计或实现这张观察项目任务卡时，按 ADR 0061 和术语表里的「运行痕迹」「闭环捕获」「复盘例程」「Harness 改进候选」执行。不要并入 ADR 0034 的 dream，也不要并入「把日复盘沉淀为 dream 机制」，除非后续 grill 明确改用 dream 作为正式名称。不要把整份日复盘 skill 搬家当作本卡前置。不要对 Session 与 Langfuse 做跨源合并。Langfuse 不是前置条件。不要让一条复盘例程绑定多台主机。Langfuse 路径如何挂到「一条例程只负责一台主机」上，以及正式名称是否占用 dream，等后续 grill 轮次补进同一 ADR。完成标准也等这些项定下后再写。若翻案，更新本条同一 slug，并修订 ADR 0061。
