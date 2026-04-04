import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterDraftPath,
  getWorkspacePaths,
  readForeshadowingLedger,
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
  const threads = await readForeshadowingLedger(paths);
  const issues: AuditIssue[] = [];

  for (const thread of threads.threads.filter((item) => item.status === "open")) {
    const keyword = thread.setup.slice(0, 12);
    if (thread.payoff_chapter === chapterCode && !draft.includes(keyword)) {
      issues.push(createIssue("major", "missing_payoff", `Open thread "${thread.setup}" is scheduled to pay off here but is not referenced.`, path.relative(projectRoot, chapterDraftPath(paths, chapterCode)), `Either pay off the thread or move its payoff chapter.`));
    }
  }

  const report = {
    tool: "check_foreshadowing",
    chapterCode,
    status: reportStatus(issues),
    summary: reportSummary("check_foreshadowing", issues),
    generatedAt: new Date().toISOString(),
    issues,
  } as const;

  const artifacts = await writeAuditArtifacts(paths.reportsForeshadowingDir, chapterCode, report, humanReadable);
  return {
    ...report,
    ...artifacts,
  };
}
