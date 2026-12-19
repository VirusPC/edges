---
status: accepted
---
# Manus Studio 接入观察层：账号级 session 与带外轮询写 Langfuse

2026-12-19，用户要求 `edges-observe` 支持 Manus Studio（Manus 桌面客户端，本任务就跑在它上面），session 与 Langfuse 两条后端都要。实机核对后确定：客户端是 Electron 界面，本机只有界面缓存（IndexedDB 等），会话在 Manus 服务端；Manus API v2 的 `task.list` 与 `task.listMessages` 能读到任务、消息与 `verbose=true` 下的工具、思考、计划、状态事件；API 没有设备字段。用户在当场确认三项：用永久 API key；范围取整个账号；无密钥脚本随公开仓分发。

**Status:** accepted（已实现）

**Amends:** [ADR 0061](0061-controlled-self-evolution-v1-capture-and-outlet.md)（Decision 9 的「Session 路径只处理这台主机上能读到的 agent session」加入 Manus 例外）

## Decision

1. **Manus Studio 是 `edges-observe` 的一个表面，两条后端都支持。** 新参考 `references/manus-studio.md` 与代码目录 `references/manus-studio/`；主入口表面表加一行，`pull-session.md` 加一节，不再另开独立 skill。不接替也不改名任何现有表面。
2. **session 后端按账号拉取，这是「只读本机」的唯一例外。** 客户端没有本机会话文件，API 也没有设备字段，分不出任务是本机、云沙盒还是其他主机发起的。所以 Manus 源由绑定某台主机的例程拉取整个账号在窗口内的事件，`sessions.jsonl` 与 `pull.json` 写 `scope: account`，`agent=manus-studio`，原始事件落同一个 session 拉取目录的 `records/manus-<task id>.jsonl`。同账号不在两台主机上各跑一份，避免窗口重叠时重复落盘。Manus 源与本地编码会话同属 session 后端，可以同目录；仍不与 Langfuse 路径跨源合并。
3. **Langfuse 后端走本机带外轮询。** Manus 不提供用户可装的 hook、插件或 OTel 配置，所以像 Codex Cloud 一样由本机脚本读账号 API，把已结束的 turn 以 OTLP 写进 Langfuse。每个 turn 一条 trace，根 span 名 `Manus Turn`，session id = task id，tags 带 `source:manus-studio`、`device:<本机主机名>`、`task:<id>`、`scope:account`。trace id 确定性生成（`sha256("manus:turn:<task id>:<起始事件 id>")[:32]`），状态文件记每个任务最后已导出 turn 的结束事件 id，游标只越过导出成功的 turn；进行中的 turn 不导出，等它结束。
4. **不读客户端缓存，不用 webhook 做本机入口。** 缓存是界面实现细节，无公开格式；webhook 需要公网回调，面向生产集成。官方文档说明脚本与原型可用轮询，个人主机的轮询周期以 5 分钟为默认。
5. **脚本随公开 skill 分发，不含任何密钥或真实域名。** 只用 Python 标准库；Manus key 与 Langfuse 三元组只从本机 env 文件读（`~/.config/edges/observe/manus.env`，0600）。聊天内临时 key 只能冒烟，不进调度。`langfuse_sink` 不随 npm 包分发，所以 OTLP 发送在 skill 里保留一份等价的最小实现，属性名与 `langfuse_sink` 一致。
6. **调度交给宿主，不在框架里选。** 参考给出 macOS launchd 安装脚本（默认 300 秒、`RunAtLoad`）与 Linux cron 写法；框架不创建任何例程，也不替用户选调度器。Manus 侧例程按 [ADR 0061](0061-controlled-self-evolution-v1-capture-and-outlet.md) 的规则显式选路径。
7. **时间字段按实测兼容。** 任务时间字段是 Unix 秒、事件 `timestamp` 是 Unix 毫秒，且可能以数字字符串返回；脚本按数量级归一化，窗口始终按事件时间过滤。

## Considered Options

- **读客户端 IndexedDB / 本地缓存。** 否决：未公开格式、随客户端版本变动、只能看到已打开过的会话片段，且要处理加密与锁文件。
- **只做 Langfuse、不做 session。** 否决：用户明确两条都要；session 路径不经 Langfuse，便于本机直接复盘。
- **把 Manus 任务也当「本机 session」而不标例外。** 否决：会掩盖账号级覆盖与跨主机重复落盘的风险，违反 ADR 0061 Decision 9 的字面约定。
- **webhook 接收 turn 结束事件。** 否决：需要公网入口与签名校验，超出个人主机范围；轮询延迟可接受。
- **按 Project 过滤任务。** 否决（用户当场确认）：账号级覆盖更完整；跨 Project 的任务同样是运行痕迹，复盘时按 metadata 分辨。
- **轮询脚本不放仓库（沿用 Codex Cloud 做法）。** 否决：Codex Cloud 依赖未公开接口；Manus 是公开文档的 API v2，脚本无密钥，可以随 skill 分发并被测试覆盖。
- **在 `langfuse_sink` 里加 Manus 适配器，skill 只调它。** 否决：`langfuse_sink` 不在 npm 包里，外部安装者拿不到；重复一份最小 OTLP 发送器换取 skill 自足。
- **用 Manus ScheduleTask 触发导出。** 否决：每次触发会拉起一个完整 Manus 任务并消耗积分；导出是纯脚本工作，launchd 零成本且不依赖 Manus 云。

## Consequences

- `edges-observe` 升到 0.2.0（新增表面与契约措辞），同一提交打 `skill/edges-observe@0.2.0`。新代码与测试在 `references/manus-studio/`；CI 经 `observe-manus-studio.test.ts` 跑 Python 单元测试。
- dream 的 Langfuse 路径按 `isRootObservation=true` 拉取时自动包含 `Manus Turn`；例程若按 `name` 补拉，需把 `Manus Turn` 加进名单。
- 已知缺口写进参考：无设备字段、无逐 turn token 用量（只有任务累计积分）、延迟约等于轮询周期、睡眠时不轮询、`tool_used.params` 通常不可见、`task.list` 无时间过滤需扫描上限。
- 已安装的副本要再跑一次 `edges skills init`（或使用方的安装方式）才会带上新参考；版本靠 `skills-lock.json` 的哈希与 `skill/edges-observe@0.2.0` 对齐。
