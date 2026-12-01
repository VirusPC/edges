---
status: accepted
---

# 硬约束官方片段改为总约束加模块子条目

2026-12-01 用户确认第一轮 grill。本 ADR 修订硬约束官方片段的排版、模块清单、总约束开句，以及「怎么查」写在哪里。各类何时沉淀、由谁发起，仍以 [ADR 0057](0057-per-type-retrieval-and-capture-timing.md)、[ADR 0058](0058-module-naming-and-capture-initiation.md)、[ADR 0059](0059-shared-preamble-and-per-type-deltas.md) 为准，本 ADR 不改。各条 bullet 的逐字文案尚未冻结，留待后续 grill。

**Status:** accepted（尚未实现；逐字文案未定）

**Amends:** [ADR 0057](0057-per-type-retrieval-and-capture-timing.md)、[ADR 0058](0058-module-naming-and-capture-initiation.md)、[ADR 0059](0059-shared-preamble-and-per-type-deltas.md)

## Decision

1. **一条总约束加各模块子条目。** 系统入口 `AGENTS.md` 的「本层硬约束」里，官方受管正文排成一条总约束 bullet，下面挂各模块的 sub-bullet。模块名用英文标准术语（`memory`、`notes`、`skills`、`tasks`、`routines`、`projects`，以及出现时的 `compose`），说明用中文。正文不再穿插 `<!-- edges-seed:xxx -->` 这类定位注释。本仓自己的规则仍写在官方列表外的另一条顶层 bullet，CLI 不覆盖。增补规则仍按 [ADR 0056](0056-reinit-snippets-and-uniform-timing.md)：只补缺失的，或仍与官方原文一致的；用户改过的句子和区块外文字不覆盖。

2. **子条目清单：已初始化的官方六类，外加 compose。** 官方材料类型仍是固定六类，顺序不变：memory、notes、skills、tasks、routines、projects。只有已经初始化的类型才出现在本层硬约束里。若本层已经组合了其他仓库，再加一条 `compose` 子条目；未组合则不写。`compose` 不是第七类官方材料，只写一条进入下层仓库的规则：进入组合进来的仓库前，先读该目录的 `AGENTS.md`。不把 observe 或 dream 单独列为硬约束模块。

3. **总约束第一句写用途。** 总约束以「本目录用 Edges 积累可复用的判断和做法」起句，再接读写入口与查/写规则。

4. **总约束只写「先查相关材料」，怎么查交给 `edges` skill。** 总约束只写「提问或动手前先查相关材料」。从该类型根目录到子目录逐层查、本轮查过且输入未变不重复、按类型走 `edges <模块>`，这些共性检索句不再写进硬约束，改由 `edges` skill 说明。子条目只保留该模块特有的触发条件，例如 tasks：提到待办时先查。这修订 ADR 0057 第 1 点中「并点名经 `edges` 执行」、ADR 0058 第 2 点「点名到模块层」，以及 ADR 0059 第 5 点里写在共用主旨中的共性检索句。ADR 0058 第 1、3、4、5 点仍然有效。

5. **沉淀规则不改。** 每类自己写何时沉淀；总约束只说「按下面各模块的规则」，不另写一条全仓统一的默认落盘规则。沉淀遵守该类型既有创建与审批规则、识别出候选不等于获准落盘，仍写在总约束里。特殊点（现为子条目）只写该类型何时沉淀，以及该类型已有的发起规则：笔记、项目、例程可提议一次，用户同意后才写；managed 技能先提议，用户同意后才写。这保持 ADR 0057 的按类型沉淀时机、ADR 0058 第 1、3、4 点，以及 ADR 0059 第 5 点的沉淀部分。

## Considered Options

- **子条目只按用户举例列出 memory、notes、skills、tasks、projects、compose，去掉 routines：** 否决。routines 仍是官方六类之一；未初始化时本层本来就不会出现这一条。
- **只要官方六类，compose 不进硬约束：** 否决。进入下层仓库前先读该目录 `AGENTS.md` 需要写在硬约束里；本层已组合时必须有 `compose` 子条目。
- **总约束写一条全仓默认落盘规则，子条目只写例外：** 否决。这会改 ADR 0057 / 0059 的沉淀规则。用户要求保持按类型各写何时沉淀。
- **共性检索句仍留在总约束里，只改排版：** 否决。怎么查交给 `edges` skill，硬约束不再重复这些共性句。
- **总约束不写用途句，直接从读写入口写起：** 否决。第一句必须说明这个目录用 Edges 做什么。

## Consequences

- ADR 0059 的「一段共用主旨加各类一条特殊点」改为「一条总约束 bullet 加各模块 sub-bullet」。0059 所载官方种子原文不再是排版和检索句的现行约定；新的逐字文案由后续 grill 决定，再写入实现。
- 硬约束不再点名 `edges <模块>`，也不再写逐层查、本轮查过不重复。这些改由 `edges` skill 承担。实现时须同步 skill 正文；本 ADR 不改代码。
- `compose` 可以出现在硬约束子条目里，但术语上仍不算官方材料类型。
- 定位用的 `<!-- edges-seed:xxx -->` 不再出现在正文。CLI 如何在不夹正文注释的前提下刷新官方片段，留待实现时决定。
- 尚未实现。
