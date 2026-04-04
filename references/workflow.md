# Workflow

## Creative Layer

1. Inspect the project.
2. Choose chapter context or quick draft mode.
3. Write or revise the chapter text.

## Normalization Layer

1. Ensure a chapter card exists.
2. Ensure scene cards exist or backfill them from the draft.
3. Prefer `scripts/normalize_chapter.js` for the standard normalization pass.
4. Apply the accepted draft through `apply_patch`.
5. Sync canon and ledgers.
6. Review project progress.

## Quick Draft

Use `quick_draft_mode` when the user wants to preserve momentum. Keep the chapter in `sandbox` or `rough` until scene cards, checks, and sync are completed.

## Orchestration Rule

Do not generate temporary `/tmp/*.mjs`, `/tmp/*.js`, or project-local glue scripts for routine novel workflows.

Use the published `scripts/*.js` commands directly. If a repeated workflow is missing, add a first-class skill command instead of synthesizing orchestration code inside the task.
