#!/usr/bin/env node
import { runCli } from "../dist/lib/runtime.js";
import { main } from "../dist/tools/export_manuscript.js";

await runCli(main);
