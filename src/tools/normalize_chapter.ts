import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  fileExists,
  getWorkspacePaths,
  readNovelState,
  readTextIfExists,
  updateChapterLedger,
  writeNovelState,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import { main as runBackfillSceneCards } from "./backfill_scene_cards.js";
import { main as runChapterContext } from "./chapter_context.js";
import { main as runCheckContinuity } from "./check_continuity.js";
import { main as runCheckPov } from "./check_pov.js";
import { main as runCheckStyleMetrics } from "./check_style_metrics.js";
import { main as runCheckTimeline } from "./check_timeline.js";
import { main as runCreateChapterCard } from "./create_chapter_card.js";
import { main as runCreateSceneCards } from "./create_scene_cards.js";
import { main as runReportProgress } from "./report_progress.js";

function collectIssues(result: unknown): Array<{ severity?: string }> {
  if (typeof result !== "object" || result === null || !("issues" in result)) {
    return [];
  }
  const issues = (result as { issues?: unknown }).issues;
  return Array.isArray(issues) ? (issues as Array<{ severity?: string }>) : [];
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const humanReadable = booleanArg(args, "human-readable");
  const forceBackfill = booleanArg(args, "backfill");
  const paths = getWorkspacePaths(projectRoot);
  const cardPath = chapterCardPath(paths, chapterCode);
  const draftContent = await readTextIfExists(chapterDraftPath(paths, chapterCode));

  const createdCard =
    !(await fileExists(cardPath))
      ? await runCreateChapterCard(["--project", projectRoot, "--chapter", chapterCode])
      : null;

  const context = await runChapterContext(["--project", projectRoot, "--chapter", chapterCode]);

  let sceneAction: unknown;
  if (forceBackfill || draftContent.trim() !== "") {
    sceneAction = await runBackfillSceneCards(["--project", projectRoot, "--chapter", chapterCode]);
  } else {
    sceneAction = await runCreateSceneCards(["--project", projectRoot, "--chapter", chapterCode]);
  }

  const [pov, timeline, continuity, styleMetrics] = await Promise.all([
    runCheckPov(["--project", projectRoot, "--chapter", chapterCode, ...(humanReadable ? ["--human-readable"] : [])]),
    runCheckTimeline(["--project", projectRoot, "--chapter", chapterCode, ...(humanReadable ? ["--human-readable"] : [])]),
    runCheckContinuity(["--project", projectRoot, "--chapter", chapterCode, ...(humanReadable ? ["--human-readable"] : [])]),
    runCheckStyleMetrics(["--project", projectRoot, "--chapter", chapterCode]),
  ]);

  const issues = [...collectIssues(pov), ...collectIssues(timeline), ...collectIssues(continuity)];
  const validationStatus = issues.some((issue) => issue.severity === "critical" || issue.severity === "major") ? "fail" : "pass";
  const draftLevel = validationStatus === "pass" ? "solid" : "rough";

  await updateChapterLedger(projectRoot, chapterCode, {
    draft_level: draftLevel,
    last_synced_at: new Date().toISOString(),
  });

  const state = await readNovelState(paths);
  state.current_step = "normalized";
  state.locked_chapter = chapterCode;
  state.quick_draft_mode = false;
  state.last_check = new Date().toISOString();
  state.validation_status[chapterCode] = validationStatus;
  await writeNovelState(paths, state);

  const progress = await runReportProgress(["--project", projectRoot]);

  return {
    chapterCode,
    createdCard,
    context,
    sceneAction,
    pov,
    timeline,
    continuity,
    styleMetrics,
    validationStatus,
    draftLevel,
    progress,
  };
}
