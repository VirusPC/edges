import { existsSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { discoverDirectories, findAncestor } from '../utils/filesystem.js';
import { ENTRY_NAMES } from "../domain/config/layout.js";
import { AgentsNode } from "../domain/models/agents/agents-node.js";

export function isScope(dir: string): boolean {
  const file = path.join(path.resolve(dir), ENTRY_NAMES.internal);
  let node: AgentsNode | undefined;
  try { if (lstatSync(file).isFile()) node = new AgentsNode(file).parse(readFileSync(file, 'utf8')); }
  catch (error) { if (!['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error; }
  return node !== undefined;
}

export function isGitBoundary(directory: string): boolean {
  return existsSync(path.join(directory, '.git'));
}

export function gitRoot(start: string): string | undefined {
  return findAncestor(path.resolve(start), isGitBoundary);
}

export class ScopeResolutionError extends Error {
  readonly errorCode = 'VALIDATION_ERROR';
  constructor() {
    super('No owning scope or Git repository found. Pass --scope <directory> or set EDGES_SCOPE.');
    this.name = 'ScopeResolutionError';
  }
}

export class ExternalTargetScopeError extends Error {
  readonly errorCode = 'VALIDATION_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'ExternalTargetScopeError';
  }
}

/** Reserved --scope value (ADR 0064): the Harness目标 is outside the repository, so the whole repository is its harness. */
export const EXTERNAL_TARGET = '@external-target';

export type ScopeTarget = {
  /** Absolute directory of the Harness目标. */
  scopeDir: string;
  /** True when the scope directory itself is the material root (the old --super face). */
  external: boolean;
};

/**
 * Parse one --scope / EDGES_SCOPE value before any path.resolve, so the reserved
 * value never becomes a literal directory name:
 * - `@external-target` → the git root of cwd is the material root;
 * - `<path>/@external-target` → `<path>` (relative to cwd or absolute, must be an
 *   existing directory) is the material root;
 * - anything else → a plain directory scope with materials under `<dir>/.edges`.
 */
export function parseScopeTarget(raw: string, cwd = process.cwd()): ScopeTarget {
  const trimmed = raw.trim();
  const value = trimmed.length > 1 ? trimmed.replace(/\/+$/, '') : trimmed;
  if (value === EXTERNAL_TARGET) {
    const root = gitRoot(cwd);
    if (!root) {
      throw new ExternalTargetScopeError(
        `--scope ${EXTERNAL_TARGET} needs a git repository: no git root found from ${path.resolve(cwd)}. ` +
        `Pass --scope <path>/${EXTERNAL_TARGET} to point at the harness repository instead.`,
      );
    }
    return { scopeDir: root, external: true };
  }
  const suffix = `/${EXTERNAL_TARGET}`;
  if (value.endsWith(suffix)) {
    const base = value.slice(0, -suffix.length);
    const dir = path.resolve(cwd, base === '' ? path.sep : base);
    let isDirectory = false;
    try { isDirectory = lstatSync(dir).isDirectory(); }
    catch (error) { if (!['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error; }
    if (!isDirectory) {
      throw new ExternalTargetScopeError(
        `--scope ${value}: the path before /${EXTERNAL_TARGET} must be an existing directory (got ${dir}).`,
      );
    }
    return { scopeDir: dir, external: true };
  }
  return { scopeDir: path.resolve(cwd, value), external: false };
}

/**
 * Combine --scope (or EDGES_SCOPE / EDGES_REPO) with the deprecated --super alias
 * into one Harness目标 selection (ADR 0064). `--super` is a temporary synonym:
 * alone it means `--scope @external-target`; with `--scope <dir>` it means
 * `--scope <dir>/@external-target`; redundant with a reserved value it is a no-op.
 * Returns undefined when nothing was specified and the caller should discover.
 */
export function resolveHarnessTarget(options: {
  scope?: string;
  super?: boolean;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}): ScopeTarget | undefined {
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const raw = options.scope ?? (env.EDGES_SCOPE?.trim() || env.EDGES_REPO?.trim() || undefined);
  if (raw !== undefined) {
    const parsed = parseScopeTarget(raw, cwd);
    return { scopeDir: parsed.scopeDir, external: parsed.external || options.super === true };
  }
  if (options.super === true) return parseScopeTarget(EXTERNAL_TARGET, cwd);
  return undefined;
}

export function resolveScope(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd(), explicit?: string): string {
  const target = explicit ?? (env.EDGES_SCOPE?.trim() || env.EDGES_REPO?.trim());
  if (target) return parseScopeTarget(target, cwd).scopeDir;
  const found = findAncestor(path.resolve(cwd), dir => isScope(dir) || isGitBoundary(dir));
  if (!found) throw new ScopeResolutionError();
  return found;
}

/** CLI inventory policy. Logical child-index traversal is a separate core operation. */
export function discoverScopes(root: string): string[] {
  root = path.resolve(root);
  const ignored = new Set(['.git', 'node_modules', '.superpowers', 'dist', '_site']);
  const directories = discoverDirectories(root, dir => !ignored.has(path.basename(dir)) && !isGitBoundary(dir));
  return [root, ...directories.filter(dir => dir !== root && isScope(dir))];
}

export function portableScope(scopeDir: string, fallbackRoot = scopeDir): string {
  return path.relative(gitRoot(scopeDir) ?? fallbackRoot, scopeDir).split(path.sep).join('/') || '.';
}
