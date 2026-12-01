---
status: accepted
---

# 硬约束官方片段改为总约束加模块子条目

2026-12-01 用户确认第一轮 grill 的结构，并在第二轮逐字改定官方文案。本 ADR 修订硬约束官方片段的排版、模块清单与顺序、总约束开句、「怎么查」写在哪里，以及沉淀在官方片段里怎么写。下面「官方种子」是定稿全文，须逐字采用，包括原有空格和标点。它取代本 ADR 此前写入的用途句原文，以及「总约束写默认沉淀规则、子条目只写例外」的沉淀写法。

**Status:** accepted（已实现）

**Amends:** [ADR 0057](0057-per-type-retrieval-and-capture-timing.md)、[ADR 0058](0058-module-naming-and-capture-initiation.md)、[ADR 0059](0059-shared-preamble-and-per-type-deltas.md)

## Decision

1. **一条总约束加各模块子条目。** 系统入口 `AGENTS.md` 的「本层硬约束」里，官方受管正文排成一条总约束 bullet，下面挂各模块的 sub-bullet。模块名用英文标准术语，说明用中文。正文不再穿插 `<!-- edges-seed:xxx -->` 这类定位注释。本仓自己的规则仍写在官方列表外的另一条顶层 bullet，CLI 不覆盖。增补规则仍按 [ADR 0056](0056-reinit-snippets-and-uniform-timing.md)：只补缺失的，或仍与官方原文一致的；用户改过的句子和区块外文字不覆盖。

2. **子条目清单与顺序：已初始化的官方六类，外加 compose。** 官方材料类型仍是固定六类。硬约束子条目的顺序为：memory、skills、notes、tasks、routines、projects。这修订 ADR 0058 第 5 点原先的 Memory → Notes → Skills 顺序。只有已经初始化的类型才出现在本层硬约束里。若本层已经组合了其他仓库，再按顺序加一条 `compose` 子条目；未组合则不写。`compose` 不是第七类官方材料。不把 observe 或 dream 单独列为硬约束模块。

3. **总约束说明 Edges 能为任意目录添加 harness 能力。** 用途句以定稿第一句为准，不再使用「本目录用 Edges 积累可复用的判断和做法」。

4. **怎么查交给 `edges` skill；子条目只描述各模块装什么内容。** 总约束写「用户提问时、agent 动手前，先根据 `edges` skill 查询相关材料和约束，再进行回复和行动」。从该类型根目录到子目录逐层查、本轮查过且输入未变不重复、按类型走 `edges <模块>`，这些共性检索句不再写进硬约束，改由 `edges` skill 说明。子条目不再写各模块的检索触发条件，只描述该模块装什么内容。这修订 ADR 0057 第 1 点中「并点名经 `edges` 执行」、ADR 0058 第 2 点「点名到模块层」，以及 ADR 0059 第 5 点里写在共用主旨中的共性检索句。ADR 0058 第 1 点仍然有效：入口不点各类审批闸门。

5. **官方片段里的沉淀只写一句提醒。** 总约束只写「同时，注意随时沉淀新的内容」。子条目不写各类沉淀规则，也不写例外。这取代此前「总约束写默认沉淀规则、子条目只写例外」的写法，并修订 ADR 0057 第 1 点「按类型各写沉淀时机」、ADR 0059 第 5 点里「特殊点只写该类型何时沉淀」，以及 ADR 0058 第 3、4 点写入官方硬约束片段的写法。更细的何时写、由谁发起，不写在官方硬约束片段里。

## 官方种子

以下全文直接采用，包括空格和标点。实现时不得改写。

**总约束：**

Edges可以为仓库里的任意目录，添加harness 能力，积累可复用经验和约束项目演进。用户提问时、agent 动手前，先根据 `edges` skill 查询相关材料和约束，再进行回复和行动。同时，注意随时沉淀新的内容。edges harness 主要有以下几类内容组成：

**子条目（按此顺序，仅已初始化的出现；compose 仅在本层已组合时出现）：**

- memory：项目知识、用户反馈、引用链接等记忆类型的内容
- skills：侧重可复用流程性内容
- notes：用户主动记录的长文、笔记类型的内容
- tasks：待办、进度、任务型内容
- routines：定时任务、周期任务、例行任务相关内容
- projects：围绕某一个主题，对其他harness内容做聚合管理。沉淀和更新edges时，优先看下有没有已有的相关project
- compose：挂载进来的其他仓库，也是重要参考资料，可能包含所有类型的 harness 内容

## Considered Options

- **子条目只按举例列出 memory、notes、skills、tasks、projects、compose，去掉 routines：** 否决。routines 仍是官方六类之一；未初始化时本层本来就不会出现这一条。
- **只要官方六类，compose 不进硬约束：** 否决。本层已组合时必须有 `compose` 子条目。
- **每类自己写何时沉淀，或总约束写默认落盘规则、子条目只写例外：** 否决。第二轮定稿里，官方片段的沉淀只保留「同时，注意随时沉淀新的内容」。
- **共性检索句仍留在总约束里（逐层查、走 `edges <模块>`、本轮查过不重复）：** 否决。怎么查交给 `edges` skill。
- **把「读写 `.edges/` 走 `edges` skill，不要手改受管理的目录和索引」写进定稿：** 暂不采用。这句话出现在第二轮评论里，但不在定稿正文中，先不加。

## Consequences

- ADR 0059 的「一段共用主旨加各类一条特殊点」改为「一条总约束 bullet 加各模块 sub-bullet」。0059 所载官方种子原文不再是现行约定，以本 ADR「官方种子」为准。
- 硬约束不再写逐层查、本轮查过不重复，也不再按类型点名 `edges <模块>`。查询写法以定稿中的「先根据 `edges` skill 查询相关材料和约束」为准。
- 官方硬约束片段不再按类型规定沉淀时机，也不再写默认落盘规则和例外。
- `compose` 可以出现在硬约束子条目里，但术语上仍不算官方材料类型。
- 定位用的 `<!-- edges-seed:xxx -->` 不再出现在正文。CLI 用总约束与子条目的官方原文识别并刷新官方片段（见下条）。
- 随包日常入口 `edges` skill 的官方 description、正文目录、模块顺序，以及「模块通用操作」里对 `--super` 等关键参数的讲解，见 [ADR 0063](0063-edges-skill-official-structure.md)。该 skill 的 description 与本 ADR 硬约束总约束是两份不同的官方文案，不可互相替换。
- 已实现（2026-12-01）：官方片段刷新为嵌套列表，识别靠总约束官方原文和 `  - <id>：` 子条目原文，不再在正文插入 `<!-- edges-seed:xxx -->`；区块仍由 `<!-- edges-constraints:start/end -->` 包围。落点：总约束、compose 子条目与旧官方句在 `packages/cli/src/domain/config/constraint-seeds.ts`，六类子条目与顺序在 `packages/cli/src/domain/config/material-types.ts`，嵌套列表的生成、按原文刷新与旧 seed 分段格式迁移在 `AgentsNode.refreshConstraintSeeds`，compose 子条目由 init service 按本层 compose/README 登记判定。
