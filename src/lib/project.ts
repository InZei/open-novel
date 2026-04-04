import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  arcsTemplate,
  bibleChangelogTemplate,
  chapterCardTemplate,
  draftTemplate,
  novelYamlTemplate,
  premiseTemplate,
  sceneCardsTemplate,
  styleGuideTemplate,
  themesTemplate,
  timelineTemplate,
  worldTemplate,
} from "./templates.js";
import type {
  ChaptersLedger,
  CharacterLedger,
  DraftLevel,
  ForeshadowingLedger,
  NovelConfig,
  NovelState,
  TimelineLedger,
  WorkspacePaths,
} from "./types.js";

export function getWorkspacePaths(root: string): WorkspacePaths {
  const stateDir = path.join(root, ".novel");
  const reportsDir = path.join(root, "reports");
  const ledgersDir = path.join(stateDir, "ledgers");
  return {
    root,
    novelYaml: path.join(root, "novel.yaml"),
    bibleDir: path.join(root, "bible"),
    outlineDir: path.join(root, "outline"),
    outlineChaptersDir: path.join(root, "outline", "chapters"),
    outlineScenesDir: path.join(root, "outline", "scenes"),
    draftsDir: path.join(root, "drafts"),
    reportsDir,
    reportsContinuityDir: path.join(reportsDir, "continuity"),
    reportsPovDir: path.join(reportsDir, "pov"),
    reportsTimelineDir: path.join(reportsDir, "timeline"),
    reportsForeshadowingDir: path.join(reportsDir, "foreshadowing"),
    reportsProgressDir: path.join(reportsDir, "progress"),
    stateDir,
    contextBundlesDir: path.join(stateDir, "context_bundles"),
    ledgersDir,
    revisionsDir: path.join(stateDir, "revisions"),
    runsDir: path.join(stateDir, "runs"),
    stateFile: path.join(stateDir, "state.json"),
    charactersLedger: path.join(ledgersDir, "characters.json"),
    timelineLedger: path.join(ledgersDir, "timeline.json"),
    foreshadowingLedger: path.join(ledgersDir, "foreshadowing.json"),
    chaptersLedger: path.join(ledgersDir, "chapters.json"),
    itemsLedger: path.join(ledgersDir, "items.json"),
    worldRulesLedger: path.join(ledgersDir, "world_rules.json"),
  };
}

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(directory: string): Promise<void> {
  await mkdir(directory, { recursive: true });
}

export async function writeText(filePath: string, content: string): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, content, "utf8");
}

export async function readText(filePath: string): Promise<string> {
  return readFile(filePath, "utf8");
}

export async function readTextIfExists(filePath: string): Promise<string> {
  return (await fileExists(filePath)) ? readFile(filePath, "utf8") : "";
}

export async function writeJson<T>(filePath: string, value: T): Promise<void> {
  await writeText(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  if (!(await fileExists(filePath))) {
    return fallback;
  }
  return JSON.parse(await readFile(filePath, "utf8")) as T;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertSchemaVersion(value: Record<string, unknown>, filePath: string): void {
  assert(value._schema_version === 1, `Invalid or missing _schema_version in ${filePath}`);
}

export function defaultNovelState(): NovelState {
  return {
    current_step: "project_initialized",
    locked_chapter: null,
    last_check: null,
    validation_status: {},
    quick_draft_mode: false,
  };
}

export function validateNovelState(value: unknown, filePath: string): NovelState {
  assert(isRecord(value), `Invalid state payload in ${filePath}`);
  assert(typeof value.current_step === "string", `Missing current_step in ${filePath}`);
  assert(value.locked_chapter === null || typeof value.locked_chapter === "string", `Invalid locked_chapter in ${filePath}`);
  assert(value.last_check === null || typeof value.last_check === "string", `Invalid last_check in ${filePath}`);
  assert(isRecord(value.validation_status), `Invalid validation_status in ${filePath}`);
  assert(typeof value.quick_draft_mode === "boolean", `Invalid quick_draft_mode in ${filePath}`);
  return {
    current_step: value.current_step,
    locked_chapter: value.locked_chapter,
    last_check: value.last_check,
    validation_status: Object.fromEntries(Object.entries(value.validation_status).map(([key, nested]) => [key, String(nested)])),
    quick_draft_mode: value.quick_draft_mode,
  };
}

export function validateCharacterLedger(value: unknown, filePath: string): CharacterLedger {
  assert(isRecord(value), `Invalid characters ledger in ${filePath}`);
  assertSchemaVersion(value, filePath);
  assert(Array.isArray(value.characters), `Missing characters array in ${filePath}`);
  return value as unknown as CharacterLedger;
}

export function validateTimelineLedger(value: unknown, filePath: string): TimelineLedger {
  assert(isRecord(value), `Invalid timeline ledger in ${filePath}`);
  assertSchemaVersion(value, filePath);
  assert(Array.isArray(value.events), `Missing events array in ${filePath}`);
  return value as unknown as TimelineLedger;
}

export function validateForeshadowingLedger(value: unknown, filePath: string): ForeshadowingLedger {
  assert(isRecord(value), `Invalid foreshadowing ledger in ${filePath}`);
  assertSchemaVersion(value, filePath);
  assert(Array.isArray(value.threads), `Missing threads array in ${filePath}`);
  return value as unknown as ForeshadowingLedger;
}

export function validateChaptersLedger(value: unknown, filePath: string): ChaptersLedger {
  assert(isRecord(value), `Invalid chapters ledger in ${filePath}`);
  assertSchemaVersion(value, filePath);
  assert(Array.isArray(value.chapters), `Missing chapters array in ${filePath}`);
  return value as unknown as ChaptersLedger;
}

export async function readNovelState(paths: WorkspacePaths): Promise<NovelState> {
  const raw = await readJson(paths.stateFile, defaultNovelState());
  return validateNovelState(raw, paths.stateFile);
}

export async function writeNovelState(paths: WorkspacePaths, state: NovelState): Promise<void> {
  await writeJson(paths.stateFile, validateNovelState(state, paths.stateFile));
}

export async function readCharacterLedger(paths: WorkspacePaths): Promise<CharacterLedger> {
  const raw = await readJson<CharacterLedger>(paths.charactersLedger, { _schema_version: 1, characters: [] });
  return validateCharacterLedger(raw, paths.charactersLedger);
}

export async function writeCharacterLedger(paths: WorkspacePaths, ledger: CharacterLedger): Promise<void> {
  await writeJson(paths.charactersLedger, validateCharacterLedger(ledger, paths.charactersLedger));
}

export async function readTimelineLedger(paths: WorkspacePaths): Promise<TimelineLedger> {
  const raw = await readJson<TimelineLedger>(paths.timelineLedger, { _schema_version: 1, events: [] });
  return validateTimelineLedger(raw, paths.timelineLedger);
}

export async function writeTimelineLedger(paths: WorkspacePaths, ledger: TimelineLedger): Promise<void> {
  await writeJson(paths.timelineLedger, validateTimelineLedger(ledger, paths.timelineLedger));
}

export async function readForeshadowingLedger(paths: WorkspacePaths): Promise<ForeshadowingLedger> {
  const raw = await readJson<ForeshadowingLedger>(paths.foreshadowingLedger, { _schema_version: 1, threads: [] });
  return validateForeshadowingLedger(raw, paths.foreshadowingLedger);
}

export async function writeForeshadowingLedger(paths: WorkspacePaths, ledger: ForeshadowingLedger): Promise<void> {
  await writeJson(paths.foreshadowingLedger, validateForeshadowingLedger(ledger, paths.foreshadowingLedger));
}

export async function readChaptersLedger(paths: WorkspacePaths): Promise<ChaptersLedger> {
  const raw = await readJson<ChaptersLedger>(paths.chaptersLedger, { _schema_version: 1, chapters: [] });
  return validateChaptersLedger(raw, paths.chaptersLedger);
}

export async function writeChaptersLedger(paths: WorkspacePaths, ledger: ChaptersLedger): Promise<void> {
  await writeJson(paths.chaptersLedger, validateChaptersLedger(ledger, paths.chaptersLedger));
}

export async function findProjectRoot(startPath: string): Promise<string> {
  let current = path.resolve(startPath);
  while (true) {
    if (await fileExists(path.join(current, "novel.yaml"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error(`No novel project found from ${startPath}`);
    }
    current = parent;
  }
}

export async function loadProjectConfig(projectRoot: string): Promise<NovelConfig> {
  const raw = await readText(path.join(projectRoot, "novel.yaml"));
  const title = /title:\s*(.+)/.exec(raw)?.[1]?.trim() ?? path.basename(projectRoot);
  const language = /language:\s*(.+)/.exec(raw)?.[1]?.trim() ?? "zh-CN";
  return { title, language };
}

export function chapterDraftPath(paths: WorkspacePaths, chapterCode: string): string {
  return path.join(paths.draftsDir, `${chapterCode}_draft.md`);
}

export function chapterCardPath(paths: WorkspacePaths, chapterCode: string): string {
  return path.join(paths.outlineChaptersDir, `${chapterCode}.md`);
}

export function sceneCardsPath(paths: WorkspacePaths, chapterCode: string): string {
  return path.join(paths.outlineScenesDir, `${chapterCode}.md`);
}

export async function listChapterCodes(projectRoot: string): Promise<string[]> {
  const paths = getWorkspacePaths(projectRoot);
  const names = new Set<string>();

  for (const directory of [paths.outlineChaptersDir, paths.draftsDir]) {
    if (!(await fileExists(directory))) {
      continue;
    }
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) {
        continue;
      }
      names.add(entry.name.replace(/_draft\.md$/, "").replace(/\.md$/, ""));
    }
  }

  return [...names].sort((left, right) => extractChapterNumber(left) - extractChapterNumber(right) || left.localeCompare(right));
}

export function extractChapterNumber(chapterCode: string): number {
  const match = /(\d+)/.exec(chapterCode);
  return match ? Number.parseInt(match[1]!, 10) : Number.MAX_SAFE_INTEGER;
}

export function summarizeText(text: string, maxLength = 220): string {
  const paragraph = text
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .find((block) => block !== "" && !block.startsWith("#"));
  if (!paragraph) {
    return "";
  }
  return paragraph.length <= maxLength ? paragraph : `${paragraph.slice(0, maxLength - 1)}…`;
}

export function parseCardField(cardContent: string, field: string): string {
  const match = new RegExp(`^${field}:\\s*(.+)$`, "mi").exec(cardContent);
  return match?.[1]?.trim() ?? "";
}

export function parseSectionBullets(content: string, heading: string): string[] {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^## ${escaped}\\s*$([\\s\\S]*?)(?=^## |$)`, "m").exec(content);
  if (!match?.[1]) {
    return [];
  }
  return match[1]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim())
    .filter((line) => line !== "" && line !== "TBD");
}

export async function ensureProjectInitialized(root: string, title: string, language: string): Promise<WorkspacePaths> {
  const projectRoot = path.resolve(root);
  const paths = getWorkspacePaths(projectRoot);

  const directories = [
    paths.bibleDir,
    path.join(paths.bibleDir, "characters"),
    path.join(paths.bibleDir, "factions"),
    path.join(paths.bibleDir, "items"),
    path.join(paths.bibleDir, "locations"),
    paths.outlineChaptersDir,
    paths.outlineScenesDir,
    paths.draftsDir,
    paths.reportsContinuityDir,
    paths.reportsPovDir,
    paths.reportsTimelineDir,
    paths.reportsForeshadowingDir,
    paths.reportsProgressDir,
    paths.contextBundlesDir,
    paths.ledgersDir,
    paths.revisionsDir,
    paths.runsDir,
  ];
  await Promise.all(directories.map((directory) => ensureDir(directory)));

  await Promise.all([
    writeText(paths.novelYaml, novelYamlTemplate(title, language)),
    writeText(path.join(paths.bibleDir, "premise.md"), premiseTemplate()),
    writeText(path.join(paths.bibleDir, "themes.md"), themesTemplate()),
    writeText(path.join(paths.bibleDir, "style-guide.md"), styleGuideTemplate()),
    writeText(path.join(paths.bibleDir, "world.md"), worldTemplate()),
    writeText(path.join(paths.bibleDir, "changelog.md"), bibleChangelogTemplate()),
    writeText(path.join(paths.outlineDir, "story-setup.md"), "# Story Setup\n\n- Protagonist: TBD\n- Goal: TBD\n- Core Conflict: TBD\n- Ending Direction: TBD\n"),
    writeText(path.join(paths.outlineDir, "arcs.md"), arcsTemplate()),
    writeText(path.join(paths.outlineDir, "book-outline.md"), "# Book Outline\n\n## Act 1\n- TBD\n"),
    writeText(path.join(paths.outlineDir, "chapter-roadmap.md"), "# Chapter Roadmap\n\n- TBD\n"),
    writeText(path.join(paths.outlineDir, "timeline.md"), timelineTemplate()),
    writeText(chapterCardPath(paths, "ch001"), chapterCardTemplate("ch001")),
    writeText(sceneCardsPath(paths, "ch001"), sceneCardsTemplate("ch001")),
    writeText(chapterDraftPath(paths, "ch001"), draftTemplate("ch001")),
    writeCharacterLedger(paths, { _schema_version: 1, characters: [] }),
    writeTimelineLedger(paths, { _schema_version: 1, events: [] }),
    writeForeshadowingLedger(paths, { _schema_version: 1, threads: [] }),
    writeChaptersLedger(paths, {
      _schema_version: 1,
      chapters: [{ code: "ch001", status: "drafting", draft_level: "rough", last_synced_at: new Date().toISOString() }],
    }),
    writeJson(paths.itemsLedger, { _schema_version: 1, items: [] }),
    writeJson(paths.worldRulesLedger, { _schema_version: 1, rules: [] }),
    writeNovelState(paths, defaultNovelState()),
  ]);

  return paths;
}

export async function ensureChapterLedgerEntry(projectRoot: string, chapterCode: string, draftLevel: DraftLevel = "rough"): Promise<ChaptersLedger> {
  const paths = getWorkspacePaths(projectRoot);
  const ledger = await readChaptersLedger(paths);
  if (!ledger.chapters.some((chapter) => chapter.code === chapterCode)) {
    ledger.chapters.push({
      code: chapterCode,
      status: "drafting",
      draft_level: draftLevel,
      last_synced_at: new Date().toISOString(),
    });
    ledger.chapters.sort((left, right) => extractChapterNumber(left.code) - extractChapterNumber(right.code));
    await writeChaptersLedger(paths, ledger);
  }
  return ledger;
}

export async function updateChapterLedger(
  projectRoot: string,
  chapterCode: string,
  update: Partial<ChaptersLedger["chapters"][number]>,
): Promise<ChaptersLedger["chapters"][number]> {
  const paths = getWorkspacePaths(projectRoot);
  const ledger = await ensureChapterLedgerEntry(projectRoot, chapterCode);
  const index = ledger.chapters.findIndex((chapter) => chapter.code === chapterCode);
  const current = ledger.chapters[index]!;
  const next = { ...current, ...update };
  ledger.chapters[index] = next;
  await writeChaptersLedger(paths, ledger);
  return next;
}
