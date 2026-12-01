import { Command } from "commander";
import type { CliContext } from "../../context.js";
import { initSkills } from "../../services/skills/service.js";
import { fail, succeed } from "../result.js";

const HELP = "See edges skills init --help for usage.\n";
const AFTER_HELP = `
Tokens after -- are forwarded to skills add.
  edges skills init -- -y
  edges skills init -- -g -y
`;

export function addSkillInitCommand(skills: Command, ctx: CliContext): void {
  skills
    .command("init")
    .description("Initialize skill type indexes, install bundled skills, and scope AGENTS.md. @external-target writes <scope>/skills/.")
    .option("--target-dir <directory>", "Explicit target scope (otherwise use --scope or scope discovery)")
    .option("--root-dir <directory>", "Boundary for the scope tree")
    .option("--description <text>", "Description in the parent scope index")
    .option("--skill-types <types...>", "Select skill types: managed referenced")
    .option("--dry-run", "Preview removal of edges-installed skills that are no longer bundled")
    .allowExcessArguments(false)
    .addHelpText("after", AFTER_HELP)
    .action(
      async (options: {
        targetDir?: string;
        rootDir?: string;
        description?: string;
        skillTypes?: string[];
        dryRun?: boolean;
      }) => {
        try {
          const result = await initSkills({
            ...options,
            skillsInstallArgs: ctx.skillsInstallArgs,
            env: ctx.env,
            project: ctx.project,
            super: ctx.super === true,
          });
          const skillsInstall = result.skillsInstall === true;
          const { skillsInstall: _install, ...payload } = result;
          if (skillsInstall && "created" in payload) {
            ctx.pendingSkillsInstall = {
              args: ctx.skillsInstallArgs ?? [],
              created: payload.created,
              stderrHint: HELP,
              dryRun: options.dryRun === true,
            };
          }
          ctx.result = succeed({ ...payload, command: "skills.init" });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          ctx.result = fail("VALIDATION_ERROR", message, HELP);
        }
      },
    );
}
