import { parseArgs } from "../lib/args.js";
import { getWorkspacePaths, listChapterCodes, readChaptersLedger, readNovelState, readTextIfExists } from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const chapterCodes = await listChapterCodes(projectRoot);
  const chapters = await readChaptersLedger(paths);
  const state = await readNovelState(paths);

  const items = await Promise.all(
    chapterCodes.map(async (chapterCode) => {
      const ledgerEntry = chapters.chapters.find((chapter) => chapter.code === chapterCode);
      const styleMetrics = await readTextIfExists(`${paths.reportsProgressDir}/${chapterCode}_style_metrics.json`);
      return {
        chapterCode,
        draftLevel: ledgerEntry?.draft_level ?? "rough",
        status: ledgerEntry?.status ?? "drafting",
        styleMetricsAvailable: styleMetrics.trim() !== "",
      };
    }),
  );

  return {
    chapterCount: chapterCodes.length,
    currentStep: state.current_step,
    lockedChapter: state.locked_chapter,
    quickDraftMode: state.quick_draft_mode,
    validationStatus: state.validation_status,
    chapters: items,
  };
}
