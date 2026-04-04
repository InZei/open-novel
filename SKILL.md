---
name: novel-workbench
description: Use this skill when the user wants to start, plan, draft, review, or export a Chinese novel project with a small set of focused writing actions instead of a heavy workflow.
---

# Novel Workbench

Treat the novel as a maintained workspace, but keep the visible workflow small. Use long context aggressively. Write first, structure only as much as needed, and avoid tool chatter.

## Hard Rules

- Do not directly overwrite formal drafts. Use `scripts/apply_patch.js`.
- Do not generate ad-hoc orchestration scripts in `/tmp`, the project root, or the novel workspace for routine skill workflows.
- Use the published high-level commands directly. Do not decompose routine work into many low-level tool calls unless the task genuinely needs it.
- If information is missing, either ask one sharp question or make one narrow temporary assumption and state it.
- Do not run de-AI cleanup as flattening. Preserve voice, genre pressure, and readable texture while removing generic abstractions.

## Core Commands

- `scripts/init_project.js`
- `scripts/bootstrap_novel.js`
- `scripts/chapter_context.js`
- `scripts/draft_chapter.js`
- `scripts/review_chapter.js`
- `scripts/apply_patch.js`
- `scripts/export_manuscript.js`

Default to these actions:

1. open a project with `init_project`
2. turn a rough idea into a usable premise and first chapter plan with `bootstrap_novel`
3. prepare one chapter with `draft_chapter`
4. write prose directly
5. review that prose with `review_chapter`
6. apply the accepted version with `apply_patch`

## Routing

- “初始化小说项目” -> `scripts/init_project.js`
- “帮我开一本小说 / 写一部长篇” -> `scripts/bootstrap_novel.js`
- “准备这一章 / 写第一章” -> `scripts/draft_chapter.js`
- “给这一章做检查 / 看哪里要改” -> `scripts/review_chapter.js`
- “查看本章上下文” -> `scripts/chapter_context.js`
- “导出正文” -> `scripts/export_manuscript.js`

## References

- Read [references/creative-kickoff.md](references/creative-kickoff.md) when the user starts from zero or only gives a vague idea.
- Read [references/chapter-guide.md](references/chapter-guide.md) before drafting an opening or ending hook.
- Read [references/chapter-title-method.md](references/chapter-title-method.md) when the project uses chapter titles.
- Read [references/authenticity-and-de-ai-pass.md](references/authenticity-and-de-ai-pass.md) when cleaning generic AI prose without flattening the novel's voice.
- Read [references/quality-checklist.md](references/quality-checklist.md) when deciding whether a chapter is ready to apply or promote.
- Read [references/workflow.md](references/workflow.md) only if the task needs the full default flow.

## Output Contract

For each meaningful task, report:

- what changed
- which files were touched
- which checks were run
- what the next best step is
