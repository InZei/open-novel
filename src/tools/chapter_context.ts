import path from "node:path";

import { booleanArg, optionalStringArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  extractChapterNumber,
  fileExists,
  ensureChapterLedgerEntry,
  getWorkspacePaths,
  listChapterCodes,
  loadProjectConfig,
  parseCardField,
  readCharacterLedger,
  readChaptersLedger,
  readForeshadowingLedger,
  readNovelState,
  readTextIfExists,
  readTimelineLedger,
  summarizeText,
  updateChapterLedger,
  writeJson,
  writeNovelState,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

function previousChapterCode(chapterCodes: string[], chapterCode: string): string | undefined {
  const sorted = [...chapterCodes].sort((left, right) => extractChapterNumber(left) - extractChapterNumber(right));
  const index = sorted.indexOf(chapterCode);
  return index > 0 ? sorted[index - 1] : undefined;
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const quickDraft = booleanArg(args, "quick-draft");
  const goal = optionalStringArg(args, "goal", "");
  const paths = getWorkspacePaths(projectRoot);
  const config = await loadProjectConfig(projectRoot);
  const chapterCodes = await listChapterCodes(projectRoot);
  const previous = previousChapterCode(chapterCodes, chapterCode);
  await ensureChapterLedgerEntry(projectRoot, chapterCode, quickDraft ? "sandbox" : "rough");
  const cardPath = chapterCardPath(paths, chapterCode);
  const cardContent = await readTextIfExists(cardPath);
  const previousDraft = previous ? await readTextIfExists(chapterDraftPath(paths, previous)) : "";
  const characters = await readCharacterLedger(paths);
  const timeline = await readTimelineLedger(paths);
  const foreshadowing = await readForeshadowingLedger(paths);
  const chapters = await readChaptersLedger(paths);
  const state = await readNovelState(paths);

  const preflight = [
    !(await fileExists(cardPath)) ? `Missing chapter card: ${path.relative(projectRoot, cardPath)}` : "",
    timeline.events.length === 0 ? "Timeline ledger has no events yet." : "",
    chapters.chapters.length === 0 ? "Chapters ledger is empty." : "",
  ].filter((issue) => issue !== "");

  const activeCharacters = characters.characters.slice(0, 5).map((character) => ({
    id: character.id,
    location: character.current_state?.location ?? "unknown",
    mood: character.current_state?.mood ?? "unknown",
  }));

  const bundle = {
    chapter_code: chapterCode,
    project_title: config.title,
    goal,
    quick_draft_mode: quickDraft,
    prev_summary: summarizeText(previousDraft) || "No previous chapter summary available.",
    active_characters: activeCharacters,
    pending_foreshadowing: foreshadowing.threads.filter((thread) => thread.status === "open").slice(0, 5).map((thread) => thread.setup),
    timeline_anchor: timeline.events.findLast((event) => event.chapter === previous || event.chapter === chapterCode)?.timestamp ?? "",
    style_snippet: "Use concrete sensory anchors, keep exposition controlled, prefer subtext over direct explanation.",
    pov: parseCardField(cardContent, "POV") || chapters.chapters.find((chapter) => chapter.code === chapterCode)?.pov || "",
    preflight,
  };

  const manifest = {
    chapterCode,
    usedFiles: [
      path.relative(projectRoot, cardPath),
      previous ? path.relative(projectRoot, chapterDraftPath(paths, previous)) : "",
      path.relative(projectRoot, paths.charactersLedger),
      path.relative(projectRoot, paths.timelineLedger),
      path.relative(projectRoot, paths.foreshadowingLedger),
    ].filter((value) => value !== ""),
    bundlePath: path.relative(projectRoot, path.join(paths.contextBundlesDir, `${chapterCode}.json`)),
    preflight,
  };

  const bundlePath = path.join(paths.contextBundlesDir, `${chapterCode}.json`);
  const manifestPath = path.join(paths.runsDir, `${chapterCode}_context_manifest.json`);
  await Promise.all([writeJson(bundlePath, bundle), writeJson(manifestPath, manifest)]);
  await updateChapterLedger(projectRoot, chapterCode, {
    draft_level: quickDraft ? "sandbox" : chapters.chapters.find((chapter) => chapter.code === chapterCode)?.draft_level ?? "rough",
  });
  await writeNovelState(paths, {
    ...state,
    current_step: quickDraft ? "quick_draft" : "context_ready",
    locked_chapter: chapterCode,
    quick_draft_mode: quickDraft,
  });

  return {
    chapterCode,
    bundlePath,
    manifestPath,
    preflight,
  };
}
