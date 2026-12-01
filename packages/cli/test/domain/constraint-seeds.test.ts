import assert from "node:assert/strict";
import test from "node:test";
import {
  CONSTRAINT_SEED_COMPOSE,
  CONSTRAINT_SEED_PREAMBLE,
  PREVIOUS_OFFICIAL_CONSTRAINT_LINES,
} from "../../src/domain/config/constraint-seeds.js";
import { MATERIAL_TYPES } from "../../src/domain/config/material-types.js";
import { getInitializedConstraintTypes } from "../../src/domain/operations/constraint-seeds.js";
import { AgentsNode } from "../../src/domain/models/agents/agents-node.js";
import { CONSTRAINTS_END, CONSTRAINTS_START } from "../../src/domain/config/sections.js";

const section = (inner: string, heading = "## 本层硬约束") =>
  `${CONSTRAINTS_START}\n${heading}\n${inner}${CONSTRAINTS_END}`;
const nodeWith = (inner: string, heading?: string) =>
  new AgentsNode("/scope/AGENTS.md").parse(section(inner, heading));

const OFFICIAL = new Map<string, string>(MATERIAL_TYPES.map((type) => [type.id, type.constraint]));
const subItem = (id: string, text?: string) => `  - ${id}：${text ?? OFFICIAL.get(id)}`;
const previousOfficial = (prefix: string): string => {
  const line = PREVIOUS_OFFICIAL_CONSTRAINT_LINES.find((text) => text.startsWith(prefix));
  assert.ok(line, prefix);
  return line;
};

test("registers the six constraint types in official order from indexed paths", () => {
  assert.deepEqual(
    getInitializedConstraintTypes([
      "/scope/.edges/skills/referenced/README.md",
      "/scope/.edges/memory/custom/README.md",
      "/scope/.edges/tasks/README.md",
      "/scope/.edges/memory/users/README.md",
      "/scope/.edges/routines/README.md",
      "/scope/.edges/projects/README.md",
      "/scope/.edges/evaluation/README.md",
      "/scope/.edges/notes/README.md",
    ], "/scope/.edges"),
    ["memory", "skills", "notes", "tasks", "routines", "projects"],
  );
  assert.deepEqual(
    getInitializedConstraintTypes(["/scope/.edges/memory", "/scope/.edges/memoryish/README.md"], "/scope/.edges"),
    [],
  );
});

test("generates the ADR 0062 nested list for initialized types only, without seed comments", () => {
  const node = nodeWith("\n- 用户约束\n");
  assert.equal(node.refreshConstraintSeeds(["notes", "memory"]), true);
  assert.equal(
    node.body,
    section(
      `\n- ${CONSTRAINT_SEED_PREAMBLE}\n${subItem("memory")}\n${subItem("notes")}\n- 用户约束\n`,
    ),
  );
  assert.ok(!node.body.includes("edges-seed"));
});

test("sub-items follow memory, skills, notes, tasks, routines, projects order", () => {
  const node = nodeWith("\n");
  node.refreshConstraintSeeds(["projects", "routines", "tasks", "notes", "skills", "memory"]);
  const positions = MATERIAL_TYPES.map((type) => node.body.indexOf(subItem(type.id)));
  assert.ok(positions.every((at) => at >= 0), node.body);
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test("compose sub-item appears only with compose=true and comes last", () => {
  const plain = nodeWith("\n");
  plain.refreshConstraintSeeds(["memory", "projects"]);
  assert.ok(!plain.body.includes("compose："), plain.body);
  const composed = nodeWith("\n");
  composed.refreshConstraintSeeds(["memory", "projects"], true);
  assert.ok(composed.body.includes(subItem("compose", CONSTRAINT_SEED_COMPOSE)), composed.body);
  assert.ok(
    composed.body.indexOf(subItem("compose", CONSTRAINT_SEED_COMPOSE)) >
      composed.body.indexOf(subItem("projects")),
    composed.body,
  );
  assert.equal(composed.refreshConstraintSeeds(["memory", "projects"], true), false);
});

test("keeps a user-rewritten parent and sub-item text at the right module position", () => {
  const node = nodeWith(
    `\n- 用户改写过的总约束\n${subItem("memory", "用户改过的记忆内容")}\n${subItem("skills")}\n`,
  );
  assert.equal(node.refreshConstraintSeeds(["memory", "skills", "notes"]), true);
  assert.ok(node.body.includes("- 用户改写过的总约束\n"), node.body);
  assert.ok(node.body.includes(subItem("memory", "用户改过的记忆内容")), node.body);
  const order = [
    node.body.indexOf("用户改过的记忆内容"),
    node.body.indexOf(subItem("skills")),
    node.body.indexOf(subItem("notes")),
  ];
  assert.ok(order.every((at) => at >= 0), node.body);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(node.refreshConstraintSeeds(["memory", "skills", "notes"]), false);
});

test("drops official sub-items of uninitialized types but keeps user-rewritten ones", () => {
  const node = nodeWith(
    `\n- ${CONSTRAINT_SEED_PREAMBLE}\n${subItem("memory")}\n${subItem("tasks", "用户改过的任务说明")}\n`,
  );
  node.refreshConstraintSeeds(["memory"]);
  assert.ok(node.body.includes(subItem("memory")), node.body);
  assert.ok(!node.body.includes(OFFICIAL.get("tasks") ?? ""), node.body);
  assert.ok(node.body.includes(subItem("tasks", "用户改过的任务说明")), node.body);
});

test("inserts the nested list after the constraints heading, or at document start without a heading", () => {
  const withHeading = nodeWith("\nAuthored text.\n");
  withHeading.refreshConstraintSeeds([]);
  assert.ok(
    withHeading.body.indexOf(`- ${CONSTRAINT_SEED_PREAMBLE}`) >
      withHeading.body.indexOf("## 本层硬约束"),
  );
  const noHeading = nodeWith("Existing text.\n", "");
  noHeading.refreshConstraintSeeds([]);
  assert.ok(
    noHeading.body.indexOf(`- ${CONSTRAINT_SEED_PREAMBLE}`) <
      noHeading.body.indexOf("Existing text."),
  );
});

test("migrates the retired edges-seed format, keeping user lines and edited text", () => {
  const old = [
    "<!-- edges-seed:preamble -->",
    previousOfficial("材料放在本层"),
    "",
    "- 用户自己的规则",
    "<!-- edges-seed:memory -->",
    previousOfficial("只改文案时不查"),
    "<!-- edges-seed:notes -->",
    "用户改写过的笔记说明。",
    "",
  ].join("\n");
  const node = nodeWith(old);
  assert.equal(node.refreshConstraintSeeds(["memory", "notes"]), true);
  assert.ok(!node.body.includes("edges-seed"), node.body);
  assert.ok(!node.body.includes("材料放在本层"), node.body);
  assert.ok(!node.body.includes("只改文案时不查"), node.body);
  assert.ok(node.body.includes(`- ${CONSTRAINT_SEED_PREAMBLE}\n`), node.body);
  assert.ok(node.body.includes(subItem("memory")), node.body);
  assert.ok(node.body.includes(subItem("notes", "用户改写过的笔记说明。")), node.body);
  assert.ok(node.body.includes("- 用户自己的规则"), node.body);
  assert.equal(node.refreshConstraintSeeds(["memory", "notes"]), false);
});

test("removes old official lines including list prefixes and is idempotent", () => {
  const old = "- 本目录有项目记忆。提问或动手前用 `$edges-memory-ask`；该沉淀用 `$edges-memory-remember`。本轮查过不重复。\n- 本层硬约束直接写在这个区块里，不要链到记忆正文文件。\n本层硬约束直接写在这个区块里，不要通过记忆正文链接代替本区块的硬约束。\nKeep me.\n";
  const node = nodeWith(old);
  assert.equal(node.refreshConstraintSeeds([]), true);
  assert.ok(!node.body.includes("$edges-memory-ask"));
  assert.ok(!node.body.includes("不要链到记忆正文文件"));
  assert.ok(!node.body.includes("通过记忆正文链接代替"));
  assert.ok(node.body.includes("Keep me."));
  assert.ok(node.body.includes(`- ${CONSTRAINT_SEED_PREAMBLE}`), node.body);
  assert.equal(node.refreshConstraintSeeds([]), false);
});

test("does not modify documents without a constraints section", () => {
  const node = new AgentsNode("/scope/AGENTS.md").parse("# Scope\n\nNo section.\n");
  assert.equal(node.refreshConstraintSeeds(["memory"]), false);
  assert.equal(node.body, "# Scope\n\nNo section.\n");
});

test("seed declarations match the ADR 0062 official text verbatim", async () => {
  const { readFile } = await import("node:fs/promises");
  const adr = await readFile(
    new URL("../../../../docs/adr/0062-hard-constraint-parent-and-module-bullets.md", import.meta.url),
    "utf8",
  );
  const lines = adr.split("\n");
  assert.ok(lines.includes(CONSTRAINT_SEED_PREAMBLE));
  for (const type of MATERIAL_TYPES)
    assert.ok(lines.includes(`- ${type.id}：${type.constraint}`), type.id);
  assert.ok(lines.includes(`- compose：${CONSTRAINT_SEED_COMPOSE}`));
});

test("super scopes resolve initialized types against the scope root", () => {
  assert.deepEqual(
    getInitializedConstraintTypes(["/scope/tasks/README.md", "/scope/memory/feedbacks/README.md", "/elsewhere/notes/README.md"], "/scope"),
    ["memory", "tasks"],
  );
});

test("the nested list survives a parse/serialize round trip without flattening", () => {
  const node = nodeWith("\n- 用户约束\n");
  node.refreshConstraintSeeds(["memory", "skills"]);
  const body = node.body;
  assert.ok(body.includes("\n  - memory："), body);
  assert.equal(node.constraints.length, 2);
  const reloaded = new AgentsNode("/scope/AGENTS.md").parse(body);
  assert.equal(reloaded.body, body);
  assert.equal(reloaded.constraints.length, 2);
  node.addChild("local", { id: "/scope/.edges/notes/README.md", name: "Notes" });
  assert.ok(node.body.includes("\n  - memory："), node.body);
  assert.ok(node.body.includes(subItem("skills")), node.body);
});
