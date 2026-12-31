import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dreamDir = path.resolve(here, "../../../skills/edges-dream");

const RUN_DIR_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}[+-]\d{2}-\d{2}$/;

async function readDream(): Promise<string> {
  return readFile(path.join(dreamDir, "SKILL.md"), "utf8");
}

test("one-off reviews do not require or create a routine and retain the review workflow", async () => {
  const skill = await readDream();
  assert.match(skill, /一次性复盘不需要例程名，不创建例程或日程/);
  assert.match(skill, /一次性复盘未指定时取过去 24 小时/);
  assert.match(skill, /\.local\/share\/edges\/dream\/one-off\/<path>\//);
  assert.match(skill, /未选来源就询问，已选则直接使用/);
  assert.match(skill, /向用户汇报主要发现、缺口、候选和 PR 状态/);
});

test("the dream run directory is the routine name plus a filename-safe ISO 8601 start timestamp", async () => {
  assert.equal(existsSync(path.join(dreamDir, "SKILL.md")), true);
  const skill = await readDream();
  assert.match(skill, /\.edges\/dream\/<routine-name>\/<YYYY-MM-DDTHH-mm-ss\+HH-mm>\//);
  const example = skill.match(/例：`(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}[+-]\d{2}-\d{2})`/)?.[1];
  assert.equal(example, "2026-12-01T05-00-00+08-00");
  assert.match(example ?? "", RUN_DIR_PATTERN);
  const parsed = new Date((example ?? "").replace(/T(\d{2})-(\d{2})-(\d{2})([+-]\d{2})-(\d{2})$/, "T$1:$2:$3$4:$5"));
  assert.equal(Number.isNaN(parsed.getTime()), false);
  assert.match(skill, /运行开始时刻/);
  assert.match(skill, /本地时区/);
  assert.match(skill, /冒号改成连字符/);
  assert.match(skill, /不要只按日历日建目录/);
  assert.match(skill, /六段连字符/);
  assert.match(skill, /下划线加四位偏移/);
  assert.match(skill, /Unix 秒数/);
});

test("a missing selected path is recorded as a gap in 范围, not a failure", async () => {
  const skill = await readDream();
  assert.match(skill, /记缺口/);
  assert.match(skill, /选定路径缺失、后端不可达或窗口内没有痕迹/);
  assert.match(skill, /当日「范围」写明缺口/);
  assert.match(skill, /不因此把整次运行判为失败/);
});

test("dedup stays within one path and checks on-disk candidates and open PRs", async () => {
  const skill = await readDream();
  assert.match(skill, /路径内去重/);
  assert.match(skill, /只在同一条路径内部去重/);
  assert.match(skill, /历史运行里已落盘的候选/);
  assert.match(skill, /已开着（未合并）的 PR/);
  assert.match(skill, /不重复开 PR/);
  assert.match(skill, /引用已有 PR/);
  assert.match(skill, /不跨源合并/);
});

test("candidates are proposed edits at the original path with a PR to the owning repo's main, never auto-merged", async () => {
  const skill = await readDream();
  assert.match(skill, /拟改正文/);
  assert.match(skill, /被改对象所属仓的原路径/);
  assert.match(skill, /该仓 `main` 的 PR/);
  assert.match(skill, /不自动合并/);
  assert.match(skill, /人合并候选 PR 才算采纳/);
  assert.match(skill, /框架 CLI 与实现代码要改的只记任务/);
  assert.match(skill, /清单引用每条候选的原路径和 PR 链接/);
  assert.match(skill, /没有候选就写明没有候选/);
  assert.match(skill, /原始痕迹不进 git/);
});

test("a fixture run directory follows the documented pattern with a gap entry and a candidate reference", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "edges-dream-fixture-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const runDir = path.join(root, ".edges/dream/daily-conversation-deposit/2026-12-01T05-00-00+08-00");
  assert.match(path.basename(runDir), RUN_DIR_PATTERN);
  await mkdir(runDir, { recursive: true });
  await writeFile(
    path.join(runDir, "INDEX.md"),
    [
      "# 每日 dream 复盘（2026-12-01）",
      "",
      "## 范围",
      "",
      "- 路径：session；窗口：2026-11-30T05:00:00+08:00 至 2026-12-01T05:00:00+08:00。",
      "- 缺口：本机没有 Cursor 会话来源（no-sources），其余来源正常。",
      "",
      "## 建议补充内容清单",
      "",
      "- 候选：`packages/skills/edges/SKILL.md`（拟改正文），PR：https://github.com/VirusPC/edges/pull/145（未合并，等人工采纳）。",
      "",
    ].join("\n"),
  );
  const body = await readFile(path.join(runDir, "INDEX.md"), "utf8");
  assert.match(body, /## 范围/);
  assert.match(body, /缺口/);
  assert.match(body, /packages\/skills\/edges\/SKILL\.md/);
  assert.match(body, /pull\/145/);
});
