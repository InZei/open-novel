# Novel Workbench Skill

`novel-workbench` is a standalone Codex/Claude Code skill project for interactive novel writing. The code layer is meant to help recall and organize story facts, not to police the model.

This repository now only keeps the skill itself:

- `SKILL.md` for agent-facing operating rules
- `scripts/*.js` for the small set of published CLI entrypoints
- `src/` for the TypeScript implementation
- `references/` for workflow, schema, style, status, severity, and review guidance
- `assets/templates/` for workspace templates
- `docs/novel-workbench-skill-design.md` for the design rationale

## Quick Start

```bash
npm install
npm run build
node scripts/init_project.js --root /tmp/my-novel --title "My Novel" --language zh-CN
node scripts/setup_story.js --project /tmp/my-novel --genre 悬疑 --tone 克制 --protagonist 林晚 --location 北临市 --goal 自证清白 --conflict "她越追查越接近更大的阻力" --ending "她达成目标，但付出代价" --scale 20-30章
node scripts/outline_novel.js --project /tmp/my-novel --ending "她达成目标，但付出代价"
node scripts/plan_chapters.js --project /tmp/my-novel --count 12 --title-mode thematic
node scripts/draft_chapter.js --project /tmp/my-novel --chapter ch001
node scripts/query_story.js --project /tmp/my-novel --keyword 林晚
node scripts/query_timeline.js --project /tmp/my-novel --keyword 黑匣子
node scripts/review_chapter.js --project /tmp/my-novel --chapter ch001 --human-readable
node scripts/apply_patch.js --project /tmp/my-novel --chapter ch001 --from /path/to/candidate.md
```

## Repository Layout

```text
open-novel/
  SKILL.md
  agents/
  assets/
  docs/
  references/
  scripts/
  src/
```

## Notes

- Use the published `scripts/*.js` commands directly for routine workflows.
- Public writing flow is interactive: setup -> discuss with user -> outline -> discuss with user -> chapter roadmap -> discuss with user -> chapter drafting.
- Query tools exist to help the model recall story facts without stuffing all retrieval into prompt text.
- Do not generate ad-hoc orchestration scripts in `/tmp` or inside the novel workspace.
- Build output goes to `dist/` and is intentionally not committed.
