export interface ProviderConfig {
  adapter: string;
  model: string;
  baseUrl?: string;
  apiKeyEnv?: string;
  apiKey?: string;
  timeoutMs?: number;
}

export interface EnginePolicies {
  allowFallback?: boolean;
  redactSecretsInLogs?: boolean;
  maxRetries?: number;
}

export interface ProjectEngineConfig {
  providers?: Record<string, ProviderConfig>;
  roles?: Record<string, string>;
  policies?: EnginePolicies;
}

export interface ProjectConfig {
  version: 1;
  project: {
    title: string;
    language: string;
    genre?: string;
    tone?: string;
  };
  engines?: ProjectEngineConfig;
}

export interface UserEngineConfig {
  providers?: Record<string, ProviderConfig>;
  defaults?: Record<string, string>;
}

export interface ResolvedEngineBindings {
  providers: Record<string, ProviderConfig>;
  roles: Record<string, string>;
  policies: EnginePolicies;
}

export interface ContextBudgetPlan {
  token_budget_total: number;
  token_budget_system: number;
  token_budget_instructions: number;
  token_budget_structured_context: number;
  token_budget_retrieval_context: number;
  token_budget_examples: number;
  token_budget_response: number;
}

export interface ContextManifestEntry {
  id: string;
  source: string;
  reason: string;
  estimatedTokens: number;
  page: "A" | "B" | "C" | "D";
}

export interface ContextManifest {
  selected: ContextManifestEntry[];
  discarded: ContextManifestEntry[];
}

export interface TaskRunArtifact {
  runId: string;
  taskType: string;
  userGoal: string;
  createdAt: string;
  status: "running" | "completed" | "failed";
  selectedAgents: string[];
  contextBudgetPlan: ContextBudgetPlan;
  contextManifest: ContextManifest;
  outputs?: Record<string, string>;
  summary?: string;
  warnings?: string[];
}

export interface CreatedTaskRun {
  runId: string;
  runDirectory: string;
  artifactPath: string;
  record: TaskRunArtifact;
}

export interface WorkspacePaths {
  root: string;
  configFile: string;
  stateDirectory: string;
  databaseFile: string;
  runsDirectory: string;
}

export interface WorkspaceSummary {
  root: string;
  title: string;
  language: string;
  draftCount: number;
  chapterOutlineCount: number;
  runCount: number;
  revisionCount: number;
  databaseFile: string;
}

export interface RunListItem {
  runId: string;
  taskType: string;
  userGoal: string;
  status: string;
  createdAt: string;
  summary?: string;
  warnings: string[];
}

export interface WorkspaceSnapshot {
  summary: WorkspaceSummary;
  projectTree: string[];
  selectedChapterCode: string;
  chapterCard: string;
  draftText: string;
  consistencyReportPath?: string;
  consistencyReportText?: string;
  latestRuns: RunListItem[];
}

export interface ServerOptions {
  host?: string;
  port?: number;
  defaultProjectPath?: string;
}

export interface ServerHandle {
  host: string;
  port: number;
  close: () => Promise<void>;
}

export interface ChapterPaths {
  chapterCode: string;
  outlineFile: string;
  draftFile: string;
}

export interface ChapterContext {
  chapterCode: string;
  projectTitle: string;
  language: string;
  projectConfig: ProjectConfig;
  chapterPaths: ChapterPaths;
  premiseContent: string;
  timelineContent: string;
  styleGuideContent: string;
  chapterCardContent: string;
  draftContent: string;
}

export interface DirectorPlan {
  chapterCode: string;
  userGoal: string;
  selectedFiles: string[];
  selectedAgents: string[];
  budget: ContextBudgetPlan;
  notes: string[];
}

export interface ChapterBrief {
  chapterCode: string;
  title: string;
  premiseAnchor: string;
  centralConflict: string;
  emotionalTarget: string;
  pacingNotes: string;
  povCharacter: string;
  sensoryFocusPrimary: string;
  sensoryFocusSecondary: string;
  subtextDirective: string;
  endingHook: string;
  risks: string[];
}

export interface ScenePlanItem {
  sceneId: string;
  sceneIndex: number;
  label: string;
  purpose: string;
  surfaceGoal: string;
  hiddenIntent: string;
  subtextPressure: "low" | "medium" | "high";
  sensoryFocusPrimary: string;
  sensoryFocusSecondary: string;
  povCharacter: string;
  entryState: string;
  exitState: string;
}

export interface GeneratedPatch {
  filePath: string;
  patchFormat: "unified";
  patchText: string;
  oldText: string;
  newText: string;
  summary: string;
}

export interface ContinuityIssue {
  type: "pov_missing" | "omniscient_leak" | "exposition" | "timeline_gap" | string;
  severity: "info" | "warning" | "low" | "medium" | "high" | "critical" | string;
  message: string;
  evidence?: string;
}

export interface ConsistencyReport {
  chapterCode: string;
  passed: boolean;
  issues: ContinuityIssue[];
  summary: string;
}

export interface ChapterPlanRunResult {
  runId: string;
  runDirectory: string;
  chapterBrief: ChapterBrief;
  scenePlan: ScenePlanItem[];
  directorPlan: DirectorPlan;
}

export interface ChapterWriteRunResult {
  runId: string;
  runDirectory: string;
  chapterBrief: ChapterBrief;
  scenePlan: ScenePlanItem[];
  patch: GeneratedPatch;
  report: ConsistencyReport;
  applied: boolean;
  revisionId?: string;
  draftFile: string;
}

export interface ConsistencyRunResult {
  runId: string;
  runDirectory: string;
  reportPaths: string[];
  reports: ConsistencyReport[];
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface RoleExecutionResult<T> {
  value?: T;
  warnings: string[];
}
