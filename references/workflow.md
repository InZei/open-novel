# Workflow

Keep the visible workflow short.

## Default Flow

1. `init_project`
2. `bootstrap_novel`
3. `draft_chapter`
4. write prose directly
5. `review_chapter`
6. `apply_patch`
7. `export_manuscript` when needed

## Notes

- Use `chapter_context` only when the model needs a tighter retrieval slice.
- Use `chapter-title-method.md` only when the project really wants titled chapters.
- Use `authenticity-and-de-ai-pass.md` only after the structure is already acceptable.

## Orchestration Rule

Do not generate temporary `/tmp/*.mjs`, `/tmp/*.js`, or project-local glue scripts for routine novel workflows.

Use the published `scripts/*.js` commands directly. If a repeated workflow is missing, add a first-class skill command instead of synthesizing orchestration code inside the task.
