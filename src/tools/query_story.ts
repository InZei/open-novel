import path from "node:path";

import { optionalStringArg, parseArgs, requireStringArg } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  fileExists,
  getWorkspacePaths,
  listChapterCodes,
  readTextIfExists,
} from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

function excerptAround(text: string, keyword: string, radius = 60): string {
  const index = text.indexOf(keyword);
  if (index === -1) {
    return "";
  }
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + keyword.length + radius);
  return text.slice(start, end).replace(/\r?\n/g, " ").trim();
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const keyword = requireStringArg(args, "keyword");
  const chapterFilter = optionalStringArg(args, "chapter", "");
  const limit = Number.parseInt(optionalStringArg(args, "limit", "12"), 10);
  const paths = getWorkspacePaths(projectRoot);
  const chapterCodes = await listChapterCodes(projectRoot);

  const candidateFiles = [
    path.join(paths.bibleDir, "premise.md"),
    path.join(paths.bibleDir, "world.md"),
    path.join(paths.bibleDir, "themes.md"),
    path.join(paths.outlineDir, "story-setup.md"),
    path.join(paths.outlineDir, "book-outline.md"),
    path.join(paths.outlineDir, "chapter-roadmap.md"),
  ];

  for (const chapterCode of chapterCodes) {
    if (chapterFilter !== "" && chapterFilter !== chapterCode) {
      continue;
    }
    candidateFiles.push(chapterCardPath(paths, chapterCode));
    candidateFiles.push(chapterDraftPath(paths, chapterCode));
  }

  const matches: Array<{ file: string; chapterCode?: string; excerpt: string }> = [];
  for (const filePath of candidateFiles) {
    if (!(await fileExists(filePath))) {
      continue;
    }
    const text = await readTextIfExists(filePath);
    if (!text.includes(keyword)) {
      continue;
    }
    const base = path.basename(filePath);
    const chapterCode = /^(ch\d+)/.exec(base)?.[1];
    const match: { file: string; chapterCode?: string; excerpt: string } = {
      file: path.relative(projectRoot, filePath),
      excerpt: excerptAround(text, keyword),
    };
    if (chapterCode !== undefined) {
      match.chapterCode = chapterCode;
    }
    matches.push(match);
    if (matches.length >= limit) {
      break;
    }
  }

  return {
    keyword,
    chapterFilter: chapterFilter || null,
    count: matches.length,
    matches,
    message: matches.length === 0 ? "No story matches found." : "Story matches found.",
  };
}
