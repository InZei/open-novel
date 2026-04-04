import { optionalStringArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  fileExists,
  getWorkspacePaths,
  parseCardField,
  parseSectionBullets,
  readTextIfExists,
  sceneCardsPath,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import { main as runBackfillSceneCards } from "./backfill_scene_cards.js";
import { main as runChapterContext } from "./chapter_context.js";
import { main as runCreateChapterCard } from "./create_chapter_card.js";
import { main as runCreateSceneCards } from "./create_scene_cards.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const goal = optionalStringArg(args, "goal", "");
  const pov = optionalStringArg(args, "pov", "TBD");
  const quickDraft = args["quick-draft"] === true;
  const paths = getWorkspacePaths(projectRoot);
  const cardPath = chapterCardPath(paths, chapterCode);

  const createdCard =
    !(await fileExists(cardPath))
      ? await runCreateChapterCard(["--project", projectRoot, "--chapter", chapterCode, ...(goal ? ["--goal", goal] : []), ...(pov ? ["--pov", pov] : [])])
      : null;

  const context = await runChapterContext([
    "--project",
    projectRoot,
    "--chapter",
    chapterCode,
    ...(goal ? ["--goal", goal] : []),
    ...(quickDraft ? ["--quick-draft"] : []),
  ]);

  const draft = await readTextIfExists(`${paths.draftsDir}/${chapterCode}_draft.md`);
  const scenePath = sceneCardsPath(paths, chapterCode);
  const sceneAction =
    !(await fileExists(scenePath))
      ? draft.trim() === ""
        ? await runCreateSceneCards(["--project", projectRoot, "--chapter", chapterCode])
        : await runBackfillSceneCards(["--project", projectRoot, "--chapter", chapterCode])
      : null;

  const card = await readTextIfExists(cardPath);
  const writeNow = {
    chapterCode,
    goal: parseCardField(card, "Chapter Goal") || goal || "推进当前章的核心冲突",
    conflict: parseCardField(card, "Conflict") || "TBD",
    pov: parseCardField(card, "POV") || pov,
    openingReminder: "前三段给出压力、异常、问题或代价，不要天气开头，不要起床洗漱开头。",
    endingReminder: parseCardField(card, "Ending Hook") || "结尾要留下真实的 forward pull，而不是空泛悬念。",
    mustInclude: parseSectionBullets(card, "Must Include"),
    mustAvoid: parseSectionBullets(card, "Must Avoid"),
  };

  return {
    chapterCode,
    createdCard,
    context,
    sceneAction,
    writeNow,
    message: "Chapter drafting packet is ready. Write the prose directly from this packet.",
  };
}
