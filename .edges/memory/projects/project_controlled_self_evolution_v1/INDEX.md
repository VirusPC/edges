---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化或 dream 时打开：这就是 dream；一条 dream 例程只负责一台主机，路径由用户在 session 与
  langfuse 中显式二选一，不设默认、不提供 both；候选写在所属仓库原路径并开 PR 采纳；ADR 0034 的 dream 定义待后续轮次修订。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-12-01T00:42:01+08:00'
---

受控自进化第一期就是 Edges 的 dream 机制。闭环捕获由 dream 例程承担，出口是 skill、记忆或规则、例程定义的改进候选；框架代码只记任务。候选写在被改文件所属仓库的原路径，开到该仓 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，但是两条独立沉淀路径，不对两路做跨源合并。框架提供 dream skill，以及一个能在当前仓库里创建 dream 例程的 skill；创建出的例程调用前者。一条 dream 例程只负责一台主机；同一仓库可以有多条，分别对应不同主机和时刻。每一条例程由用户在 session 与 langfuse 中显式二选一，不设默认，也不提供 both；需要两条都用时，再创建另一条例程。时刻可指定，框架默认本地 04:00，现有公开大脑 05:00 例程不必改。核心是改框架，不是改公开大脑。现有日复盘是其中一条 dream 例程，继续写笔记、任务和当日复盘，并调用 dream skill。ADR 0034 Decision #7 与术语表中原先「整理组合树」的 dream 定义将在后续 grill 轮次修订；在修订完成前，调度与捕获以 ADR 0061 为准。

**Why:** 2026-11-30 至 2026-12-01 peng cheng 在 grill 前五轮确认了这些取舍。第五轮明确这就是 dream 机制，要回头修订 ADR 0034，并评估是否并入「把日复盘沉淀为 dream 机制」等已有卡。路径选择上，用户纠正为二选一、不提默认、不提供 both。若只留在对话里，后续 Agent 仍可能按「这不是 dream」或「例程可配置 both、默认 Session」去实现。

**How to apply:** 设计或实现这张观察项目任务卡时，按 ADR 0061 和术语表里的「dream」「dream 例程」「运行痕迹」「闭环捕获」「Harness 改进候选」执行。创建例程时必须让用户显式选择 session 或 langfuse，不要预选默认，不要提供 both。不要让一条 dream 例程绑定多台主机。不要对 Session 与 Langfuse 做跨源合并。Langfuse 不是前置条件。ADR 0034 Decision #7 的正文尚未改写，不要在本场后续轮次作出决定之前自行改写或并卡。怎么修订「整理组合树」和「主分支有新提交才运行」，以及与 2026-11-17、2026-09-27、公开大脑 2026-11-15 等 dream 卡的关系，等后续 grill 轮次补进同一 ADR。完成标准也等这些项定下后再写。若翻案，更新本条同一 slug，并修订 ADR 0061。
