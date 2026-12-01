import { Command } from "commander";
import type { CliContext } from "../../context.js";
import { getNote } from "../../services/notes/service.js";
import { failNodeCommand } from "../node-result.js";
import { succeed } from "../result.js";

const HELP = "See edges notes --help for usage.\n";

export function addNoteGetCommand(note: Command, ctx: CliContext): void {
  note
    .command("get")
    .description("Read one note")
    .argument("<path>", ".edges/notes/<stem>/INDEX.md (@external-target: notes/<stem>/INDEX.md)")
    .action(async (entryPath: string) => {
      try {
        const loaded = await getNote(ctx.env, entryPath, { super: ctx.super, project: ctx.project });
        ctx.result = succeed({
          command: "notes.get",
          path: loaded.path,
          title: loaded.title,
          body: loaded.body,
        });
      } catch (error) {
        failNodeCommand(ctx, error, HELP);
      }
    });
}
