import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../../src/program.js";
import "../register-skills-install-mock.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, "../../../skills/edges-create-dream-routine");

async function readSkill(): Promise<string> {
  return readFile(path.join(skillDir, "SKILL.md"), "utf8");
}

async function scope(t: test.TestContext): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "edges-dream-routine-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("the skill only creates dream routines and requires explicit host, time and path", async () => {
  assert.equal(existsSync(path.join(skillDir, "SKILL.md")), true);
  const skill = await readSkill();
  assert.match(skill, /只创建 dream 例程/);
  assert.match(skill, /不是通用 routine 书写器/);
  assert.match(skill, /缺任何一项就先问，不要替用户选/);
  assert.match(skill, /\*\*host\*\*/);
  assert.match(skill, /\*\*时间\*\*/);
  assert.match(skill, /\*\*路径\*\*/);
  assert.match(skill, /一条 dream 例程只覆盖一台主机/);
  assert.match(skill, /不跨主机收集/);
  assert.match(skill, /读整体 Langfuse/);
});

test("the skill has no path default, rejects both, and keeps the suggested 04:00 explicit", async () => {
  const skill = await readSkill();
  assert.match(skill, /没有路径默认值，不预选/);
  assert.match(skill, /用户要 both 时拒绝/);
  assert.match(skill, /再创建另一条例程/);
  assert.match(skill, /不在同一条例程上同时打开两条/);
  assert.match(skill, /默认是主机本地 04:00/);
  assert.match(skill, /创建时仍须显式写出/);
  assert.match(skill, /kebab-case/);
  assert.match(skill, /创建后不可更改/);
  assert.match(skill, /不另加新的名称字段/);
  const template = skill.match(/```markdown\n([\s\S]*?)```/)?.[1] ?? "";
  assert.match(template, /- path: <session 或 langfuse>/);
  assert.doesNotMatch(template, /both/);
  assert.doesNotMatch(skill, /path: both/);
});

test("creates a dream routine with explicit host, time and path in a scratch repository", async (t) => {
  const root = await scope(t);
  const name = "daily-dream-macbookpro-session";
  const body = [
    "# 每日 dream 复盘（macbookpro-w / session）",
    "",
    "- platform: cursor",
    "- host: macbookpro-w",
    "- schedule: 每天 04:00",
    "- timezone: Asia/Shanghai",
    "- path: session",
    "- skill: edges-dream（随 @viruspc/edges 发布的公开 skill，痕迹拉取经 edges-observe）",
    "",
    "## 读取约定",
    "",
    "每次运行前读取来源仓库默认分支最新的本记录，加载已发布版本的 edges-dream 与 edges-observe。",
    "读不到记录或 skill 时停止本次并报告，不沿用旧副本。运行正文写到",
    "`.edges/dream/daily-dream-macbookpro-session/<YYYY-MM-DDTHH-mm-ss+HH-mm>/`（本次运行开始时刻，主机本地时区带偏移，",
    "冒号改成连字符）。",
  ].join("\n");
  const created = await run(
    [
      "--scope",
      root,
      "routines",
      "create",
      name,
      "--description",
      "macbookpro-w 每天 04:00 走 session 路径的 dream 复盘",
      "--body",
      body,
    ],
    { env: {} },
  );
  assert.equal(created.exitCode, 0, created.stdout + created.stderr);
  const file = path.join(root, ".edges/routines", name, "INDEX.md");
  assert.equal(existsSync(file), true);
  const text = await readFile(file, "utf8");
  assert.match(text, new RegExp(`^name: ${name}$`, "m"));
  assert.match(text, /^- host: macbookpro-w$/m);
  assert.match(text, /^- schedule: 每天 04:00$/m);
  assert.match(text, /^- timezone: Asia\/Shanghai$/m);
  const pathValue = text.match(/^- path: (.+)$/m)?.[1];
  assert.ok(pathValue === "session" || pathValue === "langfuse", pathValue);
  assert.match(text, /edges-dream/);
  assert.match(text, /\.edges\/dream\/daily-dream-macbookpro-session\//);
});

test("the same routine name cannot be created twice", async (t) => {
  const root = await scope(t);
  const name = "daily-dream-macbookpro-langfuse";
  const argv = [
    "--scope",
    root,
    "routines",
    "create",
    name,
    "--description",
    "macbookpro-w 每天 04:00 走 langfuse 路径的 dream 复盘",
    "--body",
    "- host: macbookpro-w\n- schedule: 每天 04:00\n- timezone: Asia/Shanghai\n- path: langfuse\n",
  ];
  const first = await run(argv, { env: {} });
  assert.equal(first.exitCode, 0, first.stdout + first.stderr);
  const second = await run(argv, { env: {} });
  assert.notEqual(second.exitCode, 0, second.stdout + second.stderr);
});

test("both is refused before creation: the skill rejects it and no both routine is produced", async (t) => {
  const root = await scope(t);
  const skill = await readSkill();
  assert.match(skill, /用户要 both 时拒绝/);
  assert.match(skill, /需要两条路径就再创建另一条例程/);
  const template = skill.match(/```markdown\n([\s\S]*?)```/)?.[1] ?? "";
  const pathLine = template.match(/^- path: (.+)$/m)?.[1];
  assert.equal(pathLine, "<session 或 langfuse>");
  assert.equal(pathLine?.includes("both"), false);
  assert.equal(existsSync(path.join(root, ".edges/routines")), false);
});
