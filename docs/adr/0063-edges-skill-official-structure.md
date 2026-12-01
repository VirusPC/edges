---
status: accepted
---

# 总入口 edges skill 按硬约束定稿重组

2026-12-01 用户按硬约束定稿，完成 `edges` skill 文案 grill，并补充关键参数必须突出讲解。本 ADR 规定随包日常入口 `edges` 的官方 description、正文目录与模块顺序，以及「模块通用操作」里如何讲解关键参数。它落实 ADR 0062「怎么查交给 `edges` skill」，但不改写 ADR 0062 的硬约束官方种子。

**Status:** accepted（已实现）

**Related:** [ADR 0062](0062-hard-constraint-parent-and-module-bullets.md)、[ADR 0051](0051-bundled-skills-single-entry.md)、[ADR 0054](0054-three-entries-and-six-material-types.md)、[ADR 0061](0061-controlled-self-evolution-v1-capture-and-outlet.md)、[ADR 0064](0064-scope-external-target-replaces-super.md)

> 交叉引用（2026-12-01）：接口正统已由 [ADR 0064](0064-scope-external-target-replaces-super.md) 改为 `--scope` / `@external-target` 指定 Harness目标，skill 的「关键参数」已按 0064 调整（`--scope` 最前最细），`--super` 改为标明废弃的暂时同义别名。本 ADR 的四节结构与 description 定稿不变；下文 Decision 第 4 条中「`--super` 放在最前面、讲得最细」及 init 提示句的引述是当时的定稿记录，现行口径以 ADR 0064 为准。

## Decision

1. **description 逐字采用下面全文，包括空格和标点。** 它写清 Edges 是什么、含哪几类内容、以及何时加载本 skill。它与 ADR 0062 硬约束总约束是两份不同的官方文案：硬约束保留「添加harness 能力」等原文；本 skill 的 description 按下面定稿，其中是「添加 harness 能力」，查询句写「先根据本 skill」，并另有一句触发说明。二者不可互相替换或改写。

   Edges 可以为仓库里的任意目录添加 harness 能力，积累可复用经验并约束项目演进。内容包括 memory、skills、notes、tasks、routines、projects、compose。用户提问时、agent 动手前，先根据本 skill 查询相关材料和约束，再进行回复和行动；需要沉淀时也加载本 skill。对目录做 edges init、挂外部仓库、备份或恢复本机用户记忆，以及整理对话、边学边记或把对话整理成任务时，同样加载本 skill。

2. **正文只按这四节、这个顺序组织，不追加新章。** 模块类型 → 模块通用操作 → 模块特定操作 → 不要用本 skill 的时候。删掉「先选模块」表，把链接并入各模块节；现有「通用形状」改写进「模块通用操作」；共享长期记忆段压缩后放在「模块通用操作」末尾。中文为主，模块名用英文。

3. **「模块类型」按定稿顺序各用一句，口径取自 ADR 0062 子条目。** 顺序为 memory、skills、notes、tasks、routines、projects、compose。本 skill 介绍产品全貌，七类都列出，含 compose。硬约束区仍只列出本层已初始化的类型，未组合则不写 compose。

4. **「模块通用操作」写各模块共有的动作，并用「关键参数」小节突出讲解通用旗标。** 共有动作是 list、get、create、update、delete，以及刷新索引：索引刷新通常随 CLI 写入完成，不新造命令。保留 stdout 只有 JSON、退出码约定，以及不要手改受管理的目录和索引、不要绕开 CLI 写内容叶子。在这些共用约定之外，单独开「关键参数」小节：`--super` 放在最前面、讲得最细，说明它是什么、什么时候用、对登记表和 checkout 路径的影响；其余关键参数 `--scope`、`--project`、`--all` 等也各自写清楚，不要只一句带过。细节仍以 `edges <module> --help` 和各模块 references 为准，正文不把长旗标表再抄一遍。

   `--super` 至少要讲清：它把材料面从默认的 `<scope>/.edges/` 换到 scope 根目录 `<scope>/`；未选 Project 时，模块目录、compose 登记表和缺省 checkout 路径都跟到 `<scope>/<module>/`、`<scope>/compose/README.md`、`<scope>/<name>`；`--project` 的查找根也改到 `<scope>/projects`。选定 Project 之后，以该 Project 的组成入口和材料根为准，材料留在 `P/<module>/`（compose 则为 `P/compose/README.md` 与 `P/compose/<name>`），登记回 `P/INDEX.md`。`edges init --super` 初始化这套根目录材料，并在 `AGENTS.md` 硬约束里写一次独立仓提示；不带 `--super` 的 init 仍只写 `<scope>/.edges`，不加这句。旧根目录材料不会自动搬迁。list 带 `--super` 时，换成当前 scope 的运行时 Super 入口，挂载 scope 直属材料并递归展开登记组成。

   `--scope` 要讲清：它（或已设置的 `EDGES_SCOPE`）先定工作目录，是后续材料面和 Project 选择的基准，不要靠改 scope 去模拟 `.edges` 或某个 Project 的归属。`--project` 要讲清：它是相对当前材料面 projects 目录的实际路径，不创建 Project，也不改变 scope；默认相对 `<scope>/.edges/projects`，与 `--super` 同用时相对 `<scope>/projects`。`--all` 要讲清：它只用于读取，额外发现所选 scope 或 Project 目录下的独立真实系统；它不是开启组成递归，也不为每个系统自动加 Super。检索扩大范围后，写入仍须按结果的真实 owner scope 与 Project 定位，不携带 `--all`。

5. **「模块特定操作」按同一模块顺序分节。** 每个模块一小节：一句写何时用，再指向现有 references。不把长命令和旗标抄进正文。skills 与 projects 目前没有独立 reference，规则写在本节，本轮不新建 `skills.md`、`tasks.md`、`projects.md`。现有 references 全部保留，只调整在 `SKILL.md` 里的引用位置。create-notes 与 create-tasks 留在 notes、tasks 节。

6. **「不要用本 skill 的时候」只列这四条：** 第一次安装、初始化一台机器或一个仓库用 `edges-onboarding`；接入或修复运行追踪、按时间窗口拉取运行痕迹用 `edges-observe`；复盘出改进候选用 `edges-dream`；创建 dream 例程用 `edges-create-dream-routine`。不要把整理对话或把对话整理成任务写进这一节。

## Considered Options

- **description 只要概念段，不加 init / compose / 备份恢复 / 整理对话与任务等触发句：** 否决。这些动作不从模块名直接看出，去掉后技能匹配容易漏。
- **保留现有长任务清单，只在开头加上概念句：** 否决。onboarding、observe、dream 是「不要用本 skill」的入口，不宜再写在 description 里当加载条件。
- **通用操作只列五个动词和刷新索引，旗标全部下放到各模块：** 否决。关键参数是跨模块共用规则，下放后会重复或漏写；用户要求在通用操作里突出讲解。
- **关键参数仍各留一句，只把 `--super` 单独成段：** 否决。几个关键的通用参数都要突出讲，其中 `--super` 最关键、放在最前、讲得最细，但 `--scope`、`--project`、`--all` 等也要各自写清楚，不要只一句带过。
- **保留「先选模块」表作为目录，后面再写各模块节：** 否决。表和分节会重复同一批链接，等于追加章节。
- **模块特定操作在正文再写常用命令摘要：** 否决。摘要容易和 references 以及 `--help` 漂移。
- **整理对话与任务改口到独立 skill，本 skill 只保留 references 指针并列入「不要用」：** 否决。这两份 references 仍是本 skill 的 notes、tasks 节职责。

## Consequences

- 随包 `edges` skill 的源文件是 `packages/skills/edges/SKILL.md`。构建时再复制到 CLI 包内的 skills 目录；改文案以源文件为准，副本保持一致。
- 本 ADR 不执行 npm 发布，也不合并。已安装的技能副本需要重新 `edges skills init` 才会更新。
- ADR 0062 的硬约束官方种子不变。skill description 不得拿去改写 `AGENTS.md` 硬约束，也不得用硬约束总约束替换 skill description。
- 已实现（2026-12-01）：落点：源文件是 `packages/skills/edges/SKILL.md`，构建时由 `copy-bundled-skills.ts` 复制进 CLI 包。
