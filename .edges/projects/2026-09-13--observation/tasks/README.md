# Observation

知识库/Agent Observation 观测/观察系统（与 Evaluation 分开）。

<!-- edges-entries-local:start -->
## 本层内容

- [knowledge\_base\_observation\_system](<backlog/2026-09-13--%E7%9F%A5%E8%AF%86%E5%BA%93Observation%E7%B3%BB%E7%BB%9F/INDEX.md>) — 为整个知识库建立 Observation 系统：能看到检索、更新与代理使用过程
- [langfuse\_public\_https](<done/2026-09-20--Langfuse-%E5%85%AC%E7%BD%91-HTTPS-%E6%9A%B4%E9%9C%B2%E5%8F%8D%E4%BB%A3%E8%AF%81%E4%B9%A6/INDEX.md>) — 自建 Langfuse 已通过 Cloudflare Tunnel 提供公网 HTTPS。仓库不写实例域名；仅 Tailscale 的旧决策已由 ADR 0033 取代。
- [langfuse\_offsite\_backup](<backlog/2026-09-20--Langfuse-%E5%AE%9A%E6%9C%9F%E5%A4%87%E4%BB%BD%E5%88%B0%E5%8F%A6%E4%B8%80%E5%8F%B0NAS%E4%BA%91%E7%9B%98%E7%AD%89/INDEX.md>) — v1 先用 docker named volumes \+ 偶尔打包，缺异地定期备份；需要把备份落到另一台（NAS/云盘等）以防单机丢失。
- [self\_hosted\_langfuse](<done/2026-09-20--%E8%87%AA%E9%83%A8%E7%BD%B2-Langfuse/INDEX.md>) — 自建 Langfuse 已在 minigtr 上线（v4.38.0，公网 HTTPS 经 Cloudflare Tunnel）；健康检查 OK，且 grok-bot 经 OTLP 收到首条 trace。
- [结合运行监控与日复盘让\_edges\_自进化](<backlog/2026-11-30--%E7%BB%93%E5%90%88%E8%BF%90%E8%A1%8C%E7%9B%91%E6%8E%A7%E4%B8%8E%E6%97%A5%E5%A4%8D%E7%9B%98%E8%AE%A9-Edges-%E8%87%AA%E8%BF%9B%E5%8C%96/INDEX.md>) — 把 Agent 运行痕迹和日复盘收成一条闭环，让 Edges 能根据实际跑出来的情况改进自己。痕迹可以来自 Langfuse，也可以只来自本地 session。
- [完善\_edges\_dream\_一次性复盘与改进闭环](<backlog/2026-12-19--%E5%AE%8C%E5%96%84-Edges-Dream-%E4%B8%80%E6%AC%A1%E6%80%A7%E5%A4%8D%E7%9B%98%E4%B8%8E%E6%94%B9%E8%BF%9B%E9%97%AD%E7%8E%AF/INDEX.md>) — 解决实际复盘中入口受阻、痕迹覆盖不透明与改进交付不清的问题，形成可信的端到端复盘闭环。
<!-- edges-entries-local:end -->
