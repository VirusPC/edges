---
name: project_grill_virtual_super_node_super_flag
description: >-
  改遍历根或 CLI scope 时：默认 scope/AGENTS.md；显式 @external-target 启用
  SuperAgentsNode（实现类，继承 AgentsNode，不落盘）；勿用 VirtualSuperNode/virtual-root。
metadata:
  edges-title: 虚拟超节点与 @external-target 取值
  edges-type: project
  edges-origin-session-id: bc-01a11167-6384-72b0-a940-c268664860c1
  edges-agent-client: cursor
  edges-username: Cursor Agent
  edges-email: cursoragent@cursor.com
  edges-updated-at: '2026-12-01T22:30:59+08:00'
---

节点模型（2026-10-06）：原「虚拟系统入口 / 虚拟根」改称 **虚拟超节点**。

- CLI/API 取值：**`--scope @external-target`**（`--super` 只是暂时同义的废弃别名，见 ADR 0064）。
- 默认：当前 `--scope` 下真实 `AGENTS.md`（`AgentsNode`）。
- `@external-target`：再上一级运行时虚拟超节点；实现类 **`SuperAgentsNode` extends `AgentsNode`**，不落盘。
- 缺 AGENTS 且 scope 未取 `@external-target` → 报错，不自动合成。

**Why:** 用户定名；类名后定为 SuperAgentsNode 继承 AgentsNode。

**How to apply:** 对外说虚拟超节点 / `--scope @external-target`；代码类名 `SuperAgentsNode`。不要 VirtualSuperNode、virtual-root。
