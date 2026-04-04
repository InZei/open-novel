import path from "node:path";

import { booleanArg, optionalStringArg, parseArgs, requireStringArg } from "../lib/args.js";
import {
  chapterDraftPath,
  getWorkspacePaths,
  readNovelState,
  readText,
  readTextIfExists,
  updateChapterLedger,
  writeNovelState,
  writeText,
} from "../lib/project.js";
import { createRevisionId, writeRevisionSnapshot } from "../lib/revision.js";
import { main as runContinuityCheck } from "./check_continuity.js";
import { main as runPovCheck } from "./check_pov.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const fromPath = path.resolve(requireStringArg(args, "from"));
  const draftLevel = optionalStringArg(args, "draft-level", "");
  const summary = optionalStringArg(args, "summary", `Apply patch for ${chapterCode}`);
  const dryRun = booleanArg(args, "dry-run");
  const paths = getWorkspacePaths(projectRoot);
  const draftPath = chapterDraftPath(paths, chapterCode);
  const before = await readTextIfExists(draftPath);
  const after = await readText(fromPath);
  const revisionId = createRevisionId();

  if (dryRun) {
    return {
      chapterCode,
      draftPath,
      fromPath,
      changed: before !== after,
      message: `Dry run complete for ${chapterCode}.`,
    };
  }

  const revisionDir = await writeRevisionSnapshot(paths.revisionsDir, revisionId, chapterCode, before, after, summary);
  await writeText(draftPath, after);

  const state = await readNovelState(paths);
  state.current_step = "drafting";
  state.locked_chapter = chapterCode;
  state.validation_status[chapterCode] = "pending";
  await writeNovelState(paths, state);

  const ledgerUpdate: {
    draft_level?: "sandbox" | "rough" | "solid" | "polished";
    last_synced_revision: string;
    last_synced_at: string;
  } = {
    last_synced_revision: revisionId,
    last_synced_at: new Date().toISOString(),
  };
  if (draftLevel === "sandbox" || draftLevel === "rough" || draftLevel === "solid" || draftLevel === "polished") {
    ledgerUpdate.draft_level = draftLevel;
  }
  await updateChapterLedger(projectRoot, chapterCode, ledgerUpdate);

  const [povReport, continuityReport] = await Promise.all([
    runPovCheck(["--project", projectRoot, "--chapter", chapterCode]),
    runContinuityCheck(["--project", projectRoot, "--chapter", chapterCode]),
  ]);
  const povIssues =
    typeof povReport === "object" && povReport !== null && "issues" in povReport && Array.isArray((povReport as { issues: unknown[] }).issues)
      ? (povReport as { issues: Array<{ severity?: string }> }).issues
      : [];
  const continuityIssues =
    typeof continuityReport === "object" && continuityReport !== null && "issues" in continuityReport && Array.isArray((continuityReport as { issues: unknown[] }).issues)
      ? (continuityReport as { issues: Array<{ severity?: string }> }).issues
      : [];
  const recheckStatus = [...povIssues, ...continuityIssues].some((issue) => issue.severity === "critical" || issue.severity === "major")
    ? "fail"
    : "pass";
  const nextState = await readNovelState(paths);
  nextState.current_step = "draft_applied";
  nextState.locked_chapter = chapterCode;
  nextState.last_check = new Date().toISOString();
  nextState.validation_status[chapterCode] = recheckStatus;
  if (draftLevel === "solid" || draftLevel === "polished") {
    nextState.quick_draft_mode = false;
  }
  await writeNovelState(paths, nextState);

  return {
    chapterCode,
    draftPath,
    revisionId,
    revisionDir,
    recheckStatus,
    message: `Applied candidate draft to ${chapterCode}.`,
  };
}
