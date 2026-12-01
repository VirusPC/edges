import { existsSync, readFileSync } from "node:fs";
import { EXTERNAL_TARGET } from "../scope.js";
import type { MaterialOptions } from "../../domain/config/edges-materials.js";
import {
  ComposeReadmeNode,
  composeReadmePath,
} from "../../domain/models/compose/compose-readme-node.js";
import { isWithinPath } from "../../utils/filesystem.js";

/**
 * Directories of the checkouts composed into this scope on the current material
 * face (`<scope>/.edges/compose/README.md`, or `<scope>/compose/README.md` with
 * the external-target face). Read-only: a missing compose README means no entries.
 */
export function composedCheckoutDirectories(
  scopeDir: string,
  options: MaterialOptions = {},
): string[] {
  const file = composeReadmePath(scopeDir, options);
  if (!existsSync(file)) return [];
  const node = new ComposeReadmeNode(file).parse(readFileSync(file, "utf8"));
  return node.entries().map((entry) => entry.directory);
}

/** Composed checkouts of a scope on either material face; the face only changes where the README lives. */
export function composedCheckoutDirectoriesAllFaces(scopeDir: string): string[] {
  return [
    ...composedCheckoutDirectories(scopeDir),
    ...composedCheckoutDirectories(scopeDir, { super: true }),
  ];
}

/**
 * ADR 0064: composed checkouts are read-only in the composing scope. A write whose
 * target lands inside one of them fails until --scope is pointed at that object
 * (`--scope <dir>` or `--scope <dir>/@external-target`); then the checkout is the
 * current scope and its own compose entries — not the parent's — are enumerated.
 */
export function assertOutsideComposedCheckouts(
  scopeDir: string,
  target: string,
  checkouts: readonly string[],
): void {
  for (const directory of checkouts) {
    if (!isWithinPath(target, directory)) continue;
    throw new Error(
      `Refusing to write inside ${directory}: it is composed into scope ${scopeDir} and read-only in this scope. ` +
        `Point --scope at that repository first (--scope ${directory} or --scope ${directory}/${EXTERNAL_TARGET}), then write.`,
    );
  }
}

export function assertWriteOutsideComposedCheckouts(
  scopeDir: string,
  target: string,
  options: MaterialOptions = {},
): void {
  assertOutsideComposedCheckouts(
    scopeDir,
    target,
    composedCheckoutDirectories(scopeDir, options),
  );
}
