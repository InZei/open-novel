import path from "node:path";

import { writeJson, writeText } from "./project.js";
import type { AuditIssue, AuditReport, Severity } from "./types.js";

export function createIssue(
  severity: Severity,
  type: string,
  msg: string,
  location?: string,
  suggested_fix_prompt?: string,
): AuditIssue {
  const issue: AuditIssue = { severity, type, msg };
  if (location !== undefined) {
    issue.location = location;
  }
  if (suggested_fix_prompt !== undefined) {
    issue.suggested_fix_prompt = suggested_fix_prompt;
  }
  return issue;
}

export function reportStatus(issues: AuditIssue[]): AuditReport["status"] {
  if (issues.some((issue) => issue.severity === "critical" || issue.severity === "major")) {
    return "fail";
  }
  if (issues.length > 0) {
    return "warn";
  }
  return "pass";
}

export async function writeAuditArtifacts(
  reportDirectory: string,
  fileStem: string,
  report: AuditReport,
  humanReadable: boolean,
): Promise<{ jsonPath: string; markdownPath?: string }> {
  const jsonPath = path.join(reportDirectory, `${fileStem}.json`);
  await writeJson(jsonPath, report);

  if (!humanReadable) {
    return { jsonPath };
  }

  const markdownPath = path.join(reportDirectory, `${fileStem}.md`);
  const sections = [
    `# ${report.tool} Report`,
    "",
    `- Status: ${report.status}`,
    `- Generated At: ${report.generatedAt}`,
    report.chapterCode ? `- Chapter: ${report.chapterCode}` : "",
    "",
    `## Summary`,
    report.summary,
    "",
    `## Issues`,
    ...(report.issues.length === 0
      ? ["- No issues detected."]
      : report.issues.map((issue) => {
          const location = issue.location ? ` at ${issue.location}` : "";
          const fix = issue.suggested_fix_prompt ? `\n  Fix: ${issue.suggested_fix_prompt}` : "";
          return `- [${issue.severity}] ${issue.type}${location}: ${issue.msg}${fix}`;
        })),
    "",
  ].filter((line) => line !== "");

  await writeText(markdownPath, `${sections.join("\n")}\n`);
  return { jsonPath, markdownPath };
}

export function reportSummary(tool: string, issues: AuditIssue[]): string {
  if (issues.length === 0) {
    return `${tool} completed without issues.`;
  }

  const counts = {
    critical: issues.filter((issue) => issue.severity === "critical").length,
    major: issues.filter((issue) => issue.severity === "major").length,
    minor: issues.filter((issue) => issue.severity === "minor").length,
  };

  return `${tool} found ${issues.length} issue(s): ${counts.critical} critical, ${counts.major} major, ${counts.minor} minor.`;
}
