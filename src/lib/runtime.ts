import path from "node:path";

import { booleanArg, optionalStringArg, parseArgs, requireStringArg } from "./args.js";
import { findProjectRoot } from "./project.js";

export async function resolveProjectArg(args: ReturnType<typeof parseArgs>): Promise<string> {
  const project = optionalStringArg(args, "project", process.cwd());
  return findProjectRoot(path.resolve(project)).catch(async () => {
    if (booleanArg(args, "allow-missing-project")) {
      return path.resolve(project);
    }
    throw new Error(`No novel project found from ${project}`);
  });
}

export function printResult(value: unknown, asJson: boolean): void {
  if (asJson) {
    process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    return;
  }
  if (typeof value === "string") {
    process.stdout.write(`${value}\n`);
    return;
  }
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

export async function runCli(mainFn: (argv: string[]) => Promise<unknown>): Promise<void> {
  try {
    const result = await mainFn(process.argv.slice(2));
    if (result !== undefined) {
      printResult(result, false);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  }
}

export function requireChapterArg(args: ReturnType<typeof parseArgs>): string {
  return requireStringArg(args, "chapter");
}
