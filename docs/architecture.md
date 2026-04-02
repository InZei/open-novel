# Open Novel Architecture

## Product thesis

The system treats a novel as a managed workspace rather than a single long conversation.
Every meaningful change becomes a logged task run with explicit context selection, proposed edits, reviewable outputs, and controlled persistence.

## Core principles

1. Files are the primary user-facing source of truth.
2. SQLite stores structured canon and operational metadata.
3. Agents do not write directly to disk. They emit planned changes through a harness.
4. Every task produces a run folder with inputs, context, outputs, and logs.
5. Desktop and CLI share the same runtime surface.

## Workspace model

Each novel project is a directory:

```text
novel-project/
  novel.yaml
  bible/
    premise.md
    themes.md
    world.md
    characters/
    factions/
    items/
  outline/
    arcs.md
    timeline.md
    chapters/
  drafts/
  reports/
    consistency/
    revisions/
  .open_novel/
    canon.sqlite3
    runs/
```

## Persistence split

### Markdown files

Use Markdown for user-authored and user-reviewed content:

- premise
- themes
- world rules
- role sheets
- chapter outlines
- drafts
- generated reports

### SQLite

Use SQLite for structured facts that need stable retrieval and validation:

- character states
- event timeline
- open loops / foreshadowing
- item ownership / status
- chapter ledger
- run history

## Runtime layers

### CLI layer

Receives user intent, selects a project, triggers runtime actions, and prints paths plus summaries.

### API layer

Exposes runtime operations to the desktop app. The API should stay thin and defer real work to the harness.

### Harness layer

The harness is the execution boundary. It:

- loads config
- resolves relevant files
- queries SQLite
- builds an execution plan
- records a run log
- stages write candidates and reports

### Agent layer

The first target split:

- `DirectorAgent`: decides scope and task decomposition
- `ArchitectAgent`: handles structure, arc, and chapter planning
- `WriterAgent`: handles draft generation and scene rewriting
- `LibrarianAgent`: extracts structured facts from narrative text
- `ContinuityAgent`: validates canon consistency
- `EditorAgent`: refines style, pacing, and local prose issues

These are model-agnostic orchestration roles. Provider-specific LLM execution is a later integration step.

## Task lifecycle

1. User issues a task.
2. Harness loads project config and validates the workspace.
3. Director selects required files and data slices.
4. Harness writes a run folder under `.open_novel/runs/<run_id>/`.
5. Agents emit plan, context summary, and candidate changes.
6. User reviews diff / reports.
7. Accepted changes are persisted and recorded in SQLite.

## MVP scope

The current scaffold targets these flows:

1. Initialize a novel project.
2. Create a structured task run from CLI or API.
3. Generate a chapter task brief using existing outline context.
4. Produce a consistency report skeleton.
5. Keep the desktop shell aligned with the final product interaction model.

