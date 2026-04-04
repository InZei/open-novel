import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import { getWorkspacePaths, readNovelState, readTextIfExists, writeNovelState, writeText } from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const state = await readNovelState(paths);

  const premise = await readTextIfExists(path.join(paths.bibleDir, "premise.md"));
  const setup = await readTextIfExists(path.join(paths.outlineDir, "story-setup.md"));
  const ending = optionalStringArg(args, "ending", "终局兑现前文承诺，但保留余波");

  const outline = `# Book Outline

## Core Setup
${setup.trim()}

## Premise Snapshot
${premise.trim()}

## Story Spine
1. 开局：主角被迫进入局面，不能后退。
2. 升压：主角以为自己在解决问题，实际上卷入更大的冲突。
3. 中段：关系、代价、真相开始互相缠绕，主角必须做出更痛的选择。
4. 后段：核心矛盾被彻底摊开，主角失去退路。
5. 终局：${ending}

## Adjustment Notes
- 这份大纲是供用户来回修改的工作稿，不是终稿。
- 未经用户确认，不得直接进入章节写作。
`;

  await writeText(path.join(paths.outlineDir, "book-outline.md"), outline);

  state.current_step = "outline_ready_for_review";
  await writeNovelState(paths, state);

  return {
    projectRoot,
    outlinePath: path.join(paths.outlineDir, "book-outline.md"),
    message: "全书大纲工作稿已生成。现在必须和用户来回调整，直到用户明确批准。",
    nextAction: "Ask the user whether the outline is acceptable, revise it, and only then approve the outline stage.",
  };
}
