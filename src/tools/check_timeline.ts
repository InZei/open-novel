import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterDraftPath,
  getWorkspacePaths,
  readTimelineLedger,
  readTextIfExists,
} from "../lib/project.js";
import { createIssue, reportStatus, reportSummary, writeAuditArtifacts } from "../lib/report.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import type { AuditIssue } from "../lib/types.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const humanReadable = booleanArg(args, "human-readable");
  const paths = getWorkspacePaths(projectRoot);
  const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
  const timeline = await readTimelineLedger(paths);
  const issues: AuditIssue[] = [];

  const chapterEvents = timeline.events.filter((event) => event.chapter === chapterCode);
  if (chapterEvents.length === 0) {
    issues.push(createIssue("minor", "missing_timeline_anchor", "No timeline event recorded for this chapter.", path.relative(projectRoot, paths.timelineLedger), "Record at least one timeline anchor for this chapter."));
  }

  const dateMentions = [...draft.matchAll(/\b(\d{1,2}月\d{1,2}日|\d{1,2}:\d{2})\b/g)].map((match) => match[1]!);
  const anchorText = chapterEvents.map((event) => event.timestamp ?? "").join(" ");
  for (const mention of dateMentions) {
    if (anchorText !== "" && !anchorText.includes(mention)) {
      issues.push(createIssue("minor", "timeline_mismatch", `Draft mentions ${mention}, which is not reflected in the chapter timeline anchor.`, path.relative(projectRoot, chapterDraftPath(paths, chapterCode)), "Sync the chapter timeline ledger or revise the explicit date/time mention."));
    }
  }

  const report = {
    tool: "check_timeline",
    chapterCode,
    status: reportStatus(issues),
    summary: reportSummary("check_timeline", issues),
    generatedAt: new Date().toISOString(),
    issues,
  } as const;

  const artifacts = await writeAuditArtifacts(paths.reportsTimelineDir, chapterCode, report, humanReadable);
  return {
    ...report,
    ...artifacts,
  };
}
