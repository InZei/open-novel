import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  fileExists,
  getWorkspacePaths,
  listChapterCodes,
  loadProjectConfig,
  readJson,
  readTextIfExists,
} from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";
import type { ChaptersLedger } from "../lib/types.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const config = await loadProjectConfig(projectRoot);
  const chapterCodes = await listChapterCodes(projectRoot);
  const chaptersLedger = await readJson<ChaptersLedger>(paths.chaptersLedger, { _schema_version: 1, chapters: [] });
  const state = await readJson(paths.stateFile, {
    current_step: "drafting",
    locked_chapter: null,
    last_check: null,
    validation_status: {},
    quick_draft_mode: false,
  });

  const chapters = await Promise.all(
    chapterCodes.map(async (chapterCode) => {
      const cardExists = await fileExists(chapterCardPath(paths, chapterCode));
      const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
      const ledgerEntry = chaptersLedger.chapters.find((chapter) => chapter.code === chapterCode);
      return {
        chapterCode,
        hasCard: cardExists,
        draftEmpty: draft.trim() === "",
        draftLevel: ledgerEntry?.draft_level ?? "rough",
        status: ledgerEntry?.status ?? "drafting",
      };
    }),
  );

  const result = {
    title: config.title,
    language: config.language,
    chapterCount: chapterCodes.length,
    chapters,
    lockedChapter: state.locked_chapter,
    quickDraftMode: Boolean(state.quick_draft_mode),
    nextStep:
      chapters.find((chapter) => !chapter.hasCard)?.chapterCode
      ?? chapters.find((chapter) => chapter.draftEmpty)?.chapterCode
      ?? chapterCodes.at(-1)
      ?? "ch001",
  };

  return booleanArg(args, "json") ? result : JSON.stringify(result, null, 2);
}
