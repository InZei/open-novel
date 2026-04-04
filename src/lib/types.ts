export type Severity = "critical" | "major" | "minor";
export type DraftLevel = "sandbox" | "rough" | "solid" | "polished";

export interface AuditIssue {
  type: string;
  severity: Severity;
  location?: string;
  msg: string;
  suggested_fix_prompt?: string;
}

export interface AuditReport {
  tool: string;
  chapterCode?: string;
  status: "pass" | "warn" | "fail";
  summary: string;
  generatedAt: string;
  issues: AuditIssue[];
}

export interface NovelConfig {
  title: string;
  language: string;
}

export interface WorkspacePaths {
  root: string;
  novelYaml: string;
  bibleDir: string;
  outlineDir: string;
  outlineChaptersDir: string;
  outlineScenesDir: string;
  draftsDir: string;
  reportsDir: string;
  reportsContinuityDir: string;
  reportsPovDir: string;
  reportsTimelineDir: string;
  reportsForeshadowingDir: string;
  reportsProgressDir: string;
  stateDir: string;
  contextBundlesDir: string;
  ledgersDir: string;
  revisionsDir: string;
  runsDir: string;
  stateFile: string;
  charactersLedger: string;
  timelineLedger: string;
  foreshadowingLedger: string;
  chaptersLedger: string;
  itemsLedger: string;
  worldRulesLedger: string;
}

export interface NovelState {
  current_step: string;
  locked_chapter: string | null;
  last_check: string | null;
  validation_status: Record<string, string>;
  quick_draft_mode: boolean;
}

export interface CharacterLedger {
  _schema_version: number;
  characters: Array<{
    id: string;
    name: string;
    role?: string;
    traits?: string[];
    current_state?: Record<string, string>;
    relationships?: Record<string, string>;
  }>;
}

export interface TimelineLedger {
  _schema_version: number;
  events: Array<{
    id: string;
    chapter: string;
    sequence: number;
    summary: string;
    participants: string[];
    timestamp?: string;
  }>;
}

export interface ForeshadowingLedger {
  _schema_version: number;
  threads: Array<{
    id: string;
    setup_chapter: string;
    setup: string;
    payoff_chapter: string | null;
    status: "open" | "resolved" | "broken";
  }>;
}

export interface ChaptersLedger {
  _schema_version: number;
  chapters: Array<{
    code: string;
    status: string;
    draft_level: DraftLevel;
    pov?: string;
    last_synced_revision?: string;
    last_synced_at?: string;
  }>;
}

export interface StyleMetrics {
  textLength: number;
  sentenceCount: number;
  avgSentenceLength: number;
  dialogueRatio: number;
  avgParagraphLength: number;
  expositionSignals: number;
  openingRiskSignals: string[];
  openingHookSignals: string[];
  endingHookSignals: string[];
}
