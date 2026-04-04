import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import { getWorkspacePaths, readJson } from "../lib/project.js";
import { createIssue, reportStatus, reportSummary, writeAuditArtifacts } from "../lib/report.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import type { AuditIssue, StyleMetrics } from "../lib/types.js";
import { main as runCheckContinuity } from "./check_continuity.js";
import { main as runCheckPov } from "./check_pov.js";
import { main as runCheckStyleMetrics } from "./check_style_metrics.js";
import { main as runCheckTimeline } from "./check_timeline.js";

function collectIssues(result: unknown): AuditIssue[] {
  if (typeof result !== "object" || result === null || !("issues" in result)) {
    return [];
  }
  const issues = (result as { issues?: unknown }).issues;
  return Array.isArray(issues) ? (issues as AuditIssue[]) : [];
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const humanReadable = booleanArg(args, "human-readable");
  const paths = getWorkspacePaths(projectRoot);

  const [pov, timeline, continuity, styleRun] = await Promise.all([
    runCheckPov(["--project", projectRoot, "--chapter", chapterCode]),
    runCheckTimeline(["--project", projectRoot, "--chapter", chapterCode]),
    runCheckContinuity(["--project", projectRoot, "--chapter", chapterCode]),
    runCheckStyleMetrics(["--project", projectRoot, "--chapter", chapterCode]),
  ]);

  const issues: AuditIssue[] = [
    ...collectIssues(pov),
    ...collectIssues(timeline),
    ...collectIssues(continuity),
  ];

  const stylePath =
    typeof styleRun === "object" && styleRun !== null && "reportPath" in styleRun && typeof (styleRun as { reportPath: unknown }).reportPath === "string"
      ? (styleRun as { reportPath: string }).reportPath
      : `${paths.reportsProgressDir}/${chapterCode}_style_metrics.json`;
  const style = await readJson<StyleMetrics | null>(stylePath, null);

  if (style !== null) {
    if (style.openingRiskSignals.length > 0) {
      issues.push(
        createIssue(
          "major",
          "weak_opening",
          `Opening shows weak-start signals: ${style.openingRiskSignals.join(", ")}.`,
          path.relative(projectRoot, stylePath),
          "Rewrite the first 1-3 paragraphs so pressure starts earlier.",
        ),
      );
    }
    if (style.textLength >= 300 && style.openingHookSignals.length === 0) {
      issues.push(
        createIssue(
          "minor",
          "opening_hook_missing",
          "Opening does not show a clear hook signal.",
          path.relative(projectRoot, stylePath),
          "Add pressure, abnormality, conflict, or a question in the opening paragraphs.",
        ),
      );
    }
    if (style.textLength >= 300 && style.endingHookSignals.length === 0) {
      issues.push(
        createIssue(
          "minor",
          "ending_hook_missing",
          "Ending does not show a clear forward-pull signal.",
          path.relative(projectRoot, stylePath),
          "Revise the chapter ending so the next chapter feels necessary.",
        ),
      );
    }
  }

  const priority = [...issues]
    .sort((left, right) => {
      const order = { critical: 0, major: 1, minor: 2 };
      return order[left.severity] - order[right.severity];
    })
    .slice(0, 5);

  const report = {
    tool: "review_chapter",
    chapterCode,
    status: reportStatus(issues),
    summary: reportSummary("review_chapter", issues),
    generatedAt: new Date().toISOString(),
    issues,
  } as const;

  const artifacts = await writeAuditArtifacts(paths.reportsProgressDir, `${chapterCode}_review`, report, humanReadable);

  return {
    ...report,
    ...artifacts,
    priority,
    message: issues.length === 0 ? "Chapter review passed." : "Review complete. Fix the priority issues first.",
  };
}
