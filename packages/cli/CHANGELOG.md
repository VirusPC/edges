# Changelog

`@viruspc/edges` 的版本记录。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.9.0] - 2026-12-01

### 目录选择

- **`--scope` 用保留值 `@external-target` 指定「目标在仓库之外」，不再把 `--super` 当第二个旋钮。** `--scope` 现在只有两种取值：目录路径（材料在 `<目录>/.edges`），或保留值 `@external-target`（当前 Git 仓库根就是材料根，相当于原来对仓根开 `--super`）；从别处操作那个 harness 仓库时写 `--scope <路径>/@external-target`，路径部分必须是已存在的目录。`EDGES_SCOPE` 接受同样的写法。材料面没有默认：即使仓库已经按外部目标初始化过，只写目录路径就仍按 `<目录>/.edges` 处理，保留值每次都要显式写出。见 ADR 0064。
- **`--super` 改为暂时同义的废弃别名，帮助里已标明。** `edges --super …` 相当于 `edges --scope @external-target …`；`edges --scope <路径> --super …` 相当于 `edges --scope <路径>/@external-target …`；与保留值同时写出是冗余，不报错。现有脚本暂时都能跑，新写法一律用 `--scope`。
- **当前 scope 下，被 compose 进来的仓库只查不写。** list / get / query 仍把它们当参考检索；create / update / delete / remember 的写入路径落进这些 checkout 时会被拒绝，并提示先把 `--scope` 显式改到那个对象（`--scope <该仓路径>` 或 `--scope <该仓路径>/@external-target`）。被组合仓本身并不锁只读：scope 指到它之后写入照常。
- **独立仓引导句换到新接口。** `edges init --scope @external-target`（或别名 `init --super`）在 `AGENTS.md` 硬约束写的是「这是独立 edges harness 仓库，管理本仓须显式使用 --scope @external-target」；仓库里已有的旧官方句（「优先考虑加 --super」）会在再次 init 时替换成新句，只保留一句，用户改过的句子不动。

### 随包技能

- **包内 `edges` 升到 0.6.3、`edges-onboarding` 升到 0.7.6。** 「关键参数」按 ADR 0064 重写：只讲 `--scope`，取值只有两种形态——目录路径（材料在 `<目录>/.edges`）或保留值 `@external-target`（材料根是仓库根），从别处操作那个 harness 仓库时写 `--scope <路径>/@external-target`——不再提 `--super`；「先确定 Harness目标，再操作对应材料根」一句置于 `edges` skill 正文首行加粗。创建独立仓的正统命令改为 `edges --scope <仓库目录>/@external-target init -- -y`。

## [0.8.0] - 2026-12-01

### 文档与系统

- **npm 包提供项目主页和问题反馈入口。** 包元数据指向 Edges 的 GitHub README 和 Issues。

### 随包技能

- **破坏性：受控自进化第一期，随包技能扩为五个公开入口。** `edges` 与 `edges-onboarding` 仍是基础能力；新增附加技能包 `edges-observe`（观察层：连通与按时间窗拉取运行痕迹，Langfuse 与本地 session 两个后端）、`edges-dream`（复盘：路径内去重、Harness 改进候选、当日复盘写 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`）、`edges-create-dream-routine`（只创建 dream 例程，必须显式指定主机、时刻、路径，拒绝 both）。`edges-langfuse-agent-tracing` 硬切断，不留别名：已安装副本若与 0.7.0 发布内容一致，再次 init 时删除；改过只警告。包内 `edges` 升到 0.5.0、`edges-onboarding` 升到 0.7.4，三个新技能各为 0.1.0。见 ADR 0061、ADR 0054。

## [0.7.0] - 2026-11-30

### 随包技能

- **破坏性：随包技能收成三个公开入口。** 只保留 `edges`、`edges-onboarding`、`edges-langfuse-agent-tracing`。`edges-memory-ask`、`edges-memory-remember`、`edges-memory-add-type`、`edges-create-notes`、`edges-create-tasks`、`edges-tasks-classify` 并入 `edges` 的 `references/`，不留同名目录或软链。已安装的旧副本需重新 `edges skills init` 才会换成新包里的内容；init 不会删除本机上已经装好的旧目录。见 ADR 0054、ADR 0055。

### 初始化

- **无参 `edges init` 默认集加入 routines。** 已初始化的仓库再跑无参 init 会补装尚未安装的默认模块。`edges <module> init` 仍只初始化该模块。`AGENTS.md` 的 `edges-constraints` 在首个类型初始化时写入 ADR 0059 的共用主旨，之后不重写；各类型特殊点随该类型初始化增补。仍等于旧官方句子的片段会刷新，用户改过的句子和区块外正文不动。见 ADR 0055、ADR 0056、ADR 0059。
- **再跑 init 时只删除 edges 自己装过、且内容未改的旧技能。** 目标技能根目录写 `.edges-skills.json`。清单里已不在官方集合、哈希未变的目录会删除；改过的只警告。没有清单时，只处理本次并入 `edges` 的六个旧名，且内容须与已发布版本一致。`--dry-run` 只预览。见 ADR 0060。
- **MCP 标为已过时，不删除。** `new-note` 与 prompt `edges-create-notes` 启动时提示弃用。见 ADR 0060。

## [0.6.1] - 2026-11-14

### 初始化

- **Git 根的新入口写明先核验 worktree。** `edges init` 只在新建 Git 仓库根（含 worktree 根）的 `AGENTS.md` 时，硬约束多一条：改 tracked 内容之前先核验 git 顶层、`git worktree list`、当前分支和 status。下层目录和非 Git 目录不写这句。已经存在的 `AGENTS.md` 不补这句。随包技能 `edges` 记为 0.4.6。

## [0.6.0] - 2026-11-14

### 随包技能

- **破坏性：笔记和任务按动作各用一个技能。** 整理一段对话，或把文章、视频、播客、代码记成学习笔记，都用 `edges-create-notes`。它先看材料：对话记录或要求整理对话时，按对话复盘来写；给了外部材料并且要学习或边看边记时，笔记分成 Summary 和 Comments。判断不了会先问一句。把对话整理成任务用 `edges-create-tasks`：背景和目标必填，动作与完成标准可选；写好后先给人确认，再用 `edges tasks` 落库。笔记落盘仍是 `edges notes create`。
- **旧技能名已删除。** 安装包不再带 `edges-conversation-to-notes` 和 `edges-conversation-to-tasks`，也没有同名入口。升级后重新运行 `edges skills init` 才会装上新技能。已经装好的旧 skill 目录要自己删掉，`edges skills init` 不会删它们。
- **总入口改指向新技能。** 包内 `edges` 升到 0.4.5，说明改为使用 `edges-create-notes` 和 `edges-create-tasks`。这两个新技能都是 0.1.0。

### 笔记

- **`new-note` 的 prompt 改名为 `edges-create-notes`。** 没有 shell、走 MCP 写笔记时，注册的 prompt 名是 `edges-create-notes`，读的是新技能。旧名 `edges-conversation-to-notes` 不再注册。对话和学习材料仍由这个技能分流。

## [0.5.7] - 2026-11-09

### 目录选择

- **`--super` 统一 notes、projects、tasks、routines、skills、memory、compose 和 init。** 带上 `--super` 时，这些模块的材料在 `<scope>/<module>/`。不带 `--super` 时仍全部在 `<scope>/.edges/`。`edges --super compose add` 省略 `--path` 时，把仓库检出到 `<scope>/<name>`，登记在 `<scope>/compose/README.md`。
- **`--project` 跟随当前材料面，两面不回退。** 默认只查 `<scope>/.edges/projects`；加上 `--super` 只查 `<scope>/projects`。同一相对路径不会到另一面补找。选中 Project 之后，材料仍在 `P/<module>`。
- **`edges init --super` 初始化仓库根，并幂等写入硬约束。** 默认集仍是 projects、notes、tasks、memory、skills（routines 仍要单独 `edges routines init`），组织清单在 `<scope>/README.md`。同时在 `AGENTS.md` 硬约束追加一次「这是独立 edges harness 仓库，调用 edges cli 时优先考虑加 --super 参数」；已有这句或其他约束都保留，重复执行不追加第二遍。

### 随包技能

- **独立仓 onboarding 走 `--super init`。** 包内 `edges-onboarding` 升到 0.7.3：「创建独立 edges harness 仓库」改为 `edges --scope <仓库目录> --super init -- -y`。给已有项目加 harness 仍不带 `--super`。`edges` 升到 0.4.4；`edges-memory-remember` 与 `edges-memory-add-type` 升到 0.2.2；`edges-memory-ask`、`edges-conversation-to-notes`、`edges-conversation-to-tasks`、`edges-tasks-classify` 升到 0.2.1，`--project` 同样跟随材料面。

## [0.5.6] - 2026-11-08

### 随包技能

- **Grok 接入改为共享长期记忆，接入后可选 Langfuse。** 包内 `edges-onboarding` 升到 0.7.2：Grok Bot 不绑定客户端工作区，从共享长期记忆检索大脑仓库身份与路径，路径失效先按身份重新定位；七层第 1 层对 Grok 不适用并给证据；「接入已有大脑」新增可选第 5 步接入 Langfuse 观测。`edges` 升到 0.4.2：条件说明改为共享长期记忆中的仓库身份与路径。

## [0.5.5] - 2026-11-08

### 随包技能

- **个人大脑跨客户端接入。** 包内 `edges-onboarding` 升到 0.7.0：开场六场景加两条兜底、「接入已有大脑」、建脑后默认接入当前客户端、`references/client-access/` 分组指南。包内 `edges` 升到 0.4.1：若长期记忆记有个人大脑路径，先读该路径下的 `AGENTS.md`。

## [0.5.4] - 2026-11-08

### 随包技能

- **个人大脑场景补 idea/待办。** 包内 `edges-onboarding` 升到 0.6.3：个人大脑场景写明记录 idea、个人待办并追踪后续进展。

## [0.5.3] - 2026-11-07

### 随包技能

- **接入开场改为场景优先。** 包内 `edges-onboarding` 升到 0.6.2：先问用户场景（同轮附两条流程兜底），再补缺参数；可从上下文推断的当默认。

## [0.5.2] - 2026-11-07

0.5.1 没有发布到 npm。annotated tag `@viruspc/edges@0.5.1` 仍指向原提交，本版不移动它。

### 初始化

- **无参 `edges init` 同时创建任务看板。** 不指定模块时，默认集是 memory、skills、tasks、notes、projects，会写出 `<scope>/.edges/tasks/README.md`，并登记到 `AGENTS.md` 指向的材料索引。`edges tasks init` 与 `edges init tasks` 仍只建这一块看板。routines 仍不在默认集里，要单独 `edges routines init`。

### 随包技能

- **接入说明按两条流程把 skill 装进当前项目。** 包内 `edges-onboarding` 仍是 0.6.1。已有项目用 `edges --scope <目标目录> init -- -y`，独立仓库用 `edges --scope <仓库目录> init -- -y`。默认不加 `-g`；只有明确要装到本机用户目录时才加。

## [0.5.0] - 2026-11-02

### 材料归属

- **破坏性：笔记和项目默认写进 `.edges/`。** `edges notes` 与 `edges projects` 的创建、读取、更新、删除和列表默认使用 `<scope>/.edges/notes`、`<scope>/.edges/projects`。已经放在 scope 根下 `notes/`、`projects/` 的内容不会自动搬走，默认命令也读不到；继续操作它们要加 `--super`。`edges notes init` 与 `edges projects init` 只准备 `.edges/` 里的组织清单，不读 `--super`。见 [CLI 作用域说明](README.md#先确定内容归属)。
- **用一个 Project 装下同一主题的材料。** 根命令 `--project <路径>` 与 `--scope` 同级。路径相对 `<scope>/.edges/projects`，可以是 `P` 或 `P/projects/Q`，并且这个 Project 必须已经存在。选中之后，notes、tasks、memory、skills、routines 和子 Project 直接放在该目录下（`P/notes`、`P/tasks` 等），不会自动生成 `P/AGENTS.md` 或 `P/.edges`。不写 `--project` 时，材料仍在 `<scope>/.edges/`。指定了 `--project` 之后，`--super` 不再改这组材料的位置。非空 Project 要用 `edges projects delete <路径> --recursive` 才删整棵目录。见 [ADR 0052](../../docs/adr/0052-projects-as-recursive-material-groups.md)。
- **`--super` 看 scope 直属材料，`--all` 只用来多看几套系统。** 各目录模块共用这两个根开关。`--super` 改看 `<scope>/` 下的 notes、tasks 等，不把范围扩到 Git 根。`--all` 只读，从当前 scope 或所选 Project 往下发现独立系统；写命令带 `--all` 会失败。最广的一次查询是 `edges --scope <目录> --super --all`。查到的结果按它真实所在的 scope 或 Project 写回。
- **`--exclude` 按你正在看的那一层生效。** 可排除的模块名仍是 `compose`、`memory`、`skills`、`notes`、`projects`、`tasks`、`routines`。排除跟着所选 scope、Project 或 `--super` 的材料边界走，嵌套 Project 里的目录也算在内；被组合仓库内部不会被当成当前系统的材料扫进去。
- **记忆的写入和用户归档跟着所选材料根。** `edges memory remember` 与 `edges memory add-type` 写在 `<scope>/.edges/memory`，或 `--project` 下的 `P/memory`。`edges memory backup` 与 `edges memory restore` 只处理这一份 `memory/users/`；`--super` 和 `--all` 不改归档位置。`edges memory list` 可以加 `--all` 多看独立系统。

### 任务

- **破坏性：任务分组改成上面的 Project，`edges tasks project` 没有了。** 不再有 Task Project、`_default` 和 `edges tasks project list|get|create|update`。任务文件是所选材料根下的 `tasks/<status>/<stem>/INDEX.md`。新建用 `edges tasks create`；放进某个主题用 `edges --project <路径> tasks create`。换主题用 `edges tasks update <目标> --to-project <路径>`，回到 scope 的任务板用 `--to-default`。`edges tasks status` 只在当前这块板上改状态。安装这个包不会改写已有任务目录；原来按任务组存放的看板，用仓库里的 [迁移说明](../../scripts/migrations/recursive-projects.md) 预览后再搬。审阅页和 `edges tasks list --group-by project` 按这些 Project 分组。

### 笔记

- **MCP `new_note` 可以选主题或 scope 根。** 没有 shell 时，工具多了可选的 `project` 和 `super`，传给 `edges notes create`，路径校验与 CLI 相同。scope 仍由服务端决定。只在本地创建笔记，不提交、不推送。选 Project 写到 `P/notes`，只选 super 写到 `<scope>/notes`，否则写到 `<scope>/.edges/notes`。

### 随包技能

- **随包技能改到同一套归属。** 再跑一次 `edges skills init` 后，`edges`、`edges-memory-ask`、`edges-memory-remember`、`edges-memory-add-type`、`edges-onboarding`、`edges-conversation-to-notes`、`edges-conversation-to-tasks`、`edges-tasks-classify` 会按 scope、`--project`、`--super` 和只读的 `--all` 来读写。任务归类不再调用 `edges tasks project`，确认后用 `edges tasks update --to-project` 或 `--to-default`。
- **对话笔记的标题只写主题。** `edges-conversation-to-notes` 让 `--title`、正文一级标题和 frontmatter `title` 只保留主题简述。目录仍是 `notes/YYYY-MM-DD--主题简述/INDEX.md`。

## [0.4.1] - 2026-10-27

### Changed

- **随包技能收成总入口 `edges`，例外仍单独发现。** 挂仓库、写笔记、例程、初始化系统入口，以及用户记忆的备份和恢复，从 `edges` 进入。仍单独安装的是 `edges-memory-ask`、`edges-memory-remember`、`edges-memory-add-type`、`edges-onboarding`、`edges-conversation-to-notes`、`edges-conversation-to-tasks`、`edges-tasks-classify`、`edges-langfuse-agent-tracing`。已经装上的旧技能目录不会自己消失，需要再跑一次 `edges skills init`。见 [ADR 0051](../../docs/adr/0051-bundled-skills-single-entry.md)。
- **记忆模板改到 `packages/skills/edges/references/memory/`。** 协议、布局和模板整棵搬到这个目录。CLI 读模板的三处路径已经对齐：构建拷贝 `scripts/copy-memory-templates.ts`、运行时 `src/services/memory/templates.ts`、测试 `test/memory/archive.test.ts`。
- **用户记忆归档默认文件名跟着技能改：** `edges memory backup` 写出 `edges-memory-user-backup-<时间戳>.tar.gz`，并给目标目录补上同名忽略规则。`edges memory restore` 仍按给出的归档路径读取，不靠文件名识别技能。

## [0.4.0] - 2026-10-27

### Changed

- **破坏性：随包技能与标记改为 `edges-*`。** 改名技能的版本重启为 `0.1.0`。删除 `project-memory-doctor` 与 `project-memory-reshape`，不设替代技能。索引诊断仍是 `edges memory doctor`。类型标记改为 `edges-memory-type`，组织清单改为 `edges-entries-local` / `edges-entries-descendants`。运行时不读 `project-memory-type`、`project-entries-*`、`project-memory-entries`，也不把 `project-memory` / `project-memory-important` / `project-memory-local` / `project-memory-children` 当受管层标记。一次性改写仍是 `scripts/migrations/rewrite-project-harness-markers.mts`。见 [ADR 0049](../../docs/adr/0049-edges-skills-markers-rename.md)。

## [0.3.0] - 2026-10-27

### Changed

- **破坏性：材料目录改为 `.edges`。** `edges init` 写出 `.edges/`。层标记是 `<!-- edges:start -->`、`edges-constraints`、`edges-local`、`edges-descendants`、`edges-compose`。不再读取 `.harness` 或 `project-harness`。`project-memory-*` 与 `edges-entries-*` 保持原名。见 [ADR 0047](../../docs/adr/0047-rename-harness-directory-to-edges.md) 与 [迁移说明](../../docs/migrations/2026-10-27-rename-harness-to-edges.md)。布局就此冻结。
- **破坏性：删除 `edges memory migrate`。** 命令与随包技能 `project-memory-migrate` 一并删除，不留指向 `.edges/memory` 的版本。仍停在 `.memory` 的，用 `@viruspc/edges@0.2.7` 的 `edges memory migrate` 完成后再改目录名。本版在旧 `.memory` 上初始化会报 `migration-required`，并指向上述说明。
- **内部配置文件改名：** 材料清单实现文件改为 `edges-materials.json` 与 `edges-materials.ts`。用户目录仍是 `.edges/`。
- **随包技能：** 路径或步骤跟着改的技能已升版本，见各技能 changelog。其中 `edges-memory-init` `5.0.0`、`edges-memory-remember` `4.0.0`、`project-memory-reshape` `4.0.0`、`edges-memory-add-type` `4.0.0`、`project-memory-doctor` `4.0.0`、`edges-user-memory-backup` `4.0.0`、`edges-user-memory-restore` `4.0.0` 不再指引已删除的迁移命令。
- 本文件 0.3.0 之前的条目里，材料目录与层标记已写成现行名。当时的目录名是 `.harness`，层标记前缀是 `project-harness`。

## [0.2.7] - 2026-10-26

### Routines

- **把例行工作记在仓库里：** `edges routines init` 在当前作用域启用例程。无参 `edges init` 不会顺手启用。然后用 `edges routines create`、`edges routines list`、`edges routines get`、`edges routines update`、`edges routines delete` 维护每条记录的说明和正文。记录在 `<scope>/.edges/routines/<name>/INDEX.md`，名称是稳定的小写 kebab-case。`edges routines create` 要带 `--description`，可以用 `--body` 写日程，用重复的 `--metadata key=value` 写前置信息。Edges 只保存这些记录，不到点替你执行。
- **平台每次执行前重新读：** 随包技能 `edges-routines` 说明外部平台怎么接。触发时读取这条记录和它引用的 Skill。没写版本就用来源仓库默认分支的最新内容；写了 branch、tag 或 commit 就用那一版。读不到记录或 Skill 就停止这一次并报告原因，不沿用旧副本。日程改了之后，平台上的触发时间要另外更新。

## [0.2.6] - 2026-10-25

稳定版。`0.2.6-beta.0` 里的评测服务从这一版进入 npm 的 `latest`。安装：`npm install -g @viruspc/edges`。

### 评测服务

- **第一次：先写配置，再登记，再让它一直跑：** 在本仓克隆里用这里构建出的 `edges`（`pnpm --filter @viruspc/edges exec -- edges`）。先 `edges config init` 写好本机配置，然后 `edges evaluation server install` 在这台机器上登记评测服务。登记完它还不会自己跑；要它留在后台、一直接着实验，再跑 `edges evaluation server start`。服务代码在 `packages/services/evaluation`，不在 `npm install -g` 的安装包里。
- **看输出、改完就停，用 `--dev`；要长期留在这台机器上，不要加 `--dev`：** 本机调试用 `edges evaluation server start --dev`，它在前台跑，看着输出，结束进程就停。要当后台服务长期跑，走上面的 `install`，再用不带 `--dev` 的 `start`。
- **配好之后能干什么：** 评测和 `edges artifacts server` 都读 `~/.config/edges/edges.env`，不用再各维护一份。`edges config init` 会在新文件还不存在时，把以前单独的预览配置抄进来一次。服务跑起来以后，在 Langfuse 里按数据集名字发起 Custom Experiment，就会跑本仓已经登记的实验。对外入口是 `edges evaluation server`，实现在 `packages/services/evaluation`（以前的 `packages/services/experiment-webhook` 已收进这里）。

### 随包技能

- **把 Agent 会话接到 Langfuse：** 安装包里多了五份技能。还没确定是本机、Codex Cloud、Cursor Cloud 还是 Grok Bot 时，先打开 `edges-langfuse-agent-tracing`，它只帮你选该用哪一份。`edges init` 或 `edges skills init` 会把包内技能装上。Codex Cloud 的轮询脚本和 Grok Bot 的导出脚本不在这个 npm 包里，步骤写在对应技能里。

## [0.2.5] - 2026-10-22

### Fixed

- `edges notes create`、`edges projects create` 与 `edges tasks create` 在内容面组织清单缺失时创建 README 再登记叶子，这些叶子不再回落到 `AGENTS.md`。见 [ADR 0046](../../docs/adr/0046-content-face-org-list.md)。

### Changed

- 被组合仓库可写。删掉 Compose 的只读特例之后，已检出的子模块工作区可以直接写。见 [ADR 0045](../../docs/adr/0045-compose-checkout-writable.md)。

## [0.2.4] - 2026-10-21

### Changed

- **破坏性：** Compose 入口改为磁盘上的 `.edges/compose/README.md`（`ComposeReadmeNode extends ReadmeNode`），由 `.edges/README.md` 链接。不再有虚拟节点 `<owner>/.compose/README.md`，`AGENTS.md` 不再写 Compose 区块。子节点 id 是被组合仓库的 `README.md`。默认 traverse 和系统根扫描都会进入 scope 自己的 `.edges/compose/`。根级 `--exclude <modules>` 取代 `--with-composed`；`--exclude compose` 同时跳过扫描和遍历。未知模块名直接报错。`compose add` / `list` / `update` 读写这份 README，缺失时连同索引链接一起创建。`edges compose doctor`（默认预览，`--apply` 才写）把旧区块从 `AGENTS.md` 迁过来，不删除文档里的 `--with-composed`（`.agents/skills/`、CHANGELOG 和 ADR 跳过，其余只报告）。见 [ADR 0043](../../docs/adr/0043-compose-readme-entry.md)。
- **破坏性：** `edges compose` 只剩三个日常子命令，名字对应 git submodule：`add`（取代 `register`，选项名不变）、`list`、`update`（取代 `clone` 与 `pull`）。`register`、`unregister`、`clone`、`pull`、`push` 直接删除，不留别名，旧命令以用法错误退出（退出码 2）。去掉条目改为手删 `.edges/compose/README.md` 的那一行（要删子模块时用 `git submodule deinit` / `git rm`）；推送改在子模块里用原生 `git push`。
- `edges compose` 底层改用 git submodule。`add` 不传 `--path` 时目录从 `~/.edges/composed/<name>` 改为仓内 `.edges/compose/<name>`；写进 README 的 href 相对于 `.edges/compose/`。`--path` 相对于 scope 目录，只收相对路径，不再被改写成绝对路径；绝对路径和 `~` 路径以校验错误拒绝。带 `--remote` 且条目在主仓库工作树里时，`add` 先跑 `git submodule add <remote> <path>`；同一 URL 的子模块已存在时只登记，URL 不同时报错。`add` 的 JSON 带 `href` 和 `submodule`（`added` / `existing`）。
- `compose update` 对仓内条目跑 `git submodule update --init -- <path>`（不带 `--recursive`）；`--remote` 时加 `--remote`，子模块在分支上时再加 `--merge`；`--name` 只处理一条。每条的 `action` 是 `initialized`、`present`、`updated` 或 `failed`。旧的 `~/...` / 绝对路径条目、仓外条目：目录不存在时 `git clone`，`--remote` 时 `git pull`。
- `compose list` 的每条多了 `href` 和 `initialized`（目录存在且非空）。
- **不递归：** 只看当前仓库自己的 Compose 条目。系统森林扫描（`forest list`、`--all` 等）默认进入 scope 自己的 `.edges/compose/`，不进入被组合仓库内部的 `.edges/compose/`，也不走进已登记的组合目录去展开下一层。被组合的入口即使在主仓库目录里也只读。
- **新提示：** 条目目录不存在或为空（子模块未初始化）时，`compose list` 和默认会读到该条目的命令在 stderr 提示运行 `edges compose update --name <name>`；`--exclude compose` 时不提示。旧路径条目会提示迁移到 `.edges/compose/<name>`。
- **逐条失败：** 失败处理落在 `compose update`（原先是 `clone` / `pull` / `push`）。失败的条目在 `entries` 里记为 `action: "failed"` 并带 `error`，stderr 每条打一行 `warning: compose update failed for <name>: <reason>`，其余条目继续执行。至少一条成功时退出码 0；全部请求的条目都失败（含 `--name` 指定的单条失败）时以失败结果退出（`status: "failed"`，仍带 `entries`；单条失败时 `reason` 是该条的错误）。缺少作用域 `AGENTS.md`、`--name` 找不到条目照旧整条命令失败。
- **可排除模块：** `--exclude` 与 `--scope` 同级，逗号分隔，可重复。接受 `compose`、`memory`、`skills`、`notes`、`projects`、`tasks`，与 `--types` 正交。
- **随包 skills：** `edges-compose` 升到 `0.2.0`，说明与本版 `edges compose` 一致。其余随包 skill 只改仓内路径，命令不变：`edges-conversation-to-notes` `2.7.2`（不再点名个人仓）、`edges-conversation-to-tasks` `1.3.2`、`edges-note` `2.3.2`、`edges-onboarding` `0.1.1`、`edges-memory-init` `4.0.1`、`edges-tasks-classify` `1.3.1`。`project-memory-doctor` 仍是 `3.3.0`，正文里的容器示例改为 `packages/evaluation`，迁移脚本改为 `scripts/migrations/migrate-agents-indexes.mts`。
- **迁移提示：** 任务看板仍带 `task-projects` 旧标记时，报错里的脚本路径改为 `scripts/migrations/migrate-agents-indexes.mts`。

## [0.2.3] - 2026-10-19

### Added

- 随包 skills 新增 `edges-compose`（`0.1.0`，beta）。它说明如何用 `edges compose register`、`clone`、`list`，以及可选的 `pull`、`push`、`unregister`，把外部 harness 仓库挂到当前 scope。`register` 必须带 `--description`。

### Changed

- `edges compose register` 的 `--description` 改为必填。缺少或只有空白时以校验错误退出（退出码 2，`errorCode` 为 `VALIDATION_ERROR`），不写 `AGENTS.md`。

## [0.2.2] - 2026-10-19

### Fixed

- `edges init` 在旧 `.memory` 上的 `migration-required` 改为提示 `edges memory migrate --dry-run`，然后再执行 `edges memory migrate`。
- `edges memory migrate` 能迁移早期平铺布局：大写类型索引、`project_` / `feedback_` / `reference_` / `user_<slug>.md`，以及被条目相对路径引用的附件目录，目标是 `.edges/memory/<plural>/README.md` 与 `<type>_<slug>/INDEX.md`。无法归类的路径在 `--dry-run` 和正式结果里列全，正式迁移时挪到 `.project-memory-migration/unclassified/`，不因其中一个文件失败。平铺层 `AGENTS.md` 的旧 `project-memory` 标记改写为 `edges`。
- `edges tasks project list` / `get` / `update` 只把看板直接子目录里的 `README.md` 当作 Task Project 元数据。同目录的 `AGENTS.md` 是系统入口，不提供标题或描述，也不会被补成 README。项目目录已存在但缺少 `README.md` 时，`get` / `update` 失败并在原因里带上该路径；`list` 跳过这个目录。`tasks/.edges/README.md` 不再被当成项目。某个项目的 README 不合法时，失败原因里带上该文件路径。

## [0.2.1] - 2026-10-19

跳过 `0.2.0`：该版本号曾被一次后来拒绝的 `npm stage publish` 占用，npm 不允许再次发布同一版本。GitHub Actions 发布 `@viruspc/edges@0.2.0` 时返回 `E409 Cannot publish over previously staged version "0.2.0"`。本版没有相对那次记录的功能变更。

## [0.2.0] - 2026-10-18

### Added

- `edges init` 与 `edges skills init` 在建类型索引之后，用依赖 `skills@1.7.2` 安装随包 skills：`skills add <包内 skills 目录> --skill '*'`。`--` 之后的 token 原样转交。安装器非零退出时，这两条命令以同一退出码失败。
- npm 包带上构建时拷入的 `packages/skills/`，含 14 个调用 edges CLI 的 skill。

### Changed

- `engines.node` 从 `>=22` 改为 `>=22.20.0`，与 `skills@1.7.2` 一致。

### Removed

- 不调用 edges CLI 的 6 个 skill 改收在 `shared-extensions/skills/`，不再打进本包：`paper-10-questions`、`summarize-ai-article`、`summarize-ai-article-ultra`、`weekly-ai-blogs-digest`、`horizontal-vertical-research`、`learn-repo`。

## [0.1.0] - 2026-10-18

### Added

- 首次发布到 npm。包名 `@viruspc/edges`，命令名 `edges`。
