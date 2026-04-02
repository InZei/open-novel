import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { createDefaultBudgetPlan } from "./context-budget.js";
import { finalizeRunRecord, recordRun, writeRunArtifact } from "./db.js";
import { createRunId } from "./ids.js";
import { loadWorkspace } from "./workspace.js";
import type { ContextManifest, ContextManifestEntry, CreatedTaskRun, TaskRunArtifact } from "./types.js";

function estimateTokens(content: string): number {
  return Math.max(1, Math.ceil(content.length / 4));
}

async function buildContextManifest(root: string, chapterCode = "ch001"): Promise<ContextManifest> {
  const candidates = [
    {
      id: "project-config",
      source: "novel.yaml",
      reason: "Project language and engine routing are hard constraints for every run.",
      page: "A",
    },
    {
      id: "premise",
      source: "bible/premise.md",
      reason: "Premise anchors story promise and conflict selection.",
      page: "A",
    },
    {
      id: "chapter-card",
      source: `outline/chapters/${chapterCode}.md`,
      reason: "Chapter card provides the immediate planning target.",
      page: "B",
    },
    {
      id: "chapter-draft",
      source: `drafts/${chapterCode}_draft.md`,
      reason: "Current draft is the nearest editable artifact.",
      page: "B",
    },
    {
      id: "timeline",
      source: "outline/timeline.md",
      reason: "Timeline is needed for continuity and sequencing checks.",
      page: "C",
    },
  ] as const;

  const selected: ContextManifestEntry[] = [];
  for (const candidate of candidates) {
    const filePath = path.join(root, candidate.source);
    const [content, fileStats] = await Promise.all([readFile(filePath, "utf8"), stat(filePath)]);
    selected.push({
      ...candidate,
      estimatedTokens: estimateTokens(content) + Math.ceil(fileStats.size / 16),
    });
  }

  return {
    selected,
    discarded: [
      {
        id: "style-guide-examples",
        source: "bible/style-guide.md",
        reason: "Examples are optional and trimmed before hard facts under the default budget.",
        estimatedTokens: 240,
        page: "D",
      },
    ],
  };
}

export async function createTaskRun(projectPath: string, userGoal: string, taskType = "task"): Promise<CreatedTaskRun> {
  const run = await createRun(projectPath, userGoal, taskType, ["director", "architect", "writer", "continuity"]);
  await writeRunArtifact(run.artifactPath, {
    ...run.record,
    status: "completed",
    summary: "Created baseline task run artifact.",
  });
  finalizeRunRecord(run.workspace.paths.databaseFile, run.runId, "completed");

  return {
    runId: run.runId,
    runDirectory: run.runDirectory,
    artifactPath: run.artifactPath,
    record: {
      ...run.record,
      status: "completed",
      summary: "Created baseline task run artifact.",
    },
  };
}

export async function createRun(
  projectPath: string,
  userGoal: string,
  taskType: string,
  selectedAgents: string[],
  options?: { chapterCode?: string },
) {
  const { paths } = await loadWorkspace(projectPath);
  const runId = createRunId();
  const createdAt = new Date().toISOString();
  const runDirectory = path.join(paths.runsDirectory, runId);

  await mkdir(runDirectory, { recursive: true });

  const contextBudgetPlan = createDefaultBudgetPlan();
  const contextManifest = await buildContextManifest(paths.root, options?.chapterCode);
  const artifact: TaskRunArtifact = {
    runId,
    taskType,
    userGoal,
    createdAt,
    status: "running",
    selectedAgents,
    contextBudgetPlan,
    contextManifest,
  };

  const artifactPath = path.join(runDirectory, "run.json");
  await Promise.all([
    writeRunArtifact(artifactPath, artifact),
    writeFile(path.join(runDirectory, "context_manifest.json"), `${JSON.stringify(contextManifest, null, 2)}\n`, "utf8"),
    writeFile(path.join(runDirectory, "summary.md"), `# Run ${runId}\n\n- task: ${userGoal}\n- selected agents: ${selectedAgents.join(", ")}\n`, "utf8"),
  ]);

  recordRun(paths.databaseFile, {
    runId,
    taskType,
    userGoal,
    status: "running",
    createdAt,
    selectedAgents,
    artifactPath,
    contextBudgetPlan,
  });

  return {
    runId,
    runDirectory,
    artifactPath,
    record: artifact,
    workspace: {
      paths,
    },
  };
}
