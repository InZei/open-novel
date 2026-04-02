# Open Novel

`open-novel` is a fresh monorepo for a project-style novel writing harness.
The target shape is:

- a Python runtime that treats a novel as a workspace with files, structured memory, auditable runs, and controlled writes
- a CLI that behaves more like `codex` / `claude code` than a chat box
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
  src/open_novel/        Python CLI, runtime, API, and project bootstrap code
  apps/desktop/          React + Tauri desktop shell
```

## Python quick start

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -e .
novel init sample-project
novel run task "设计第一卷的主冲突" --project sample-project
novel api --reload
```

## Desktop shell quick start

```bash
cd apps/desktop
npm install
npm run dev
```

The desktop shell is scaffolded for the intended workflow and is not yet wired to a live backend session manager.

