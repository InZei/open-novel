import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { inspectWorkspace, loadWorkspace } from "./workspace.js";
import type { RunListItem, TaskRunArtifact, WorkspaceSnapshot } from "./types.js";

async function collectTree(root: string, directory = "", items: string[] = []): Promise<string[]> {
  const absoluteDirectory = path.join(root, directory);
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });

  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const relativePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (relativePath === ".novel/cache" || relativePath === ".novel/embeddings") {
        continue;
      }

      await collectTree(root, relativePath, items);
      continue;
    }

    if (relativePath === ".novel/state.sqlite" || entry.name.endsWith(".md") || entry.name.endsWith(".json") || entry.name === "novel.yaml") {
      items.push(relativePath);
    }
  }

  return items;
}

async function readOptional(filePath: string): Promise<string | undefined> {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError.code === "ENOENT") {
      return undefined;
    }

    throw error;
  }
}

async function listRuns(runsDirectory: string): Promise<RunListItem[]> {
  const entries = await readdir(runsDirectory, { withFileTypes: true });
  const runs: RunListItem[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const raw = await readOptional(path.join(runsDirectory, entry.name, "run.json"));
    if (!raw) {
      continue;
    }

    const artifact = JSON.parse(raw) as TaskRunArtifact;
    const run: RunListItem = {
      runId: artifact.runId,
      taskType: artifact.taskType,
      userGoal: artifact.userGoal,
      status: artifact.status,
      createdAt: artifact.createdAt,
      warnings: artifact.warnings ?? [],
    };

    if (artifact.summary) {
      run.summary = artifact.summary;
    }

    runs.push(run);
  }

  return runs.sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 8);
}

export async function buildWorkspaceSnapshot(projectPath: string, chapterCode = "ch001"): Promise<WorkspaceSnapshot> {
  const summary = await inspectWorkspace(projectPath);
  const { paths } = await loadWorkspace(projectPath);
  const chapterCardPath = path.join(paths.root, "outline", "chapters", `${chapterCode}.md`);
  const draftPath = path.join(paths.root, "drafts", `${chapterCode}_draft.md`);
  const consistencyReportPath = path.join(paths.root, "reports", "consistency", `${chapterCode}.json`);
  const [projectTree, chapterCard, draftText, consistencyReportText, latestRuns] = await Promise.all([
    collectTree(paths.root),
    readOptional(chapterCardPath),
    readOptional(draftPath),
    readOptional(consistencyReportPath),
    listRuns(paths.runsDirectory),
  ]);

  const snapshot: WorkspaceSnapshot = {
    summary,
    projectTree,
    selectedChapterCode: chapterCode,
    chapterCard: chapterCard ?? "",
    draftText: draftText ?? "",
    latestRuns,
  };

  if (consistencyReportText) {
    snapshot.consistencyReportPath = consistencyReportPath;
    snapshot.consistencyReportText = consistencyReportText;
  }

  return snapshot;
}
