---
metadata:
  edges-type: task
  edges-updated-at: '2026-12-12T10:49:02.261Z'
  edges-title: 新增与 notes、memory 平级的 artifacts 目录，用于导入 PDF 等非指定类型材料
  edges-tasks-status: backlog
  edges-task-priority: medium
name: 新增与_notesmemory_平级的_artifacts_目录用于导入_pdf_等非指定类型材料
description: >-
  现在 PDF 这类不属于 notes、memory 等指定类型的材料，在 edges 里没有固定的存放位置。目标是在与 notes、memory
  平级的位置增加一个真实存在的 artifacts 目录，让这类材料能导入并有固定落点。
---
**背景：**
2026-12-12 傍晚，用户提出「可能需要真实存在一个 aritfacts 目录，用于导入 pdf 等各种非指定 type 的东西」，紧接着补充「与 notes、memory 等平级」。原话里的「aritfacts」按现有术语理解为 artifacts。
- 现状：edges 官方材料类型固定为 memory、skills、notes、tasks、routines、projects 六类（ADR 0054）；ADR 0054 写明 Compose 与 Artifacts 不是这六类中的材料。
- 现状：scope 默认材料根是 <scope>/.edges，@external-target 材料面是 <scope>；Project 按 P/<module> 聚合材料（ADR 0052）。框架仓 .edges/ 下现在没有 artifacts 目录。
- 现状：现有 Artifact 指短生命周期托管的静态包，由 edges artifacts 发布到预览服务（ADR 0013、ADR 0026）；ADR 0052 写明「Artifacts 是远端发布服务，不对应此次目录模块」。
- 现状：附件与所属内容共置在同一目录单元，模型只管理 Markdown 节点，不建资源对象或附件索引（ADR 0024）。
- 现状：个人大脑仓 projects/memory/ 下直接放着 7 个 PDF，说明这类材料已实际存在，但没有专门的类型目录。
- 预期收益：不属于指定类型的材料有统一落点，不再散落在各 Project 或其它目录里。
- 非目标：本卡不改变现有 Artifacts 预览服务的行为；开卡时不决定目录布局、导入命令和命名细节。
- 关联：兄弟卡「.edges 下支持自定义材料类别（如 plan、决策点）」、「增强 CLI 可扩展性：模块配置化」、「.edges 模块插件化」、「memory 需要 assets 资源目录」、「Artifacts 支持多种预览类型（不止 HTML）」。

**目标：**
edges 里有一个真实存在的 artifacts 目录，与 notes、memory 等材料目录平级；PDF 等各种不属于指定类型的材料可以导入到这里，有固定的存放位置。

完成标准待 grill-with-docs 补。

**待讨论点：**
- 命名冲突：目录名 artifacts 与现有 edges artifacts 预览服务（短生命周期托管）重名，是沿用还是换名（如 assets）？
- 目录范围：是否同时支持 .edges/artifacts/、@external-target 材料面 <scope>/artifacts/ 和 Project 下的 P/artifacts/，是否登记进材料索引？
- 与「自定义材料类别」卡的分工：本卡是内置兜底目录，还是自定义类别机制的一个实例，或合并讨论；以及与 ADR 0054 固定六类的关系。
- 二进制/索引存储边界：导入原文件还是附带 Markdown 索引/元数据，PDF 等二进制或大文件进 Git 还是仓外存储，与「附件与所属内容共置」约定如何分工。
