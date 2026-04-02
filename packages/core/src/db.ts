import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { SCHEMA_SQL } from "./schema.js";
import type { ChapterBrief, ContextBudgetPlan, ScenePlanItem, TaskRunArtifact } from "./types.js";

export function openDatabase(databaseFile: string): DatabaseSync {
  return new DatabaseSync(databaseFile);
}

export async function initializeDatabase(databaseFile: string): Promise<void> {
  await mkdir(path.dirname(databaseFile), { recursive: true });
  const database = openDatabase(databaseFile);

  try {
    database.exec("PRAGMA journal_mode = WAL;");
    database.exec("PRAGMA foreign_keys = ON;");
    database.exec(SCHEMA_SQL);
  } finally {
    database.close();
  }
}

export function recordRun(databaseFile: string, input: {
  runId: string;
  taskType: string;
  userGoal: string;
  status: string;
  createdAt: string;
  selectedAgents: string[];
  artifactPath: string;
  contextBudgetPlan: ContextBudgetPlan;
}): void {
  const database = openDatabase(databaseFile);

  try {
    database
      .prepare(
        `INSERT INTO runs (
          run_id,
          task_type,
          user_goal,
          status,
          created_at,
          selected_agents,
          artifact_path,
          context_budget_plan
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.runId,
        input.taskType,
        input.userGoal,
        input.status,
        input.createdAt,
        JSON.stringify(input.selectedAgents),
        input.artifactPath,
        JSON.stringify(input.contextBudgetPlan),
      );
  } finally {
    database.close();
  }
}

export function finalizeRunRecord(databaseFile: string, runId: string, status: "completed" | "failed"): void {
  const database = openDatabase(databaseFile);

  try {
    database.prepare("UPDATE runs SET status = ? WHERE run_id = ?").run(status, runId);
  } finally {
    database.close();
  }
}

export async function writeRunArtifact(artifactPath: string, artifact: TaskRunArtifact): Promise<void> {
  await mkdir(path.dirname(artifactPath), { recursive: true });
  await writeFile(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
}

export function recordRevision(databaseFile: string, input: {
  revisionId: string;
  runId: string;
  appliedAt: string;
  changedFiles: string[];
  summary: string;
}): void {
  const database = openDatabase(databaseFile);

  try {
    database
      .prepare(
        `INSERT INTO revisions (
          revision_id,
          run_id,
          applied_at,
          changed_files,
          summary
        ) VALUES (?, ?, ?, ?, ?)`,
      )
      .run(input.revisionId, input.runId, input.appliedAt, JSON.stringify(input.changedFiles), input.summary);
  } finally {
    database.close();
  }
}

export async function ensureChapterRecord(databaseFile: string, chapterCode: string): Promise<void> {
  const database = openDatabase(databaseFile);

  try {
    database
      .prepare(
        `INSERT INTO chapters (
          chapter_code,
          status
        ) VALUES (?, ?)
        ON CONFLICT(chapter_code) DO NOTHING`,
      )
      .run(chapterCode, "Drafting");
  } finally {
    database.close();
  }
}

export async function lockChapter(databaseFile: string, chapterCode: string, runId: string, status: string): Promise<void> {
  const database = openDatabase(databaseFile);

  try {
    const row = database
      .prepare("SELECT locked_by AS lockedBy FROM chapters WHERE chapter_code = ?")
      .get(chapterCode) as { lockedBy: string | null } | undefined;

    if (row?.lockedBy && row.lockedBy !== runId) {
      throw new Error(`Chapter ${chapterCode} is already locked by run ${row.lockedBy}.`);
    }

    database
      .prepare(
        `UPDATE chapters
        SET locked_by = ?, locked_at = ?, status = ?
        WHERE chapter_code = ?`,
      )
      .run(runId, new Date().toISOString(), status, chapterCode);
  } finally {
    database.close();
  }
}

export async function releaseChapterLock(
  databaseFile: string,
  chapterCode: string,
  status: string,
  options?: { baseRevisionId?: string },
): Promise<void> {
  const database = openDatabase(databaseFile);

  try {
    database
      .prepare(
        `UPDATE chapters
        SET locked_by = NULL,
            locked_at = NULL,
            status = ?,
            base_revision_id = COALESCE(?, base_revision_id),
            last_synced_at = ?
        WHERE chapter_code = ?`,
      )
      .run(status, options?.baseRevisionId ?? null, new Date().toISOString(), chapterCode);
  } finally {
    database.close();
  }
}

export async function saveChapterArc(databaseFile: string, brief: ChapterBrief): Promise<void> {
  const database = openDatabase(databaseFile);

  try {
    database
      .prepare(
        `INSERT INTO chapter_arcs (
          chapter_code,
          pov_character,
          emotional_start,
          emotional_end,
          pacing_profile,
          tension_curve,
          ending_hook,
          sensory_focus,
          subtext_density_target,
          pov_guardrail_level
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(chapter_code) DO UPDATE SET
          pov_character = excluded.pov_character,
          emotional_start = excluded.emotional_start,
          emotional_end = excluded.emotional_end,
          pacing_profile = excluded.pacing_profile,
          tension_curve = excluded.tension_curve,
          ending_hook = excluded.ending_hook,
          sensory_focus = excluded.sensory_focus,
          subtext_density_target = excluded.subtext_density_target,
          pov_guardrail_level = excluded.pov_guardrail_level`,
      )
      .run(
        brief.chapterCode,
        brief.povCharacter,
        "guarded",
        "pressured",
        brief.pacingNotes,
        brief.centralConflict,
        brief.endingHook,
        `${brief.sensoryFocusPrimary}; ${brief.sensoryFocusSecondary}`,
        brief.subtextDirective,
        brief.povCharacter === "未指定 POV" ? "high" : "medium",
      );
  } finally {
    database.close();
  }
}

export async function replaceSceneCards(databaseFile: string, chapterCode: string, scenePlan: ScenePlanItem[]): Promise<void> {
  const database = openDatabase(databaseFile);

  try {
    database.prepare("DELETE FROM scene_cards WHERE chapter_code = ?").run(chapterCode);
    const statement = database.prepare(
      `INSERT INTO scene_cards (
        scene_id,
        chapter_code,
        scene_index,
        pov_character,
        surface_goal,
        hidden_intent,
        subtext_pressure,
        sensory_focus_primary,
        sensory_focus_secondary,
        entry_state,
        exit_state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const scene of scenePlan) {
      statement.run(
        scene.sceneId,
        chapterCode,
        scene.sceneIndex,
        scene.povCharacter,
        scene.surfaceGoal,
        scene.hiddenIntent,
        scene.subtextPressure,
        scene.sensoryFocusPrimary,
        scene.sensoryFocusSecondary,
        scene.entryState,
        scene.exitState,
      );
    }
  } finally {
    database.close();
  }
}

export function getRunCount(databaseFile: string): number {
  const database = openDatabase(databaseFile);

  try {
    const row = database.prepare("SELECT COUNT(*) AS count FROM runs").get() as { count: number };
    return row.count;
  } finally {
    database.close();
  }
}

export function getRevisionCount(databaseFile: string): number {
  const database = openDatabase(databaseFile);

  try {
    const row = database.prepare("SELECT COUNT(*) AS count FROM revisions").get() as { count: number };
    return row.count;
  } finally {
    database.close();
  }
}
