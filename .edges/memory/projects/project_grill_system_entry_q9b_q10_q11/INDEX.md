---
name: project_grill_system_entry_q9b_q10_q11
description: >-
  续节点模型 grill：Q9b 根 README 增 entries 供 @external-target 虚拟超节点下钻；Q10 任意目录用户
  init；Q11 虚拟超节点另卡；Q12 组织清单 README、内容叶子 INDEX.md。
metadata:
  edges-title: grill：README entries、任意目录 init、叶子 INDEX.md
  edges-type: project
  edges-origin-session-id: bc-01a11167-6384-72b0-a940-c268664860c1
  edges-agent-client: cursor
  edges-username: Cursor Agent
  edges-email: cursoragent@cursor.com
  edges-updated-at: '2026-12-01T22:31:24+08:00'
---

节点模型 grill 续（2026-10-06，用户所述；术语已改为虚拟超节点）：

**Q9b：** 显式 `@external-target` 的虚拟超节点往下看 Edges 时，在 Edges 根目录 `README.md` 增加组成登记（entries），指向根下 `tasks/` 等；不在超节点上扁平挂 Task 叶子。真实仓内系统入口仍是根 `AGENTS.md`。scope 取目录值时仍以 scope 的 AGENTS 为根。

**Q11′=A：** 虚拟超节点先留在模型与术语；个人任务查询另卡。

**Q10：** 任意目录都可由用户自行 init 真实系统入口。配套待办 project harness init skill。

**Q12：** 组织清单用 `README.md`，内容叶子用 `INDEX.md`（Skill 仍 `SKILL.md`）。

**Why:** grill 用户回答；后改名虚拟超节点 / `--super`（现为 `--scope @external-target`，`--super` 废弃别名，见 ADR 0064）。

**How to apply:** 与 `project_grill_virtual_super_node_super_flag`、`project_document_entry_readme_index` 一起读。
