import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { runDirector } from "./agents.js";
import { loadChapterContext } from "./chapters.js";
import { createUnifiedPatch } from "./diff.js";
import {
  ensureChapterRecord,
  finalizeRunRecord,
  lockChapter,
  releaseChapterLock,
  recordRevision,
  replaceSceneCards,
  saveChapterArc,
  writeRunArtifact,
} from "./db.js";
import { createRun } from "./harness.js";
import { createRevisionId } from "./ids.js";
import { maybeRunArchitectModel, maybeRunContinuityModel, maybeRunWriterModel } from "./model-agents.js";
import { loadWorkspace } from "./workspace.js";
import type { ChapterPlanRunResult, ChapterWriteRunResult, ConsistencyReport, ConsistencyRunResult } from "./types.js";

function reportFileName(chapterCode: string): string {
  return `${chapterCode}.json`;
}

export async function planChapter(projectPath: string, chapterCode: string, userGoal = ""): Promise<ChapterPlanRunResult> {
  const context = await loadChapterContext(projectPath, chapterCode);
  const directorPlan = runDirector(context, userGoal || `Plan ${chapterCode}`);
  const run = await createRun(projectPath, userGoal || `Plan ${chapterCode}`, "plan_chapter", directorPlan.selectedAgents, { chapterCode });

  try {
    const architectResult = await maybeRunArchitectModel(context, userGoal);
    const { chapterBrief, scenePlan } = architectResult.value!;

    await Promise.all([
      writeFile(path.join(run.runDirectory, "director_plan.json"), `${JSON.stringify(directorPlan, null, 2)}\n`, "utf8"),
      writeFile(path.join(run.runDirectory, "chapter_brief.json"), `${JSON.stringify(chapterBrief, null, 2)}\n`, "utf8"),
      writeFile(path.join(run.runDirectory, "scene_plan.json"), `${JSON.stringify(scenePlan, null, 2)}\n`, "utf8"),
    ]);

    await ensureChapterRecord(run.workspace.paths.databaseFile, chapterCode);
    await saveChapterArc(run.workspace.paths.databaseFile, chapterBrief);
    await replaceSceneCards(run.workspace.paths.databaseFile, chapterCode, scenePlan);

    const outputs = {
      directorPlan: "director_plan.json",
      chapterBrief: "chapter_brief.json",
      scenePlan: "scene_plan.json",
    };

    const summary = `Planned ${chapterCode} with ${scenePlan.length} scenes and POV ${chapterBrief.povCharacter}.`;
    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "completed",
      outputs,
      summary,
      warnings: architectResult.warnings,
    });
    finalizeRunRecord(run.workspace.paths.databaseFile, run.runId, "completed");

    return {
      runId: run.runId,
      runDirectory: run.runDirectory,
      chapterBrief,
      scenePlan,
      directorPlan,
    };
  } catch (error) {
    finalizeRunRecord(run.workspace.paths.databaseFile, run.runId, "failed");
    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "failed",
      summary: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

export async function writeChapter(projectPath: string, chapterCode: string, options?: { apply?: boolean; userGoal?: string }): Promise<ChapterWriteRunResult> {
  const context = await loadChapterContext(projectPath, chapterCode);
  const directorPlan = runDirector(context, options?.userGoal || `Write ${chapterCode}`);
  const run = await createRun(projectPath, options?.userGoal || `Write ${chapterCode}`, "write_chapter", directorPlan.selectedAgents, {
    chapterCode,
  });

  try {
    await ensureChapterRecord(run.workspace.paths.databaseFile, chapterCode);
    await lockChapter(run.workspace.paths.databaseFile, chapterCode, run.runId, "Drafting");

    const architectResult = await maybeRunArchitectModel(context, options?.userGoal ?? "");
    const { chapterBrief, scenePlan } = architectResult.value!;
    const writerResult = await maybeRunWriterModel(context, chapterBrief, scenePlan);
    const newDraft = writerResult.value!;
    const continuityResult = await maybeRunContinuityModel(context, chapterBrief, newDraft);
    const report = continuityResult.value!;
    const relativeDraftFile = path.relative(run.workspace.paths.root, context.chapterPaths.draftFile);
    const patch = createUnifiedPatch(relativeDraftFile, context.draftContent, newDraft, `Rewrite candidate for ${chapterCode}`);

    await Promise.all([
      writeFile(path.join(run.runDirectory, "director_plan.json"), `${JSON.stringify(directorPlan, null, 2)}\n`, "utf8"),
      writeFile(path.join(run.runDirectory, "chapter_brief.json"), `${JSON.stringify(chapterBrief, null, 2)}\n`, "utf8"),
      writeFile(path.join(run.runDirectory, "scene_plan.json"), `${JSON.stringify(scenePlan, null, 2)}\n`, "utf8"),
      writeFile(path.join(run.runDirectory, "patch.diff"), patch.patchText, "utf8"),
      writeFile(path.join(run.runDirectory, "draft_candidate.md"), newDraft, "utf8"),
      writeFile(path.join(run.runDirectory, "continuity_report.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8"),
    ]);

    await saveChapterArc(run.workspace.paths.databaseFile, chapterBrief);
    await replaceSceneCards(run.workspace.paths.databaseFile, chapterCode, scenePlan);

    let revisionId: string | undefined;
    if (options?.apply) {
      revisionId = createRevisionId();
      await writeFile(context.chapterPaths.draftFile, newDraft, "utf8");
      recordRevision(run.workspace.paths.databaseFile, {
        revisionId,
        runId: run.runId,
        appliedAt: new Date().toISOString(),
        changedFiles: [relativeDraftFile],
        summary: patch.summary,
      });
    }

    const outputs = {
      directorPlan: "director_plan.json",
      chapterBrief: "chapter_brief.json",
      scenePlan: "scene_plan.json",
      patch: "patch.diff",
      draftCandidate: "draft_candidate.md",
      continuityReport: "continuity_report.json",
    };

    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "completed",
      outputs,
      summary: options?.apply
        ? `Generated and applied a candidate patch for ${chapterCode}.`
        : `Generated a reviewable patch for ${chapterCode} without applying it.`,
      warnings: [...architectResult.warnings, ...writerResult.warnings, ...continuityResult.warnings, ...report.issues.map((issue) => issue.message)],
    });
    finalizeRunRecord(run.workspace.paths.databaseFile, run.runId, "completed");
    await releaseChapterLock(
      run.workspace.paths.databaseFile,
      chapterCode,
      options?.apply ? "Reviewing" : "Drafting",
      revisionId ? { baseRevisionId: revisionId } : undefined,
    );

    const result: ChapterWriteRunResult = {
      runId: run.runId,
      runDirectory: run.runDirectory,
      chapterBrief,
      scenePlan,
      patch,
      report,
      applied: Boolean(options?.apply),
      draftFile: context.chapterPaths.draftFile,
    };

    if (revisionId) {
      result.revisionId = revisionId;
    }

    return result;
  } catch (error) {
    finalizeRunRecord(run.workspace.paths.databaseFile, run.runId, "failed");
    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "failed",
      summary: error instanceof Error ? error.message : String(error),
    });
    await releaseChapterLock(run.workspace.paths.databaseFile, chapterCode, "Drafting");
    throw error;
  }
}

async function listChapterCodes(root: string): Promise<string[]> {
  const directory = path.join(root, "outline", "chapters");
  const entries = await readdir(directory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name.replace(/\.md$/, ""))
    .sort();
}

export async function checkConsistency(projectPath: string, chapterCode?: string): Promise<ConsistencyRunResult> {
  const workspace = await loadWorkspace(projectPath);
  const codes = chapterCode ? [chapterCode] : await listChapterCodes(workspace.paths.root);
  const userGoal = chapterCode ? `Check consistency for ${chapterCode}` : "Check project consistency";
  const run = await createRun(
    projectPath,
    userGoal,
    "check_consistency",
    ["director", "continuity"],
    chapterCode ? { chapterCode } : undefined,
  );

  const reports: ConsistencyReport[] = [];
  const reportPaths: string[] = [];

  try {
    await mkdir(path.join(workspace.paths.root, "reports", "consistency"), { recursive: true });

    for (const code of codes) {
      const context = await loadChapterContext(projectPath, code);
      const architectResult = await maybeRunArchitectModel(context, "");
      const { chapterBrief } = architectResult.value!;
      const continuityResult = await maybeRunContinuityModel(context, chapterBrief, context.draftContent);
      const report = continuityResult.value!;
      reports.push(report);

      const projectReportPath = path.join(workspace.paths.root, "reports", "consistency", reportFileName(code));
      const runReportPath = path.join(run.runDirectory, reportFileName(code));
      await Promise.all([
        writeFile(projectReportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8"),
        writeFile(runReportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8"),
      ]);

      reportPaths.push(projectReportPath);
    }

    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "completed",
      outputs: Object.fromEntries(reportPaths.map((reportPath, index) => [`report${index + 1}`, path.basename(reportPath)])),
      summary: `Generated ${reports.length} consistency report(s).`,
      warnings: reports.flatMap((report) => report.issues.map((issue) => issue.message)),
    });
    finalizeRunRecord(workspace.paths.databaseFile, run.runId, "completed");

    return {
      runId: run.runId,
      runDirectory: run.runDirectory,
      reportPaths,
      reports,
    };
  } catch (error) {
    finalizeRunRecord(workspace.paths.databaseFile, run.runId, "failed");
    await writeRunArtifact(run.artifactPath, {
      ...run.record,
      status: "failed",
      summary: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
