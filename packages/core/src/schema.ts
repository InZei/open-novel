export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS runs (
  run_id TEXT PRIMARY KEY,
  task_type TEXT NOT NULL,
  user_goal TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  selected_agents TEXT NOT NULL,
  artifact_path TEXT NOT NULL,
  context_budget_plan TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS revisions (
  revision_id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  applied_at TEXT NOT NULL,
  changed_files TEXT NOT NULL,
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS canon_facts (
  fact_id TEXT PRIMARY KEY,
  fact_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  attribute TEXT NOT NULL,
  value TEXT NOT NULL,
  confidence REAL,
  source_file TEXT,
  source_run TEXT
);

CREATE TABLE IF NOT EXISTS timeline_events (
  event_id TEXT PRIMARY KEY,
  chapter_code TEXT NOT NULL,
  sequence_index INTEGER NOT NULL,
  summary TEXT NOT NULL,
  involved_characters TEXT NOT NULL,
  source_file TEXT
);

CREATE TABLE IF NOT EXISTS character_states (
  character_id TEXT NOT NULL,
  chapter_code TEXT NOT NULL,
  physical_state TEXT,
  emotional_state TEXT,
  goal_state TEXT,
  relationship_delta TEXT,
  knowledge_state TEXT,
  PRIMARY KEY (character_id, chapter_code)
);

CREATE TABLE IF NOT EXISTS character_voices (
  character_id TEXT PRIMARY KEY,
  lexical_style TEXT,
  sentence_rhythm TEXT,
  formality_level TEXT,
  signature_expressions TEXT,
  taboo_phrases TEXT,
  sarcasm_profile TEXT,
  exposition_tolerance TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS items (
  item_id TEXT PRIMARY KEY,
  owner TEXT,
  status TEXT,
  last_seen_chapter TEXT
);

CREATE TABLE IF NOT EXISTS foreshadowing (
  thread_id TEXT PRIMARY KEY,
  setup_chapter TEXT NOT NULL,
  setup_text TEXT NOT NULL,
  payoff_chapter TEXT,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chapter_arcs (
  chapter_code TEXT PRIMARY KEY,
  pov_character TEXT,
  emotional_start TEXT,
  emotional_end TEXT,
  pacing_profile TEXT,
  tension_curve TEXT,
  ending_hook TEXT,
  sensory_focus TEXT,
  subtext_density_target TEXT,
  pov_guardrail_level TEXT
);

CREATE TABLE IF NOT EXISTS scene_cards (
  scene_id TEXT PRIMARY KEY,
  chapter_code TEXT NOT NULL,
  scene_index INTEGER NOT NULL,
  pov_character TEXT NOT NULL,
  surface_goal TEXT,
  hidden_intent TEXT,
  subtext_pressure TEXT,
  sensory_focus_primary TEXT,
  sensory_focus_secondary TEXT,
  entry_state TEXT,
  exit_state TEXT
);

CREATE TABLE IF NOT EXISTS chapters (
  chapter_code TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  locked_by TEXT,
  locked_at TEXT,
  base_revision_id TEXT,
  last_synced_at TEXT
);

CREATE TABLE IF NOT EXISTS eval_benchmarks (
  benchmark_id TEXT PRIMARY KEY,
  scenario_name TEXT NOT NULL,
  prompt_fixture TEXT NOT NULL,
  reference_traits TEXT NOT NULL,
  enabled INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS eval_runs (
  eval_run_id TEXT PRIMARY KEY,
  benchmark_id TEXT NOT NULL,
  candidate_label TEXT NOT NULL,
  judge_model TEXT NOT NULL,
  score_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;
