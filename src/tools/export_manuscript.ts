import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import { chapterDraftPath, getWorkspacePaths, listChapterCodes, readTextIfExists, writeText } from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const mode = optionalStringArg(args, "mode", "all");
  const chapterCode = optionalStringArg(args, "chapter", "");
  const output = path.resolve(optionalStringArg(args, "output", path.join(projectRoot, "manuscript.md")));
  const chapterCodes = mode === "chapter" && chapterCode ? [chapterCode] : await listChapterCodes(projectRoot);
  const body = (
    await Promise.all(
      chapterCodes.map(async (code) => {
        const draft = await readTextIfExists(chapterDraftPath(paths, code));
        return draft.trim();
      }),
    )
  )
    .filter((item) => item !== "")
    .join("\n\n");

  await writeText(output, `${body}\n`);
  return {
    output,
    chapterCount: chapterCodes.length,
  };
}
