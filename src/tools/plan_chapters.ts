import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  ensureChapterLedgerEntry,
  getWorkspacePaths,
  readNovelState,
  writeNovelState,
  writeText,
} from "../lib/project.js";
import { chapterCardTemplate } from "../lib/templates.js";
import { resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const state = await readNovelState(paths);

  const chapterCount = Number.parseInt(optionalStringArg(args, "count", "12"), 10);
  const titleMode = optionalStringArg(args, "title-mode", "thematic");
  const createdCards: string[] = [];
  const roadmapBlocks: string[] = ["# Chapter Roadmap", "", `- Chapter Count: ${chapterCount}`, `- Title Mode: ${titleMode}`, ""];

  for (let index = 1; index <= chapterCount; index += 1) {
    const chapterCode = `ch${String(index).padStart(3, "0")}`;
    const title = index === 1 ? "局面被推开" : index === chapterCount ? "代价落定" : `第${index}章工作标题`;
    const theme =
      index === 1
        ? "把主角、目标和第一道真实阻力接上"
        : index === chapterCount
          ? "完成本阶段收束，并把故事推向下一阶段或终局"
          : "只推进一个主要变化，不抢跑后续章节的大转折";
    const goal =
      index === 1
        ? "建立局面并抛出必须跟进的问题"
        : index === chapterCount
          ? "完成阶段性回报并留下下一阶段压力"
          : "推进一个核心冲突单元";

    roadmapBlocks.push(`## ${chapterCode}`);
    roadmapBlocks.push(`- Title: ${title}`);
    roadmapBlocks.push(`- Theme: ${theme}`);
    roadmapBlocks.push(`- Goal: ${goal}`);
    roadmapBlocks.push(`- Boundary: 本章不要偷跑后两章的大信息与大转折`);
    roadmapBlocks.push("");

    const card = `${chapterCardTemplate(chapterCode, goal, "TBD")}
Chapter Theme: ${theme}
Chapter Boundary: 本章不要偷跑后两章的大信息与大转折
`;
    await writeText(chapterCardPath(paths, chapterCode), card);
    await ensureChapterLedgerEntry(projectRoot, chapterCode);
    createdCards.push(chapterCode);
  }

  await writeText(path.join(paths.outlineDir, "chapter-roadmap.md"), `${roadmapBlocks.join("\n")}\n`);

  state.current_step = "roadmap_ready_for_review";
  await writeNovelState(paths, state);

  return {
    projectRoot,
    roadmapPath: path.join(paths.outlineDir, "chapter-roadmap.md"),
    createdChapterCards: createdCards,
    message: "章节路线图和章节卡工作稿已生成。先和用户调整节奏、标题、主题、篇幅分配，确认后再写正文。",
    nextAction: "Ask the user whether the chapter roadmap is acceptable, revise it, and only then approve the roadmap stage.",
  };
}
