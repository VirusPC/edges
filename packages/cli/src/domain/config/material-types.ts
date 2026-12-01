/** Official scope material types and their constraint sub-item text (ADR 0062). */
export const MATERIAL_TYPES = [
  {
    id: "memory",
    directory: "memory",
    constraint: "项目知识、用户反馈、引用链接等记忆类型的内容",
  },
  {
    id: "skills",
    directory: "skills",
    constraint: "侧重可复用流程性内容",
  },
  {
    id: "notes",
    directory: "notes",
    constraint: "用户主动记录的长文、笔记类型的内容",
  },
  {
    id: "tasks",
    directory: "tasks",
    constraint: "待办、进度、任务型内容",
  },
  {
    id: "routines",
    directory: "routines",
    constraint: "定时任务、周期任务、例行任务相关内容",
  },
  {
    id: "projects",
    directory: "projects",
    constraint: "围绕某一个主题，对其他harness内容做聚合管理。沉淀和更新edges时，优先看下有没有已有的相关project",
  },
] as const;

export type MaterialTypeId = (typeof MATERIAL_TYPES)[number]["id"];
