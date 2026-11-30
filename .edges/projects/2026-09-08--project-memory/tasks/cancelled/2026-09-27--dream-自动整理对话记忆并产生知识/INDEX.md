---
name: dream_auto_memory_to_knowledge
description: 需要 dream：后台自动整理对话记忆并产出可复用知识（非手动复盘；非把 STAR 当复盘模板）。
metadata:
  edges-type: task
  edges-title: dream — 自动整理对话记忆并产生知识
  edges-tasks-status: cancelled
  edges-task-priority: medium
  edges-updated-at: '2026-11-30T16:52:02.662Z'
---

缺的是后台自动把对话记忆整理成可复用知识的 dream；做成后应有一套可跑的 dream 流程，而不是再靠人手动复盘。

**背景：**
2026-09-27，peng cheng 在「IT资产管理」对话里点名任务记录员开卡：还是需要 dream，用来自动整理对话记忆并产生知识，不是手动复盘。
- 相关现状：已有 edges-create-notes（人触发整理笔记）、project-memory（仓内记忆沉淀）、以及用 STAR 定任务结构的做法；这些偏手动或结构约定，缺的是后台自动从对话记忆走向知识的机制。
- 预期收益：对话里积累的经验能定期/自动变成可复用知识，减少只靠人想起才整理。
- 非目标：不要把 STAR 当成复盘模板；本卡不是再写一篇手动复盘流程。
- 关联：`knowledge/notes/1. memory.md` 里提过 auto dream（例如用 /loop 检测 AGENTS.md 是否新鲜、不新鲜则提交 CR，并写「也是一种 auto dream」）；开卡请求来自助手 IT资产管理（id 5fcd37e7-eacb-4cc8-b9ed-b96a8ef4e344）。

**目标：**
有一套 dream 流程，能自动从对话记忆整理并产出可复用知识。

**动作：**
- 对照现有 edges-create-notes、project-memory、STAR 定任务结构，划清 dream 与它们的边界（dream = 自动记忆→知识；不是手动复盘 skill）。
- 设计并落地可调度的 dream 流程（触发、输入来源、产出落到 notes / project-memory 等何处），出栈前默认 grill-with-docs。
- 参考 `knowledge/notes/1. memory.md` 中的 auto dream 线索，但不必绑定那一条防腐/loop 实现。

**完成标准：**
- [ ] 存在可描述、可触发的 dream 流程（文档或可加载 Skill/例程），明确输入是对话记忆、输出是可复用知识
- [ ] 至少跑通一次自动整理（非纯手动 edges-create-notes），产出可核对的知识条目或笔记
- [ ] 书面划清：dream ≠ 手动复盘；STAR 不作为复盘模板

**已由第一期覆盖，取消（2026-12-01）：** 观察项目下的「结合运行监控与日复盘，让 Edges 自进化」（2026-11-30）经 grill 确认就是 Edges 的 dream 机制（受控自进化第一期）。本卡要的对话记忆到可复用知识的出口，在第一期里由 dream 例程继续沿用日复盘现有的笔记与任务路径承担，不另做一套，所以本卡 cancelled，后续进展看那张卡。本卡写下的边界仍然成立：dream 不是手动复盘，STAR 不作为复盘模板。决定见 ADR 0061 第 12 条。
