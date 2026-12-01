/** ADR 0062's official parent constraint for the constraints section. */
export const CONSTRAINT_SEED_PREAMBLE =
  "Edges可以为仓库里的任意目录，添加harness 能力，积累可复用经验和约束项目演进。用户提问时、agent 动手前，先根据 `edges` skill 查询相关材料和约束，再进行回复和行动。同时，注意随时沉淀新的内容。edges harness 主要有以下几类内容组成：";

/** ADR 0062's official compose sub-item. Compose is not a material type. */
export const CONSTRAINT_SEED_COMPOSE =
  "挂载进来的其他仓库，也是重要参考资料，可能包含所有类型的 harness 内容";

/** Official lines from earlier revisions, removed or rewritten on refresh. */
export const PREVIOUS_OFFICIAL_CONSTRAINT_LINES = [
  "本目录有项目记忆。提问或动手前用 `$edges-memory-ask`；该沉淀用 `$edges-memory-remember`。本轮查过不重复。",
  "本层硬约束直接写在这个区块里，不要链到记忆正文文件。",
  "本层硬约束直接写在这个区块里，不要通过记忆正文链接代替本区块的硬约束。",
  "材料放在本层 `.edges/` 下各类型的目录里，以 `.edges/README` 的登记为准，只认已经初始化的类型。读写都走 `edges` skill，按类型用 `edges <模块>`，不要手改受管理的目录和索引。提问或动手之前，按当前任务的相关性，从该类型的根目录到相关子目录逐层查；本轮已经查过、输入也没变，就不再重复查。沉淀遵守该类型既有的创建与审批规则；识别出候选不等于获准落盘。",
  "只改文案时不查。用户要求记住、纠正你、给出约定，或结论已经验证时才沉淀。个人偏好和密钥只进 `user`；不检索就会做错事的规则，直接写进硬约束区块。",
  "话题可能已经有笔记时先查；同一主题的就更新原笔记，不新开。识别出候选可以提议一次，用户同意了才写。",
  "动手前先查本层的 managed 技能，有就照着做；`referenced` 只当索引，不改它的正文。同一串步骤做到第二遍时可以提议沉淀，用户同意了才写；沉淀的是流程，结论放进记忆。",
  "提到待办、进度、下一步，或者要新开任务时先查；同一个意图已经有卡就沿用。可以写成文字提议开卡，背景和目标要有对话依据。",
  "提到定时、周期或例行工作，或者要新建、改动例程时先查；同一职责已经有了就更新。识别出候选可以提议一次，用户同意了才写。",
  "给任务、笔记选主题前先查；有合适的就归进去，没有就不硬归。识别出该新建或该调整归类的候选，可以提议一次，用户同意了才写。",
] as const;
