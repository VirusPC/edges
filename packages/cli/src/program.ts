import path from "node:path";
import { expandHomePath } from "./utils/filesystem.js";
import { Command, CommanderError } from "commander";
import {
  type CliContext,
  type CliInput,
  type CliResult,
  usageError,
  usageScope,
} from "./context.js";
import { addSchemaCommand } from "./commands/schema.js";
import { addArtifactsCommand } from "./commands/artifacts.js";
import { addConfigCommand } from "./commands/config.js";
import { addEvaluationCommand } from "./commands/evaluation.js";
import { addNotesCommand } from "./commands/notes.js";
import { addProjectsCommand } from "./commands/projects.js";
import { addTasksCommand } from "./commands/tasks.js";
import { addMemoryCommand } from "./commands/memory.js";
import { addRoutinesCommand } from "./commands/routines.js";
import { addSkillsCommand } from "./commands/skills.js";
import { addForestCommand } from "./commands/forest.js";
import { addComposeCommand } from "./commands/compose.js";
import { scopeComposeWarnings } from "./services/compose/health.js";
import { parseExcludedModules } from "./domain/config/exclude.js";
import { addInitCommand } from "./commands/init.js";
import { failWithExit } from "./commands/result.js";
import { acquireWriteLock } from "./services/node/node-lock.js";
import { installBundledSkills, SkillsInstallError } from "./services/skills/install-bundled.js";
import { splitSkillsInstallArgs } from "./services/skills/split-skills-install-args.js";
import { createRequire } from "node:module";
import { resolveHarnessTarget, resolveScope, ScopeResolutionError } from "./services/scope.js";
import { assertWriteOutsideComposedCheckouts } from "./services/compose/write-guard.js";
import { resolveProjectSelection } from "./services/projects/selection.js";

const VERSION = (createRequire(import.meta.url)("../package.json") as {
  version: string;
}).version;

export type { CliContext, CliInput, CliResult };

const ROOT_AFTER_HELP = `
EXAMPLES
  edges --scope ./projects/demo tasks list
  edges --scope ./projects/demo/@external-target tasks list
  edges --scope @external-target tasks list
  edges --scope . forest list
  edges --scope . forest list --form innermost --no-super
  edges --scope . compose list
  edges --scope . compose update
  edges --scope . compose update --remote
  edges notes create --title "Daily" --body "Notes from the session."
  edges notes --help
  edges projects create --title "Demo" --body "What this project is."
  edges projects --help
  edges skills create demo --description "What it does" --body "Steps"
  edges skills --help
  edges tasks --help
  edges artifacts --help
  edges evaluation server --help
  edges config init
  edges config path
  edges config show
  edges --scope ./projects/demo init
  edges --scope ./projects/demo init notes
  edges --scope ./projects/demo memory init --memory-types project feedback
  edges --scope ./projects/demo skills init
  edges --scope ./projects/demo tasks init
  edges memory --help

SCOPE
  --scope selects the harness target and has no default face: a directory keeps
  materials in <directory>/.edges; the reserved value @external-target makes the
  repository itself the material root; <path>/@external-target points at that
  harness repository from elsewhere.
  --super is a deprecated temporary alias: alone it means --scope @external-target;
  with --scope <dir> it means --scope <dir>/@external-target.

BREAKING RENAME
  The bin is edges only (not edges-note). There is no shim.
  Callers must migrate to: edges notes create --title … --body …
  Top-level commands follow folder names: edges notes (not note), edges skills (not skill). There is no alias.
`;

/**
 * Capture Commander `--help` text. This is not process IO and not CliContext;
 * leaves never call it.
 */
function captureCommanderText() {
  let text = "";
  const write = (str: string) => {
    text += str;
  };
  return {
    configure: { writeOut: write, writeErr: write },
    text: () => text,
  };
}

type CommanderTextConfigure = ReturnType<
  typeof captureCommanderText
>["configure"];

function applyOutput(cmd: Command, output: CommanderTextConfigure): void {
  cmd.configureOutput(output);
  for (const child of cmd.commands) {
    applyOutput(child, output);
  }
}

function applyExitOverride(cmd: Command): void {
  cmd.exitOverride();
  for (const child of cmd.commands) {
    applyExitOverride(child);
  }
}

function addRootCommand(
  ctx: CliContext,
  output: CommanderTextConfigure,
  beforeWrite?: (target: string) => Promise<void>,
): Command {
  const program = new Command();
  program
    .name("edges")
    .option(
      "--scope <directory>",
      "Harness target: a directory (materials in <directory>/.edges), @external-target (this repository is the material root), or <path>/@external-target (default: EDGES_SCOPE, EDGES_REPO, or cwd owner)",
    )
    .option(
      "--project <directory>",
      "Project directory relative to the selected projects material (<scope>/.edges/projects, or <scope>/projects with @external-target)",
    )
    .option(
      "--super",
      "Deprecated alias of --scope @external-target; with --scope <dir> it means --scope <dir>/@external-target",
    )
    .option(
      "--all",
      "Read independent systems below the selected scope or Project; combines with @external-target",
    )
    .option(
      "--exclude <modules>",
      "Skip modules (comma-separated): compose, memory, skills, notes, projects, tasks, routines",
      (value: string, previous: string[] = []) => {
        previous.push(value);
        return previous;
      },
    )
    .description("Edges CLI: notes, tasks, artifacts, evaluation, and more")
    .version(VERSION, "-v, --version", "Print version")
    .helpOption("-h, --help", "Show this help")
    .allowExcessArguments(false)
    .showHelpAfterError(false)
    .showSuggestionAfterError(false)
    .helpCommand(false);

  program.hook("preAction", async (_program, command) => {
    const { scope, project, super: useSuper, all, exclude } = program.opts<{
      scope?: string;
      project?: string;
      super?: boolean;
      all?: boolean;
      exclude?: string[];
    }>();
    if (all) ctx.all = true;
    if (exclude !== undefined) ctx.exclude = parseExcludedModules(exclude);
    // ADR 0064: one knob. The reserved @external-target value (and the deprecated
    // --super alias) resolve here, before any path.resolve of the raw value.
    const selection = resolveHarnessTarget({ scope, super: useSuper === true, env: ctx.env });
    if (selection) {
      ctx.env = { ...ctx.env, EDGES_SCOPE: selection.scopeDir };
      if (selection.external) ctx.super = true;
    }
    if (project !== undefined && (command.opts().targetDir !== undefined || command.opts().repoDir !== undefined)) {
      throw new Error("--project cannot be combined with --target-dir or --repo-dir; select the owner with --scope.");
    }
    const target = commandWriteTarget(command, ctx.env);
    if (all && target !== undefined) {
      throw new Error("--all is only supported by read commands.");
    }
    if (target !== undefined) {
      // Composed checkouts are read-only in the composing scope (ADR 0064): refuse
      // writes whose explicit target lands inside one, until --scope moves there.
      const writeDir = commandExplicitWriteDir(command);
      if (writeDir !== undefined) {
        const guardScope = selection?.scopeDir ?? discoverGuardScope(ctx.env);
        if (guardScope !== undefined) {
          assertWriteOutsideComposedCheckouts(guardScope, writeDir, { super: ctx.super === true });
        }
      }
      await beforeWrite?.(target);
    }
    // Validation reads happen under the same lock as the ensuing write.
    if (project !== undefined) ctx.project = await resolveProjectSelection(resolveScope(ctx.env), project, { super: ctx.super === true });
  });

  program.action(() => {
    ctx.result = usageError("missing command. Use edges --help.", "root");
  });

  addInitCommand(program, ctx);
  addNotesCommand(program, ctx);
  addProjectsCommand(program, ctx);
  addTasksCommand(program, ctx);
  addMemoryCommand(program, ctx);
  addSkillsCommand(program, ctx);
  addRoutinesCommand(program, ctx);
  addArtifactsCommand(program, ctx);
  addEvaluationCommand(program, ctx);
  addConfigCommand(program, ctx);
  addSchemaCommand(program, ctx);
  addForestCommand(program, ctx);
  addComposeCommand(program, ctx);
  program.addHelpText("after", ROOT_AFTER_HELP);
  applyOutput(program, output);
  return program;
}

/** Inventory of content mutations. init may also write ancestors up to rootDir.
 * Normalize each option as its action does, without reading business documents. */
function commandWriteTarget(
  command: Command,
  env: NodeJS.ProcessEnv,
): string | undefined {
  const name = command.name(),
    parent = command.parent?.name();
  const options = command.opts();
  const writes =
    (parent === "edges" && name === "init") ||
    (parent === "notes" && ["create", "update", "delete", "init"].includes(name)) ||
    (parent === "projects" && ["create", "update", "delete", "init"].includes(name)) ||
    (parent === "routines" && ["create", "update", "delete", "init"].includes(name)) ||
    (parent === "skills" && ["create", "update", "delete", "init"].includes(name)) ||
    (parent === "tasks" && ["create", "update", "status", "init"].includes(name)) ||
    (parent === "memory" &&
      (["init", "add-type", "remember", "restore", "delete"].includes(name) ||
        (name === "doctor" && options.apply) ||
        (name === "migrate" && !options.dryRun))) ||
    (parent === "compose" &&
      (["add", "update", "list"].includes(name) ||
        (name === "doctor" && options.apply)));
  if (!writes) return undefined;
  const explicit = commandExplicitWriteDir(command);
  if (explicit !== undefined) return explicit;
  // Scope/environment values are literal paths, including a quoted tilde.
  return path.resolve(
    env.EDGES_SCOPE?.trim() || env.EDGES_REPO?.trim() || process.cwd(),
  );
}

/** The directory a write command was explicitly pointed at (`--target-dir` / `--repo-dir`), if any. */
function commandExplicitWriteDir(command: Command): string | undefined {
  const name = command.name(),
    parent = command.parent?.name();
  const options = command.opts();
  if (
    options.targetDir &&
    (parent === "memory" ||
      parent === "notes" ||
      parent === "projects" ||
      parent === "skills" ||
      parent === "routines" ||
      parent === "tasks" ||
      (parent === "edges" && name === "init"))
  )
    return path.resolve(expandHomePath(options.targetDir));
  if (
    parent === "memory" &&
    name === "restore" &&
    options.repoDir !== undefined
  )
    return path.resolve(expandHomePath(options.repoDir, true));
  return undefined;
}

/** Scope for the compose write guard when no explicit selection was given; undefined when nothing owns cwd. */
function discoverGuardScope(env: NodeJS.ProcessEnv): string | undefined {
  try {
    return resolveScope(env);
  } catch (error) {
    if (error instanceof ScopeResolutionError) return undefined;
    throw error;
  }
}

function helpText(text: string): string {
  if (text.trim().length === 0) {
    return formatHelp();
  }
  return text.endsWith("\n") ? text : `${text}\n`;
}

export function formatHelp(): string {
  const capture = captureCommanderText();
  const program = addRootCommand(
    { env: process.env, result: undefined },
    capture.configure,
  );
  program.outputHelp();
  const text = capture.text();
  return text.endsWith("\n") ? text : `${text}\n`;
}

/**
 * Root-only: invoke the command tree as a process. Leaves and groups do not
 * have a sibling `run.ts`; they register on a parent and execute in `.action`.
 */
export async function run(
  argv: string[],
  input: CliInput = {},
): Promise<CliResult> {
  if (argv[0] === "ingest") {
    return usageError("ingest was renamed to notes. Use: edges notes …", "root");
  }

  const split = splitSkillsInstallArgs(argv);
  const ctx: CliContext = {
    env: input.env ?? process.env,
    stdinText: input.stdinText,
    stdinIsTTY: input.stdinIsTTY,
    skillsInstallArgs: split.skillsInstallArgs,
    result: undefined,
  };
  const capture = captureCommanderText();
  let release: (() => Promise<void>) | undefined;
  const program = addRootCommand(ctx, capture.configure, async (target) => {
    release = await acquireWriteLock(target);
  });
  applyExitOverride(program);

  try {
    await program.parseAsync(split.argv, { from: "user" });
  } catch (err) {
    if (err instanceof CommanderError) {
      if (
        err.code === "commander.helpDisplayed" ||
        err.code === "commander.help"
      ) {
        ctx.result = {
          exitCode: 0,
          stdout: helpText(capture.text()),
          stderr: "",
        };
      } else if (err.code === "commander.version") {
        ctx.result = { exitCode: 0, stdout: `${VERSION}\n`, stderr: "" };
      } else {
        ctx.result = usageError(
          err.message.replace(/^error:\s*/i, ""),
          usageScope(split.argv),
        );
      }
    } else {
      ctx.result = usageError(
        err instanceof Error ? err.message : String(err),
        usageScope(split.argv),
      );
    }
  } finally {
    try {
      await release?.();
      release = undefined;
    } catch (error) {
      const message = `Node write lock release failed: ${String(error)}`;
      if (ctx.result && ctx.result.exitCode !== 0) {
        // Preserve the original structured error and every recovery path verbatim.
        ctx.result = {
          ...ctx.result,
          stderr:
            ctx.result.stderr +
            (ctx.result.stderr && !ctx.result.stderr.endsWith("\n")
              ? "\n"
              : "") +
            message +
            "\n",
        };
      } else {
        const previousStderr = ctx.result?.stderr ?? "";
        ctx.result = usageError(message, usageScope(split.argv));
        ctx.result.stderr = previousStderr + ctx.result.stderr;
      }
    }
  }
  await installSkillsAfterLock(ctx);
  appendComposeWarnings(ctx, split.argv);
  return (
    ctx.result ??
    usageError("missing command. Use edges --help.", usageScope(split.argv))
  );
}

/**
 * Compose is included unless `--exclude compose`. Hint on stderr when one entry
 * is a legacy path or not checked out yet (empty submodule).
 * `compose` commands print the same hints themselves.
 */
function appendComposeWarnings(ctx: CliContext, argv: string[]): void {
  if (ctx.exclude?.has("compose") || !ctx.result || usageScope(argv) === "compose") return;
  const warnings = scopeComposeWarnings(ctx.env, { project: ctx.project, super: ctx.super === true }).join("");
  if (!warnings) return;
  const previous = ctx.result.stderr;
  ctx.result = {
    ...ctx.result,
    stderr: previous + (previous && !previous.endsWith("\n") ? "\n" : "") + warnings,
  };
}

/** Vercel install runs only after the init write lock is released. */
async function installSkillsAfterLock(ctx: CliContext): Promise<void> {
  const pending = ctx.pendingSkillsInstall;
  if (!pending || ctx.result?.exitCode !== 0) return;
  try {
    const notice = await installBundledSkills(pending.args, { dryRun: pending.dryRun });
    if (notice && ctx.result) {
      const previous = ctx.result.stderr;
      ctx.result = {
        ...ctx.result,
        stderr: previous + (previous && !previous.endsWith("\n") ? "\n" : "") + notice,
      };
    }
  } catch (error) {
    const exitCode = error instanceof SkillsInstallError ? error.exitCode || 1 : 1;
    const reason = error instanceof Error ? error.message : String(error);
    ctx.result = failWithExit(exitCode, "SKILLS_INSTALL_FAILED", reason, pending.stderrHint, {
      created: pending.created,
    });
  }
}
