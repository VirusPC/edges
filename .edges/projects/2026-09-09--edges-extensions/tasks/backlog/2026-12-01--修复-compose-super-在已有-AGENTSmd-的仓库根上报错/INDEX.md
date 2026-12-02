---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-01T07:30:55.056Z'
  edges-title: 修复 compose --super 在已有 AGENTS.md 的仓库根上报错
  edges-tasks-status: backlog
  edges-task-priority: none
name: compose_super_已有_AGENTS_仓库根报错
description: >-
  在已有 AGENTS.md、且已用 .edges/ 初始化的仓库根上，让 --super 的 compose add/list
  能正常工作，并且「组合」入口能链到登记表。
---
**背景：**
在给一个已经用 `.edges/` 初始化、根上已有 `AGENTS.md` 的仓库登记组合仓库时，先试了 `edges --super compose add`，命令直接失败；随后 `edges --super compose list` 也同样报错。确认这是 `@viruspc/edges@0.8.0` 的 CLI 问题后，临时改为不加 `--super` 绕过。之后先在框架仓开了 issue #148 记现象，你要求再按 tasks 流程落成一张 Task 卡，不在这里直接修。
- 现状（0.8.0，可复现）：在已有 `AGENTS.md` 且已用 `.edges/` 初始化的仓库根上，`edges --super compose add` 报 `child must identify a directory entry`；`edges --super compose list` 报 `Incompatible node model … ComposeReadmeNode`。
- 附带问题：即便 `--super` 能跑，它写出的 `<scope>/compose/README.md` 也不会被 `.edges/README.md` 的「组合」入口引用（该入口指向 `.edges/compose/README.md`），登记表会成为孤立文件。
- 临时绕过：不加 `--super`，把子仓挂到根目录路径，登记表落在 `.edges/compose/README.md`。
- 非目标：本卡不改使用方仓库里现有的、不加 `--super` 的登记方式。
- 关联：[#148](https://github.com/VirusPC/edges/issues/148)；已完成卡「Compose 改挂到 .edges/README.md」。

**目标：**
让 `--super` 能在已有 `AGENTS.md` 的仓库根上正常工作：登记表在 `<scope>/compose/README.md`，checkout 在 `<scope>/<name>`，并且「组合」入口能链到该登记表。

**动作：**
- 在已有 `AGENTS.md`、且已用 `.edges/` 初始化的仓库根上复现 0.8.0 的两个报错。
- 修复 `--super` 在该场景下无法工作的节点模型或路径问题。
- 确定 `--super` 模式下，「组合」入口如何链接到 `<scope>/compose/README.md`，避免登记表成为孤立文件。

**完成标准：**
- [ ] 在已有 `AGENTS.md`、且已用 `.edges/` 初始化的仓库根上，`edges --super compose add` 与 `edges --super compose list` 不再因 `child must identify a directory entry` 或 `Incompatible node model … ComposeReadmeNode` 失败。
- [ ] `--super` 模式下，登记表落在 `<scope>/compose/README.md`，checkout 落在 `<scope>/<name>`。
- [ ] `.edges/README.md` 的「组合」入口能够指向或到达该登记表，不再形成孤立文件。
