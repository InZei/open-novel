import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { serializeProjectConfig, readProjectConfig } from "./config.js";
import { getRevisionCount, getRunCount, initializeDatabase } from "./db.js";
import type { ProjectConfig, WorkspacePaths, WorkspaceSummary } from "./types.js";

const WORKSPACE_DIRECTORIES = [
  "bible/characters",
  "bible/factions",
  "bible/items",
  "bible/locations",
  "outline/chapters",
  "drafts",
  "reports/consistency",
  "reports/revisions",
  "reports/evals",
  "reports/run-logs",
  ".novel/runs",
  ".novel/cache",
  ".novel/embeddings",
] as const;

const WORKSPACE_FILES: Record<string, string> = {
  "bible/premise.md": "# Premise\n\n",
  "bible/themes.md": "# Themes\n\n",
  "bible/world.md": "# World\n\n",
  "bible/style-guide.md": "# Style Guide\n\n",
  "outline/arcs.md": "# Arcs\n\n",
  "outline/timeline.md": "# Timeline\n\n",
  "outline/chapters/ch001.md": "# Chapter 1 Card\n\n",
  "drafts/ch001_draft.md": "# Chapter 1 Draft\n\n",
};

export function getWorkspacePaths(root: string): WorkspacePaths {
  return {
    root,
    configFile: path.join(root, "novel.yaml"),
    stateDirectory: path.join(root, ".novel"),
    databaseFile: path.join(root, ".novel", "state.sqlite"),
    runsDirectory: path.join(root, ".novel", "runs"),
  };
}

export async function createWorkspace(root: string, options?: { title?: string; language?: string }): Promise<WorkspacePaths> {
  const resolvedRoot = path.resolve(root);
  await mkdir(resolvedRoot, { recursive: true });

  for (const directory of WORKSPACE_DIRECTORIES) {
    await mkdir(path.join(resolvedRoot, directory), { recursive: true });
  }

  const config: ProjectConfig = {
    version: 1,
    project: {
      title: options?.title ?? path.basename(resolvedRoot),
      language: options?.language ?? "zh-CN",
    },
    engines: {
      roles: {},
      policies: {
        allowFallback: true,
        redactSecretsInLogs: true,
        maxRetries: 2,
      },
    },
  };

  const paths = getWorkspacePaths(resolvedRoot);
  await writeFile(paths.configFile, serializeProjectConfig(config), { encoding: "utf8", flag: "wx" });

  for (const [filePath, content] of Object.entries(WORKSPACE_FILES)) {
    await writeFile(path.join(resolvedRoot, filePath), content, { encoding: "utf8", flag: "wx" });
  }

  await initializeDatabase(paths.databaseFile);
  return paths;
}

export async function findProjectRoot(startPath: string): Promise<string> {
  let current = path.resolve(startPath);

  while (true) {
    const candidate = path.join(current, "novel.yaml");
    try {
      await readFile(candidate, "utf8");
      return current;
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      if (nodeError.code !== "ENOENT") {
        throw error;
      }
    }

    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error(`No novel project found from ${startPath}`);
    }

    current = parent;
  }
}

export async function loadWorkspace(projectPath: string): Promise<{ paths: WorkspacePaths; config: ProjectConfig }> {
  const root = await findProjectRoot(projectPath);
  const paths = getWorkspacePaths(root);
  const config = await readProjectConfig(paths.configFile);
  await initializeDatabase(paths.databaseFile);
  return { paths, config };
}

async function countMarkdownFiles(directory: string): Promise<number> {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".md")).length;
}

export async function inspectWorkspace(projectPath: string): Promise<WorkspaceSummary> {
  const { paths, config } = await loadWorkspace(projectPath);

  return {
    root: paths.root,
    title: config.project.title,
    language: config.project.language,
    draftCount: await countMarkdownFiles(path.join(paths.root, "drafts")),
    chapterOutlineCount: await countMarkdownFiles(path.join(paths.root, "outline", "chapters")),
    runCount: getRunCount(paths.databaseFile),
    revisionCount: getRevisionCount(paths.databaseFile),
    databaseFile: paths.databaseFile,
  };
}
