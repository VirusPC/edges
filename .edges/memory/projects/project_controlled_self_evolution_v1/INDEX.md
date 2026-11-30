---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化或 dream 时打开：dream 是按主机调度的复盘机制，组合树整理不在第一期，每天按例程跑；一条 dream
  例程只负责一台主机，路径由用户在 session 与 langfuse 中显式二选一，不设默认、不提供 both；候选写在所属仓库原路径并开 PR
  采纳；2026-11-17 卡已并入自进化卡，2026-09-27 卡视为已覆盖。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-12-01T00:52:58+08:00'
  edges-username: Cheng Peng
  edges-email: 30697592+VirusPC@users.noreply.github.com
---

受控自进化第一期就是 Edges 的 dream 机制。dream 是按主机调度的复盘机制：闭环捕获由 dream 例程承担，出口是 skill、记忆或规则、例程定义的改进候选；框架代码只记任务。候选写在被改文件所属仓库的原路径，开到该仓 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，但是两条独立沉淀路径，不对两路做跨源合并。框架提供 dream skill，以及一个能在当前仓库里创建 dream 例程的 skill；创建出的例程调用前者。一条 dream 例程只负责一台主机；同一仓库可以有多条，分别对应不同主机和时刻。每一条例程由用户在 session 与 langfuse 中显式二选一，不设默认，也不提供 both；需要两条都用时，再创建另一条例程。第一期每条例程按自己的时刻每天跑一次，框架默认本地 04:00，现有公开大脑 05:00 例程不必改；不沿用「主分支没新提交就跳过」。从工作空间 Compose 入口自下而上整理组合树并经 PR 提升，仍是 dream 以后可以做的事，不在第一期。核心是改框架，不是改公开大脑。现有日复盘是其中一条 dream 例程，继续写笔记、任务和当日复盘，并调用 dream skill。ADR 0034 Decision #7 与术语表已按此改写，并注明由 ADR 0061 修订。框架仓「把日复盘沉淀为 dream 机制」（2026-11-17）已并入观察项目的自进化卡并按合并取消关闭；「dream — 自动整理对话记忆并产生知识」（2026-09-27）视为第一期已覆盖并关闭；公开大脑的「建立产物间自动流转的 dream 机制」（2026-11-15）留在大脑仓，不并入。

**Why:** 2026-11-30 至 2026-12-01 peng cheng 在 grill 前六轮确认了这些取舍。第五轮明确这就是 dream 机制；第六轮选择扩大 dream 定义而不是第一期就做组合树整理，也不把组合树整理改名，并按推荐处理旧卡。路径选择上，用户纠正为二选一、不提默认、不提供 both。若只留在对话里，后续 Agent 仍可能按「dream 就是整理组合树」「主分支没新提交就跳过」或「例程可配置 both、默认 Session」去实现，或者重开已关闭的 dream 卡。

**How to apply:** 设计或实现观察项目下的自进化任务卡时，按 ADR 0061 和术语表里的「dream」「dream 例程」「运行痕迹」「闭环捕获」「Harness 改进候选」执行。创建例程时必须让用户显式选择 session 或 langfuse，不要预选默认，不要提供 both。不要让一条 dream 例程绑定多台主机。不要对 Session 与 Langfuse 做跨源合并。Langfuse 不是前置条件。第一期不要做组合树整理和提升，也不要以主分支有无新提交决定是否运行。dream 相关的新需求沿用自进化卡，不要重开已取消的 2026-11-17、2026-09-27 两张卡，也不要改动公开大脑的 2026-11-15 卡。本卡的动作与完成标准在第七轮定下后再写。若翻案，更新本条同一 slug，并修订 ADR 0061。
