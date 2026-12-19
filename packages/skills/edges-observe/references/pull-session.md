本文件是 `edges-observe` 的参考，不是独立 skill。

# 按时间窗口拉取本地 session 痕迹

本地 session 后端的拉取侧。只读本机，不去其他主机收集 session；其他主机的 session 由各自主机上绑定该主机的 dream 例程处理。

## 来源

本机编码 Agent 的会话记录。常见位置如下，以各 Agent 当前版本为准；找不到时按官方文档核对，不要猜：

| Agent | 会话记录 |
| --- | --- |
| Claude Code | `~/.claude/projects/<项目 slug>/*.jsonl` |
| Codex | `~/.codex/sessions/**/*.jsonl` |
| OpenCode | `~/.local/share/opencode/` 下的 storage |
| Pi | `~/.pi/agent/sessions/` |
| Cursor | 桌面会话在本机 Cursor 存储内；Cursor Cloud Agents 走 Langfuse 后端 |

「本地 session」包括尚未进入 Langfuse 的本机编码会话。没有可核对正文的空记录只说明覆盖，不当成运行痕迹。

## Manus Studio 任务（账号级例外）

Manus Studio 客户端的会话不在本机，也没有本地会话文件。Manus 源经 `references/manus-studio/pull_session.py` 调 Manus API 读取，按窗口写进同一个拉取目录：

- `sessions.jsonl` 里 `agent=manus-studio`，`session_id` 是 task id，`source_file` 指向 `records/manus-<task id>.jsonl`；多一行 `scope=account`。
- 它覆盖整个 Manus 账号，不只是这台主机发起的任务。同账号不要在两台主机上各跑一份，避免窗口重叠时重复落盘。
- 缺 key、鉴权失败或窗口内 0 条，同样在 `pull.json` 记 `status=gap` 与原因；`from` / `to` 仍是左闭右开。
- 完整规则、鉴权与验收见 [Manus Studio](manus-studio.md)。

Manus 源与本地编码会话可以落在同一次拉取目录里，两者都在 session 后端内部；不要与 Langfuse 路径跨源合并。

## 时间窗口

- 入参 `from` / `to`：带偏移的 ISO 8601 时刻，左闭右开 `[from, to)`。
- 先按文件 mtime 粗筛，再按记录内时间戳细筛；只有落在窗口内的记录算数。
- 一条 session 跨窗口时，只取窗口内的记录，保留 session id 以便复盘对齐。

## 落盘

- 目录：`~/.local/share/edges/observe/session/<拉取开始时刻>/`，时刻格式见[主入口](../SKILL.md)。
- `sessions.jsonl`：窗口内每个 session 一行：agent、session id、源文件路径、窗口内记录数、首末记录时刻。
- `records/`：窗口内记录的原文拷贝，按 `<agent>-<session id>.jsonl` 命名，不改写内容。
- `pull.json`：`backend=session`、`host`、`window.from`、`window.to`、`pulledAt`、`status`、`count`。
- 本机没有任何已知来源，或窗口内 0 条：`status=gap`，`reason` 写清（`no-sources` / `empty`），不算拉取失败。

## 边界

- 原始痕迹只留本机，不进 git；不要把 session 目录软链或复制进任何仓库。
- 不从 Langfuse 补 session 路径的缺口，也不把两路痕迹合并；Session 与 Langfuse 是两条独立的沉淀路径。
