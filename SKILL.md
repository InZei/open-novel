---
name: novel-workbench
description: Use this skill when the user wants to write a Chinese novel with an interactive, novelist-like workflow: settle setup, revise outline with the user, plan chapter rhythm, draft chapters, and use lightweight query tools to recall facts, chapters, items, and timeline details.
---

# Novel Workbench

Treat the novel as a maintained workspace, but keep the visible workflow small. Use long context aggressively. The code tools are writing aids, not gatekeepers.

## Hard Rules

- Do not directly overwrite formal drafts. Use `scripts/apply_patch.js`.
- Do not generate ad-hoc orchestration scripts in `/tmp`, the project root, or the novel workspace for routine skill workflows.
- Use the published high-level commands directly. Do not decompose routine work into many low-level tool calls unless the task genuinely needs it.
- If information is missing, either ask one sharp question or make one narrow temporary assumption and state it.
- Use the workflow interactively: after setup, outline, and chapter roadmap, stop and let the user revise or confirm before you move on.
- Do not run de-AI cleanup as flattening. Preserve voice, genre pressure, and readable texture while removing generic abstractions.

## Core Commands

- `scripts/init_project.js`
- `scripts/setup_story.js`
- `scripts/outline_novel.js`
- `scripts/plan_chapters.js`
- `scripts/chapter_context.js`
- `scripts/draft_chapter.js`
- `scripts/review_chapter.js`
- `scripts/query_story.js`
- `scripts/query_timeline.js`
- `scripts/apply_patch.js`
- `scripts/export_manuscript.js`

Default to these actions:

1. open a project with `init_project`
2. build the basic setup with `setup_story`
3. stop and ask the user if the setup is acceptable
4. build the full outline with `outline_novel`
5. stop and ask the user if the outline is acceptable
6. build chapter count, themes, titles, and pacing with `plan_chapters`
7. stop and ask the user if the chapter roadmap is acceptable
8. prepare and write one chapter with `draft_chapter`
9. use `query_story` or `query_timeline` whenever recall is fuzzy
10. review prose with `review_chapter`
11. apply the accepted version with `apply_patch`

## Routing

- “初始化小说项目” -> `scripts/init_project.js`
- “先把故事的基本设定落下来” -> `scripts/setup_story.js`
- “开始做全书大纲” -> `scripts/outline_novel.js`
- “按章节拆节奏、主题、标题” -> `scripts/plan_chapters.js`
- “查一下这个人物/物品/设定之前在哪出现过” -> `scripts/query_story.js`
- “查一下这条线索/物品的时间轴” -> `scripts/query_timeline.js`
- “准备这一章 / 写第一章” -> `scripts/draft_chapter.js`
- “给这一章做检查 / 看哪里要改” -> `scripts/review_chapter.js`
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
