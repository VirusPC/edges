---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-15T15:44:50.506Z'
  edges-title: compose 挂上后，所有材料都应能处理到被组合仓库里的内容
  edges-tasks-status: backlog
  edges-task-priority: urgent
name: compose_挂上后项目的_edges_skill_应能找到并使用其中的_skill
description: >-
  大脑等内容仓 compose 进项目后，项目应能处理到被组合仓库里的各类材料，挂上就能用。现在项目的 edges skill 找不到其中的
  skill，其他材料的列表也没有带上被组合仓库里的内容。
---

**背景：**
2026-12-15 晚上（Asia/Shanghai），peng cheng 问 edges 是否支持从大脑仓库把 skill 安装到本地。核对 edges CLI 0.9.0 后，结论是没有这样的安装命令：`edges skills init` 只安装 `@viruspc/edges` 包内自带的 skill。接着他问，compose 进来之后，能不能自然而然地用到里面的 skill。核对发现 compose 只检出并登记被组合仓库，不会把其中的 skill 装进或链接到项目的 skill 目录。他随后说明理想路径：「我理想的路径是，Compose进来之后，项目本身的Edges skill 能够找到他」。同意记录：「是的，我觉得要记录下。」又补充：「我觉得挂上应该就能用。」以及「这是一个紧急的问题。」卡片登记之后，他又说：「这么说来，我觉得所有的材料都应该能够处理到compose进来的东西。」范围因此从 skill 扩大到所有材料。
- 现状：edges skill 的 skills 一节写「动手前先查本层 managed 技能」，没有要求查 skill 时走进被 compose 的仓库。compose 被描述为可以包含各类 harness 内容的参考资料。
- 实测：在已登记并检出公开大脑 VirusPC/edges-brain-viruspc 的工作区里，`edges skills list` 只列出本层 `.agents/skills` 中的 edges、edges-onboarding、edges-dream、edges-observe、edges-create-dream-routine，没有大脑 `skills/managed` 里的 skill。按名字 `edges skills get paper-10-questions` 报 skill not found。已经知道路径时，`edges skills get edges-brain-viruspc/skills/managed/paper-10-questions/SKILL.md` 可以读到。同一工作区自己的 `.edges/notes` 和 `.edges/tasks` 下没有笔记和任务叶子；`edges notes list`、`edges tasks list`、`edges projects list` 都返回空列表。公开大脑自己的 `notes list` 能列出 52 篇笔记。因此这个工作区的 notes、tasks、projects 列表也没有带上被组合进来的大脑内容。
- 约束：ADR 0048 决定，不绑定 Edges 的通用 skill 放使用方自己的内容仓，跨机器靠 compose 挂上，不再做全局 `~/.agents/skills` 安装。公开大脑 `skills/managed/README.md` 写了「跨机靠 Compose 挂本脑仓即可用，不再做全局 `~/.agents` 安装」。
- 预期：挂上之后，项目应能处理到被组合仓库里的各类材料，而不需要另装一份。
- 非目标：本卡只记录这个问题。不预先规定各材料模块具体怎么发现被组合仓库里的内容，也不要求把大脑材料再安装到全局目录。
- 关联：[ADR 0048](../../../../../../docs/adr/0048-retire-shared-extensions.md)。来源：Grok Bot 助手「通用」对话，2026-12-15（Asia/Shanghai）。

**目标：**
compose 把大脑或其他内容仓挂进项目之后，项目应能处理到被组合仓库里的所有材料，挂上就能用。其中，项目本身的 edges skill 能够找到被组合仓库里的 skill。

**完成标准：**
- [ ] 在已 compose 且已检出大脑的项目里，按项目的 edges skill 去查 skill 时，能找到该大脑里的 skill，例如 `skills/managed/paper-10-questions`。
- [ ] 同一项目里，其他材料（至少 notes、tasks、projects，以及该仓实际有的 memory、routines）也能处理到被组合仓库里的对应内容，而不是只看到本层为空。
- [ ] 不需要再把这些材料安装到全局 `~/.agents/skills` 或项目的 `.agents/skills`。

**关联任务（2026-12-16）：**
- 关联卡：[Compose 区分团队可回溯登记与个人隐藏登记](../2026-11-28--Compose-不把个人记忆绑进项目/INDEX.md)
- 2026-12-16 peng cheng 确认，以后可能分三种 Project：
  1. 仓里普通的 Project。
  2. 用 Git modules 登记的 composed project：有版本、可回溯，适合团队大脑。
  3. 直接挂进来并 gitignore 的 composed project：登记 MD 和材料本身都隐藏，适合个人大脑。
- 后两种 composed project 在读、写、list、get 上按普通 Project 处理，算在当前 scope 下。
- 个人那种隐藏登记，从当前 scope 仍要能被发现，但不能因此写进公开登记。
- 两张卡保持分开：本卡管挂上之后怎么使用被组合进来的内容；关联卡管 compose 怎样登记进来。
- 以上尚未写入 ADR，本卡不改实现。
