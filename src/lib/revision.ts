import path from "node:path";

import { ensureDir, writeJson, writeText } from "./project.js";

export function createRevisionId(): string {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const random = Math.random().toString(16).slice(2, 10);
  return `rev_${stamp}_${random}`;
}

export async function writeRevisionSnapshot(
  revisionsDir: string,
  revisionId: string,
  chapterCode: string,
  beforeText: string,
  afterText: string,
  summary: string,
): Promise<string> {
  const revisionDir = path.join(revisionsDir, revisionId);
  await ensureDir(revisionDir);
  await Promise.all([
    writeText(path.join(revisionDir, "before.md"), beforeText),
    writeText(path.join(revisionDir, "after.md"), afterText),
    writeJson(path.join(revisionDir, "metadata.json"), {
      revisionId,
      chapterCode,
      summary,
      createdAt: new Date().toISOString(),
    }),
  ]);
  return revisionDir;
}
