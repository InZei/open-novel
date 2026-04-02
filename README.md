# Open Novel

`open-novel` is a fresh monorepo for a project-style novel writing harness.
The target shape is:

- a Node.js + TypeScript runtime that treats a novel as a workspace with files, structured memory, auditable runs, and controlled writes
- a CLI that behaves more like `codex` than a chat box
- a desktop client that exposes project tree, editor, context, diff, and task log

## MVP direction

The first pass in this repository focuses on the executable foundation:

- scaffold and initialize a novel project directory
- persist structured canon data in local SQLite
- build task plans and run logs through a harness runtime
- expose the same runtime through CLI and HTTP API
- provide a desktop shell that matches the intended IDE-style interaction model

## Repository layout

```text
open-novel/
  docs/                  Architecture and product design docs
  packages/core/         Runtime, workspace, DB, harness, engine resolution
  packages/cli/          Node CLI entrypoint
  apps/desktop/          React desktop shell
```

## Workspace quick start

```bash
npm install
npm run build
node packages/cli/dist/index.js init sample-project
node packages/cli/dist/index.js serve --project sample-project --port 4310
node packages/cli/dist/index.js inspect sample-project
node packages/cli/dist/index.js plan chapter ch001 --project sample-project --goal "规划第一章的冲突和钩子"
node packages/cli/dist/index.js write chapter ch001 --project sample-project
node packages/cli/dist/index.js write chapter ch001 --project sample-project --apply
node packages/cli/dist/index.js check consistency --project sample-project
node packages/cli/dist/index.js run task "设计第一卷的主冲突" --project sample-project
```

## Desktop shell quick start

```bash
npm install
node packages/cli/dist/index.js serve --project /absolute/path/to/sample-project --port 4310
npm run dev:desktop
```

Optional:

- set `VITE_OPEN_NOVEL_API_BASE` if the runtime server is not using `http://127.0.0.1:4310`
- pass `?projectPath=/absolute/path/to/sample-project&chapterCode=ch001` in the desktop URL to prefill the workspace

The current foundation includes:

- workspace scaffolding under `.novel/`
- SQLite schema creation for run / revision / canon primitives
- run artifact creation under `.novel/runs/<run_id>/`
- deterministic Phase 2 workflows for `plan chapter`, `write chapter`, and `check consistency`
- revision recording and chapter lock/state persistence for applied draft writes
- a minimal local HTTP runtime for the desktop shell via `novel serve`
- CLI commands for `init`, `inspect`, `plan`, `write`, `check`, `run task`, and `engines test`
- a desktop shell that reads real workspace data and can trigger plan / write / check actions through the local runtime
