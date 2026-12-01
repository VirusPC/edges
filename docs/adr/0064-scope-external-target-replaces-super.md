---
status: accepted
---

# scope 保留值 @external-target 取代 --super

2026-12-01。用户在 grill 中确认：指定 Harness目标的接口只保留 `--scope` 一个旋钮，用保留值 `@external-target` 表示「目标在仓库之外」，不再把 `--super` 当作第二个旋钮。本 ADR 是已确认的接口层设计，只定接口与术语；CLI 与 skill 已按本 ADR 落地（见 Consequences）。

**Status:** accepted（已实现）

**Amends:** [ADR 0045](0045-compose-checkout-writable.md)（写入策略：仍可不锁只读，但当前 scope 下不经由 compose 写入）、[ADR 0046](0046-content-face-org-list.md)（材料根原先由 scope 路径 + `--super` 布尔切换；新接口改由 `--scope` 的值区分 `<目录>/.edges` 与仓根材料面）

**Related:** [ADR 0035](0035-harness-readme-as-layer-material-index.md)、[ADR 0062](0062-hard-constraint-parent-and-module-bullets.md)、[ADR 0063](0063-edges-skill-official-structure.md)（随包 `edges` skill 已按本 ADR 把「关键参数」改为 `--scope` 最前、`--super` 标废弃；四节结构与 description 定稿仍按 0063）

## Decision

1. **接口只保留 `--scope` 来指定 Harness目标。** 不再把 `--super` 当作第二个旋钮。这是接口层设计：scope 就是要 harness 的对象，调用方用一个参数选定它。

2. **`--scope` 的取值只有两种形态。** 要么是仓库内目录路径（目标是该目录，材料在 `<目录>/.edges`）；要么是保留值 `@external-target`（目标在仓库之外，整个仓库就是围绕该目标的 harness，具体目标由 README 说明）。

3. **不设默认，每次必须显式写。** 即使已经在这类仓库里，也必须显式写 `--scope @external-target`，不靠仓内标记省略。理由：强迫模型思考，避免 Agent 出错。

4. **从别处操作这类 harness 用两段式 scope。** 写 `--scope <路径>/@external-target`（或等价的两段组合），`<路径>` 指向该 harness 仓库。

5. **新接口为正统，`--super` 暂时同义并标明废弃。** 官方初始化是 `edges init --scope @external-target`；`--super` 与 `init --super` 暂时作同义，并在帮助里标明废弃。

6. **当前 scope 下，被 compose 进来的仓只查不写。** 查询可自然检索它们（当作参考），写入只进当前对象自己的 harness。要往被 compose 的仓里写，必须先把 scope 显式改到那个对象，再走普通写入。现阶段不做「站在组合方 scope 上经由 compose 写入」；也不把被 compose 的仓锁成只读。

7. **特例：自身即 harness 仓库、又组合了其他 harness 仓库的 Workspace。** 像 Edges Workspace 这样，它本身是一个 harness 仓库，同时又 compose 了三个其他 harness 仓库。按第 6 条，写入 Workspace 自己没有问题：在仓内用 `--scope @external-target`，或从别处用 `--scope <Workspace路径>/@external-target`，写入的是 Workspace 自己的材料。那三个被 compose 的仓在这个 scope 下只查不写；要往其中某一个写，再把 scope 改到那个对象。

## Considered Options

- **仓内有标记则默认就是 `@external-target`，不写也可以：** 否决。选定的是每次显式写，理由是强迫模型思考，避免 Agent 出错。
- **只在 init 声明、之后永远默认，且不能再对这种仓用目录型 scope：** 否决。理由同上，不接受默认。注意本 ADR 并不附带「这种仓不能再对某个子目录使用目录型 `--scope`」——那是这一选项的副作用，不是已定结论。
- **从别处只写 `--scope <该仓路径>`，由仓内标记认出：** 否决。保留值必须显式出现在 scope 取值里，否则调用方意图不明确。
- **只能在该仓内用 `@external-target`，从别处要先进入该仓或改用 compose 名：** 否决。从别处操作必须能直接写 `--scope <路径>/@external-target`（或等价的两段组合）。
- **`--super` 这次一起硬切，不再接受：** 否决。现有脚本和 skill 会立刻失败。
- **`--super` 长期保留，文档只主推 `@external-target`：** 否决。与「调用方不再另加 `--super`」冲突；只主推而不废弃，等于仍是两个旋钮。
- **关于 compose 写入，修订而非推翻 ADR 0045：** ADR 0045 去掉的是「被组合仓只读」的锁，本 ADR 不把它加回来，被组合仓对象本身仍可写。本 ADR 进一步规定的是：在当前 scope 下经由 compose 只查不写，要写必须先把 scope 改到那个对象。现阶段不做「站在组合方 scope 上经由 compose 写入」。

## Consequences

- 本 ADR 只定接口与术语；CLI 与 skill 已按它落地。解析集中在 `packages/cli/src/services/scope.ts`（`parseScopeTarget` / `resolveHarnessTarget`，保留值在任何 `path.resolve` 之前解析），`packages/cli/src/program.ts` 的 preAction 把新接口与 `--super` 别名归一成既有的 `{ scopeDir, super }`，复用 `materialHarnessRoot` 与 `SuperAgentsNode`；「当前 scope 下被组合 checkout 只查不写」由 `packages/cli/src/services/compose/write-guard.ts` 在 CLI 写入口与 `openNodeSession` 的 `assertWrite` 两处执行。独立仓引导句在 `packages/cli/src/services/memory/agents.ts` 换成新官方句，旧官方句在再次 init 时精确替换、不重复。随包 `edges` skill 升到 0.6.3、`edges-onboarding` 升到 0.7.6；skill 不提 `--super`，CLI 保留废弃别名。
- 从本 ADR 起，文档与术语以 `--scope` / `@external-target` 为正统；`--super` 仅作为暂时同义、标明废弃。
- 「虚拟超节点 / SuperAgentsNode」仍是运行时节点概念与实现类名，不废这个词。接口上启用这类「目标在仓库之外、整仓即 harness」的方式，改为 `--scope @external-target` 或 `--scope <路径>/@external-target`；`--super` 是暂时别名，不再是第二旋钮。
- [ADR 0063](0063-edges-skill-official-structure.md) 的四节结构与 description 定稿不变；其「关键参数」按本 ADR 调整：`--scope` 最前最细，`--super` 降为废弃别名。
- 查询范围：scope 为 `@external-target` 时，走该 harness 仓库根上的材料面（对应旧的 `--super` 材料根）；`--all`、`--project` 的既有选择维度仍在，不要把它们与 Harness目标混成一个旋钮。
- 组合写入：被组合仓不重新锁成只读（ADR 0045 仍然成立）；「只查不写」是当前 scope 下的现行约定，把 scope 改到那个对象即可普通写入。
