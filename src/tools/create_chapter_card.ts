import { booleanArg, optionalStringArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  ensureChapterLedgerEntry,
  fileExists,
  getWorkspacePaths,
  readTextIfExists,
  updateChapterLedger,
  writeText,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import { chapterCardTemplate } from "../lib/templates.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const goal = optionalStringArg(args, "goal", "TBD");
  const pov = optionalStringArg(args, "pov", "TBD");
  const force = booleanArg(args, "force");
  const paths = getWorkspacePaths(projectRoot);
  const cardPath = chapterCardPath(paths, chapterCode);

  if (!force && (await fileExists(cardPath))) {
    return {
      chapterCode,
      cardPath,
      message: "Chapter card already exists. Use --force to overwrite.",
      preview: await readTextIfExists(cardPath),
    };
  }

  await ensureChapterLedgerEntry(projectRoot, chapterCode);
  await writeText(cardPath, chapterCardTemplate(chapterCode, goal, pov));
  await updateChapterLedger(projectRoot, chapterCode, { pov, draft_level: "rough" });
  return {
    chapterCode,
    cardPath,
    message: `Created chapter card for ${chapterCode}.`,
  };
}
