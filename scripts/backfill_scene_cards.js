#!/usr/bin/env node
import { runCli } from "../dist/lib/runtime.js";
import { main } from "../dist/tools/backfill_scene_cards.js";

await runCli(main);
