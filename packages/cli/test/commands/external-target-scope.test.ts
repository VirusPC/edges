import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { run } from "../../src/program.js";
import { INDEPENDENT_HARNESS_CONSTRAINT } from "../../src/services/memory/agents.js";
import "../register-skills-install-mock.js";

const LEGACY_SENTENCE = "这是独立 edges harness 仓库，调用 edges cli 时优先考虑加 --super 参数";

function temp(t: test.TestContext, prefix: string): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function gitRepo(t: test.TestContext): string {
  const root = temp(t, "edges-external-target-");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  return root;
}

function count(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

async function ok(argv: string[], env: NodeJS.ProcessEnv = {}) {
  const result = await run(argv, { env });
  assert.equal(result.exitCode, 0, result.stdout + result.stderr);
  return JSON.parse(result.stdout);
}

test("init --scope @external-target initializes the repository root, and a plain --scope afterwards stays on <repo>/.edges", async (t) => {
  const repo = gitRepo(t);
  const previous = process.cwd();
  process.chdir(repo);
  t.after(() => process.chdir(previous));

  await ok(["init", "--scope", "@external-target"]);
  assert.equal(existsSync(path.join(repo, "notes/README.md")), true);
  assert.equal(existsSync(path.join(repo, "tasks/README.md")), true);
  assert.equal(existsSync(path.join(repo, ".edges/notes/README.md")), false);
  const agents = readFileSync(path.join(repo, "AGENTS.md"), "utf8");
  assert.equal(count(agents, INDEPENDENT_HARNESS_CONSTRAINT), 1);
  assert.match(agents, /须显式使用 --scope @external-target/);
  assert.doesNotMatch(agents, /优先考虑加 --super/);
  assert.equal(existsSync(path.join(repo, "@external-target")), false);

  // No default face: a plain directory scope keeps materials in <repo>/.edges even
  // though the repository root already carries an external-target harness.
  const created = await ok(["--scope", repo, "notes", "create", "--title", "Plain face", "--body", "body"]);
  assert.match(created.path, /^\.edges\/notes\//);
  assert.equal(existsSync(path.join(repo, created.path)), true);
  assert.equal(existsSync(path.join(repo, ".edges/notes/README.md")), true);
  const listed = await ok(["--scope", repo, "notes", "list"]);
  assert.deepEqual(listed.items.map((note: { title: string }) => note.title), ["Plain face"]);
});

test("--scope <dir> --super, --scope <dir>/@external-target, and a directory EDGES_SCOPE plus --super are the same face", async (t) => {
  const root = temp(t, "edges-scope-alias-cli-");
  const faces = ["alias", "reserved", "redundant", "env"];
  for (const name of faces) mkdirSync(path.join(root, name));

  const alias = await ok(["--scope", path.join(root, "alias"), "--super", "notes", "create", "--title", "Alias", "--body", "b"]);
  const reserved = await ok(["--scope", `${path.join(root, "reserved")}/@external-target`, "notes", "create", "--title", "Reserved", "--body", "b"]);
  const redundant = await ok(["--scope", `${path.join(root, "redundant")}/@external-target`, "--super", "notes", "create", "--title", "Redundant", "--body", "b"]);
  const env = await ok(["--super", "notes", "create", "--title", "Env", "--body", "b"], { EDGES_SCOPE: path.join(root, "env") });

  for (const [name, made] of [["alias", alias], ["reserved", reserved], ["redundant", redundant], ["env", env]] as const) {
    assert.match(made.path, /^notes\/\d{4}-\d{2}-\d{2}--/, name);
    assert.equal(existsSync(path.join(root, name, made.path)), true, name);
    assert.equal(existsSync(path.join(root, name, ".edges")), false, name);
  }
});

test("bare --super without any scope value is the alias of --scope @external-target", async (t) => {
  const repo = gitRepo(t);
  const previous = process.cwd();
  process.chdir(repo);
  t.after(() => process.chdir(previous));

  const made = await ok(["--super", "notes", "create", "--title", "Bare alias", "--body", "b"]);
  assert.match(made.path, /^notes\//);
  assert.equal(existsSync(path.join(repo, made.path)), true);
});

test("init rewrites the legacy official sentence once and never touches a user-edited one", async (t) => {
  const repo = gitRepo(t);
  const scope = `${repo}/@external-target`;
  await ok(["--scope", scope, "init", "notes"]);
  const file = path.join(repo, "AGENTS.md");
  const fresh = readFileSync(file, "utf8");
  assert.equal(count(fresh, INDEPENDENT_HARNESS_CONSTRAINT), 1);

  // An AGENTS.md written by an older CLI carries the legacy official sentence.
  writeFileSync(file, fresh.replace(INDEPENDENT_HARNESS_CONSTRAINT, LEGACY_SENTENCE));
  await ok(["--scope", scope, "init", "notes"]);
  const rewritten = readFileSync(file, "utf8");
  assert.equal(count(rewritten, INDEPENDENT_HARNESS_CONSTRAINT), 1);
  assert.equal(count(rewritten, LEGACY_SENTENCE), 0);
  await ok(["--scope", scope, "init", "notes"]);
  assert.equal(readFileSync(file, "utf8"), rewritten);

  // A sentence the user reworded is not the official one: it stays, and the
  // official line is ensured next to it.
  const edited = `${LEGACY_SENTENCE}（我自己改的）`;
  writeFileSync(file, rewritten.replace(`- ${INDEPENDENT_HARNESS_CONSTRAINT}`, `- ${edited}`));
  await ok(["--scope", scope, "init", "notes"]);
  const kept = readFileSync(file, "utf8");
  assert.equal(count(kept, edited), 1);
  assert.equal(count(kept, INDEPENDENT_HARNESS_CONSTRAINT), 1);
});

test("a plain init still writes no independent-harness sentence", async (t) => {
  const root = temp(t, "edges-plain-init-");
  await ok(["--scope", root, "init", "notes"]);
  const agents = readFileSync(path.join(root, "AGENTS.md"), "utf8");
  assert.doesNotMatch(agents, /这是独立 edges harness 仓库/);
});

test("root help shows the new scope forms and marks --super deprecated", async () => {
  const help = await run(["--help"], { env: {} });
  assert.equal(help.exitCode, 0, help.stdout + help.stderr);
  assert.match(help.stdout, /--scope @external-target tasks list/);
  assert.match(help.stdout, /--scope \.\/projects\/demo\/@external-target tasks list/);
  assert.match(help.stdout, /Harness target: a directory/);
  assert.match(help.stdout, /@external-target \(this\s+repository is the material root\)/);
  assert.match(help.stdout, /--super is a deprecated temporary alias/);
  assert.match(help.stdout, /Deprecated alias of --scope @external-target/);
});
