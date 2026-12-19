# Changelog

All notable changes to this skill will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-19

### Added

- **Manus Studio 表面。** 新参考 `references/manus-studio.md` 与代码 `references/manus-studio/`：客户端会话在 Manus 服务端，经 Manus API v2 读写；不读客户端缓存。见 ADR 0065。
- **session 后端：账号级 Manus 源。** `pull_session.py` 按窗口拉账号内全部任务的事件，写进 session 拉取目录（`sessions.jsonl` 的 `agent=manus-studio`、`records/manus-<task id>.jsonl`、`pull.json` 的 `scope=account`）；缺 key、鉴权失败、不可达或空窗口记 `gap`。这是 dream「session 路径只读本机」的唯一例外。
- **Langfuse 后端：带外轮询。** `export_langfuse.py` 与 `run-langfuse.sh` 把已结束的 turn 以 OTLP 写成 `Manus Turn` trace（session id = task id，确定性 trace id，状态文件增量），附 macOS launchd 安装脚本 `install.sh` 与 Linux cron 写法。

### Changed

- **表面清单从四个变为五个。** `SKILL.md` 表面表加 Manus Studio 一行，「四个表面」改为「各表面」；`pull-session.md` 加「Manus Studio 任务（账号级例外）」一节。契约测试 `observe-contract.test.ts` 与新增 `observe-manus-studio.test.ts` 覆盖新措辞，并在 CI 中运行 Python 单元测试。

## [0.1.0] - 2026-12-01

### Added

- **观察层公开 skill。** 从 `edges-langfuse-agent-tracing` 扩成观察层：连通（把运行痕迹写进后端）与按时间窗口拉取。Langfuse 与本地 session 是两个后端，一条 dream 例程显式二选一，不设默认，不允许 both。
- **拉取契约。** `references/pull-langfuse.md` 与 `references/pull-session.md`：`from` / `to` 左闭右开窗口，原始痕迹落主机本地 `~/.local/share/edges/observe/<backend>/<拉取开始时刻>/`（文件名安全 ISO 8601），每次拉取写 `pull.json`，后端不可达或窗口内无数据记 `status: gap`，不算失败。原始痕迹不进 git。

### Changed

- **硬切断旧名。** 接替 `edges-langfuse-agent-tracing`，不留别名。四个表面（本机 Agent、Codex Cloud、Cursor Cloud、Grok Bot）的接入参考原样搬入 `references/`。见 ADR 0061。
