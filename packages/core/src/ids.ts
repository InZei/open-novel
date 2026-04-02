import { randomUUID } from "node:crypto";

function compactTimestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function createRunId(date = new Date()): string {
  return `run_${compactTimestamp(date)}_${randomUUID().slice(0, 8)}`;
}

export function createRevisionId(date = new Date()): string {
  return `rev_${compactTimestamp(date)}_${randomUUID().slice(0, 8)}`;
}
