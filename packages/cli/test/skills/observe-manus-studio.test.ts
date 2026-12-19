import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scriptsDir = path.resolve(here, "../../../skills/edges-observe/references/manus-studio");
const referencePath = path.resolve(scriptsDir, "..", "manus-studio.md");

async function reference(): Promise<string> {
  return readFile(referencePath, "utf8");
}

test("the Manus Studio reference ships the poller, the puller, and the launchd installer", async () => {
  for (const file of [
    "manus_common.py",
    "manus_api.py",
    "turns.py",
    "otlp.py",
    "pull_session.py",
    "export_langfuse.py",
    "run-langfuse.sh",
    "run-session.sh",
    "install.sh",
  ]) {
    const full = path.join(scriptsDir, file);
    assert.equal(existsSync(full), true, file);
    if (file.endsWith(".sh") || file.endsWith(".py")) {
      assert.notEqual(statSync(full).mode & 0o111, 0, `${file} is executable`);
    }
  }
});

test("the Manus Studio contract names the account-level exception, both backends, and the key rules", async () => {
  const text = await reference();
  assert.match(text, /scope: account/);
  assert.match(text, /唯一例外/);
  assert.match(text, /只导出已结束的 turn/);
  assert.match(text, /Manus Turn/);
  assert.match(text, /sha256\("manus:turn:/);
  assert.match(text, /~\/\.local\/share\/edges\/observe\/session\//);
  assert.match(text, /~\/\.local\/share\/edges\/observe\/state\/manus-langfuse\.json/);
  assert.match(text, /status/);
  assert.match(text, /gap/);
  assert.match(text, /x-sandbox-token/);
  assert.match(text, /launchctl bootstrap/);
  assert.match(text, /退出码：0 已写 `pull\.json`（ok 或 gap），1 瞬时错误，2 缺 key 或被拒/);
});

test("the Manus Studio contract keeps secrets out of the repository", async () => {
  const text = await reference();
  assert.match(text, /key 只从环境读，不进仓库、笔记、日志、命令输出/);
  assert.equal(/https:\/\/(?!api\.manus\.ai)/.test(text), false, "no real Langfuse or account host in the reference");
});

test("Manus Studio scripts pass their Python unit tests", () => {
  const probe = spawnSync("python3", ["--version"], { encoding: "utf8" });
  if (probe.error || probe.status !== 0) {
    return; // python3 missing: the scripts themselves say so; nothing to run here
  }
  const run = spawnSync("python3", ["-m", "unittest", "discover", "-s", "tests"], {
    cwd: scriptsDir,
    encoding: "utf8",
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.match(run.stderr, /Ran \d+ tests/);
});
