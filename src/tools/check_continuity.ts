import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  fileExists,
  getWorkspacePaths,
  parseCardField,
  parseSectionBullets,
  readJson,
  readTextIfExists,
  sceneCardsPath,
} from "../lib/project.js";
import { createIssue, reportStatus, reportSummary, writeAuditArtifacts } from "../lib/report.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import type { AuditIssue, ChaptersLedger } from "../lib/types.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const humanReadable = booleanArg(args, "human-readable");
  const paths = getWorkspacePaths(projectRoot);
  const issues: AuditIssue[] = [];
  const cardPath = chapterCardPath(paths, chapterCode);
  const scenePath = sceneCardsPath(paths, chapterCode);
  const draftPath = chapterDraftPath(paths, chapterCode);
  const card = await readTextIfExists(cardPath);
  const draft = await readTextIfExists(draftPath);
  const chapters = await readJson<ChaptersLedger>(paths.chaptersLedger, { _schema_version: 1, chapters: [] });
  const draftLevel = chapters.chapters.find((chapter) => chapter.code === chapterCode)?.draft_level ?? "rough";

  if (!(await fileExists(cardPath)) && draftLevel !== "sandbox") {
    issues.push(createIssue("major", "missing_chapter_card", "Formal chapter is missing a chapter card.", path.relative(projectRoot, cardPath), "Create a chapter card before promoting this draft."));
  }
  if (draft.trim() === "") {
    issues.push(createIssue("critical", "empty_draft", "Draft is empty.", path.relative(projectRoot, draftPath), "Write or import a candidate draft before running continuity."));
  }
  if (draftLevel !== "sandbox" && !(await fileExists(scenePath))) {
    issues.push(createIssue("minor", "missing_scene_cards", "Scene cards are missing for this chapter.", path.relative(projectRoot, scenePath), "Generate or backfill scene cards before polishing."));
  }
  const mustInclude = parseSectionBullets(card, "Must Include");
  for (const required of mustInclude) {
    if (!draft.includes(required)) {
      issues.push(createIssue("major", "missing_required_element", `Draft does not reference required element: ${required}`, path.relative(projectRoot, draftPath), `Add or adapt a scene so the draft covers: ${required}`));
    }
  }

  const pov = parseCardField(card, "POV");
  if (pov && !draft.includes(pov)) {
    issues.push(createIssue("minor", "pov_presence", `POV character ${pov} is not explicitly mentioned in the draft.`, path.relative(projectRoot, draftPath), `Check whether the POV anchor for ${pov} is clear enough in the text.`));
  }

  const report = {
    tool: "check_continuity",
    chapterCode,
    status: reportStatus(issues),
    summary: reportSummary("check_continuity", issues),
    generatedAt: new Date().toISOString(),
    issues,
  } as const;

  const artifacts = await writeAuditArtifacts(paths.reportsContinuityDir, chapterCode, report, humanReadable);
  return {
    ...report,
    ...artifacts,
  };
}
