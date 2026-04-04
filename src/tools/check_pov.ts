import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  getWorkspacePaths,
  parseCardField,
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
  const card = await readTextIfExists(chapterCardPath(paths, chapterCode));
  const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
  const issues: AuditIssue[] = [];
  const pov = parseCardField(card, "POV");

  if (!pov) {
    issues.push(createIssue("major", "missing_pov", "POV is not defined in the chapter card.", path.relative(projectRoot, chapterCardPath(paths, chapterCode)), "Set a POV in the chapter card before polishing the chapter."));
  }

  const foreignThoughts = [...draft.matchAll(/([^\s，。、“”]{2,})心想/g)].map((match) => match[1]!);
  for (const subject of foreignThoughts) {
    if (pov && subject !== pov) {
      issues.push(createIssue("major", "foreign_internality", `Possible POV leak: ${subject}心想`, path.relative(projectRoot, chapterDraftPath(paths, chapterCode)), `Rewrite the sentence so ${subject}'s interiority is shown indirectly or filtered through ${pov}.`));
    }
  }

  if (/忽然明白自己从一开始就/.test(draft)) {
    issues.push(createIssue("minor", "emotion_jump", "Possible abrupt emotional leap detected.", path.relative(projectRoot, chapterDraftPath(paths, chapterCode)), "Add a transition beat so the emotional turn feels earned."));
  }

  const report = {
    tool: "check_pov",
    chapterCode,
    status: reportStatus(issues),
    summary: reportSummary("check_pov", issues),
    generatedAt: new Date().toISOString(),
    issues,
  } as const;

  const artifacts = await writeAuditArtifacts(paths.reportsPovDir, chapterCode, report, humanReadable);
  return {
    ...report,
    ...artifacts,
  };
}
