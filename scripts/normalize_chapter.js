#!/usr/bin/env node
import { runCli } from "../dist/lib/runtime.js";
import { main } from "../dist/tools/normalize_chapter.js";

await runCli(main);
