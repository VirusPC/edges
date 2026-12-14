---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-14T16:16:10.270Z'
  edges-title: onboarding 同时考虑客户端以及服务端
  edges-tasks-status: backlog
  edges-task-priority: high
name: onboarding_同时考虑客户端以及服务端
description: 登记待办：onboarding 需要同时考虑客户端以及服务端，具体范围留给之后的 grill。
---
**背景：**
2026-12-15（Asia/Shanghai），peng cheng 说：「记录一个todo，onboarding需要同时考虑客户端以及服务端。高优」。这张卡只登记这条待办，不在本轮修改 onboarding 的实现。「客户端」和「服务端」分别指什么、范围有多大，留给之后的 grill 确定。
- 相关现状（只作参考，不代表用户已经定下的范围）：`edges-onboarding` 的 `packages/skills/edges-onboarding/references/client-access/` 按客户端分组，依次是 personal agent、work 类简单工作区、coding 项目空间和 chat，其中 chat 一组在目录说明里标为「需服务端接口」，`chat.md` 写明 chat 类客户端需要服务端接口才能把个人大脑绑成客户端工作区，接口侧就绪前只说明限制。
- 相关现状（只作参考，不代表用户已经定下的范围）：Agent Clients UX 项目里的任务卡「个人大脑跨客户端与工作空间接入指南」在非目标中写明「chat 场景只留坑位，不深入服务端接口」。
- 关联：同属 Edges Extensions 的任务卡「接入时提示客户端优先把记忆写入项目记忆」同样涉及 onboarding 接入流程。

**目标：**
让 onboarding 同时考虑客户端以及服务端。

**前提：**
- 优先级为高。
- 「客户端」和「服务端」的含义与范围，由之后的 grill 和 peng cheng 确定。
