---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化或 dream 时打开：附加技能包是 edges-observe、edges-dream 和单独的创建例程
  skill（名称待定），不并进 edges；复盘正文写在 .edges/dream/<routine-name>/，公开大脑
  retrospectives/daily 第一期要搬家；一条例程一台主机，路径显式二选一。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-12-01T01:24:49+08:00'
  edges-username: Cheng Peng
  edges-email: 30697592+VirusPC@users.noreply.github.com
---

受控自进化第一期就是 Edges 的 dream 机制。dream 是按主机调度的复盘机制。观察、复盘和创建例程分成三个对外公开 skill，作为附加技能包，不并进作为基础能力的 edges，也不融成一个 skill。对外公开 skill 将是：edges、edges-onboarding、edges-observe、edges-dream，以及一个创建例程 skill（对外名称待第九轮）。edges-observe 接替 edges-langfuse-agent-tracing，负责写入运行痕迹并按时间窗读出；Langfuse 与本地 session 是两个后端，例程二选一选的是哪个后端；下次发版硬切断旧名，不留别名。edges-dream 可单独加载跑一次，例程按时刻调用它不是唯一用法；它调用 observe 取痕迹，做路径内去重，出改进候选，并走现有笔记和任务出口。创建 routine 文件是另一件事，不塞进 edges-dream。公开大脑日复盘不是第四个节点，是已在跑的一条例程，以后改为调用 edges-dream。人合并候选 PR 才算采纳。一条 dream 例程只负责一台主机；同一仓库可以有多条，分别对应不同主机和时刻。每一条例程由用户显式二选一，不设默认，也不提供 both。第一期每条例程按自己的时刻每天跑一次，框架默认本地 04:00，现有公开大脑 05:00 例程不必改时刻；不沿用「主分支没新提交就跳过」。原始运行痕迹只留主机本地、不进 git，框架另定本地目录约定，不把 /workspace/daily-scan/ 当框架约定。当天复盘正文和清单写在例程所在仓库的 `.edges/dream/<routine-name>/` 下，目录名等于该例程已有的 name 属性；公开大脑现有 retrospectives/daily 第一期要搬进对应例程目录，接入后不再写回旧路径。改进候选、笔记、任务仍写被改对象的原路径并开到所属仓。Routine 模块已经有稳定的 name 属性（入口 routines/<name>/INDEX.md，frontmatter 的 name 为必填小写 kebab-case，创建后不可改），第一期直接用，不必再加字段。三个新 skill 都要进入一个已发布的框架版本并配测试；用新的创建例程 skill 在真实仓库里创建例程，必须显式选主机、时刻和路径。至少两台主机、两条例程（一条 Session、一条 Langfuse）连续自动跑三天；至少一份真实候选 PR 通过四项核对，第二天不对未合并的同一改进重复开 PR。创建例程 skill 的对外名称，以及 `.edges/dream/<routine-name>/` 下如何按日期分层和历史怎么搬，待第九轮再写成完成标准定稿。从工作空间 Compose 入口自下而上整理组合树并经 PR 提升，仍是 dream 以后可以做的事，不在第一期。框架仓「把日复盘沉淀为 dream 机制」（2026-11-17）已并入观察项目的自进化卡；「dream — 自动整理对话记忆并产生知识」（2026-09-27）视为第一期已覆盖并关闭；公开大脑的「建立产物间自动流转的 dream 机制」（2026-11-15）留在大脑仓，不并入。

**Why:** 2026-11-30 至 2026-12-01 peng cheng 在 grill 前八轮确认了这些取舍。第八轮改选单独公开创建例程 skill，并要求公开大脑 retrospectives/daily 搬家、按例程名分目录。Q20、Q21 的选项文案随包装和落点做了一致性修正，不算新的取舍。若只留在对话里，后续 Agent 仍可能按「创建例程走 edges、不另开公开 skill」「第一期不搬 retrospectives/daily」或「用 edges 创建例程」去实现。

**How to apply:** 设计或实现观察项目下的自进化任务卡时，按 ADR 0061 和术语表里的「dream」「dream 例程」「运行痕迹」「闭环捕获」「Harness 改进候选」「框架随包技能」「Routine」执行。创建例程必须走单独的公开 skill，让用户显式选择 session 或 langfuse，不要预选默认，不要提供 both。不要把观察、复盘和创建例程融成一个 skill，也不要把这三个附加 skill 并进 edges。不要让一条 dream 例程绑定多台主机。不要对 Session 与 Langfuse 做跨源合并。Langfuse 不是前置条件。第一期不要做组合树整理和提升，也不要以主分支有无新提交决定是否运行。复盘正文写到 `.edges/dream/<routine-name>/`，用已有的 routine name，不要再加一个名称字段；第一期要搬公开大脑现有 retrospectives/daily，不要把正文继续写回旧目录。原始痕迹不进 git，不要把 /workspace/daily-scan/ 当框架约定。dream 相关的新需求沿用自进化卡，不要重开已取消的 2026-11-17、2026-09-27 两张卡，也不要改动公开大脑的 2026-11-15 卡。本卡的动作与完成标准等第九轮定下创建例程 skill 名称和目录分层后再写成定稿。若翻案，更新本条同一 slug，并修订 ADR 0061。
