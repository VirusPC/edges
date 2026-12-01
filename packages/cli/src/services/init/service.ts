import { leafEntryPath } from "../node/entry-path.js";
import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { materialHarnessRoot, placeHarnessMaterial, type MaterialOptions } from "../../domain/config/edges-materials.js";
import { AgentsNode } from "../../domain/models/agents/agents-node.js";
import { ProjectNode } from "../../domain/models/projects/project-node.js";
import { ENTRY_NAMES } from "../../domain/config/layout.js";
import { ReadmeNode } from "../../domain/models/readme/readme-node.js";
import type { NodeReference } from "../../domain/core/types.js";
import { parseDocument } from "../../utils/markdown/document.js";
import { NodeService } from "../node/node-service.js";
import {
  findIndexAnchor,
  ensureIndependentHarnessConstraint,
  syncIndexEntry,
  syncTargetAgents,
} from "../memory/agents.js";
import { loadAgentsTemplate } from "../memory/blocks.js";
import { refreshIndex, typeIndexNode } from "../memory/entries.js";
import { assertPrivateIgnored } from "../memory/ignore.js";
import {
  AGENTS_FILE_NAME,
  assertScopePath,
  memoryDir,
  rejectLegacy,
  resolveRoot,
  resolveTarget,
} from "../memory/paths.js";
import { memoryNodes, prepareMemoryWrite } from "../memory/service.js";
import { resolveScope } from "../scope.js";
import { readIndexTemplate } from "../memory/templates.js";
import {
  MEMORY_TYPE_NAMES,
  SKILL_TYPE_NAMES,
  ensureTypeGitignore,
  findGitRoot,
  layerTypeSpecs,
  seedSpec,
  typeIndexTemplateName,
  type TypeSpec,
} from "../memory/types.js";
import type { InitMemoryOptions } from "../memory/init.js";
import {
  DEFAULT_INIT_MODULES,
  DEFAULT_PUBLIC_MEMORY_TYPES,
  HARNESS_BOARD_MODULES,
  INIT_MODULE_NAMES,
  MODULE_RUN_ORDER,
  SCOPE_README_ENTRY_DESCRIPTION,
  SCOPE_README_ENTRY_NAME,
  TYPE_MATERIAL_IDS,
  harnessBoardSeed,
  type HarnessBoardModule,
  type InitModuleName,
} from "./modules.js";
import { migrateScopeMaterialIndex } from "./migrate-scope-readme.js";
import { getInitializedConstraintTypes } from "../../domain/operations/constraint-seeds.js";
import { ComposeReadmeNode, composeReadmePath } from "../../domain/models/compose/compose-readme-node.js";

export type { InitMemoryOptions };

export interface InitScopeOptions extends MaterialOptions {
  targetDir?: string;
  env?: NodeJS.ProcessEnv;
  rootDir?: string;
  description?: string;
  modules?: readonly string[];
  memoryTypes?: readonly string[];
  skillTypes?: readonly string[];
  /** Tokens after `--`, forwarded only to the bundled skills install. */
  skillsInstallArgs?: readonly string[];
}

function scopeReadmePath(scopeDir: string, options: MaterialOptions = {}): string {
  return options.project ? leafEntryPath(options.project) : placeHarnessMaterial(scopeDir, "readme", options).absPath;
}

function scopeReadmeSeed(): string {
  return `# ${SCOPE_README_ENTRY_NAME}\n\n<!-- edges-entries-local:start -->\n## 本层内容\n\n<!-- edges-entries-local:end -->\n`;
}

/** `.edges/README.md` is an ordinary ReadmeNode. No YAML frontmatter. */
export async function ensureScopeReadme(scopeDir: string, service: NodeService, options: MaterialOptions = {}): Promise<void> {
  const file = scopeReadmePath(scopeDir, options);
  if (options.project) {
    if (!(await service.get(file, ProjectNode))) throw new Error(`Missing Project entry: ${file}`);
    return;
  }
  if (existsSync(file)) return;
  await service.create(new ReadmeNode(file), { body: scopeReadmeSeed() });
}

export async function ensureScopeReadmePointer(scopeDir: string, service: NodeService, options: MaterialOptions = {}): Promise<void> {
  if (options.project) return;
  const agents = await service.get(join(scopeDir, AGENTS_FILE_NAME), AgentsNode);
  if (!agents) return;
  const readme = scopeReadmePath(scopeDir, options);
  if (agents.localChildren.some((child) => child.id === readme)) return;
  await service.update(agents, {
    localChildren: [
      ...agents.localChildren,
      {
        id: readme,
        name: SCOPE_README_ENTRY_NAME,
        description: SCOPE_README_ENTRY_DESCRIPTION,
      },
    ],
    descendantChildren: [...agents.descendantChildren],
  });
}

/**
 * Add a child on `.edges/README.md` when NodeService will not.
 * Notes, projects, and type indexes register through physicalParent on create.
 * The tasks board is skipped there, and repairs link an existing file.
 */
export async function linkScopeReadme(
  scopeDir: string,
  reference: NodeReference,
  service: NodeService,
  options: MaterialOptions = {},
): Promise<void> {
  await ensureScopeReadme(scopeDir, service, options);
  const file = scopeReadmePath(scopeDir, options);
  const node = options.project ? await service.get(file, ProjectNode) : await service.get(file, ReadmeNode);
  if (!node) throw new Error(`Missing scope README: ${file}`);
  const existing = node.localChildren.find((child) => child.id === reference.id);
  if (!existing) {
    await service.update(node, {
      localChildren: [...node.localChildren, reference],
      descendantChildren: [...node.descendantChildren],
    });
    return;
  }
  const name = existing.name ?? reference.name;
  const description = existing.description ?? reference.description;
  if (name === existing.name && description === existing.description) return;
  await service.update(node, {
    localChildren: node.localChildren.map((child) =>
      child.id === reference.id
        ? {
            ...child,
            ...(name === undefined ? {} : { name }),
            ...(description === undefined ? {} : { description }),
          }
        : child,
    ),
    descendantChildren: [...node.descendantChildren],
  });
}

function indexPathForSpec(target: string, spec: TypeSpec, options: MaterialOptions = {}): string {
  const materialId = TYPE_MATERIAL_IDS[spec.name];
  if (materialId) return placeHarnessMaterial(target, materialId, options).absPath;
  return join(target, spec.indexFile);
}

function assertKnownModules(modules: readonly string[]): InitModuleName[] {
  const seen = new Set<string>();
  const out: InitModuleName[] = [];
  for (const name of modules) {
    if (!(INIT_MODULE_NAMES as readonly string[]).includes(name)) {
      throw new Error(`Unknown init module: ${name}`);
    }
    if (seen.has(name)) continue;
    seen.add(name);
    out.push(name as InitModuleName);
  }
  return out;
}

async function ensureHarnessBoard(
  target: string,
  board: HarnessBoardModule,
  service: NodeService,
  options: MaterialOptions = {},
): Promise<"created" | "preserved"> {
  const file = placeHarnessMaterial(target, board.materialId, options).absPath;
  if (existsSync(file)) return "preserved";
  await service.create(new ReadmeNode(file), {
    name: board.title,
    description: board.description,
    body: board.body ?? harnessBoardSeed(board.title),
  });
  return "created";
}

async function ensureHarnessBoards(
  target: string,
  modules: readonly string[],
  service: NodeService,
  options: MaterialOptions = {},
): Promise<{ created: string[]; preserved: string[] }> {
  const created: string[] = [];
  const preserved: string[] = [];
  await ensureScopeReadme(target, service, options);
  for (const board of HARNESS_BOARD_MODULES) {
    if (!modules.includes(board.module)) continue;
    const absPath = placeHarnessMaterial(target, board.materialId, options).absPath;
    const rel = relative(target, absPath);
    if ((await ensureHarnessBoard(target, board, service, options)) === "created") created.push(rel);
    else preserved.push(rel);
    // NodeService skips the tasks board. Link that README here.
    if (board.materialId === "tasks" || options.project) {
      await linkScopeReadme(target, {
        id: absPath,
        name: board.title,
        description: board.description,
      }, service, options);
    }
  }
  return { created, preserved };
}

async function openScope(options: InitMemoryOptions) {
  const target = resolveTarget(options.targetDir);
  const root = resolveRoot(target, options.rootDir);
  rejectLegacy(target);
  if (target !== root) {
    rejectLegacy(root);
    assertScopePath(join(root, AGENTS_FILE_NAME), root);
  }
  loadAgentsTemplate();
  return { target, root };
}

type MemoryInitSelection = {
  operation: "init";
  targetDir: string;
  selectionRequired: true;
  recommendations: {
    modules: string[];
    memoryTypes: string[];
    skillTypes: string[];
  };
};

type MemoryInitWritten = {
  operation: "init";
  targetDir: string;
  memoryDir: string;
  agentsMd: string;
  agentsAction: string;
  rootDir: string;
  rootAgentsMd: string;
  indexAnchor: string;
  indexAction: string;
  indexEntry: string | null;
  indexDescription: string | null;
  inheritedEntries: [];
  detachedEntries: [];
  created: string[];
  preserved: string[];
  selectionRequired: false;
  complete: boolean;
  diagnostics: { code: string; type: string; message: string }[];
};

type MemoryInitResult = MemoryInitSelection | MemoryInitWritten;

/** Memory init adopts memory types only. Skill indexes belong to skills init. */
export async function initMemory(options: InitMemoryOptions): Promise<MemoryInitResult> {
  if (options.skillTypes !== undefined) {
    throw new Error("Type flags require the skills module");
  }
  const result = await runTypeInit(options, "memory");
  if (!result.selectionRequired && !options.project) await refreshConstraintSeeds(result.targetDir, options);
  return result;
}

/** Skills init adopts skill types only. */
export async function initSkills(options: InitMemoryOptions): Promise<MemoryInitResult> {
  if (options.memoryTypes !== undefined) {
    throw new Error("Type flags require the memory module");
  }
  const result = await runTypeInit(options, "skills");
  if (!result.selectionRequired && !options.project) await refreshConstraintSeeds(result.targetDir, options);
  return result;
}

async function runTypeInit(
  options: InitMemoryOptions,
  module: "memory" | "skills",
): Promise<MemoryInitResult> {
  const { target, root } = await openScope(options);
  let memoryTypes = options.memoryTypes;
  let skillTypes = options.skillTypes;
  const specs = new Map(
    layerTypeSpecs(target, options)
      .filter((spec) => spec.module === module)
      .map((spec) => [spec.name, spec]),
  );
  if (module === "skills" && skillTypes === undefined && specs.size === 0) {
    skillTypes = [...SKILL_TYPE_NAMES];
  }
  if (module === "memory" && !specs.size && memoryTypes === undefined) {
    return {
      operation: "init",
      targetDir: target,
      selectionRequired: true,
      recommendations: {
        modules: ["memory", "notes", "skills", "tasks", "routines", "projects"],
        memoryTypes: [...MEMORY_TYPE_NAMES],
        skillTypes: [...SKILL_TYPE_NAMES],
      },
    };
  }
  const selected = module === "memory" ? memoryTypes : skillTypes;
  const allowed = module === "memory" ? MEMORY_TYPE_NAMES : SKILL_TYPE_NAMES;
  for (const name of selected ?? []) {
    if (!(allowed as readonly string[]).includes(name)) {
      throw new Error(`Unknown ${module} type: ${name}; register custom types with add-type`);
    }
    if (!specs.has(name)) specs.set(name, seedSpec(name, target, options));
  }
  if (!specs.size) throw new Error("Select at least one memory or skill type");
  assertScopePath(join(target, AGENTS_FILE_NAME), target);
  for (const spec of specs.values()) assertScopePath(indexPathForSpec(target, spec, options), target);
  const anchor = findIndexAnchor(target, root);
  const service = memoryNodes(target, options);
  await ensureScopeReadme(target, service, options);
  const created: string[] = [];
  const preserved: string[] = [];
  const diagnostics: { code: string; type: string; message: string }[] = [];
  for (const spec of specs.values()) {
    const gitRoot = findGitRoot(target);
    if (spec.gitignore && gitRoot) {
      ensureTypeGitignore(gitRoot, spec.name, spec.module, relative(gitRoot, join(target, spec.indexFile)));
    }
    const file = indexPathForSpec(target, spec, options);
    if (spec.gitignore) assertPrivateIgnored(gitRoot ?? target, [file], [dirname(file)]);
    const entry = prepareMemoryWrite(target, file, options);
    const node = await service.get(entry);
    if (node) preserved.push(spec.indexFile);
    else {
      await service.create(
        typeIndexNode(entry),
        parseDocument(
          readIndexTemplate(typeIndexTemplateName(spec.name), spec.name, spec.description, {
            module: spec.module,
            format: spec.format,
            writable: String(spec.writable),
            gitignore: String(spec.gitignore),
          }),
        ),
        { indexGroup: "local" },
      );
      created.push(spec.indexFile);
    }
    if (options.project) await linkScopeReadme(target, { id: file, name: spec.name, description: spec.description }, service, options);
  }
  for (const name of specs.keys()) {
    try {
      await refreshIndex(target, name, service, options);
    } catch (error) {
      diagnostics.push({
        code: "source-scan-error",
        type: name,
        message: String(error instanceof Error ? error.message : error),
      });
    }
  }
  const agentsAction = options.project ? "not-applicable" : await syncTargetAgents(target, root, service, options);
  if (options.super === true && !options.project && agentsAction !== "needs-doctor")
    await ensureIndependentHarnessConstraint(target, service);
  await ensureScopeReadmePointer(target, service, options);
  if (
    !options.project && target !== root &&
    existsSync(join(root, AGENTS_FILE_NAME)) &&
    layerTypeSpecs(root, options).some((spec) => spec.module === module)
  ) {
    await syncTargetAgents(root, root, memoryNodes(root, options), options);
  }
  const [indexAction, indexEntry, indexDescription] = options.project
    ? ["not-applicable", null, null] as const
    : await syncIndexEntry(anchor, target, options.description);
  return {
    operation: "init",
    targetDir: target,
    memoryDir: memoryDir(target, options),
    agentsMd: join(target, AGENTS_FILE_NAME),
    agentsAction,
    rootDir: root,
    rootAgentsMd: join(root, AGENTS_FILE_NAME),
    indexAnchor: anchor,
    indexAction,
    indexEntry,
    indexDescription,
    inheritedEntries: [],
    detachedEntries: [],
    created,
    preserved,
    selectionRequired: false,
    complete: !diagnostics.length,
    diagnostics,
  };
}

/** Notes/projects (and any non-memory module list) still create the scope AGENTS.md. */
async function ensureScopeEntry(options: InitMemoryOptions) {
  const { target, root } = await openScope(options);
  assertScopePath(join(target, AGENTS_FILE_NAME), target);
  const anchor = findIndexAnchor(target, root);
  const service = memoryNodes(target, options);
  await ensureScopeReadme(target, service, options);
  const agentsAction = options.project ? "not-applicable" : await syncTargetAgents(target, root, service, options);
  if (options.super === true && !options.project && agentsAction !== "needs-doctor")
    await ensureIndependentHarnessConstraint(target, service);
  await ensureScopeReadmePointer(target, service, options);
  const [indexAction, indexEntry, indexDescription] = options.project
    ? ["not-applicable", null, null] as const
    : await syncIndexEntry(anchor, target, options.description);
  return {
    targetDir: target,
    agentsAction,
    indexAction,
    indexEntry,
    indexDescription,
    service,
  };
}

async function refreshConstraintSeeds(target: string, options: MaterialOptions): Promise<void> {
  const file = join(target, AGENTS_FILE_NAME);
  if (!existsSync(file)) return;
  const service = memoryNodes(target, options);
  const readmePath = placeHarnessMaterial(target, "readme", options).absPath;
  const readme = await service.get(readmePath, ReadmeNode);
  const agents = await service.get(file, AgentsNode);
  if (!readme || !agents) return;
  const initialized = getInitializedConstraintTypes(
    readme.localChildren.map((child) => child.id),
    materialHarnessRoot(target, options),
  );
  const compose = await service.get(composeReadmePath(target, options), ComposeReadmeNode);
  const composed = (compose?.entries().length ?? 0) > 0;
  if (!agents.refreshConstraintSeeds(initialized, composed)) return;
  await service.update(agents, { body: agents.body });
}

export async function initScope(options: InitScopeOptions) {
  const targetDir = options.targetDir ?? resolveScope(options.env ?? process.env);
  const requested =
    options.modules === undefined || options.modules.length === 0
      ? [...DEFAULT_INIT_MODULES]
      : assertKnownModules(options.modules);
  if (requested.length === 0) throw new Error("Select at least one init module");
  if (options.memoryTypes !== undefined && !requested.includes("memory")) {
    throw new Error("Type flags require the memory module");
  }
  if (options.skillTypes !== undefined && !requested.includes("skills")) {
    throw new Error("Type flags require the skills module");
  }

  const base = {
    targetDir,
    rootDir: options.rootDir,
    description: options.description,
    ...(options.project ? { project: options.project } : {}),
    ...(options.super === true ? { super: true } : {}),
  };
  // Shared system entry, then each module writes only its own materials.
  const scope = await ensureScopeEntry(base);
  let created: string[] = [];
  let preserved: string[] = [];
  let typeResult: MemoryInitResult | undefined;
  let diagnostics: MemoryInitWritten["diagnostics"] | undefined;
  let complete: boolean | undefined;
  for (const module of MODULE_RUN_ORDER) {
    if (!requested.includes(module)) continue;
    if (module === "memory" || module === "skills") {
      const memoryTypes =
        module === "memory"
          ? (options.memoryTypes ?? [...DEFAULT_PUBLIC_MEMORY_TYPES])
          : undefined;
      typeResult = await runTypeInit(
        { ...base, memoryTypes, skillTypes: module === "skills" ? options.skillTypes : undefined },
        module,
      );
      if (typeResult.selectionRequired) return { ...typeResult, modules: requested, skillsInstall: false as const };
      created = [...created, ...typeResult.created];
      preserved = [...preserved, ...typeResult.preserved];
      diagnostics = [...(diagnostics ?? []), ...typeResult.diagnostics];
      complete = (complete ?? true) && typeResult.complete;
      continue;
    }
    const boards = await ensureHarnessBoards(scope.targetDir, [module], memoryNodes(scope.targetDir, options), options);
    created = [...created, ...boards.created];
    preserved = [...preserved, ...boards.preserved];
  }
  if (!options.project) {
    await migrateScopeMaterialIndex(scope.targetDir, base);
    await refreshConstraintSeeds(scope.targetDir, options);
  }
  return {
    ...(typeResult ?? {}),
    targetDir: scope.targetDir,
    agentsAction: scope.agentsAction,
    indexAction: scope.indexAction,
    indexEntry: scope.indexEntry,
    indexDescription: scope.indexDescription,
    modules: requested,
    created,
    preserved,
    skillsInstall: requested.includes("skills"),
    ...(complete === undefined ? {} : { complete, diagnostics }),
  };
}
