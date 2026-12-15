---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-15T03:06:17.336Z'
  edges-title: task 和 routine 都对应到运行日志
  edges-tasks-status: backlog
  edges-task-priority: high
name: task_和_routine_都对应到运行日志
description: 登记待办：让 task 和 routine 的每次运行都能对应到运行日志，具体落点、写入方和内容留给之后的 grill。
---
**背景：**
2026-12-15（Asia/Shanghai），peng cheng 问：「edges routines，现在有运行记录么」。现状是 `edges routines` 只管例程定义，调度和执行都归外部平台，没有运行记录。任务目录旁边有 sidecar 运行日志（`.{stem}.log.md`），可以用 `edges tasks runs` 读，但 CLI 按 ADR 0005 不开放追加。
- 他的原话：「task和routine都对应到日志」「同时，参考下orca」「记录一个task，高优」「后面慢慢grill」。
- 参考（只作参考，不代表已定范围）：stablyai/orca 的 automations 每次运行记一条 AutomationRun，包含状态、触发方式、错误、用量、截断的输出快照和会话 id，每个 automation 保留 100 条。
- 参考（只作参考，不代表已定范围）：Multica 的 Autopilot 有独立的 autopilot_run 表，并关联 agent task。

**目标：**
让 task 和 routine 的每次运行都能对应到运行日志。

**前提：**
- 优先级为高。
- task 和 routine 都要有运行日志。
- 日志放哪里、由谁写、写什么、和 edges-observe 怎么分工，以后由 grill 和 peng cheng 决定。
