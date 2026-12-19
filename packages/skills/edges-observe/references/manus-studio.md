本文件是 `edges-observe` 的参考，不是独立 skill。

# Manus Studio（桌面客户端与 Manus 账号任务）

Manus Studio 是 Manus 的桌面客户端。会话不在本机：客户端只缓存界面状态（Electron IndexedDB 等），任务、消息和工具事件都在 Manus 服务端。本参考经 Manus API v2 的 `task.list` 与 `task.listMessages` 读写这份会话，**不读客户端缓存，也不逆向客户端**。本机编码 Agent 见 [本机 Agent](local-agent.md)，其他云端表面见 [Codex Cloud](codex-cloud.md)、[Cursor Cloud](cursor-cloud.md)、[Grok Bot](grokbot.md)。

## 为什么不能 in-process（已验证，2026-12）

- 客户端是托管 Agent 的界面，本机没有会话文件、hook 入口或插件目录，也没有可配置的 OTel 出口。
- 能读的只有服务端 API。网页控制台与客户端读写同一份会话。
- 规则或客户端版本变了，先在真实任务上用 `GET /v2/task.list?limit=1` 确认可达与鉴权，再动脚本；不要猜接口。

## 范围：账号级，不是主机级（ADR 0065 的例外）

- API 没有设备字段，分不出任务是在这台 Mac、云沙盒还是其他主机上跑的。所以 Manus 源**按账号**拉窗口内的全部任务，记录里写 `scope: account`、`device: unknown`（Langfuse 里 tags 写本机主机名，只说明是谁拉的，不说明任务在哪跑）。
- 这是 dream「session 路径只读本机」（ADR 0061 Decision 9）的唯一例外：session 路径下的 Manus 源由绑定某台主机的例程拉取，覆盖的是整个账号。同账号不要在两台主机上各跑一份 Manus session 拉取，否则窗口重叠时同一条记录会落两次。
- 账号里任何任务都会进来，包括别的 Project 或其他成员可见的任务。凭据用谁的 key 决定看到谁的任务；不要把个人 key 放在共享账号的机器上。

## 鉴权

- 永久 API key 放本机 env 文件 `~/.config/edges/observe/manus.env`（权限 0600，目录 0700，在任何仓库之外）。变量名：
  - `MANUS_API_KEY`：必需。
  - `MANUS_API_BASE_URL`：可选，默认 `https://api.manus.ai`。
  - `MANUS_API_HEADER`：可选，默认 `x-manus-api-key`。
- 聊天里 `manus-tasks` 提供的临时 key 只在该对话终端有效（约 30 分钟），只用于冒烟：它的 base URL 与请求头不同，设 `MANUS_API_HEADER=x-sandbox-token` 并按注入的 `MANUS_API_BASE_URL` 调用。不要把它写进 env 文件或调度。
- key 只从环境读，不进仓库、笔记、日志、命令输出。脚本的错误信息只带状态码或原因词。
- 401 / 403 或 `ok: false` 的 `unauthorized` / `permission_denied`：退出码 **2**，提示人换 key。不要自动重试。

## 时间字段（实测 2026-12-19）

- 任务字段 `created_at` / `updated_at` / `last_activity_at` 是 **Unix 秒**，事件 `timestamp` 是 **Unix 毫秒**；两者都可能以数字字符串返回。脚本按数值处理，按数量级（≥ 10¹² 视为毫秒）归一化。
- 窗口一律按事件 `timestamp` 过滤，左闭右开 `[from, to)`。

## 任务扫描

- `task.list` 按创建时间倒序分页，没有时间过滤，也没有 `task.list` 的增量游标。脚本逐页扫，连续 `--stale-pages`（默认 2）页里的任务最后活跃都早于窗口起点才停；或到 `--max-tasks`（session 默认 2000，Langfuse 导出默认 500）。
- `pull.json` 的 `scan_stop` 记 `stale` / `cap` / `end`；记到 `cap` 时说明账号任务很多，后面的老任务没扫到，需要调大上限或收窄窗口。
- 消息用 `verbose=true`、`order=asc` 分页拉（每页 200），拿到 `tool_used`、`explanation`、`plan_update` 等事件；升序时一页全部越过窗口终点就停。

## 后端一：session（拉取）

脚本：`references/manus-studio/pull_session.py`（Python 3.10+，只用标准库）。

```bash
# 安装后：包装脚本自动加载 env 文件
bash ~/.local/share/edges/observe/bin/manus-studio/run-session.sh --from 2026-12-19T00:00:00+08:00 --to 2026-12-20T00:00:00+08:00
# 或直接调用（先手动加载 env 文件）
set -a; . ~/.config/edges/observe/manus.env; set +a
python3 pull_session.py --from 2026-12-19T00:00:00+08:00 --to 2026-12-20T00:00:00+08:00
```

- 落到 `~/.local/share/edges/observe/session/<拉取开始时刻>/`：
  - `sessions.jsonl`：窗口内有记录的任务各一行，`agent=manus-studio`、`session_id=<task id>`、`source=manus-api`、`source_file`、`records`、`first` / `last`（本地带偏移 ISO 8601）、`scope=account`，以及标题、状态、类型、Project、agent profile、owner id。
  - `records/manus-<task id>.jsonl`：窗口内事件的原文拷贝，不改写、不裁剪。
  - `pull.json`：`backend=session`、`source=manus`、`scope=account`、`host`、`window`、`pulledAt`、`status`、`count`、`tasks_scanned`、`tasks_in_window`、`scan_stop`；gap 时多一个 `reason`。
- 状态：有记录 `ok`；窗口内 0 条 `gap` + `empty`；没 key 或鉴权失败 `gap` + `no-key` / `unauthorized`；接口不可达 `gap` + `unreachable` / `api_error`。缺口照样写 `pull.json`，由 dream 记进当日「范围」。
- 退出码：0 已写 `pull.json`（ok 或 gap），1 瞬时错误，2 缺 key 或被拒。
- 一次任务只在 `last_activity_at`（或 `updated_at`）不早于窗口起点时才拉消息；全量账号窗口在几百个任务时约数秒。
- 只处理 Manus 源。本机 Codex / Cursor / Claude Code 等 session 照旧由调用方自己按 [pull-session.md](pull-session.md) 读；两条来源可以落在同一个拉取目录，不算跨后端合并。

## 后端二：Langfuse（写入，带外轮询）

Manus 不给用户装 hook 或配置 OTel 的地方，所以用**本机带外轮询**：脚本读账号 API，把已结束的 turn 以 OTLP 写进 Langfuse。Langfuse 里之后的拉取照 [pull-langfuse.md](pull-langfuse.md) 走，不另开拉取路径。

脚本：`references/manus-studio/export_langfuse.py`，包装：`run-langfuse.sh`（先加载 `EDGES_OBSERVE_ENV` 指向的 env 文件，默认 `~/.config/edges/observe/manus.env`，再执行导出）。

### 环境

- Manus：同上面的 `MANUS_API_*`。
- Langfuse：`LANGFUSE_HOST`（优先）或 `LANGFUSE_BASE_URL`，`LANGFUSE_PUBLIC_KEY`，`LANGFUSE_SECRET_KEY`。缺一则退出 2，不写状态。
- 写入端点 `POST $LANGFUSE_HOST/api/public/otel/v1/traces`，Basic auth（公钥:私钥），带 `x-langfuse-ingestion-version: 4`；自建 v4 events_only 实例同样适用。User-Agent 是 `edges-observe/1`（Cloudflare 会拦 urllib 默认标识）。

### turn 与 trace 映射

- turn 从 `user_message` 开始；遇到 `status_update` 的 `agent_status` 为 `stopped` / `error` / `waiting`，或 `user_stop`，即结束。**只导出已结束的 turn**；进行中的 turn 等下次轮询。
- 每个已结束的 turn 一条 trace：根 span 名 `Manus Turn`，`langfuse.observation.type=agent`，input = 用户文本，output = 最后一条助手消息；工具调用为 `tool` 子 span，`explanation`、中间 `assistant_message`、`error_message`、`status_update` 为普通 span，每个 turn 最多 60 个子 span，单字段截断 8 KB。
- `langfuse.session.id` = task id；`langfuse.environment=manus`；tags：`source:manus-studio`、`device:<本机主机名>`、`task:<task id>`、`scope:account`；trace metadata：`manus.task_id`、`manus.scope`、`manus.device`、`manus.turn.start_event`、`manus.turn.end_reason`、`manus.project_id`、`manus.task_type`、`manus.agent_profile`、`manus.owner_id`、`manus.task_credit_usage`。
- trace id 确定性：`sha256("manus:turn:<task id>:<turn 起始事件 id>")[:32]`；span id 同样由事件 id 派生。重发同一 turn 不产生新 id 的 trace。
- dream 的 Langfuse 路径按 `isRootObservation=true` 拉根行时自动包含 `Manus Turn`；若例程按 `name` 补拉，记得把 `Manus Turn` 加进名单。

### 幂等与状态

- 状态文件 `~/.local/share/edges/observe/state/manus-langfuse.json`：每个任务记最后一个已导出 turn 的结束事件 id。
- 下次从该事件 id 起（含）重新拉，没结束的 turn 下次仍是完整的一段，不会因轮询截断成半个 turn。
- 游标只越过导出成功的 turn；导出失败停在失败处，下次重试。
- `--lookback-hours`（默认 48）：只看这段时间内有活动的任务。机器长时间关机后想补更早的 turn，调大它跑一次。
- `--dry-run`：只打印 trace id 与 span 数，不连 Langfuse、不写状态。

### 调度（macOS launchd）

- 安装：`bash references/manus-studio/install.sh`。它把脚本复制到 `~/.local/share/edges/observe/bin/manus-studio/`（skill 更新不破坏已加载的任务），env 文件缺失时建空文件（0600），写 `~/Library/LaunchAgents/com.edges.observe.manus-langfuse.plist` 并 `launchctl bootstrap`，`StartInterval` 默认 300 秒，`RunAtLoad` 开。
- 卸载：`bash install.sh --uninstall`（保留脚本与 env 文件）。`--dry-run` 只打印动作；`--no-load` 只复制脚本。
- 日志：`~/Library/Logs/edges-observe/manus-langfuse.log` 与 `.err.log`。没有新 turn 时 stdout 只有一行计数 JSON。
- 睡眠期间不跑；醒来后第一次运行按状态补上，延迟最多一个周期加睡眠时长。
- Linux：`*/5 * * * * EDGES_OBSERVE_ENV=... ~/.local/share/edges/observe/bin/manus-studio/run-langfuse.sh`。
- 退出码：0 无新增或全部送出，1 瞬时错误（网络、Manus API、Langfuse 5xx），2 缺 key 或被拒（Manus 或 Langfuse）。

## 测试

```bash
cd references/manus-studio && python3 -m unittest discover -s tests
```

CI 由 `packages/cli/test/skills/observe-manus-studio.test.ts` 跑同一套用例，并检查契约措辞。测试不发网络请求、不读真实 key。

## 验收

- [ ] session：窗口内有活动的任务落进 `sessions.jsonl` 与 `records/manus-*.jsonl`，窗口外事件不出现；`pull.json` 的 `scope=account`。
- [ ] session：窗口内 0 条记 `gap` + `empty`；临时去掉 key 记 `gap` + `no-key` 并退出 2。
- [ ] Langfuse：至少一个含工具调用的已结束 turn 进了 Langfuse，能按 session id（task id）与 `source:manus-studio` 找到，根 span 名 `Manus Turn`。
- [ ] 二次运行写入 0 条；进行中的 turn 关闭后只写一次。
- [ ] 过期或被拒 key 退出 2；token、key 不进日志、聊天、仓库。
- [ ] 调度：定时轮询已加载并完成至少一次成功运行：macOS 用 `launchctl print gui/$(id -u)/com.edges.observe.manus-langfuse` 确认已加载且 `last exit code = 0`，且 `~/Library/Logs/edges-observe/manus-langfuse.log` 有运行输出、输出 JSON 不含 `reason`、`.err.log` 为空；Linux 确认 cron 已生效，且运行输出 JSON 不含 `reason`、无报错。

## 已知缺口

- 没有设备字段：不能只拉本机发起的任务（见上面的账号级例外）。
- 没有逐 turn 的 token 用量；只有任务累计积分 `credit_usage`，且只在任务条目上有。
- 延迟约等于轮询周期；睡眠时不轮询。
- 工具参数（`tool_used.params`）通常不随列表返回，工具 span 的 input 来自可读的 `message.action` / `param`。
- `task.list` 没有时间过滤，账号任务很多时要靠扫描上限；记到 `scan_stop=cap` 说明可能漏扫。
- 文档建议生产用 webhooks，需要公网回调入口；本机轮询按官方说明可用于脚本与原型，这一条与本参考的取舍见 ADR 0065。
