import { relative, dirname, basename } from "node:path";
import { InternalNode, type InternalCreateInput } from "../../core/internal-node.js";
import { InternalSyntax, type SyntaxContent, type SyntaxReference } from "../node/document.js";
import { identifyNodeType, resolveEntryHref, isHarnessMaterial } from "../node/layout.js";
import type { NodeReference } from "../../core/types.js";
import { stripComposeBlock } from "../compose/compose-readme-node.js";
import { MATERIAL_TYPES } from "../../config/material-types.js";
import { CONSTRAINT_SEED_COMPOSE, CONSTRAINT_SEED_PREAMBLE, PREVIOUS_OFFICIAL_CONSTRAINT_LINES } from "../../config/constraint-seeds.js";
import { CONSTRAINTS_END, CONSTRAINTS_START, INTERNAL_SECTIONS } from "../../config/sections.js";

/** ADR 0062: the official fragment is one parent bullet with nested sub-items, found by official text. */
const SUB_ITEM_PATTERN = new RegExp(
  `^\\s+- (${[...MATERIAL_TYPES.map((type) => type.id), "compose"].join("|")})：(.*)$`,
);
const SEED_MARKER_PATTERN = /^[ \t]*<!-- edges-seed:([a-z]+) -->[ \t]*$/;
const OFFICIAL_SUB_ITEM_TEXT = new Map<string, string>([
  ...MATERIAL_TYPES.map((type) => [type.id, type.constraint] as const),
  ["compose", CONSTRAINT_SEED_COMPOSE],
]);
/** Standalone lines that count as official content, current or from earlier revisions. */
const OFFICIAL_LINE_TEXTS = new Set<string>([
  CONSTRAINT_SEED_PREAMBLE,
  CONSTRAINT_SEED_COMPOSE,
  ...MATERIAL_TYPES.map((type) => type.constraint),
  ...PREVIOUS_OFFICIAL_CONSTRAINT_LINES,
]);
const OFFICIAL_SUB_ITEM_TEXTS = new Set<string>(OFFICIAL_SUB_ITEM_TEXT.values());

function isOfficialLine(line: string): boolean {
  const text = line.trim().replace(/^[-*+]\s+/, "").trim();
  if (OFFICIAL_LINE_TEXTS.has(text)) return true;
  const subItem = /^[a-z]+：(.*)$/.exec(text);
  return subItem !== null && OFFICIAL_SUB_ITEM_TEXTS.has(subItem[1] ?? "");
}

/** User-rewritten official text: the parent bullet and sub-items, by module id. */
type ConstraintBlock = {
  parent: string | null;
  edited: Map<string, string>;
};

type SectionParts = {
  before: string[];
  block: ConstraintBlock | null;
  after: string[];
};

function adoptText(id: string, line: string): string {
  let text = line.trim().replace(/^[-*+]\s+/, "").trim();
  const prefix = `${id}：`;
  if (text.startsWith(prefix)) text = text.slice(prefix.length).trim();
  return text;
}

/** Migrate the retired `<!-- edges-seed:id -->` segment format. */
function parseSeedSections(lines: string[]): SectionParts {
  const before: string[] = [];
  const after: string[] = [];
  const edited = new Map<string, string>();
  let parent: string | null = null;
  const segments: { id: string; lines: string[] }[] = [];
  let segment: { id: string; lines: string[] } | undefined;
  for (const line of lines) {
    const marker = SEED_MARKER_PATTERN.exec(line);
    if (marker) {
      segment = { id: marker[1] ?? "", lines: [] };
      segments.push(segment);
    } else if (segment) segment.lines.push(line);
    else before.push(line);
  }
  for (const current of segments) {
    if (current.id !== "preamble" && !OFFICIAL_SUB_ITEM_TEXT.has(current.id)) {
      after.push(...current.lines);
      continue;
    }
    const leftover: string[] = [];
    let official = false;
    for (const line of current.lines) {
      if (isOfficialLine(line)) official = true;
      else leftover.push(line);
    }
    if (official) {
      after.push(...leftover);
      continue;
    }
    while (leftover.length && leftover[0].trim() === "") leftover.shift();
    const [first, ...rest] = leftover;
    if (first !== undefined && first.trim() !== "") {
      if (current.id === "preamble") parent = adoptText(current.id, first);
      else edited.set(current.id, adoptText(current.id, first));
    }
    after.push(...rest);
  }
  return { before, block: { parent, edited }, after };
}

/** Find the official nested list: the official parent text, or a bullet followed by `  - <id>：` lines. */
function parseNestedSection(lines: string[]): SectionParts {
  for (let index = 0; index < lines.length; index++) {
    const bullet = /^- (.*)$/.exec(lines[index] ?? "");
    if (!bullet) continue;
    const subItems: { id: string; text: string }[] = [];
    let end = index + 1;
    while (end < lines.length) {
      const sub = SUB_ITEM_PATTERN.exec(lines[end] ?? "");
      if (!sub) break;
      subItems.push({ id: sub[1] ?? "", text: (sub[2] ?? "").trim() });
      end++;
    }
    const official = isOfficialLine(lines[index] ?? "");
    if (!official && subItems.length === 0) continue;
    const edited = new Map<string, string>();
    for (const sub of subItems) {
      if (sub.text !== OFFICIAL_SUB_ITEM_TEXT.get(sub.id)) edited.set(sub.id, sub.text);
    }
    const parent = official ? null : (bullet[1] ?? "").trim();
    return { before: lines.slice(0, index), block: { parent, edited }, after: lines.slice(end) };
  }
  return { before: [], block: null, after: lines };
}

function splitAtHeading(lines: string[]): { before: string[]; after: string[] } {
  const heading = lines.findIndex(
    (line) => line.trim() === `## ${INTERNAL_SECTIONS.constraints.heading}`,
  );
  if (heading < 0) return { before: [], after: lines };
  let split = heading + 1;
  while (split < lines.length && lines[split].trim() === "") split++;
  const before = lines.slice(0, split);
  const after = lines.slice(split);
  // Keep at most one blank line between the heading and the inserted list.
  while (after.length === 0 && before.length > heading + 2 && before[before.length - 1] === "")
    before.pop();
  return { before, after };
}

function renderConstraintBlock(
  block: ConstraintBlock,
  selected: ReadonlySet<string>,
  withCompose: boolean,
): string[] {
  const lines = [`- ${block.parent ?? CONSTRAINT_SEED_PREAMBLE}`];
  for (const type of MATERIAL_TYPES) {
    const edited = block.edited.get(type.id);
    if (selected.has(type.id)) lines.push(`  - ${type.id}：${edited ?? type.constraint}`);
    else if (edited !== undefined) lines.push(`  - ${type.id}：${edited}`);
  }
  const compose = block.edited.get("compose");
  if (withCompose) lines.push(`  - compose：${compose ?? CONSTRAINT_SEED_COMPOSE}`);
  else if (compose !== undefined) lines.push(`  - compose：${compose}`);
  return lines;
}

function refreshConstraintSection(
  document: string,
  initializedTypes: readonly string[],
  withCompose: boolean,
): string {
  const start = document.indexOf(CONSTRAINTS_START);
  const end = document.indexOf(CONSTRAINTS_END);
  if (start < 0 || end < start) return document;
  const inner = document.slice(start + CONSTRAINTS_START.length, end);
  const lines = inner.split("\n");
  const parts = lines.some((line) => SEED_MARKER_PATTERN.test(line))
    ? parseSeedSections(lines)
    : parseNestedSection(lines);
  let { before, after } = parts;
  if (parts.block === null) {
    const split = splitAtHeading(after);
    before = [...before, ...split.before];
    after = split.after;
  }
  before = before.filter((line) => !isOfficialLine(line));
  after = after.filter((line) => !isOfficialLine(line));
  const block = parts.block ?? { parent: null, edited: new Map<string, string>() };
  const combined = [
    ...before,
    ...renderConstraintBlock(block, new Set(initializedTypes), withCompose),
    ...after,
  ];
  if (inner.endsWith("\n") && combined[combined.length - 1] !== "") combined.push("");
  return (
    document.slice(0, start + CONSTRAINTS_START.length) +
    combined.join("\n") +
    document.slice(end)
  );
}

export interface AgentsCreateInput extends InternalCreateInput {
  constraints?: readonly string[];
}
export interface AgentsUpdateInput extends AgentsCreateInput {}
export interface AgentsContent {
  readonly constraints: readonly string[];
  readonly localChildren: readonly Readonly<NodeReference>[];
  readonly descendantChildren: readonly Readonly<NodeReference>[];
}

export class AgentsNode extends InternalNode<AgentsCreateInput, AgentsUpdateInput> {
  override readonly type = "agents";
  #constraints: string[] = [];
  #dropCompose = false;
  #syntax = new InternalSyntax("");
  #hrefs = new Map<string, string>();

  constructor(file: string) {
    super(file);
  }

  get content(): AgentsContent {
    return {
      constraints: [...this.#constraints],
      localChildren: this.localChildren,
      descendantChildren: this.descendantChildren,
    };
  }
  get constraints(): readonly string[] {
    return [...this.#constraints];
  }

  /** Refresh the official nested constraint list for initialized scope material types. */
  refreshConstraintSeeds(initializedTypes: readonly string[], withCompose = false): boolean {
    const previous = this.body;
    const next = refreshConstraintSection(previous, initializedTypes, withCompose);
    if (next === previous) return false;
    this.body = next;
    return true;
  }

  /** Drop a legacy Compose block. The entry now lives on `.edges/compose/README.md`. */
  clearComposeSection(): this {
    this.#dropCompose = true;
    this.parse(stripComposeBlock(this.serialize()));
    return this;
  }

  protected override parseBody(markdown: string): void {
    const entries =
      markdown.includes("<!-- edges-entries-local:") ||
      markdown.includes("<!-- edges-entries-descendants:");
    const layer =
      markdown.includes("<!-- edges:start -->") ||
      markdown.includes("<!-- edges-constraints:") ||
      markdown.includes("<!-- edges-local:") ||
      markdown.includes("<!-- edges-descendants:");
    const syntax = new InternalSyntax(
      markdown,
      (href) => {
        const id = resolveEntryHref(this.path, href, entries && !layer);
        return !!id && identifyNodeType(id) !== undefined;
      },
      entries && !layer ? "entries" : "agents",
    );
    const parsed = syntax.content();
    const hrefs = new Map<string, string>();
    const references = (entries: readonly SyntaxReference[]): NodeReference[] =>
      entries.flatMap((entry) => {
        const id = resolveEntryHref(this.path, entry.target);
        if (!id) return [];
        hrefs.set(id, entry.target);
        return [{
          id,
          ...(entry.label === undefined ? {} : { name: entry.label }),
          ...(entry.description === undefined ? {} : { description: entry.description }),
        }];
      });
    const previous = {
      constraints: this.#constraints,
      syntax: this.#syntax,
      hrefs: this.#hrefs,
    };
    this.#constraints = [...parsed.constraints];
    this.#syntax = syntax;
    this.#hrefs = hrefs;
    try {
      this.replace(references(parsed.localChildren), references(parsed.descendantChildren));
    } catch (error) {
      this.#constraints = previous.constraints;
      this.#syntax = previous.syntax;
      this.#hrefs = previous.hrefs;
      throw error;
    }
  }
  #links(items: readonly NodeReference[]): SyntaxReference[] {
    return items.map((ref) => ({
      target:
        this.#hrefs.get(ref.id) ??
        relative(dirname(this.path), ref.id).split("/").map((part) => encodeURIComponent(part)).join("/"),
      ...(ref.name === undefined ? {} : { label: ref.name }),
      ...(ref.description === undefined ? {} : { description: ref.description }),
    }));
  }
  #document(): SyntaxContent {
    return {
      constraints: this.#constraints,
      localChildren: this.#links(this.locals),
      descendantChildren: this.#links(this.descendants),
      ...(this.#dropCompose ? { compose: [] } : {}),
    };
  }
  protected override serializeBody(): string {
    return this.#syntax.serialize(this.#document());
  }
  protected override sync(): void {
    for (const reference of [...this.locals, ...this.descendants]) {
      const childType = identifyNodeType(reference.id);
      const superIndex = childType === "readme"
        && basename(reference.id) === "README.md"
        && dirname(reference.id) === dirname(this.path);
      if (childType === undefined || (childType === "readme" && !isHarnessMaterial(reference.id) && !superIndex))
        throw new Error(`${this.path}: child must identify a directory entry: ${reference.id}`);
    }
    if (this.#constraints.some((value) => typeof value !== "string"))
      throw new Error(`${this.path}: constraints must be strings.`);
    this.serializeBody();
  }
  #edit(apply: () => void): void {
    const constraints = this.#constraints;
    apply();
    try {
      this.sync();
    } catch (error) {
      this.#constraints = constraints;
      throw error;
    }
  }
  override validate(): void {
    super.validate();
  }
  protected override applyInput(input: AgentsCreateInput): void {
    if (
      input.body !== undefined &&
      (input.constraints !== undefined || input.localChildren !== undefined || input.descendantChildren !== undefined)
    )
      throw new Error(`${this.path}: body conflicts with structured sections.`);
    this.#edit(() => {
      if (input.constraints !== undefined) this.#constraints = [...input.constraints];
      super.applyInput(input);
    });
  }
  setConstraints(items: readonly string[]): this {
    this.#edit(() => { this.#constraints = [...items]; });
    return this;
  }
}
