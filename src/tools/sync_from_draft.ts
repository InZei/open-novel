import path from "node:path";

import { booleanArg, parseArgs } from "../lib/args.js";
import {
  chapterCardPath,
  chapterDraftPath,
  getWorkspacePaths,
  parseCardField,
  readNovelState,
  readTextIfExists,
  updateChapterLedger,
  writeJson,
  writeNovelState,
  writeText,
} from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const humanReadable = booleanArg(args, "human-readable");
  const paths = getWorkspacePaths(projectRoot);
  const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
  const card = await readTextIfExists(chapterCardPath(paths, chapterCode));
  const words = draft.trim() === "" ? 0 : draft.trim().split(/\s+/u).length;
  const scenes = draft.split(/\n##\s+/).filter((section) => section.trim() !== "").length;
  const syncReport = {
    chapterCode,
    syncedAt: new Date().toISOString(),
    facts: [
      parseCardField(card, "POV") ? `POV remains ${parseCardField(card, "POV")}.` : "",
      words > 0 ? `Draft contains ${words} words.` : "Draft is empty.",
      scenes > 0 ? `Draft contains ${scenes} top-level scene blocks.` : "",
    ].filter((item) => item !== ""),
    conflicts: draft.trim() === "" ? ["Draft is empty and cannot be treated as a stable chapter."] : [],
  };

  await updateChapterLedger(projectRoot, chapterCode, {
    last_synced_at: syncReport.syncedAt,
  });
  const state = await readNovelState(paths);
  state.current_step = "synced_from_draft";
  state.locked_chapter = chapterCode;
  state.validation_status[chapterCode] = syncReport.conflicts.length > 0 ? "fail" : "pending";
  await writeNovelState(paths, state);

  const reportBase = path.join(paths.reportsProgressDir, `${chapterCode}_sync`);
  await writeJson(`${reportBase}.json`, syncReport);
  if (humanReadable) {
    await writeText(
      `${reportBase}.md`,
      `# Sync Report\n\n- Chapter: ${chapterCode}\n- Synced At: ${syncReport.syncedAt}\n\n## Facts\n${syncReport.facts.map((fact) => `- ${fact}`).join("\n")}\n`,
    );
  }

  return syncReport;
}
