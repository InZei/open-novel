import { optionalStringArg, parseArgs, requireStringArg } from "../lib/args.js";
import {
  chapterDraftPath,
  extractChapterNumber,
  getWorkspacePaths,
  listChapterCodes,
  readTextIfExists,
  readTimelineLedger,
} from "../lib/project.js";
import { resolveProjectArg } from "../lib/runtime.js";

function excerptAround(text: string, keyword: string, radius = 60): string {
  const index = text.indexOf(keyword);
  if (index === -1) {
    return "";
  }
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + keyword.length + radius);
  return text.slice(start, end).replace(/\r?\n/g, " ").trim();
}

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const projectRoot = await resolveProjectArg(args);
  const keyword = requireStringArg(args, "keyword");
  const paths = getWorkspacePaths(projectRoot);
  const ledger = await readTimelineLedger(paths);
  const chapterCodes = await listChapterCodes(projectRoot);

  const eventMatches = ledger.events
    .filter((event) => event.summary.includes(keyword) || event.participants.some((participant) => participant.includes(keyword)))
    .sort((left, right) => extractChapterNumber(left.chapter) - extractChapterNumber(right.chapter) || left.sequence - right.sequence)
    .map((event) => ({
      chapterCode: event.chapter,
      sequence: event.sequence,
      timestamp: event.timestamp ?? null,
      summary: event.summary,
      participants: event.participants,
      source: "timeline-ledger",
    }));

  const draftMatches: Array<{ chapterCode: string; excerpt: string; source: string }> = [];
  for (const chapterCode of chapterCodes) {
    const draft = await readTextIfExists(chapterDraftPath(paths, chapterCode));
    if (!draft.includes(keyword)) {
      continue;
    }
    draftMatches.push({
      chapterCode,
      excerpt: excerptAround(draft, keyword),
      source: "draft",
    });
  }

  return {
    keyword,
    eventMatches,
    draftMatches,
    message:
      eventMatches.length === 0 && draftMatches.length === 0
        ? "No timeline-related matches found."
        : "Timeline-related matches found.",
  };
}
