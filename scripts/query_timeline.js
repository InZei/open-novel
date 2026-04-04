#!/usr/bin/env node
import { runCli } from "../dist/lib/runtime.js";
import { main } from "../dist/tools/query_timeline.js";

await runCli(main);
