---
status: accepted
---

# 受控自进化第一期：这就是 dream，捕获之后出改进候选

2026-11-30 至 2026-12-01，peng cheng 确认自进化任务卡九轮 grill。这场设计取舍到此结束。本 ADR 记录第一期的范围：落地的是已有术语「受控自进化」，并且确认这就是 dream 机制。闭环捕获由 dream 例程承担，出口是可审阅的 harness 改进候选。候选写成对目标文件的拟改正文，开到所属仓库 main 的 PR，不自动合并。本地 session 与 Langfuse 都是一等来源，但是两条独立的沉淀路径：每台主机上的 agent Session 是一条路，整体 Langfuse 是另一条路，不对两路做跨源合并。观察、复盘和创建例程分成三个对外公开 skill，作为附加技能包，不并进作为基础能力的 edges，也不融成一个 skill：edges-observe 接替 edges-langfuse-agent-tracing，负责写入运行痕迹并按时间窗读出，Langfuse 与本地 session 是两个后端；edges-dream 可单独加载跑一次，也可由例程按时刻调用，它调用 observe 取痕迹、做路径内去重、提出改进候选，并走现有笔记和任务出口；创建 dream 例程的公开 skill 叫 edges-create-dream-routine，只创建 dream 例程，不是通用书写例程的入口；创建出的例程调用 edges-dream。一条 dream 例程只负责一台主机，同一仓库可以有多条，分别对应不同主机和时刻。每一条例程由用户在 session 与 langfuse 中显式二选一，不设默认，也不在同一条例程上同时打开两条；需要两条都用时，再创建另一条例程。时刻可指定，框架默认本地 04:00。第六轮据此修订 ADR 0034 Decision #7 与术语表：dream 扩大为按主机调度的复盘机制，组合树整理和提升仍是 dream 以后可以做的事，但不纳入第一期；第一期按例程每天跑，不沿用「主分支没新提交就跳过」。原始运行痕迹只留主机本地、不进 git；当天复盘正文和清单写在例程所在仓库的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/` 下，例如 `.edges/dream/daily-conversation-deposit/2026-12-01T05-00-00+08-00/`：目录名先写例程已有的 name，再写该次运行开始时刻的文件名安全 ISO 8601 时间戳（时间为该例程所负责主机的本地时区并带偏移，把冒号改成连字符）。公开大脑现有 `retrospectives/daily` 第一期要搬进对应例程目录，已有按日文章没有精确开始时刻时，用当时日程 05:00（Asia/Shanghai）补成同样格式，例如 `2026-11-15T05-00-00+08-00`。框架仓里「把日复盘沉淀为 dream 机制」一卡并入本卡，「dream — 自动整理对话记忆并产生知识」一卡视为第一期已覆盖，公开大脑里的同类卡不并入。本卡的动作与完成标准已按上述决定写成定稿。设计尚未实现；实现阶段不改已确认项，除非再次确认。

**Status:** accepted（尚未实现）

**Task:** `.edges/projects/2026-09-13--observation/tasks/backlog/2026-11-30--结合运行监控与日复盘让-Edges-自进化/`

## Decision

1. **第一期落地受控自进化。** 运行反馈用于改善 skill、记忆和工作流，重要变更仍由人判断并采纳。不把「只增加一层维护结构」当成自进化。第一期完成标准不要求递归自我改进，也不要求改进机制本身被下一轮改到。

2. **日复盘继续做闭环捕获，并扩大输入。** 运行痕迹、对话记录和新证据先被收成待判断的输入。自进化是捕获之后的一条出路：对 harness 提出改进候选。不另开一条与日复盘并行的、只跑 harness 改进的扫描，也不用自进化环替换日复盘。反馈必须先回到捕获，不能直接改 skill 或规则。这里的「日复盘」在第一期里体现为 dream 例程：现有公开大脑日复盘是其中一条，还可以为其他主机或时刻再创建。

3. **第一期的出口是 harness 改进候选。** 候选只针对 skill、项目记忆或硬约束（规则）、以及例程定义。框架 CLI 与实现代码若需要改，第一期只记任务，不在本环里直接改代码。笔记和任务仍走日复盘现有路径，不是这一出口。

4. **改进候选沿用日复盘现有的采纳路径，并写在被改对象所属的仓库。** 候选就是对目标文件的拟改正文，写在该文件所属仓库的原路径，开到该仓 main 的 PR，不自动合并，也不在对话里先征求确认。合并才算人采纳。框架 skill 的改动开到 VirusPC/edges；大脑里的记忆或例程开到对应大脑仓。当日复盘的「建议补充内容清单」引用这些路径和 PR。原始运行痕迹仍只留在本机落盘目录，不进 git。

5. **本地 session 与 Langfuse 都是一等的运行痕迹来源。** 若一条 dream 例程选定的那条路径缺失，就在当日「范围」写缺口，不因此失败。没有可核对正文的空记录只说明覆盖，不当成运行痕迹。「本地 session」包括尚未进入 Langfuse 的本机编码会话。

6. **第一期按 dream 例程每天捕获一次；一条 dream 例程只负责一台主机。** 不另开只跑 harness 改进的并行例程，也不把随时补跑写成第一期完成标准。时刻由该例程设置，用户可改。框架默认是本地时区 04:00。现有公开大脑例程仍是每天 05:00（Asia/Shanghai），第一期完成标准不要求改这个已有时刻。同一仓库可以有多条 dream 例程，分别对应不同主机、不同时刻；这不是把两条路径拆成另一套并行环，而是按主机安装调度。

7. **第一期必须先写成框架随包 skill，再由 dream 例程调用。** 核心是改框架，不是改公开大脑。第八轮把对外包装定为三个附加公开 skill，见第 13 条。现有日复盘继续写笔记、任务和当日复盘，并作为其中一条 dream 例程来调用 edges-dream。不把「把整份复盘 skill 搬进框架」当成这张卡的前置（那是另一张待办卡）。要让已有日复盘调用到它，第一期通常还要走一次框架发版。

8. **Session 路径和 Langfuse 路径是两条独立的沉淀路径，不做跨源合并；一条例程只能选一条。** 每台主机上的 agent Session 沉淀是一条路，整体 Langfuse 沉淀是另一条路。用户为每一条 dream 例程在二者之中显式选择一条，不设默认，也不提供 both。需要两条都用时，再创建另一条例程，用不同的路径、主机或时刻来组合，而不是在同一条例程上同时打开两条。框架 skill 里的「去重」只作用于同一条路径内部，以及已经落盘或已在未合并 PR 里的候选。若两条例程分别走了 Session 和 Langfuse，即使描述同一次运行，也当作独立痕迹；同一改进可能被提出两次，由人在 PR 上判断。同一仓库里通常只需要一条走 Langfuse 的例程，因为 Langfuse 是整体路径。

9. **一条 dream 例程只负责一台主机。** 若该例程选择的是 Session 路径，只处理这台主机上能读到的 agent session。Session 本身可以来自不同主机，所以不同主机上可以有不同的 dream 例程，而不是由同一次运行去远程汇集各台机器的 session。其他主机的 Session 路径，由各自主机上的 dream 例程处理。若该例程选择的是 Langfuse 路径，由这台主机去读整体 Langfuse。

10. **这就是 dream 机制。** 本场设计的调度、捕获和出口，就是 Edges 的 dream。ADR 0034 Decision #7 原先把 dream 定义为：以工作空间 `AGENTS.md` / Compose block 为入口，自下而上整理整棵组合树（合并与删除记忆、清理目录、刷新 name / description、经 PR 提升到大脑或团队库），每 24 小时检查一次，项目 harness 主分支有新提交才运行。第六轮按第 11 条改写了该定义与术语表。

11. **扩大 dream 的定义：dream 是按主机调度的复盘机制；组合树整理不纳入第一期；第一期按例程每天跑。** dream 就是本 ADR 定下的调度、捕获与改进候选：dream 例程按主机和时刻调度，调用 edges-dream。ADR 0034 原定义里自下而上整理组合树并经 PR 提升，仍是 dream 以后可以做的事，不纳入第一期完成标准；以后做时，入口仍是工作空间 `AGENTS.md`，「提升」与「整理目录」仍不拆成两套职责。第一期每条 dream 例程按自己设定的时刻每天跑一次，不沿用「项目 harness 主分支没有新提交就跳过」，因为对话和运行痕迹每天都会增加；那条触发规则若还要用，只留给以后的组合树整理阶段。这样改 ADR 0034 是扩大定义，不是推翻它第七轮「dream 是整棵组合树的整理过程，不拆成独立职责」的结论。ADR 0034 Decision #7、Consequences 与术语表已同步改写，并注明由本 ADR 修订。

12. **已有 dream 任务卡：并入 2026-11-17 那张，2026-09-27 那张视为已覆盖，公开大脑那张不并。** 框架仓 Project Memory 项目下的「把日复盘沉淀为 dream 机制」（2026-11-17）和本卡做的是同一件事：把已在跑的日复盘做成框架里通用、可调度、经 PR 入库的 dream。它并入本卡，背景合进本卡，原卡按「合并取消」关闭。同一项目下的「dream — 自动整理对话记忆并产生知识」（2026-09-27）要的是对话记忆到可复用知识的出口；第一期里由日复盘现有的笔记与任务路径承担，dream 例程继续写笔记、任务和当日复盘，所以不另做一套，原卡注明已由第一期覆盖后关闭。公开大脑里的「建立产物间自动流转的 dream 机制」（2026-11-15）是个人大脑里记忆、笔记、Edge、成稿之间的流转，范围不同，留在大脑仓，不并入、不改动；等框架 edges-dream 可调用后，再由大脑里的 dream 例程去接。

13. **观察、复盘和创建例程各有一个对外入口，作为附加技能包，不并进 edges。** edges 和 edges-onboarding 仍是基础能力。新的三个是附加的一套技能包，应该单独公开，不把它们融成一个 skill，也不把创建例程只藏在 edges 已有的例程能力里。对外公开 skill 将是：edges、edges-onboarding、edges-observe、edges-dream，以及 edges-create-dream-routine（见第 16 条）。edges-observe 接替现在的 edges-langfuse-agent-tracing：从「把会话接到 Langfuse」扩成观察层，负责写入运行痕迹并按时间窗读出来；Langfuse 与本地 session 是两个后端，例程二选一选的是哪个后端。下次发版硬切断旧名，不留别名。edges-dream 可单独加载跑一次；例程按时刻调用它，不是唯一用法。它调用 observe 取痕迹，做路径内去重，出改进候选，并走现有笔记和任务出口。创建 dream 例程是另一件事，由 edges-create-dream-routine 负责，不塞进 edges-dream，也不是通用书写例程的入口。公开大脑日复盘不是第四个节点，是已在跑的一条例程，以后改为调用 edges-dream。人合并候选 PR 才算采纳。

14. **复盘正文按例程分目录写下 `.edges/dream/<routine-name>/`，公开大脑现有每日复盘第一期要搬家。** 原始运行痕迹只留主机本地、不进 git；框架另定本地目录约定，不把 `/workspace/daily-scan/` 当框架约定。不同例程写在不同子目录，目录名等于该例程已有的 name 属性。每次运行的结果再按格式化时间戳分成一层，见第 17 条。改进候选、笔记、任务仍写被改对象的原路径，并开到所属仓库。公开大脑现有 `retrospectives/daily` 第一期要搬进对应 dream 例程的目录，接入后不再把正文写回旧路径。现状：Routine 模块已经有 name 属性。例程入口是 `routines/<name>/INDEX.md`（默认为 `<scope>/.edges/routines/<name>/INDEX.md`），frontmatter 里的 `name` 为必填、稳定的小写 kebab-case（1 至 64 个字符），创建后不可更改；`edges routines create` 以名称作为参数。第一期用这个已有的 name 作为 `.edges/dream/` 下的目录名，不必再加一个新的名称字段。

15. **第一期完成标准。** 三个新的公开 skill（edges-observe、edges-dream、edges-create-dream-routine）都进入一个已发布的框架版本。edges-observe 要有接入与按时间窗拉取的约定测试。用 edges-create-dream-routine 在真实仓库里创建一条 dream 例程，必须显式选主机、时刻和路径，路径不预选也没有 both。edges-dream 用自动化测试覆盖缺口记录和路径内去重。发 npm 须另经用户点头，本设计阶段不发版。至少两台主机、两条例程，一条走 Session，一条走 Langfuse，各自真实读到对应来源，Langfuse 路径要能拉到 observe 写入的痕迹，两条都按时刻自动跑满连续三天。至少一份真实候选 PR 满足四项：写在原路径、开到所属仓库 main、没有被自动合并、当日清单引用了它；第二天真实运行不对未合并的同一改进重复开 PR；不要求候选已被合并。公开大脑 05:00（Asia/Shanghai）日复盘经 PR 改为调用已发布版本的 edges-dream，由用户显式选一条路径，时刻仍是 05:00；正文写到 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`，现有历史从 `retrospectives/daily` 一并搬家，并在原处留下说明或重定向；接入后真实产出至少一份当日复盘，引用候选或写明当天没有候选。这条例程可以算作上面两条之一。本卡的动作与完成标准已按本条写成定稿。

16. **创建 dream 例程的公开 skill 叫 edges-create-dream-routine。** 它只创建 dream 例程，不是通用书写 routine 的对外入口。这样命名是为了突出整个自进化循环，与 edges-observe、edges-dream 组成附加技能包；edges、edges-onboarding 仍是基础能力。创建时必须让用户显式选择主机、时刻和路径，路径不预选也没有 both；生成的例程调用 edges-dream。

17. **每次运行的复盘结果用文件名安全的 ISO 8601 时间戳分目录。** 路径是 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`，例如 `.edges/dream/daily-conversation-deposit/2026-12-01T05-00-00+08-00/`。时间为该次运行的开始时刻，用该例程所负责主机的本地时区，并在目录名里写出偏移；把 ISO 8601 里的冒号改成连字符，以便做目录名。当日正文和清单放在该目录里，可以保留 INDEX.md 这种现有写法。`<routine-name>` 等于该例程已有的 name 属性，不必另加字段。公开大脑现有 `retrospectives/daily` 下的历史文章一并搬进该日复盘例程对应的目录；已有按日文章没有精确开始时刻时，用当时日程 05:00（Asia/Shanghai）补成同样格式，例如 `2026-11-15T05-00-00+08-00`，使新旧目录一致。原处留下说明或重定向。第一期就做这次搬家。

## 已定边界

- 不再把本卡排除在 dream 之外。ADR 0034 Decision #7 已按第 11 条改写，调度与捕获以本 ADR 为准。
- 第一期不做组合树整理和提升，不以「主分支有新提交」作为运行条件。
- 不改动公开大脑里的 dream 卡，也不把个人大脑的产物流转范围并进本卡。
- Langfuse 只是可选的运行痕迹来源，不是前置条件；本地 session 同样是一等输入。一条例程仍必须由用户显式选定其中一条路径。
- 不把 Session 与 Langfuse 对得上的运行自动合并成一条。
- 不在同一条 dream 例程上同时打开两条路径，也不为路径选择设置默认值。
- 不自动合并 PR；不在对话里先确认。
- 不另开只跑 harness 改进的并行例程；随需补跑不是第一期完成标准。同一仓库里按主机、时刻增加 dream 例程，不算这种并行环。
- 不把整份日复盘 skill 搬家作为本卡前置。
- 不要求改现有公开大脑例程的 05:00 时刻。
- 不从各台主机远程收集 session，再汇进同一次捕获。
- 不把 observe、dream、创建例程融成一个 skill，也不把这三个附加 skill 并进 edges 的 references，或只靠 edges 已有的例程能力作为创建例程的对外入口。
- 下次发版硬切断 `edges-langfuse-agent-tracing`，不留别名。
- 原始运行痕迹不进 git；不把 `/workspace/daily-scan/` 当框架约定。
- 第一期要把公开大脑现有 `retrospectives/daily` 搬进对应的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`，接入后不再把正文写回旧目录。已有按日文章没有精确开始时刻时，用当时日程 05:00（Asia/Shanghai）补成同样格式。
- 创建 dream 例程的公开 skill 是 edges-create-dream-routine，不是通用书写例程的入口，也不使用 edges-routine、edges-dream-routine 或 edges-create-routine 这些名字。
- 运行结果目录用文件名安全的 ISO 8601 时间戳（`YYYY-MM-DDTHH-mm-ss+HH-mm`），不用只按日历日、不用六段连字符、不用下划线加四位偏移、也不用 Unix 秒数。
- Routine 模块已经有稳定的 name 属性，不必再加名称字段。

## Considered Options

- 第一期就要求递归自我改进，或只要自进化 Harness 的形状、不强调人必须采纳。否决：前者把完成标准抬得太高；后者与「受控自进化」和现有审批约定冲突。
- 另开并行环专门改 skill，或用自进化替换日复盘。否决：会跳过捕获，或丢掉已经能跑的沉淀路径。
- 第一期直接改框架代码，或仍只出笔记和任务。否决：直接改代码不可逆、审阅成本高；只出笔记则与现有日复盘几乎没有差别。
- 先在对话里确认再写 PR，或改进候选与当日笔记、任务完全拆成互不引用的平行 PR。否决：前者与现行「对话里只回链接」冲突，也多一道闸；后者把同一轮捕获拆成两份互不引用的审阅。
- 把框架 skill 的拟改正文写进公开大脑当日复盘的同一份 PR，或先合并建议书再另开实现 PR。否决：框架文件不能写进大脑仓；建议书会让采纳变成两步。
- Langfuse 优先、本地 session 只作退路；或只沿用现有 ReadTranscript 加 Langfuse，不纳入未进 Langfuse 的本机会话。否决：与「不必依赖 Langfuse」冲突，也会漏掉本机编码会话。
- 对得上的同一运行在形成候选时只算一次，或对得上时只保留更完整的一路。否决：Session 沉淀和 Langfuse 沉淀是两条独立路径，不应自动合成一条；丢掉其中一路也不利于对账。
- 另外加一条只跑 harness 改进的例程，或把重大任务结束后随时补跑写进第一期。否决：自进化已是捕获之后的出路，第一期不必再添一套只改 harness 的调度；随时补跑以后再加。按主机、时刻增加的是完整的 dream 例程，不是这种并行环。
- 框架默认也沿用 05:00 Asia/Shanghai，或连带把现有日复盘例程改成 04:00。否决：框架默认应对其他时区的接入方使用本地凌晨 4 点；改现有 05:00 是改公开大脑里的安装，第一期不必一并改掉。
- 先扩展公开大脑里的现有日复盘例程、搬进框架不是前置；或先把整份复盘 skill 搬进框架再做这张卡；或框架 skill 只出候选、捕获仍留在大脑 skill；或用框架 skill 替换整份日复盘。否决：实现重心应在框架；替换整份日复盘会把搬家卡并进第一期。
- 仍由单一日复盘同一轮覆盖所有主机，第一期不允许按主机分开安装例程；或由同一次运行远程汇集各台主机的 session。否决：Session 来自不同主机，一条例程只应负责一台机；多主机、多时刻用仓库里的多条 dream 例程来表达，由创建例程的 skill 在当前仓库里添加。
- 正式名称用「复盘例程」，不占用术语表里的 dream。否决：用户确认这就是 dream 机制，需要回头修订 ADR 0034。
- 每一条 dream 例程可配置 session、langfuse 或 both，新建时框架默认只开 Session。否决：路径由用户自己二选一，不提默认选项，不提供 both。两条路径若都要用，靠再创建一条例程来组合。
- 第一期就把组合树整理和提升一并做进同一条 dream 例程。否决：完成标准会包含目录清理、提升和「有新提交才运行」，和每天回看对话的调度容易打架，本场范围也会再扩大。
- 把 ADR 0034 里的「整理组合树」改成别的名字，dream 只表示本场这种复盘。否决：要正面翻掉 ADR 0034 第七轮「dream 就是整棵组合树的整理过程，不拆成独立职责」的结论；扩大定义就够了。
- 只并入 2026-11-17 那张卡，2026-09-27 那张和公开大脑那张都先不动。否决：框架里会继续留着一张目标几乎已被本卡覆盖的 dream 卡，以后还要再判断一次。
- 把本卡、2026-11-17、2026-09-27 三张全部并成一张框架卡，公开大脑那张仍留在大脑仓。否决：要把 2026-09-27 的完成标准整张并进第一期，范围可能被那张卡的措辞拖宽；视为已覆盖并关闭就够了。
- 把观察、复盘和创建例程融成一个 skill。否决：用户确认还是分开。
- 公开 edges-observe 与 edges-dream，创建 routine 分开做但不另开公开 skill，走已有 edges 的例程能力，dream 例程只是一种模板。否决：edges 只是基础能力；新的这三个是附加的一套技能包，应该单独公开。
- 维持三个对外入口，把 dream 并进 edges 的 references，不单独公开 edges-dream。否决：单独加载跑一次会变绕，也和「edges-dream 可单独加载」不一致。
- 第一期不搬公开大脑现有的 `retrospectives/daily`，接入后正文仍写回原目录。否决：用户确认要搬家；`.edges/dream/` 下还要按例程再分目录，目录名等于例程名。
- 创建例程的公开 skill 叫 edges-routine，作为通用书写例程的入口，dream 例程只是其中一种模板。否决：用户要突出整个自进化循环，使用单独的名字 edges-create-dream-routine，并且这个入口只创建 dream 例程。
- 叫 edges-dream-routine，或叫 edges-create-routine。否决：前者没有「创建」，后者只强调创建、没有点出自进化循环；正式名称是 edges-create-dream-routine。
- 只按日历日写成 `.edges/dream/<routine-name>/<YYYY-MM-DD>/`。否决：不同轮次跑出来的结果需要完整的格式化时间戳，不能只靠日期区分。
- 日期放上层，写成 `.edges/dream/<YYYY-MM-DD>/<routine-name>/`。否决：同一条例程的历史会被拆到许多日期目录里，和「不同 routine 分不同目录」不一致。
- 只把新写的正文落到新目录，历史文章仍留在 `retrospectives/daily`。否决：第一期结束时仍会有两套每日复盘目录，和「要搬家」不一致。
- 用 Unix 秒数作为运行结果目录名。否决：用户要求格式化的、接近 ISO 8601 的时间戳。
- 写成六段连字符、不带 T 也不带时区（例如 `2026-12-01-05-00-00`），或写成日期下划线再接时间和四位偏移（例如 `2026-12-01_05-00-00+0800`）。否决：用户确认采用文件名安全的 ISO 8601：`YYYY-MM-DDTHH-mm-ss+HH-mm`，例如 `2026-12-01T05-00-00+08-00`。

## Consequences

- 术语表里的「dream」改为正式定义：按主机调度的复盘机制，组合树整理是以后可做的事。ADR 0034 Decision #7、Consequences 与相关 Considered Options 已注明由本 ADR 修订。
- 「运行痕迹」按本轮标明：两条路径保持独立；一条例程只选一条。Session 路径由绑定该主机且选择了 Session 的 dream 例程读取。
- 「闭环捕获」按本轮标明：由 dream 例程承担，一条只负责一台主机，同一仓库可以有多条，每天按例程时刻跑。
- 「Harness 改进候选」保持：写在被改文件所属仓库的原路径，开到该仓 main。
- 框架仓「把日复盘沉淀为 dream 机制」一卡已并入本卡并按合并取消关闭；「dream — 自动整理对话记忆并产生知识」一卡注明由第一期覆盖后关闭。本卡「非目标」已去掉「不是 CONTEXT.md 那个 dream」「不并入 2026-11-17 那张卡」的旧说法。
- 框架随包技能将从现在的三个入口，改成 edges、edges-onboarding 两个基础入口，外加 edges-observe、edges-dream 和 edges-create-dream-routine 这一套附加包。ADR 0054 与 `packages/skills` 说明在实现和发版时一并修订；下次发版硬切断 `edges-langfuse-agent-tracing`。
- 当天复盘正文落在例程所在仓库的 `.edges/dream/<routine-name>/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`。公开大脑现有 `retrospectives/daily` 第一期搬家，缺开始时刻的按当时日程 05:00（Asia/Shanghai）补齐。Routine 模块已有稳定的 name 属性，第一期直接用，不必再加字段。
- 「运行痕迹」由 edges-observe 写入并按时间窗读出；「闭环捕获」由 edges-dream 承担，它调用 observe。创建 dream 例程由 edges-create-dream-routine 负责。
- 第一期完成标准见第 15 条，并已写入本卡的动作与完成标准。这场 grill 的设计取舍到此结束。

## 实现备注（2026-12-01）

第一期实现（`feat/controlled-self-evolution-v1`）补定以下实现细节，不重开已拍板的设计：

- **主机本地 observe 目录。** 框架此前没有数据目录约定，定为 `~/.local/share/edges/observe/<backend>/<拉取开始时刻>/`（拉取开始时刻用文件名安全 ISO 8601，与复盘运行目录同一格式）。写在 `edges-observe` 的 SKILL.md 与 `references/pull-langfuse.md`、`references/pull-session.md`；不使用 `/workspace/daily-scan/`。
- **拉取契约。** 调用方给 `from` / `to`（带偏移 ISO 8601，左闭右开）；每次拉取写 `pull.json`（backend、host、window、pulledAt、status、count），后端不可达或窗口内无数据记 `status=gap`，不算失败；缺口由 `edges-dream` 写进当日「范围」。Langfuse 路径走 `GET /api/public/v2/observations`（v4 events-only 实例没有 `/api/public/traces`）。
- **硬切断落实。** CLI 随包清单 `OFFICIAL_BUNDLED_SKILLS` 换成五个（`edges`、`edges-create-dream-routine`、`edges-dream`、`edges-observe`、`edges-onboarding`）；`edges-langfuse-agent-tracing` 进入 `RETIRED_BUNDLED_SKILLS` 并登记 0.7.0 已发布内容哈希：未改过的已安装副本在再次 init 时删除，改过的只警告（沿用 ADR 0060 规则），不留别名。
- **测试落点。** `packages/cli/test/skills/`：`observe-contract.test.ts`（连通与按时间窗拉取契约）、`dream-contract.test.ts`（缺口记录、路径内去重、运行目录与候选出口）、`create-dream-routine.test.ts`（临时仓库显式 host / 时刻 / 路径创建例程，无路径默认、拒绝 both）。
