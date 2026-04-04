import { parseArgs } from "../lib/args.js";
import { chapterDraftPath, getWorkspacePaths, readTextIfExists, writeJson } from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import type { StyleMetrics } from "../lib/types.js";

function metricsForText(text: string): StyleMetrics {
  const sentences = text.split(/[。！？!?]/u).map((item) => item.trim()).filter((item) => item !== "");
  const paragraphs = text.split(/\r?\n\r?\n/).map((item) => item.trim()).filter((item) => item !== "" && !item.startsWith("#"));
  const dialogueChars = (text.match(/[“”"]/g) ?? []).length;
  const expositionSignals = (text.match(/觉得|明白|意识到|其实|原来/g) ?? []).length;
  const sentenceLengths = sentences.map((sentence) => sentence.length);
  const paragraphLengths = paragraphs.map((paragraph) => paragraph.length);

  return {
    sentenceCount: sentences.length,
    avgSentenceLength: sentenceLengths.length === 0 ? 0 : sentenceLengths.reduce((sum, length) => sum + length, 0) / sentenceLengths.length,
    dialogueRatio: text.length === 0 ? 0 : dialogueChars / text.length,
    avgParagraphLength: paragraphLengths.length === 0 ? 0 : paragraphLengths.reduce((sum, length) => sum + length, 0) / paragraphLengths.length,
    expositionSignals,
  };
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const chapterCode = requireChapterArg(args);
  const paths = getWorkspacePaths(projectRoot);
  const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
  const metrics = metricsForText(draft);
  const reportPath = `${paths.reportsProgressDir}/${chapterCode}_style_metrics.json`;
  await writeJson(reportPath, metrics);
  return {
    chapterCode,
    reportPath,
    metrics,
  };
}
