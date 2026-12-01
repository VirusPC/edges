import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  EXTERNAL_TARGET,
  ExternalTargetScopeError,
  parseScopeTarget,
  resolveHarnessTarget,
  resolveScope,
} from "../../src/services/scope.js";

function temp(t: test.TestContext, prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function gitRepo(t: test.TestContext): string {
  const root = temp(t, "edges-scope-target-");
  execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
  return root;
}

test("@external-target resolves to the git root of cwd, never to a literal directory", (t) => {
  const root = gitRepo(t);
  const nested = path.join(root, "packages", "demo");
  mkdirSync(nested, { recursive: true });
  const parsed = parseScopeTarget(EXTERNAL_TARGET, nested);
  assert.equal(parsed.external, true);
  assert.equal(parsed.scopeDir, root);
  assert.notEqual(parsed.scopeDir, path.resolve(nested, EXTERNAL_TARGET));
});

test("@external-target without a git root fails with a pointer to <path>/@external-target", (t) => {
  const plain = temp(t, "edges-scope-nogit-");
  assert.throws(
    () => parseScopeTarget(EXTERNAL_TARGET, plain),
    (error: unknown) => {
      assert.ok(error instanceof ExternalTargetScopeError);
      assert.match(error.message, /no git root found/);
      assert.match(error.message, /--scope <path>\/@external-target/);
      return true;
    },
  );
});

test("<path>/@external-target accepts relative and absolute directories", (t) => {
  const root = temp(t, "edges-scope-path-");
  const harness = path.join(root, "brain");
  mkdirSync(harness);
  const relative = parseScopeTarget(`brain/${EXTERNAL_TARGET}`, root);
  assert.deepEqual(relative, { scopeDir: harness, external: true });
  const absolute = parseScopeTarget(`${harness}/${EXTERNAL_TARGET}`, path.join(root, "elsewhere"));
  assert.deepEqual(absolute, { scopeDir: harness, external: true });
});

test("<path>/@external-target requires an existing directory", (t) => {
  const root = temp(t, "edges-scope-missing-");
  assert.throws(
    () => parseScopeTarget(`missing/${EXTERNAL_TARGET}`, root),
    (error: unknown) => {
      assert.ok(error instanceof ExternalTargetScopeError);
      assert.match(error.message, /must be an existing directory/);
      return true;
    },
  );
});

test("a plain directory value stays a plain directory scope", (t) => {
  const root = temp(t, "edges-scope-plain-");
  assert.deepEqual(parseScopeTarget("repo", root), {
    scopeDir: path.join(root, "repo"),
    external: false,
  });
  assert.deepEqual(parseScopeTarget(`${root}/repo`, "/"), {
    scopeDir: path.join(root, "repo"),
    external: false,
  });
});

test("resolveScope parses reserved values from EDGES_SCOPE and EDGES_REPO before path.resolve", (t) => {
  const root = gitRepo(t);
  const harness = path.join(root, "brain");
  mkdirSync(harness);
  assert.equal(resolveScope({ EDGES_SCOPE: EXTERNAL_TARGET }, root), root);
  assert.equal(resolveScope({ EDGES_SCOPE: `brain/${EXTERNAL_TARGET}` }, root), harness);
  assert.equal(resolveScope({ EDGES_REPO: EXTERNAL_TARGET }, root), root);
  assert.equal(resolveScope({ EDGES_REPO: `brain/${EXTERNAL_TARGET}` }, root), harness);
  assert.equal(resolveScope({ EDGES_SCOPE: "brain" }, root), harness);
});

test("--super alone is the deprecated alias of --scope @external-target", (t) => {
  const root = gitRepo(t);
  assert.deepEqual(resolveHarnessTarget({ super: true, env: {}, cwd: root }), {
    scopeDir: root,
    external: true,
  });
});

test("--scope <dir> --super is the deprecated alias of --scope <dir>/@external-target", (t) => {
  const root = temp(t, "edges-scope-alias-");
  const harness = path.join(root, "brain");
  mkdirSync(harness);
  assert.deepEqual(resolveHarnessTarget({ scope: harness, super: true, env: {}, cwd: root }), {
    scopeDir: harness,
    external: true,
  });
  assert.deepEqual(resolveHarnessTarget({ scope: "brain", super: true, env: {}, cwd: root }), {
    scopeDir: harness,
    external: true,
  });
});

test("--super on top of a directory EDGES_SCOPE opens the external-target face of that directory", (t) => {
  const root = temp(t, "edges-scope-env-");
  const harness = path.join(root, "brain");
  mkdirSync(harness);
  assert.deepEqual(resolveHarnessTarget({ super: true, env: { EDGES_SCOPE: harness }, cwd: root }), {
    scopeDir: harness,
    external: true,
  });
});

test("--super together with a reserved value is redundant, not an error", (t) => {
  const root = gitRepo(t);
  assert.deepEqual(resolveHarnessTarget({ scope: EXTERNAL_TARGET, super: true, env: {}, cwd: root }), {
    scopeDir: root,
    external: true,
  });
  assert.deepEqual(resolveHarnessTarget({ scope: `${root}/${EXTERNAL_TARGET}`, super: true, env: {}, cwd: root }), {
    scopeDir: root,
    external: true,
  });
});

test("no scope value and no --super leaves discovery to the caller", (t) => {
  const root = temp(t, "edges-scope-none-");
  assert.equal(resolveHarnessTarget({ env: {}, cwd: root }), undefined);
});
