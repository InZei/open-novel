import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  ensureChapterLedgerEntry,
  getWorkspacePaths,
  writeText,
} from "../lib/project.js";
import {
  arcsTemplate,
  chapterCardTemplate,
} from "../lib/templates.js";
import { resolveProjectArg } from "../lib/runtime.js";

function chapterCountForScale(scale: string): number {
  const normalized = scale.toLowerCase();
  if (normalized.includes("短") || normalized.includes("short")) {
    return 3;
  }
  if (normalized.includes("长") || normalized.includes("serial") || normalized.includes("长篇")) {
    return 5;
  }
  return 5;
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);

  const genre = optionalStringArg(args, "genre", "悬疑");
  const tone = optionalStringArg(args, "tone", "克制、强张力");
  const protagonist = optionalStringArg(args, "protagonist", "一位带着隐秘压力的主角");
  const drive = optionalStringArg(args, "drive", "想证明自己并解决眼前危机");
  const conflict = optionalStringArg(args, "conflict", "主角推动目标时遭遇越来越具体的阻力");
  const scale = optionalStringArg(args, "scale", "20-30章");
  const chapterCount = chapterCountForScale(scale);

  const premise = `# Premise

- Genre: ${genre}
- Tone: ${tone}
- Protagonist: ${protagonist}
- Core Drive: ${drive}
- Core Conflict: ${conflict}
- Target Scale: ${scale}

## Premise
${protagonist}因为${drive}而进入故事，但真正把故事推起来的，是${conflict}。整本书要持续兑现${genre}的类型承诺，同时保持${tone}的叙事质地。
`;

  const themes = `# Themes

- Core Tension: 选择与代价
- Human Pressure: ${drive}
- Narrative Focus: ${conflict}
`;

  const styleGuide = `# Style Guide

- Tone: ${tone}
- Default Paragraph Mode: web-serial-natural
- Opening Rule: 前三段必须有压力、异常、问题或代价
- Dialogue Notes: 对白优先承压，不直接解释潜台词
- Ending Rule: 章节结尾要留下真实的 forward pull
`;

  const arcs = `${arcsTemplate()}
## Launch Arc
- 主角被迫进入冲突
- 目标变得更具体，阻力开始有来源
- 第一阶段末尾留下更大的代价或真相缺口
`;

  await Promise.all([
    writeText(path.join(paths.bibleDir, "premise.md"), premise),
    writeText(path.join(paths.bibleDir, "themes.md"), themes),
    writeText(path.join(paths.bibleDir, "style-guide.md"), styleGuide),
    writeText(path.join(paths.outlineDir, "arcs.md"), arcs),
  ]);

  const createdCards: string[] = [];
  for (let index = 1; index <= chapterCount; index += 1) {
    const chapterCode = `ch${String(index).padStart(3, "0")}`;
    const goal =
      index === 1
        ? `用一个有压力的开篇把主角与核心冲突接上`
        : index === chapterCount
          ? "把第一阶段冲突推到必须进入下一轮选择的位置"
          : `推进主线阻力，并让${protagonist}付出新的代价`;
    await writeText(chapterCardPath(paths, chapterCode), chapterCardTemplate(chapterCode, goal, protagonist));
    await ensureChapterLedgerEntry(projectRoot, chapterCode);
    createdCards.push(chapterCode);
  }

  return {
    projectRoot,
    anchors: {
      genre,
      tone,
      protagonist,
      drive,
      conflict,
      scale,
    },
    files: {
      premise: path.join(paths.bibleDir, "premise.md"),
      themes: path.join(paths.bibleDir, "themes.md"),
      styleGuide: path.join(paths.bibleDir, "style-guide.md"),
      arcs: path.join(paths.outlineDir, "arcs.md"),
    },
    createdChapterCards: createdCards,
    message: "Bootstrapped the novel with a compact premise, style guide, and first chapter cards.",
  };
}
