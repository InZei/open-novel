import path from "node:path";

import type { GeneratedPatch } from "./types.js";

function toPatchLines(prefix: string, content: string): string[] {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  return lines.map((line) => `${prefix}${line}`);
}

export function createUnifiedPatch(filePath: string, oldText: string, newText: string, summary: string): GeneratedPatch {
  const oldLines = oldText.replace(/\r\n/g, "\n").split("\n");
  const newLines = newText.replace(/\r\n/g, "\n").split("\n");
  const relativePath = filePath.split(path.sep).join("/");

  const patchLines = [
    `--- a/${relativePath}`,
    `+++ b/${relativePath}`,
    `@@ -1,${oldLines.length} +1,${newLines.length} @@`,
    ...toPatchLines("-", oldText),
    ...toPatchLines("+", newText),
  ];

  return {
    filePath: relativePath,
    patchFormat: "unified",
    patchText: `${patchLines.join("\n")}\n`,
    oldText,
    newText,
    summary,
  };
}
