import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const skillsRoot = path.resolve(here, "../../../skills");
const observeDir = path.join(skillsRoot, "edges-observe");

async function readObserve(...rel: string[]): Promise<string> {
  return readFile(path.join(observeDir, ...rel), "utf8");
}

function frontmatterName(markdown: string): string | undefined {
  return markdown.match(/^name: (.+)$/m)?.[1]?.trim();
}

test("edges-observe is the bundled observation skill and edges-langfuse-agent-tracing is gone", async () => {
  assert.equal(existsSync(path.join(observeDir, "SKILL.md")), true);
  assert.equal(existsSync(path.join(skillsRoot, "edges-langfuse-agent-tracing")), false);
  const skill = await readObserve("SKILL.md");
  assert.equal(frontmatterName(skill), "edges-observe");
  assert.equal(skill.includes("edges-langfuse-agent-tracing"), false);
});

test("the observe contract names Langfuse and local session as two backends with an exclusive choice", async () => {
  const skill = await readObserve("SKILL.md");
  assert.match(skill, /Langfuse/);
  assert.match(skill, /本地 session/);
  assert.match(skill, /二选一/);
  assert.match(skill, /不设默认/);
  assert.match(skill, /不允许 both/);
  assert.match(skill, /不替例程选/);
  assert.match(skill, /不在同一次拉取里合并两个后端/);
});

test("the connect contract keeps the five surfaces and the shared Langfuse env names", async () => {
  const skill = await readObserve("SKILL.md");
  for (const reference of ["local-agent.md", "manus-studio.md", "codex-cloud.md", "cursor-cloud.md", "grokbot.md"]) {
    assert.match(skill, new RegExp(`references/${reference.replace(".", "\\.")}`), reference);
    assert.equal(existsSync(path.join(observeDir, "references", reference)), true, reference);
  }
  assert.equal(skill.includes("四个表面"), false);
  assert.match(skill, /唯一例外/);
  assert.equal(existsSync(path.join(observeDir, "references/cursor-cloud/hooks.json")), true);
  assert.equal(existsSync(path.join(observeDir, "references/cursor-cloud/langfuse.sh")), true);
  const localAgent = await readObserve("references", "local-agent.md");
  const pullLangfuse = await readObserve("references", "pull-langfuse.md");
  const manus = await readObserve("references", "manus-studio.md");
  for (const text of [localAgent, pullLangfuse, manus]) {
    assert.match(text, /LANGFUSE_PUBLIC_KEY/);
    assert.match(text, /LANGFUSE_SECRET_KEY/);
    assert.match(text, /LANGFUSE_BASE_URL/);
  }
});

test("the pull contract fixes a left-closed time window and the host-local observe directory", async () => {
  const skill = await readObserve("SKILL.md");
  assert.match(skill, /`from` \/ `to`/);
  assert.match(skill, /左闭右开 `\[from, to\)`/);
  assert.match(skill, /~\/\.local\/share\/edges\/observe\//);
  assert.match(skill, /YYYY-MM-DDTHH-mm-ss\+HH-mm/);
  assert.match(skill, /原始痕迹不进 git/);
  assert.match(skill, /不要用 `\/workspace\/daily-scan\/`/);
  assert.match(skill, /pull\.json/);
  assert.match(skill, /status 为 `gap`/);
});

test("the Langfuse pull reference reads the whole project over v2 observations with a gap status", async () => {
  const pull = await readObserve("references", "pull-langfuse.md");
  assert.match(pull, /fromStartTime/);
  assert.match(pull, /toStartTime/);
  assert.match(pull, /\/api\/public\/v2\/observations/);
  assert.match(pull, /events-only/);
  assert.match(pull, /读整体 Langfuse/);
  assert.match(pull, /status=gap/);
  assert.match(pull, /observations\.jsonl/);
  assert.match(pull, /pull\.json/);
});

test("the session pull reference reads only this host and records gaps instead of failing", async () => {
  const pull = await readObserve("references", "pull-session.md");
  assert.match(pull, /只读本机/);
  assert.match(pull, /不去其他主机收集 session/);
  assert.match(pull, /尚未进入 Langfuse 的本机编码会话/);
  assert.match(pull, /sessions\.jsonl/);
  assert.match(pull, /pull\.json/);
  assert.match(pull, /status=gap/);
  assert.match(pull, /不进 git/);
  assert.match(pull, /两条独立的沉淀路径/);
  assert.match(pull, /Manus Studio 任务（账号级例外）/);
  assert.match(pull, /agent=manus-studio/);
});
