---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-15T15:10:44.000Z'
  edges-title: 修复 edges projects list 在 sub project 索引为空时返回空列表
  edges-tasks-status: backlog
  edges-task-priority: high
name: 修复_edges_projects_list_在_sub_project_索引为空时返回空列表
description: >-
  带 --project P 的 edges projects list 在 P/projects/README.md 的条目为空或缺失时返回空列表，即使
  sub project 目录存在；修复后应如实列出 P 的 sub project。
---
**背景：**
2026-12-15（Asia/Shanghai），在检查公开脑 VirusPC/edges-brain-viruspc 的 PR #678（新建 Project `projects/2026-12-15--ai-工作流与最佳实践/`，下面 `projects/` 里放了两个 sub project）时，用 edges 命令列出这个 Project 下的 sub project，返回的是空列表；但两个 sub project 都能单独读取，站点上也都正常生成了页面。peng cheng 看过目录结构后说：「这个bug记录一下task，高优」。
- 环境：edges CLI 0.9.0（2026-12-08 安装），公开脑 worktree，`--scope @external-target`。
- 当时的现象：`edges --scope @external-target --project "2026-12-15--ai-工作流与最佳实践" projects list`（以及加 `--all`）返回 `{"status":"success","command":"projects.list","items":[]}`；同一 `--project` 下 `notes list` 能找到 Lauren Tan 笔记，sub project 下 `tasks list --all` 能找到它的任务卡。
- 当晚稍后复查：同一条命令能列出两个 sub project（agent-skills-landscape、2026-11-14--ai-研发流程优化）。原因是执行者在这之前已经手工把两个 sub project 登记进了 `P/projects/README.md` 的条目区块。
- 原因（在 PR #678 的副本上复现）：带 `--project P` 的 `projects list` 只列出 `P/projects/README.md` 中 `<!-- edges-entries-local:start -->` 与 `<!-- edges-entries-local:end -->` 之间登记的 sub project。这个区块为空，或 README 不存在时，即使 sub project 目录和它们的 `INDEX.md` 都在，也返回 `items: []`。
- `edges --scope @external-target projects init --project P` 在 `P/projects/README.md` 不存在时会新建它，但条目区块是空的（只有「## 本层内容」标题），不会登记已有的 sub project；之后 `projects list` 仍返回空列表。
- 附带观察（未判定是否为缺陷）：`P/projects/README.md` 登记了条目后，顶层 `edges --scope @external-target projects list` 会把嵌套的 sub project 和顶层 Project 并列列出；条目为空时不列出。递归 Project 设计稿写的是「默认递归查询所选入口已登记的 local + descendants 组成树，包含登记可达的子 Project」，所以这可能是预期行为，需另行确认。
- 当晚稍后，peng cheng 问：「有可能是写入的问题？」在 PR #678 的副本上核对：两个 sub project 是用 `git mv` 挪进 `P/projects/` 的（提交 `2815d6f` 里是重命名），这次挪动不会把它们登记进 `P/projects/README.md`。在同一 `--project P` 下用 `edges projects create` 新建一个 sub project，会把它追加进这份 README，之后 `projects list` 只列出这个新建的，挪进去的两个仍然不出现。再跑 `projects init --project P`，它保留了现有 README，仍然不登记已有目录。因此 list 是按索引读取的；漏掉的是写入：绕过 CLI 挪进来的 sub project 没有被登记。
- peng cheng 随后说：「edges应该提供mv命令。」并要求补进这张 bug 卡。要求：edges 提供 mv 命令，移动 Project 或 sub project 时同步更新原位置和目标位置的条目索引，避免像 `git mv` 那样留下过期索引。现状：`edges projects` 和 `edges notes` 只有 create、list、get、update、delete、init，没有 mv。任务已经可以换 Project：`edges tasks update --to-project <path>` 或 `--to-default` 会移动任务目录、附件和运行日志。
- 非目标：本卡不实现 mv，也不预先规定 list 是否改为按实际目录发现未登记的 sub project；mv 的具体命令形态留给之后的 grill。
- 关联：公开脑 [PR #678](https://github.com/VirusPC/edges-brain-viruspc/pull/678)；[ADR 0052](../../../../../../docs/adr/0052-projects-as-recursive-material-groups.md)。
- 来源：Grok Bot 助手「通用」对话，2026-12-15（Asia/Shanghai），发现于公开脑 PR #678 的检查。

**目标：**
`edges projects list` 在 `--project P` 下能如实列出 P 的 sub project，不因为 `P/projects/README.md` 的索引为空或缺失而返回空列表。

**复现步骤：**
1. 准备一个 `@external-target` 仓库，其中 Project P 的 `P/projects/` 下有 sub project 目录和 `INDEX.md`（例如公开脑 PR #678 的 `P = 2026-12-15--ai-工作流与最佳实践`）。
2. 让 `P/projects/README.md` 的 `edges-entries-local` 区块为空，或删除该 README。
3. 运行 `edges --scope <repo>/@external-target --project "$P" projects list`，以及加 `--all` 的同一命令。
4. 实际输出：`{"status":"success","command":"projects.list","items":[]}`。
5. 另一种触发方式：删除 `P/projects/README.md` 后运行 `edges --scope <repo>/@external-target projects init --project "$P"`，它新建的 README 条目区块为空；再运行第 3 步，仍返回 `items: []`。
6. 对照：把两个 sub project 登记进该区块后，同一命令返回两个 sub project。

**期望：**
- sub project 目录和 `INDEX.md` 存在时，`--project P` 下的 `projects list` 能列出它们，不依赖索引是否手工登记。
- `projects init --project P` 之后，list 的结果与实际存在的 sub project 一致。

**完成标准：**
- [ ] 在 `P/projects/README.md` 条目区块为空或 README 缺失时，`edges --scope <repo>/@external-target --project P projects list`（含 `--all`）列出 P 下实际存在的 sub project。
- [ ] `projects init --project P` 之后，`projects list` 的结果与实际存在的 sub project 一致。
- [ ] 已登记的 sub project 不会被重复列出。
- [ ] 有覆盖上述场景的回归测试。
