#!/usr/bin/env node
import { runCli } from "../dist/lib/runtime.js";
import { main } from "../dist/tools/create_scene_cards.js";

await runCli(main);
