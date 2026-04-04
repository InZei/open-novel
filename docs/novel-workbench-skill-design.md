# Novel Workbench Skill Design

## Goal

Make `novel-workbench` useful for ordinary coding agents, not only for very strong ones.

The skill should help a model and a human write a good novel with a small number of clear actions. It should not force the model through a large visible workflow, and it should not waste code on gatekeeping that the model itself can simply ignore.

## Design Principles

- keep the public interface small
- use long context first
- hide internal complexity
- prefer chapter-quality improvements over process completeness
- keep file writes explicit and reviewable
- use code mainly for retrieval and writing assistance

## Public Surface

The skill intentionally exposes only these main commands:

- `scripts/init_project.js`
- `scripts/setup_story.js`
- `scripts/outline_novel.js`
- `scripts/plan_chapters.js`
- `scripts/draft_chapter.js`
- `scripts/review_chapter.js`
- `scripts/apply_patch.js`
- `scripts/export_manuscript.js`
- `scripts/query_story.js`
- `scripts/query_timeline.js`
- `scripts/export_manuscript.js`

## Core Flow

1. initialize a project
2. write the basic setup
3. discuss and revise with the user
4. write the full outline
5. discuss and revise with the user
6. write the chapter roadmap
7. discuss and revise with the user
8. draft one chapter
9. use query tools whenever recall is weak
10. review the chapter
11. apply the accepted draft

## Why This Is Smaller

The previous version exposed too many low-level tools and too many reference documents. That made the skill harder for ordinary models to use well.

The current version removes most of that visible complexity:

- no public check subcommands
- no public normalize or backfill workflow
- no public sync or canon-management surface
- fewer reference files
- fewer concepts in `SKILL.md`

Internal support code still exists where it directly improves the main commands, but it is no longer the center of the user-facing design.

## Writing Priorities

The skill should improve these things first:

- stronger openings
- clearer chapter pressure
- better endings and forward pull
- fewer generic AI habits
- fewer continuity mistakes

It should not make the user or model think like they are operating a large enterprise workflow just to write one chapter.
