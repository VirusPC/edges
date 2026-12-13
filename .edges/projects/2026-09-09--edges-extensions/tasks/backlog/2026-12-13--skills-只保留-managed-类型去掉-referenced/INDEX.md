---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-13T10:47:24.893Z'
  edges-title: skills 只保留 managed 类型，去掉 referenced
  edges-tasks-status: backlog
  edges-task-priority: high
name: skills_只保留_managed_类型去掉_referenced
description: >-
  现在 skills 模块同时有 managed 和 referenced 两类，referenced 只索引本层
  .agents/skills/，而这些技能本来就会被 Agent 从正常 skill 路径加载，再经由 edges skill 找到项目里的 managed
  技能，referenced 指回去就形成回环，且维护困难。目标是让 skills 只保留 managed、去掉 referenced 类型，子目录也统一用
  managed，并支持在 managed 技能上定义是否允许 Agent 自行修改。
---
**背景：**
2026-12-13 傍晚，用户提出：「记录个task，skills 应该不需要referenced类型，只需要 managed。正常逻辑：agent 加载正常skill路径里的skill => 读到 edges skill => 读到整个项目里的managed skills。如果加了referenced，就又指回去形成回环了。」并问：「之前为什么有reference类型来着？」记录员查清历史后给出草稿。用户随后确认优先级为 high，并补充三点判断：「我觉得存在维护很强的维护困难。而且子目录我认为用 managed 就够了」「当然 managed 可以定义，是否允许 agent 自己修改」「high 优先级」。
- 历史：referenced 的前身是个人大脑仓 2026-09-07 提交 cb3e6e21 新增的记忆类型 agent_skills，按「谁有权改写」与自动沉淀的 skills 分开：.memory/ 归工具，.agents/skills/ 归人和生态，工具只索引不改写。当时的核心理由是 .agents/skills/ 只有仓库根那一层会被各家 harness 扫到，嵌套层要靠 AGENTS.md 逐层索引才能被发现。2026-10-03 提交 b9f55552 确认改名为 managed / referenced，2026-10-06 随递归布局（#161）落地。
- 现状：本仓 .edges/skills/referenced/README.md 列了 21 条，全部指向仓根 .agents/skills/，而仓根 .agents/skills/ 本来就是 Agent 正常加载的路径；另外 3 处 referenced 索引为空。个人大脑仓根 skills/referenced/ 列了 5 条，全是已装进仓根 .agents/skills/ 的 edges 系列技能；其余 5 处为空。两个仓都只有仓根一层 .agents/skills/。
- 现状：referenced 还出现在 edges-materials.json、init 默认 skill 类型、--skill-types、类型与权限代码、旧布局迁移器、约 16 个测试文件、CONTEXT.md、ADR 0031/0058/0059、edges skill 正文、memory 协议模板与 LAYOUT、硬约束种子和各层 .edges/README.md。
- 用户判断：skills 不需要 referenced 类型，只需要 managed；referenced 指回正常 skill 路径，形成回环。referenced 存在很强的维护困难；子目录场景用 managed 就够了。
- 用户想法：managed 可以定义是否允许 Agent 自己修改，把原来「谁有权改写」的区分收口到 managed 自身的配置，而不再单独维护一个外部索引类型。
- 预期收益：技能发现路径更短，少一层只读索引和一类初始化默认产物，降低 referenced 的维护负担和 managed / referenced 两层分类的理解成本。
- 非目标：开卡时不决定目录是否扁平化、managed 可修改性的具体表达方式和迁移兼容范围。
- 关联：项目记忆「skills 按『谁有权改写』分成两类」、2026-10-03 递归布局设计文档、已完成的「安装 edges 后自动装好 skills」、进行中的「把个人大脑从 VirusPC/edges 系统仓拆出去」、「edges 下支持自定义材料类别」（PR #130）、「将 edges 拆为主框架和 personal harness 扩展」（PR #131）。

**目标：**
skills 模块只保留 managed 类型，去掉 referenced 类型，消除指回 .agents/skills/ 的回环和 referenced 的维护负担，子目录也统一用 managed；同时支持在 managed 技能上定义是否允许 Agent 自行修改。

完成标准待 grill-with-docs 补。

**待讨论点：**
- 目录形状：去掉 referenced 后，是否同步扁平化成 skills/<name>/，还是保留 skills/managed/？
- managed 可修改性的表达：managed「是否允许 Agent 自己修改」怎么表达，例如 frontmatter 字段、默认值，以及约束检查？
- 清理与兼容范围：已有 10 处 referenced 索引（本仓 4 处、个人大脑仓 6 处），以及 CLI、测试、文档、旧布局迁移器，要清理和兼容到什么程度？
