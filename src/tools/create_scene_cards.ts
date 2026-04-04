import { booleanArg, optionalStringArg, parseArgs } from "../lib/args.js";
import {
  fileExists,
  getWorkspacePaths,
  readTextIfExists,
  sceneCardsPath,
  writeText,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import { sceneCardsTemplate } from "../lib/templates.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const force = booleanArg(args, "force");
  const count = Number.parseInt(optionalStringArg(args, "count", "3"), 10);
  const paths = getWorkspacePaths(projectRoot);
  const targetPath = sceneCardsPath(paths, chapterCode);

  if (!force && (await fileExists(targetPath))) {
    return {
      chapterCode,
      sceneCardsPath: targetPath,
      message: "Scene cards already exist. Use --force to overwrite.",
      preview: await readTextIfExists(targetPath),
    };
  }

  await writeText(targetPath, sceneCardsTemplate(chapterCode, Number.isFinite(count) ? count : 3));
  return {
    chapterCode,
    sceneCardsPath: targetPath,
    message: `Created scene cards for ${chapterCode}.`,
  };
}
