# Novel Workbench Skill

`novel-workbench` is a standalone Codex/Claude Code skill project for structured novel writing.

This repository now only keeps the skill itself:

- `SKILL.md` for agent-facing operating rules
- `scripts/*.js` for published CLI entrypoints
- `src/` for the TypeScript implementation
- `references/` for workflow, schema, style, status, severity, and review guidance
- `assets/templates/` for workspace templates
- `docs/novel-workbench-skill-design.md` for the design rationale

## Quick Start

```bash
npm install
npm run build
node scripts/init_project.js --root /tmp/my-novel --title "My Novel" --language zh-CN
node scripts/inspect_project.js --project /tmp/my-novel
node scripts/chapter_context.js --project /tmp/my-novel --chapter ch001 --goal "写一个压抑克制的开篇"
node scripts/normalize_chapter.js --project /tmp/my-novel --chapter ch001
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
- Do not generate ad-hoc orchestration scripts in `/tmp` or inside the novel workspace.
- Build output goes to `dist/` and is intentionally not committed.
