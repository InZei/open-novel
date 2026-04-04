# Novel Workbench Skill

`novel-workbench` is a standalone Codex/Claude Code skill project for structured novel writing with a deliberately small public interface.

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
node scripts/bootstrap_novel.js --project /tmp/my-novel --genre 悬疑 --tone 克制 --protagonist 林晚 --drive 自证清白 --conflict "她越追查越接近更大的阻力" --scale 20-30章
node scripts/draft_chapter.js --project /tmp/my-novel --chapter ch001 --goal "写一个压抑克制的开篇"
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
- Public writing flow is intentionally small: `init_project`, `bootstrap_novel`, `draft_chapter`, `review_chapter`, `apply_patch`, `export_manuscript`.
- Do not generate ad-hoc orchestration scripts in `/tmp` or inside the novel workspace.
- Build output goes to `dist/` and is intentionally not committed.
