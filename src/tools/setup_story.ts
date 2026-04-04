import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import { getWorkspacePaths, readNovelState, writeNovelState, writeText } from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);

  const genre = optionalStringArg(args, "genre", "悬疑");
  const tone = optionalStringArg(args, "tone", "克制、强张力");
  const protagonist = optionalStringArg(args, "protagonist", "一位被迫卷入更大麻烦的人");
  const location = optionalStringArg(args, "location", "一座带有现实压力的城市");
  const goal = optionalStringArg(args, "goal", "解决眼前危机，并保住自己最重要的东西");
  const conflict = optionalStringArg(args, "conflict", "主角每推进一步，都会撞上更强的现实阻力");
  const ending = optionalStringArg(args, "ending", "主角达成目标，但付出明确代价");
  const scale = optionalStringArg(args, "scale", "20-30章");

  const storySetup = `# Story Setup

- Genre: ${genre}
- Tone: ${tone}
- Protagonist: ${protagonist}
- Location: ${location}
- Goal: ${goal}
- Core Conflict: ${conflict}
- Ending Direction: ${ending}
- Target Scale: ${scale}
`;

  const premise = `# Premise

${protagonist}在${location}里，想要${goal}。但真正让故事持续升级的，是${conflict}。这本书的终局方向是：${ending}。
`;

  const themes = `# Themes

- Story Promise: ${genre}
- Emotional Promise: ${tone}
- Human Pressure: ${goal}
- Cost Line: ${ending}
`;

  await Promise.all([
    writeText(path.join(paths.outlineDir, "story-setup.md"), storySetup),
    writeText(path.join(paths.bibleDir, "premise.md"), premise),
    writeText(path.join(paths.bibleDir, "themes.md"), themes),
  ]);

  const state = await readNovelState(paths);
  state.current_step = "setup_ready_for_review";
  await writeNovelState(paths, state);

  return {
    projectRoot,
    files: {
      storySetup: path.join(paths.outlineDir, "story-setup.md"),
      premise: path.join(paths.bibleDir, "premise.md"),
      themes: path.join(paths.bibleDir, "themes.md"),
    },
    message: "基础设定和终局方向已经落盘。先和用户来回调整，确认后再进入全书大纲。",
    nextAction: "Ask the user whether the setup is acceptable, and revise until approved.",
  };
}
