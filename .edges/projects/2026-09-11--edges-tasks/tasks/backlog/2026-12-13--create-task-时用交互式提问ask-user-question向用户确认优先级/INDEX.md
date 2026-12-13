---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-13T10:37:27.902Z'
  edges-title: create task 时用交互式提问（ask user question）向用户确认优先级
  edges-tasks-status: backlog
  edges-task-priority: medium
name: create_task_时用交互式提问ask_user_question向用户确认优先级
description: >-
  现在用 edges-create-tasks 从对话开卡时，技能没有要求向用户确认优先级，优先级容易由记录员代为暂定。目标是在 create task
  流程里加入一步，用客户端的交互式提问（ask user question）向用户询问这张卡的优先级，让优先级由用户决定后再落库。
---
**背景：**
2026-12-12 傍晚，用户要记录一张「新增与 notes、memory 平级的 artifacts 目录」的任务卡。对话里没有提到优先级，记录员在草稿审阅稿里把优先级暂定为 none，并在文字里请用户「要调 medium/high 直接说」。用户回复「medium，落库吧」，随后补充：「另外，create task 时，应该ask user question，提问优先级。这个也记录一个task。」
- 现状：记录 artifacts 卡时，优先级是在审阅稿的文字说明里顺带提到的，流程没有强制用交互式提问向用户确认；最后由用户在落库指令里一起给出 medium。
- 现状：edges-create-tasks 的 conversation.md 必填门闩只覆盖背景、目标，任一不足才「先提问」；全文没有提到优先级，也没有规定提问方式。步骤 4 只规定默认状态 backlog、未点名负责人则不写；步骤 5 交人审的内容里没有列出优先级。
- 现状：CLI 已支持 edges tasks create / update --priority，取值为 urgent | high | medium | low | none；create 时不传或传 none，frontmatter 不写 edges-task-priority，读出时按 none 处理。
- 预期收益：开卡时优先级由用户明确选择，不再由记录员代为暂定，也不需要用户事后补一句纠正。
- 非目标：不改优先级档位定义和 CLI --priority 契约；开卡时不决定提问时机和措辞。
- 关联：artifacts 目录卡（PR #155）、「落盘时推荐相关 task 并问依赖」、「edges-create-tasks 整理后，用 CLI 落库」、「edges tasks 的 Skill + MCP 封装」、已完成的「Tasks 补充需求优先级」。

**目标：**
用 edges-create-tasks 从对话开卡时，流程里有一步用交互式提问（ask user question）向用户询问优先级，用户选定的档位写入卡片的 edges-task-priority。

完成标准待 grill-with-docs 补。

**待讨论点：**
- 提问时机：只在对话里没有明确优先级时提问，还是每次开卡都用交互式提问确认一次（用户已说优先级时，把它作为默认选中项）？
- 客户端差异：没有 ask user question 工具的客户端如何降级为文字提问并列出 urgent / high / medium / low / none 选项？用户不回答或跳过时，是保持 none 还是停下来等？
