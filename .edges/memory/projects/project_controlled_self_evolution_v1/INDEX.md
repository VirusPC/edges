---
name: project_controlled_self_evolution_v1
description: >-
  设计或实现 Edges 受控自进化或 dream 时打开：附加技能包是 edges-observe、edges-dream 和只创建 dream 例程的
  edges-create-dream-routine；复盘正文写在
  .edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/，例如
  2026-12-01T05-00-00+08-00；公开大脑 retrospectives/daily 第一期要搬家；完成标准已写入任务卡。
metadata:
  edges-title: 受控自进化第一期的范围与出口
  edges-type: project
  edges-origin-session-id: 1a95cf8d-8385-48a3-a98f-99657c717baa
  edges-agent-client: cursor
  edges-updated-at: '2026-12-01T01:37:56+08:00'
  edges-username: Cheng Peng
  edges-email: 30697592+VirusPC@users.noreply.github.com
---

受控自进化第一期就是 Edges 的 dream 机制。dream 是按主机调度的复盘机制。观察、复盘和创建例程分成三个对外公开 skill，作为附加技能包，不并进作为基础能力的 edges，也不融成一个 skill。对外公开 skill 将是：edges、edges-onboarding、edges-observe、edges-dream，以及只创建 dream 例程的 edges-create-dream-routine。这样单独命名是为了突出整个自进化循环。edges-observe 接替 edges-langfuse-agent-tracing，负责写入运行痕迹并按时间窗读出；Langfuse 与本地 session 是两个后端，例程二选一选的是哪个后端；下次发版硬切断旧名，不留别名。edges-dream 可单独加载跑一次，例程按时刻调用它不是唯一用法；它调用 observe 取痕迹，做路径内去重，出改进候选，并走现有笔记和任务出口。创建 dream 例程由 edges-create-dream-routine 负责，不塞进 edges-dream，也不是通用书写例程的入口。公开大脑日复盘不是第四个节点，是已在跑的一条例程，以后改为调用 edges-dream。人合并候选 PR 才算采纳。一条 dream 例程只负责一台主机；同一仓库可以有多条，分别对应不同主机和时刻。每一条例程由用户显式二选一，不设默认，也不提供 both。第一期每条例程按自己的时刻每天跑一次，框架默认本地 04:00，现有公开大脑 05:00 例程不必改时刻；不沿用「主分支没新提交就跳过」。原始运行痕迹只留主机本地、不进 git，框架另定本地目录约定，不把 /workspace/daily-scan/ 当框架约定。当天复盘正文和清单写在例程所在仓库的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/` 下，例如 `.edges/dream/daily-conversation-deposit/2026-12-01T05-00-00+08-00/`：时间为该次运行开始时刻，用该例程所负责主机的本地时区并写出偏移，把 ISO 8601 里的冒号改成连字符。公开大脑现有 retrospectives/daily 第一期要搬进对应例程目录；已有按日文章没有精确开始时刻时，用当时日程 05:00（Asia/Shanghai）补成同样格式，例如 `2026-11-15T05-00-00+08-00`，原处留下说明或重定向。改进候选、笔记、任务仍写被改对象的原路径并开到所属仓。Routine 模块已经有稳定的 name 属性，第一期直接用，不必再加字段。第一期完成标准见 ADR 0061 第 15 条，并已写入本卡。三个新 skill 都要进入一个已发布的框架版本并配测试；用 edges-create-dream-routine 在真实仓库里创建例程，必须显式选主机、时刻和路径。至少两台主机、两条例程（一条 Session、一条 Langfuse）连续自动跑三天；至少一份真实候选 PR 通过四项核对，第二天不对未合并的同一改进重复开 PR。公开大脑 05:00 日复盘改为调用已发布版本的 edges-dream 后，正文写到上述时间戳目录。发 npm 须另经用户点头。从工作空间 Compose 入口自下而上整理组合树并经 PR 提升，仍是 dream 以后可以做的事，不在第一期。框架仓「把日复盘沉淀为 dream 机制」（2026-11-17）已并入观察项目的自进化卡；「dream — 自动整理对话记忆并产生知识」（2026-09-27）视为第一期已覆盖并关闭；公开大脑的「建立产物间自动流转的 dream 机制」（2026-11-15）留在大脑仓，不并入。这场 grill 的设计取舍已经结束。

**Why:** 2026-11-30 至 2026-12-01 peng cheng 在 grill 九轮确认了这些取舍。第九轮把创建例程 skill 定名为 edges-create-dream-routine，并把运行结果目录定为文件名安全的 ISO 8601 时间戳。目录格式曾讨论过六段连字符和不带冒号的下划线写法，最终确认采用接近 ISO 8601、把冒号改成连字符的形式。若只留在对话里，后续 Agent 仍可能用错 skill 名，或把目录写成六段连字符、下划线加四位偏移，或只用日历日。

**How to apply:** 设计或实现观察项目下的自进化任务卡时，按 ADR 0061 和术语表执行。用 edges-create-dream-routine 创建 dream 例程，必须让用户显式选择 session 或 langfuse，不要预选默认，不要提供 both。不要把观察、复盘和创建例程融成一个 skill，也不要把这三个附加 skill 并进 edges。不要把 edges-create-dream-routine 当成通用书写例程的入口。复盘正文写到 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`，例如 `2026-12-01T05-00-00+08-00`；不要用六段连字符，不要用下划线加四位偏移，不要用 Unix 秒数，也不要只按日历日建目录。第一期要搬公开大脑现有 retrospectives/daily，缺开始时刻的按当时日程 05:00（Asia/Shanghai）补齐，不要把正文继续写回旧目录。原始痕迹不进 git，不要把 /workspace/daily-scan/ 当框架约定。不要重开已取消的 2026-11-17、2026-09-27 两张卡，也不要改动公开大脑的 2026-11-15 卡。发 npm 须另经用户点头。若翻案，更新本条同一 slug，并修订 ADR 0061。
