import { parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  getWorkspacePaths,
  parseCardField,
  readCharacterLedger,
  readTextIfExists,
  updateChapterLedger,
  writeCharacterLedger,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

function toCharacterId(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "_");
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const card = await readTextIfExists(chapterCardPath(paths, chapterCode));
  const pov = parseCardField(card, "POV");
  const characters = await readCharacterLedger(paths);

  if (pov && !characters.characters.some((character) => character.name === pov || character.id === toCharacterId(pov))) {
    characters.characters.push({
      id: toCharacterId(pov),
      name: pov,
      role: "pov",
      current_state: {},
      relationships: {},
      traits: [],
    });
  }

  await writeCharacterLedger(paths, characters);
  const update: { last_synced_at: string; pov?: string } = {
    last_synced_at: new Date().toISOString(),
  };
  if (pov) {
    update.pov = pov;
  }
  await updateChapterLedger(projectRoot, chapterCode, update);

  return {
    chapterCode,
    extractedCharacters: pov ? [pov] : [],
    message: `Extracted canon hints for ${chapterCode}.`,
  };
}
