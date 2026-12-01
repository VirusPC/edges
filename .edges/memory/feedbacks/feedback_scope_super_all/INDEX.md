---
name: feedback_scope_super_all
description: >-
  改目录模块查询与写入时：scope 选择对象与材料，@external-target 换外部目标入口，all
  扩大独立系统发现；各模块复用公共实现并删除补查。
metadata:
  edges-title: scope、project、@external-target、all 分别选择对象、材料、外部目标与系统范围
  edges-type: feedback
  edges-origin-session-id: ed32d8b9-d356-4eb9-8822-6ad2ddc36d1c
  edges-agent-client: cursor
  edges-username: VirusPC
  edges-email: cheng.peng.helloworld@gmail.com
  edges-updated-at: '2026-12-01T22:24:35+08:00'
---

`--scope`、`--all` 与路径决定目录和登记分组。`--scope` 取值只有两种形态：仓库内目录路径（材料在 `<目录>/.edges`），或保留值 `@external-target`（目标在仓库之外，整仓即围绕该目标的 harness；从别处操作用 `<路径>/@external-target`）。不设 purpose、index-group 之类用途旗标。

**Why:** 用户 2026-10-07 收口，2026-10-18 再拍板；2026-12-01 ADR 0064 把指定 Harness 目标的接口收敛为 `--scope` 一个旋钮，`--super` 降为暂时同义的废弃别名。用途和 index-group 是在主体系统之外又加一套分类，命令因此变复杂。目录由范围参数和路径定下之后，看板落点和登记分组跟着目录走。

**How to apply:** 改 list、写任务、init、doctor、帮助、skill 或持久看板生成时，范围只用 `--scope`（目录或 `@external-target`）加 `--all`。`--scope` 选定主体；`--scope @external-target` 把主体换成该 harness 仓库的外部目标（实现类 SuperAgentsNode）；`--all` 从当前 scope 走森林。一般目录型 `--scope` 就够。主体是仓库之外的外部目标时，在该仓库内写 `--scope @external-target`、从别处写 `--scope <仓库根>/@external-target`，任务写入该目标的 `tasks/`（即 `<仓库根>/tasks`）。真系统的看板是 `<scope>/.edges/tasks`。最全的查询是对仓库根取 `@external-target` 再加 `--all`。

`edges init`、`edges memory init`、`edges notes init`、`edges projects init`、`edges skills init`、`edges tasks init` 不接受 `--index-group`。未登记的子作用域按路径登记：目标 `AGENTS.md` 在锚点 `.edges` 下是 local，否则是 descendant。已经登记的保持原组。`edges memory doctor --apply` 用同一规则补上缺失的父级链接，不挪已有登记。

`packages/cli/scripts/generate-tasks-site.ts` 不接受 `--purpose`，始终汇总该根下发现的全部任务板。list、分组和生成页仍输出从目录推出的 `source.purpose`（父目录名为 `.edges` 则是 maintenance，否则是 domain）。身份键仍是 `scope:purpose:project:stem`。

不要再加用途、分组或另一套全仓开关。NodeService 写节点时的 `indexGroup` 覆盖不是这条要删的旗标。

## 2026-11-02：各模块共用目录定位规则

用户在 README 维护 Project 落点讨论中明确要求：各模块路径行为应当一致，并使用通用辅助函数定位目录。此前 notes/projects 固定写 scope 直属目录的特例（ADR 0046）由这次决定取代。

**Why:** 同一个 scope 下，tasks、skills、routines 默认写 .edges，notes/projects 却写根目录，导致维护项目落错位置；让调用者改成 scope/.edges 才能写维护项目，会把目录差异转嫁给使用者。

**How to apply:**
- 按 scope 取值共用目录定位：材料根为 <scope>/.edges；`@external-target`（或 `<路径>/@external-target`）为 <scope> 根材料面。复用现有辅助函数，模块服务不各自拼另一套规则，commands 只传入选择。
- notes/projects 的 create/get/update/delete/list 使用同一位置规则；init 仍只初始化真实 scope 的 .edges 模块索引，不再同时生成根内容清单与 harness 占位说明。
- 旧根目录内容通过 `--scope @external-target` 访问，不静默搬迁；文档、Skill、ADR 和回归测试随接口调整同步。
- 这条记忆记录用户确认的目标规则。具体可用版本以发布记录为准，不把未发布实现当作已安装 CLI 的能力。
- 用户随后要求统一后应更简洁：复用公共定位与遍历时，同步删除旧路径特例对应的二次扫描和重复处理，不以新增包装代替消除重复机制。

## 显式路径的后续目标

用户在各模块 create 增加 --path 的讨论中进一步澄清：在模块行为一致的前提下尽可能受控，并保留兜底方法。路径输入不能只放开 create 而与 get/update/delete 脱节；尽量复用公共函数，删除重复机制。跨模块目录覆盖和兜底入口的具体形式仍待细化，不把任意目录写入候选当成已确认契约。具体边界以设计确认后的契约为准。

## 2026-11-02：统一 Super 与 All 的语义和实现

用户在递归 Project 实现后继续要求：Super 和 All 也应在各模块间统一。这是不同维度的两个选择，不应合并含义。

**Why:** 仅统一创建落点还不够；相同参数如果在不同模块选择不同查询入口，就需要各模块补查，会再次产生例外和重复机制。

**How to apply:** `--scope @external-target`（旧写法 `--super`，现为废弃别名）启用相对当前 scope 的外部目标运行时入口（实现类 SuperAgentsNode），把 scope 根的内容作为上一级主体的维护材料；挂载入口使用 scope 直属的既有材料配置，登记的下层组成继续递归展开。`--all` 扩大系统发现范围，在所选目录下发现独立真实系统并组成森林，不给每个系统自动加外部目标挂载。两者组合是当前 scope 的外部目标内容树加真实系统森林。默认真实 AGENTS 的登记边界保持不变。

递归 Project 是另一个已确认的材料选择：`--project` 选定 P 的组成入口并优先于 `@external-target` 选择；Project 组成递归不需要 `--all`，后者只额外发现 P 子树内的独立系统。各目录模块复用公共选择和遍历，删除旧的补查与重复分支，不另造模块专属开关。
