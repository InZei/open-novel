import { parseArgs } from "../lib/args.js";
import {
  chapterDraftPath,
  getWorkspacePaths,
  readTextIfExists,
  sceneCardsPath,
  writeText,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
  const blocks = draft
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter((block) => block !== "" && !block.startsWith("#"))
    .slice(0, 6);

  const content = `# ${chapterCode} Scene Cards\n\n${blocks
    .map(
      (block, index) => `## Scene ${index + 1}
Purpose: Backfilled from rough draft
Surface Goal: TBD
Hidden Intent: TBD
Subtext Pressure: medium
Sensory Anchor: TBD
Pacing Tag: beat
POV: TBD
Entry State: TBD
Exit State: TBD

Excerpt: ${block.replace(/\r?\n/g, " ").slice(0, 180)}`,
    )
    .join("\n\n")}
`;

  const targetPath = sceneCardsPath(paths, chapterCode);
  await writeText(targetPath, content);
  return {
    chapterCode,
    sceneCardsPath: targetPath,
    message: "Backfilled scene cards from rough draft. Re-run context and checks before promotion.",
  };
}
