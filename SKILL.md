---
name: novel-workbench
description: Use this skill when the user wants to plan, write, revise, check, sync, or export a novel project as a structured workspace with chapter cards, scene cards, ledgers, reports, and reviewable draft changes. Use it for premise design, chapter planning, scene planning, draft writing, continuity review, POV checks, timeline checks, foreshadowing tracking, canon sync, and manuscript export.
---

# Novel Workbench

Treat the novel as a maintained workspace, not a one-off prompt.

## Hard Rules

- Do not directly overwrite formal drafts or bible files. Use `scripts/apply_patch.js`.
- Do not hand-edit `.novel/ledgers/*.json`. Update ledgers through scripts.
- Run at least `check_pov.js` and `check_continuity.js` before promoting a chapter beyond `rough`.
- Fix any `critical` issue and re-check before promotion.
- Keep `quick_draft_mode` limited to `sandbox` or `rough`. Normalize it before promotion.
- Do not generate ad-hoc orchestration scripts in `/tmp`, the project root, or the novel workspace for routine skill workflows.
- Chain official `scripts/*.js` commands directly. If a recurring workflow is missing, prefer adding a first-class skill command rather than writing one-off glue code.

## Workflow

Use the lighter creation flow first, then normalize it.

### Creative Layer

1. Run `scripts/inspect_project.js`.
2. Choose `scripts/chapter_context.js` or a temporary quick draft approach.
3. Write or revise the text.

### Normalization Layer

1. Create or update the chapter card with `scripts/create_chapter_card.js`.
2. Create or backfill scene cards with `scripts/create_scene_cards.js` or `scripts/backfill_scene_cards.js`.
3. Prefer `scripts/normalize_chapter.js` for the standard normalization pass.
4. Apply the accepted draft via `scripts/apply_patch.js`.
5. Sync ledgers with `scripts/extract_canon.js` and `scripts/sync_from_draft.js`.
6. Review progress with `scripts/report_progress.js`.

## Routing

- “初始化小说项目” -> `scripts/init_project.js`
- “规划这一章” -> `scripts/create_chapter_card.js` then `scripts/chapter_context.js`
- “写第一章” -> `scripts/chapter_context.js` then draft writing
- “先随手写一版” -> quick draft, then `scripts/backfill_scene_cards.js`
- “把这一章规范化/收口” -> `scripts/normalize_chapter.js`
- “检查逻辑” -> `scripts/check_continuity.js` and `scripts/check_timeline.js`
- “检查 POV” -> `scripts/check_pov.js`
- “同步我手改的草稿” -> `scripts/sync_from_draft.js`
- “导出正文” -> `scripts/export_manuscript.js`

## References

- Read [references/workflow.md](references/workflow.md) for the default flow.
- Read [references/file-layout.md](references/file-layout.md) for directory responsibilities.
- Read [references/schemas.md](references/schemas.md) before editing ledgers.
- Read [references/style-rules.md](references/style-rules.md) when improving tone or prose quality.
- Read [references/review-rubric.md](references/review-rubric.md) when reviewing chapter quality.
- Read [references/status-model.md](references/status-model.md) before changing chapter status or draft level.
- Read [references/severity-model.md](references/severity-model.md) before deciding whether an issue blocks promotion.

## Output Contract

For each meaningful task, report:

- what changed
- which files or ledgers were touched
- which checks were run
- whether the chapter remains `sandbox`, `rough`, `solid`, or `polished`
- what the next best step is
