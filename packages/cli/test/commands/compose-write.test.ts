import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { run } from "../../src/program.js";

function agents(local = "", descendants = ""): string {
  return `# Scope

<!-- edges-local:start -->
## 本层系统维护信息

${local}
<!-- edges-local:end -->

<!-- edges-descendants:start -->
## 下层系统维护信息

${descendants}
<!-- edges-descendants:end -->
`;
}

function put(root: string, rel: string, text: string): void {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function git(args: string[], cwd: string): string {
  return execFileSync("git", ["-c", "commit.gpgsign=false", "-c", "user.email=edges@example.com", "-c", "user.name=Edges Test", ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

function repo(t: test.TestContext, name: string): string {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), name)));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function hostWithBrain(root: string, brainRel = ".edges/compose/brain"): { brain: string } {
  const brain = path.join(root, brainRel);
  put(root, "AGENTS.md", agents("- [材料](.edges/README.md) — index"));
  put(root, ".edges/README.md", `# 材料

<!-- edges-entries-local:start -->
## 本层内容

- [组合](compose/README.md) — composed
<!-- edges-entries-local:end -->
`);
  put(root, ".edges/compose/README.md", `# 组合

<!-- edges-compose:start -->
## 组合

- [brain](<${path.posix.join(path.relative(path.join(root, ".edges/compose"), brain).split(path.sep).join("/"), "README.md")}>) — 个人大脑 remote: https://github.com/example/brain.git
<!-- edges-compose:end -->
`);
  put(root, "notes/AGENTS.md", agents(""));
  return { brain };
}

test("notes create and update write inside an initialized composed checkout", async (t) => {
  const root = repo(t, "compose-write-");
  const { brain } = hostWithBrain(root);
  put(brain, "AGENTS.md", agents("", "- [notes](notes/AGENTS.md) — notes"));
  put(brain, "notes/AGENTS.md", agents(""));
  put(brain, "README.md", "# Brain\n");
  git(["init"], root);
  git(["add", "."], root);
  git(["commit", "-m", "host"], root);
  git(["init"], brain);
  git(["add", "."], brain);
  git(["commit", "-m", "brain"], brain);
  const hostNotes = readFileSync(path.join(root, "notes/AGENTS.md"), "utf8");
  const head = git(["rev-parse", "HEAD"], brain);

  const created = await run(
    ["--scope", brain, "--super", "notes", "create", "--title", "Inside", "--body", "From the composed repo"],
    { env: {} },
  );
  assert.equal(created.exitCode, 0, created.stdout + created.stderr);
  const made = JSON.parse(created.stdout) as { path: string; title: string };
  assert.equal(made.title, "Inside");
  assert.match(made.path, /^notes\/\d{4}-\d{2}-\d{2}--inside\/INDEX\.md$/);
  assert.equal(existsSync(path.join(brain, made.path)), true);
  assert.match(readFileSync(path.join(brain, "notes/README.md"), "utf8"), /inside\/INDEX\.md/);
  assert.doesNotMatch(readFileSync(path.join(brain, "notes/AGENTS.md"), "utf8"), /INDEX\.md/);
  assert.equal(readFileSync(path.join(root, "notes/AGENTS.md"), "utf8"), hostNotes);
  assert.equal(git(["rev-parse", "HEAD"], brain), head);
  assert.match(git(["status", "--porcelain"], brain), /inside/);

  const updated = await run(
    ["--scope", brain, "--super", "notes", "update", made.path, "--body", "Rewritten in the checkout"],
    { env: {} },
  );
  assert.equal(updated.exitCode, 0, updated.stdout + updated.stderr);
  assert.match(readFileSync(path.join(brain, made.path), "utf8"), /Rewritten in the checkout/);
  assert.equal(git(["rev-parse", "HEAD"], brain), head);
});

test("a missing composed README does not block a host note", async (t) => {
  const root = repo(t, "compose-missing-");
  hostWithBrain(root);
  put(root, "AGENTS.md", agents("", "- [notes](notes/AGENTS.md) — notes"));
  put(root, "notes/AGENTS.md", agents(""));
  const created = await run(
    ["--scope", root, "--super", "notes", "create", "--title", "Host", "--body", "still works"],
    { env: {} },
  );
  assert.equal(created.exitCode, 0, created.stdout + created.stderr);
  assert.doesNotMatch(created.stderr, /edges compose update --name brain/);
  const listed = await run(["--scope", root, "compose", "list"], { env: {} });
  assert.match(listed.stderr, /edges compose update --name brain/);
  const made = JSON.parse(created.stdout) as { path: string };
  assert.equal(existsSync(path.join(root, made.path)), true);
  assert.match(readFileSync(path.join(root, "notes/README.md"), "utf8"), /INDEX\.md/);
  assert.doesNotMatch(readFileSync(path.join(root, "notes/AGENTS.md"), "utf8"), /INDEX\.md/);
});

test("composed checkouts are read-only from the host scope until --scope moves to that object", async (t) => {
  const root = repo(t, "compose-readonly-");
  const { brain } = hostWithBrain(root);
  put(brain, "AGENTS.md", agents("", "- [notes](notes/AGENTS.md) — notes"));
  put(brain, "notes/AGENTS.md", agents(""));
  put(brain, "README.md", "# Brain\n");
  git(["init"], root);
  git(["add", "."], root);
  git(["commit", "-m", "host"], root);
  git(["init"], brain);
  git(["add", "."], brain);
  git(["commit", "-m", "brain"], brain);

  // The composed note is created through the new interface: --scope already names the object.
  const brainNote = await run(
    ["--scope", `${brain}/@external-target`, "notes", "create", "--title", "Brain note", "--body", "inside"],
    { env: {} },
  );
  assert.equal(brainNote.exitCode, 0, brainNote.stdout + brainNote.stderr);
  const brainRel = (JSON.parse(brainNote.stdout) as { path: string }).path;

  // Writes through the host scope into the composed checkout fail and say to move --scope.
  const refused = /composed into scope .*read-only[\s\S]*Point --scope/;
  const remember = await run(
    ["--scope", root, "memory", "remember", "--target-dir", brain, "--type", "project", "--slug", "x", "--title", "X", "--description", "d", "--content", "c"],
    { env: {} },
  );
  assert.equal(remember.exitCode, 2, remember.stdout + remember.stderr);
  assert.match(remember.stdout + remember.stderr, refused);
  const init = await run(["--scope", root, "init", "--target-dir", brain, "notes"], { env: {} });
  assert.equal(init.exitCode, 2, init.stdout + init.stderr);
  assert.match(init.stdout + init.stderr, refused);
  const update = await run(
    ["--scope", root, "notes", "update", `.edges/compose/brain/${brainRel}`, "--body", "through the host"],
    { env: {} },
  );
  assert.equal(update.exitCode, 1, update.stdout + update.stderr);
  assert.match(update.stdout + update.stderr, refused);
  assert.doesNotMatch(readFileSync(path.join(brain, brainRel), "utf8"), /through the host/);
  const remove = await run(
    ["--scope", root, "notes", "delete", `.edges/compose/brain/${brainRel}`],
    { env: {} },
  );
  assert.equal(remove.exitCode, 1, remove.stdout + remove.stderr);
  assert.equal(existsSync(path.join(brain, brainRel)), true);

  // Host writes and reads still work: its own materials, the composed entry list, and a composed note read.
  const hostNote = await run(
    ["--scope", root, "notes", "create", "--title", "Host note", "--body", "host face"],
    { env: {} },
  );
  assert.equal(hostNote.exitCode, 0, hostNote.stdout + hostNote.stderr);
  assert.match((JSON.parse(hostNote.stdout) as { path: string }).path, /^\.edges\/notes\//);
  const composed = await run(["--scope", root, "compose", "list"], { env: {} });
  assert.equal(composed.exitCode, 0, composed.stdout + composed.stderr);
  assert.equal((JSON.parse(composed.stdout) as { entries: { name: string }[] }).entries[0]?.name, "brain");
  const read = await run(
    ["--scope", root, "notes", "get", `.edges/compose/brain/${brainRel}`],
    { env: {} },
  );
  assert.equal(read.exitCode, 0, read.stdout + read.stderr);
  assert.equal((JSON.parse(read.stdout) as { title: string }).title, "Brain note");
});

test("an external-target workspace writes its own root materials while composed checkouts stay read-only", async (t) => {
  const root = repo(t, "compose-workspace-");
  git(["init"], root);
  const scope = `${root}/@external-target`;
  const init = await run(["--scope", scope, "init", "notes"], { env: {} });
  assert.equal(init.exitCode, 0, init.stdout + init.stderr);
  const added = await run(
    ["--scope", scope, "compose", "add", "--name", "brain", "--description", "Mounted brain"],
    { env: {} },
  );
  assert.equal(added.exitCode, 0, added.stdout + added.stderr);
  const brain = path.join(root, "brain");
  assert.equal(path.resolve((JSON.parse(added.stdout) as { directory: string }).directory), brain);
  mkdirSync(brain, { recursive: true });
  git(["init"], brain);

  // The workspace writes its own root-face materials.
  const note = await run(
    ["--scope", scope, "notes", "create", "--title", "Workspace note", "--body", "root face"],
    { env: {} },
  );
  assert.equal(note.exitCode, 0, note.stdout + note.stderr);
  assert.match((JSON.parse(note.stdout) as { path: string }).path, /^notes\//);

  // Reads still reach the composed entry.
  const listed = await run(["--scope", scope, "compose", "list"], { env: {} });
  assert.equal(listed.exitCode, 0, listed.stdout + listed.stderr);
  assert.equal((JSON.parse(listed.stdout) as { entries: { name: string }[] }).entries[0]?.name, "brain");

  // Writes into the composed checkout are refused until --scope moves to that object.
  const refused = /composed into scope .*read-only[\s\S]*Point --scope/;
  const remember = await run(
    ["--scope", scope, "memory", "remember", "--target-dir", brain, "--type", "project", "--slug", "x", "--title", "X", "--description", "d", "--content", "c"],
    { env: {} },
  );
  assert.equal(remember.exitCode, 2, remember.stdout + remember.stderr);
  assert.match(remember.stdout + remember.stderr, refused);

  const moved = await run(
    ["--scope", brain, "notes", "create", "--title", "Brain note", "--body", "own scope"],
    { env: {} },
  );
  assert.equal(moved.exitCode, 0, moved.stdout + moved.stderr);
  assert.match((JSON.parse(moved.stdout) as { path: string }).path, /^\.edges\/notes\//);
});
