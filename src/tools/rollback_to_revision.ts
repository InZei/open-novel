import path from "node:path";

import { parseArgs, requireStringArg } from "../lib/args.js";
import { chapterDraftPath, getWorkspacePaths, readJson, readText, writeJson, writeText } from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const revisionId = requireStringArg(args, "revision");
  const paths = getWorkspacePaths(projectRoot);
  const revisionDir = path.join(paths.revisionsDir, revisionId);
  const restored = await readText(path.join(revisionDir, "after.md"));
  await writeText(chapterDraftPath(paths, chapterCode), restored);

  const state = await readJson(paths.stateFile, {
    current_step: "drafting",
    locked_chapter: null as string | null,
    last_check: null,
    validation_status: {} as Record<string, string>,
    quick_draft_mode: false,
  });
  state.locked_chapter = chapterCode;
  state.validation_status[chapterCode] = "pending";
  await writeJson(paths.stateFile, state);

  return {
    chapterCode,
    revisionId,
    message: `Rolled ${chapterCode} back to ${revisionId}.`,
  };
}
