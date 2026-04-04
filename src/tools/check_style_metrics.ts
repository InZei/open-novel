import { parseArgs } from "../lib/args.js";
import { chapterDraftPath, getWorkspacePaths, readTextIfExists, writeJson } from "../lib/project.js";
import { requireChapterArg, resolveProjectArg } from "../lib/runtime.js";
import type { StyleMetrics } from "../lib/types.js";

function sampleByRatio(text: string, ratio: number): string {
  if (text.trim() === "") {
    return "";
  }
  const length = Math.max(1, Math.floor(text.length * ratio));
  return text.slice(0, length);
}

function tailByRatio(text: string, ratio: number): string {
  if (text.trim() === "") {
    return "";
  }
  const length = Math.max(1, Math.floor(text.length * ratio));
  return text.slice(-length);
}

function collectSignals(text: string, patterns: Array<{ label: string; pattern: RegExp }>): string[] {
  return patterns.filter((item) => item.pattern.test(text)).map((item) => item.label);
}

function metricsForText(text: string): StyleMetrics {
  const sentences = text.split(/[。！？!?]/u).map((item) => item.trim()).filter((item) => item !== "");
  const paragraphs = text.split(/\r?\n\r?\n/).map((item) => item.trim()).filter((item) => item !== "" && !item.startsWith("#"));
  const dialogueChars = (text.match(/[“”"]/g) ?? []).length;
  const expositionSignals = (text.match(/觉得|明白|意识到|其实|原来/g) ?? []).length;
  const sentenceLengths = sentences.map((sentence) => sentence.length);
  const paragraphLengths = paragraphs.map((paragraph) => paragraph.length);
  const opening = sampleByRatio(text, 0.2);
  const ending = tailByRatio(text, 0.1);

  const openingRiskSignals = collectSignals(opening, [
    { label: "weather_first", pattern: /天气|天色|阳光|乌云|风很大|下着雨/u },
    { label: "daily_routine_opening", pattern: /醒来|起床|刷牙|洗脸|吃早餐|伸了个懒腰/u },
    { label: "recap_heavy_opening", pattern: /上一章|回想起|回忆起|那天之前|事情要从/u },
    { label: "background_dump_opening", pattern: /这个城市|这个世界|众所周知|传说中|要知道/u },
  ]);

  const openingHookSignals = collectSignals(opening, [
    { label: "dialogue_opening", pattern: /[“"]/u },
    { label: "action_pressure", pattern: /冲|追|逃|砸|撞|抓|拽|闯|扑|开枪|倒计时|还剩/u },
    { label: "abnormal_fact", pattern: /死人|失踪|不可能|忽然|突然|血|尸/u },
    { label: "urgent_question", pattern: /？|\?/u },
  ]);

  const endingHookSignals = collectSignals(ending, [
    { label: "question_hook", pattern: /？|\?/u },
    { label: "reveal_turn", pattern: /才发现|却看见|原来|没想到|不是/u },
    { label: "incoming_threat", pattern: /门外|电话响了|脚步声|枪声|敲门声/u },
    { label: "decision_or_cost", pattern: /必须|只能|现在就|否则/u },
  ]);

  return {
    textLength: text.replace(/\s+/g, "").length,
    sentenceCount: sentences.length,
    avgSentenceLength: sentenceLengths.length === 0 ? 0 : sentenceLengths.reduce((sum, length) => sum + length, 0) / sentenceLengths.length,
    dialogueRatio: text.length === 0 ? 0 : dialogueChars / text.length,
    avgParagraphLength: paragraphLengths.length === 0 ? 0 : paragraphLengths.reduce((sum, length) => sum + length, 0) / paragraphLengths.length,
    expositionSignals,
    openingRiskSignals,
    openingHookSignals,
    endingHookSignals,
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
