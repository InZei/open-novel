import { readFile } from "node:fs/promises";
import path from "node:path";

import { loadWorkspace } from "./workspace.js";
import type { ChapterContext, ChapterPaths } from "./types.js";

function chapterCodeToNumber(chapterCode: string): string {
  const match = chapterCode.match(/\d+/);
  return match ? String(Number.parseInt(match[0], 10)) : chapterCode;
}

export function getChapterPaths(root: string, chapterCode: string): ChapterPaths {
  return {
    chapterCode,
    outlineFile: path.join(root, "outline", "chapters", `${chapterCode}.md`),
    draftFile: path.join(root, "drafts", `${chapterCode}_draft.md`),
  };
}

export function formatChapterTitle(chapterCode: string): string {
  return `Chapter ${chapterCodeToNumber(chapterCode)}`;
}

export async function loadChapterContext(projectPath: string, chapterCode: string): Promise<ChapterContext> {
  const { paths, config } = await loadWorkspace(projectPath);
  const chapterPaths = getChapterPaths(paths.root, chapterCode);

  const [premiseContent, timelineContent, styleGuideContent, chapterCardContent, draftContent] = await Promise.all([
    readFile(path.join(paths.root, "bible", "premise.md"), "utf8"),
    readFile(path.join(paths.root, "outline", "timeline.md"), "utf8"),
    readFile(path.join(paths.root, "bible", "style-guide.md"), "utf8"),
    readFile(chapterPaths.outlineFile, "utf8"),
    readFile(chapterPaths.draftFile, "utf8"),
  ]);

  return {
    chapterCode,
    projectTitle: config.project.title,
    language: config.project.language,
    projectConfig: config,
    chapterPaths,
    premiseContent,
    timelineContent,
    styleGuideContent,
    chapterCardContent,
    draftContent,
  };
}
