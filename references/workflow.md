# Workflow

Keep the visible workflow short.

## Default Flow

1. `init_project`
2. `setup_story`
3. stop and get user feedback
4. `outline_novel`
5. stop and get user feedback
6. `plan_chapters`
7. stop and get user feedback
8. `draft_chapter`
9. write prose directly
10. use `query_story` and `query_timeline` when recall is weak
11. `review_chapter`
12. `apply_patch`
13. `export_manuscript` when needed

## Notes

- Each phase is a review phase, not a one-shot generation phase.
- Query tools exist to reduce context clutter during drafting and revision.
- Use `chapter-title-method.md` only when the project really wants titled chapters.
- Use `authenticity-and-de-ai-pass.md` only after the structure is already acceptable.

## Orchestration Rule

Do not generate temporary `/tmp/*.mjs`, `/tmp/*.js`, or project-local glue scripts for routine novel workflows.

Use the published `scripts/*.js` commands directly. If a repeated workflow is missing, add a first-class skill command instead of synthesizing orchestration code inside the task.
