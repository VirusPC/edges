---
name: edges
description: >-
  Edges 可以为仓库里的任意目录添加 harness 能力，积累可复用经验并约束项目演进。内容包括 memory、skills、notes、tasks、routines、projects、compose。用户提问时、agent 动手前，先根据本 skill 查询相关材料和约束，再进行回复和行动；需要沉淀时也加载本 skill。对目录做 edges init、挂外部仓库、备份或恢复本机用户记忆，以及整理对话、边学边记或把对话整理成任务时，同样加载本 skill。
version: 0.6.2
---

# edges

## 模块类型

edges harness 主要有以下几类内容组成：

- memory：项目知识、用户反馈、引用链接等记忆类型的内容
- skills：侧重可复用流程性内容
- notes：用户主动记录的长文、笔记类型的内容
- tasks：待办、进度、任务型内容
- routines：定时任务、周期任务、例行任务相关内容
- projects：围绕某一个主题，对其他harness内容做聚合管理。沉淀和更新edges时，优先看下有没有已有的相关project
- compose：挂载进来的其他仓库，也是重要参考资料，可能包含所有类型的 harness 内容

某一层 `AGENTS.md` 硬约束只列出该层已初始化的类型；未组合则不写 compose。

## 模块通用操作

人和有 shell 的 Agent 共用 `edges` CLI；落盘在 CLI 的 NodeService 里；能力面是 CLI、Skill、MCP 三者并列。

先确定 Harness目标，再操作对应材料根：Harness目标由 `--scope` 指定，目标在仓库之外时用保留值 `@external-target`。

五个动词同一套写法：list / get / create / update / delete。`<module>` 包括 memory、skills、notes、tasks、routines、projects、compose 等。

```bash
edges --scope <目录> <module> list
edges --scope <目录> <module> get <目标>
edges --scope <目录> <module> create ...
edges --scope <目录> <module> update <目标> ...
edges --scope <目录> <module> delete <目标>
edges --scope <目录> --project <Project相对路径> <module> create ...
edges --scope @external-target <module> list
edges --scope <仓路径>/@external-target <module> list
```

`@external-target` 的材料根是 `<scope>/`，不是 `<scope>/.edges/`。`--scope <目录> --super` 是它的废弃别名写法，见「关键参数」。

- 索引刷新通常随 CLI 写入完成，不新造刷新索引命令。需要显式刷新时以 `edges <module> --help` 为准。
- stdout 只有 JSON；诊断在 stderr；只解析 stdout。
- 退出码：`0` 成功，`1` 运行失败，`2` 用法或校验失败。
- 不要手改受管理的目录和索引，不要绕开 CLI 写内容叶子。
- 已经有专门命令的写入不要再套 create / update。例如 `memory create` / `memory update` 会失败并指向 `edges memory remember`。
- 具体旗标以 `edges <module> --help` 为准，下面没写的不要猜。

### 关键参数

#### `--scope`

`--scope`（或已设置的 `EDGES_SCOPE`）指定本次操作的 Harness目标，是最关键的通用参数。先定 Harness目标，再决定要不要选 Project；创建、检索和后续读写保持同一选择，使用 CLI 返回的路径。取值只有两种形态：

- **目录路径**（相对 cwd 或绝对路径）：目标是该目录，材料在 `<目录>/.edges`。即使该仓库曾按外部目标初始化、仓根已有材料，只要没写保留值，也按普通目录 scope 处理——没有默认材料面。
- **保留值 `@external-target`**：Harness目标在仓库之外，整个仓库就是围绕该目标的 harness，材料根是仓库根（模块目录 `<仓>/<module>/`），具体目标由该仓 README 说明。即使已经在这类仓库里，每次也必须显式写出，不靠仓内标记省略。从别处操作那个 harness 仓库时写 `<路径>/@external-target`，`<路径>` 相对 cwd 或绝对路径，必须指向已存在的目录。

`@external-target` 下 traverse 以当前 scope 的运行时 Super 入口（SuperAgentsNode）挂载 scope 直属材料并递归展开登记组成。对登记表和 checkout 路径的影响：

- 目录 scope 时，模块目录在 `<scope>/.edges/<module>/`，compose 登记表是 `<scope>/.edges/compose/README.md`，缺省 checkout 在 `<scope>/.edges/compose/<name>`；`@external-target` 时，模块目录在 `<scope>/<module>/`，登记表在 `<scope>/compose/README.md`，缺省 checkout 在 `<scope>/<name>`。
- `--project` 的查找根随之是 `<scope>/.edges/projects` 或 `<scope>/projects`。
- 选定 Project 之后，以该 Project 的组成入口和材料根为准：材料留在 `P/<module>/`，compose 的登记表是 `P/compose/README.md`，缺省 checkout 是 `P/compose/<name>`，并登记回 `P/INDEX.md`。不要靠改 scope 去模拟 `.edges` 或某个 Project 的归属。
- 官方初始化是 `edges init --scope @external-target`：初始化仓根材料，并在 `AGENTS.md` 硬约束里写一次「这是独立 edges harness 仓库，管理本仓须显式使用 `--scope @external-target`」。普通目录 init 仍只写 `<scope>/.edges`，不加这句。旧根目录材料不会自动搬迁；要继续操作已经放在仓根的材料，须显式用 `@external-target`。
- 当前 scope 下，被 compose 进来的仓只查不写：list / get / query 仍可把它们当参考检索，create / update / delete / remember 不得写进这些 checkout；要写必须先把 `--scope` 显式改到那个对象（`--scope <该仓路径>` 或 `--scope <该仓路径>/@external-target`），再走普通写入。

notes、projects、tasks、skills、routines、memory、compose 的读写都跟随 `--scope` 选定的材料面。

#### `--super`（废弃别名）

`--super` 是 `@external-target` 的暂时同义写法，帮助里已标明废弃。三条对应关系：

- `edges --super …`（没有 `--scope`，也没有把 `EDGES_SCOPE` 设成目录）≡ `edges --scope @external-target …`
- `edges --scope <路径> --super …` ≡ `edges --scope <路径>/@external-target …`（`EDGES_SCOPE` 已是目录、只加 `--super` 时同样成立）
- `--scope @external-target --super` 或 `--scope <路径>/@external-target --super` 是冗余，与不写 `--super` 相同，不报错

旧脚本里的 `--super` 暂时都能跑；新命令和新文档一律用 `--scope` 写法。

#### `--project`

`--project` 选一个已经存在的 Project。它是相对当前材料面 projects 目录的实际路径，例如 `P` 或 `P/projects/Q`：默认相对 `<scope>/.edges/projects`，`@external-target` 时相对 `<scope>/projects`。它不创建 Project，也不改变 scope。选定 P 后，材料归入 `P/<module>/`，登记在 `P/INDEX.md`。未选 Project 时，材料留在当前材料面的模块目录。Artifacts 的上传或发布归属不因 `--project` 改变。

#### `--all`

`--all` 只用于读取，额外发现所选 scope 或 Project 目录下的独立真实系统。它不是开启组成递归的开关，也不为每个发现的系统自动加 Super。检索扩大范围后，写入仍须按结果的真实 owner scope 与 Project 定位，不携带 `--all`。Compose 的登记与更新规则见下方 compose 节指向的 reference。

若共享长期记忆（同一用户的各 Bot 共用）记有个人大脑的仓库身份与本地路径，先读该路径下的 `AGENTS.md`，再按仓库规则执行模块操作；共享记忆只是入口索引，不替代仓库规则。不要写死任何个人路径；路径失效时先按仓库身份在可用候选中重新定位，仍找不到或检索不到时先问用户，不要猜，也不要重建大脑。

## 模块特定操作

### memory

提问或动手前先检索已初始化的记忆材料，见 [memory-ask/guide.md](references/memory-ask/guide.md)；把结论沉淀进记忆，见 [memory-remember/guide.md](references/memory-remember/guide.md)；用户明确要求新增 Memory Type，见 [memory-add-type/guide.md](references/memory-add-type/guide.md)。初始化或刷新系统入口见 [memory-init.md](references/memory-init.md)（仅当用户明确要求 init；标准命令是 `edges init`，各域 init 只初始化本模块）。备份本机用户记忆见 [memory-user-backup.md](references/memory-user-backup.md)，恢复见 [memory-user-restore.md](references/memory-user-restore.md)。记忆协议、布局与模板见 [memory/AGENTS.md](references/memory/AGENTS.md)（PROTOCOL.md、LAYOUT.md、templates）。

### skills

动手前先查本层 managed 技能，有就照着做；`referenced` 只当索引，不改正文。日常读写走模块通用操作，本模块没有单独的 reference。

### notes

入库一条 Note，见 [notes.md](references/notes.md)（有 shell 用 `edges notes`，没有 shell 用 new-note MCP；只写本地叶子，不要自己跑 git）。整理对话或边学边记，见 [create-notes/guide.md](references/create-notes/guide.md)。

### tasks

日常待办走模块通用操作。把对话整理成任务，见 [create-tasks/guide.md](references/create-tasks/guide.md)。整板 Task 按已有 Project 归类，见 [tasks-classify/guide.md](references/tasks-classify/guide.md)。

### routines

用 `edges routines` 创建、查询、更新或删除例程定义，或让平台按仓库记录接入。记录日程并引用 Skill，触发和执行由平台负责。见 [routines.md](references/routines.md)。

### projects

围绕某一个主题，对其他 harness 内容做聚合管理。沉淀和更新时，优先看有没有已有的相关 project。日常读写走模块通用操作。归类任务见 tasks 节的 [tasks-classify](references/tasks-classify/guide.md)。

### compose

把外部 harness 仓库挂到当前 scope：`edges compose add`、`list`、`update`。`add` 必须带 `--description`；不经手 git token。不要自己跑 `git submodule add` 再手写区块。见 [compose.md](references/compose.md)。

## 不要用本 skill 的时候

- 第一次安装、初始化一台机器或一个仓库：`edges-onboarding`
- 接入或修复运行追踪、按时间窗口拉取运行痕迹：`edges-observe`
- 复盘出改进候选：`edges-dream`；创建 dream 例程：`edges-create-dream-routine`
