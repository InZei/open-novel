#!/usr/bin/env node

import {
  checkConsistency,
  createTaskRun,
  createWorkspace,
  inspectWorkspace,
  loadWorkspace,
  planChapter,
  resolveEngines,
  startRuntimeServer,
  writeChapter,
} from "@open-novel/core";

function printHelp(): void {
  console.log(`Open Novel CLI

Usage:
  novel init <project-path>
  novel inspect [project-path]
  novel plan chapter <chapter-code> [--project <path>] [--goal <text>]
  novel write chapter <chapter-code> [--project <path>] [--goal <text>] [--apply]
  novel check consistency [--chapter <chapter-code>] [--project <path>]
  novel serve [--project <path>] [--host <host>] [--port <port>]
  novel run task <goal> [--project <path>]
  novel engines test [--project <path>]
`);
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

async function handleInit(args: string[]): Promise<void> {
  const projectPath = args[0];
  if (!projectPath) {
    throw new Error("Missing project path for `novel init`.");
  }

  const paths = await createWorkspace(projectPath);
  console.log(`Initialized novel workspace at ${paths.root}`);
  console.log(`Config: ${paths.configFile}`);
  console.log(`Database: ${paths.databaseFile}`);
}

async function handleInspect(args: string[]): Promise<void> {
  const projectPath = args[0] ?? process.cwd();
  const summary = await inspectWorkspace(projectPath);
  console.log(JSON.stringify(summary, null, 2));
}

async function handlePlan(args: string[]): Promise<void> {
  const subcommand = args[0];
  if (subcommand !== "chapter") {
    throw new Error("Only `novel plan chapter <chapter-code>` is supported in the current build.");
  }

  const chapterCode = args[1];
  if (!chapterCode) {
    throw new Error("Missing chapter code for `novel plan chapter`.");
  }

  const projectPath = getFlagValue(args, "--project") ?? process.cwd();
  const goal = getFlagValue(args, "--goal") ?? "";
  const result = await planChapter(projectPath, chapterCode, goal);

  console.log(`Created planning run ${result.runId}`);
  console.log(`Artifacts: ${result.runDirectory}`);
  console.log(`POV: ${result.chapterBrief.povCharacter}`);
  console.log(`Scenes: ${result.scenePlan.length}`);
}

async function handleWrite(args: string[]): Promise<void> {
  const subcommand = args[0];
  if (subcommand !== "chapter") {
    throw new Error("Only `novel write chapter <chapter-code>` is supported in the current build.");
  }

  const chapterCode = args[1];
  if (!chapterCode) {
    throw new Error("Missing chapter code for `novel write chapter`.");
  }

  const projectPath = getFlagValue(args, "--project") ?? process.cwd();
  const goal = getFlagValue(args, "--goal") ?? "";
  const apply = args.includes("--apply");
  const result = await writeChapter(projectPath, chapterCode, {
    apply,
    userGoal: goal,
  });

  console.log(`Created writing run ${result.runId}`);
  console.log(`Artifacts: ${result.runDirectory}`);
  console.log(`Patch: ${result.patch.filePath}`);
  console.log(`Applied: ${result.applied ? "yes" : "no"}`);
  if (result.revisionId) {
    console.log(`Revision: ${result.revisionId}`);
  }
}

async function handleCheck(args: string[]): Promise<void> {
  const subcommand = args[0];
  if (subcommand !== "consistency") {
    throw new Error("Only `novel check consistency` is supported in the current build.");
  }

  const projectPath = getFlagValue(args, "--project") ?? process.cwd();
  const chapterCode = getFlagValue(args, "--chapter");
  const result = await checkConsistency(projectPath, chapterCode);

  console.log(`Created consistency run ${result.runId}`);
  console.log(`Artifacts: ${result.runDirectory}`);
  console.log(`Reports: ${result.reportPaths.join(", ")}`);
}

async function handleServe(args: string[]): Promise<void> {
  const projectPath = getFlagValue(args, "--project");
  const host = getFlagValue(args, "--host") ?? "127.0.0.1";
  const port = Number.parseInt(getFlagValue(args, "--port") ?? "4310", 10);

  if (Number.isNaN(port)) {
    throw new Error("`--port` must be a valid number.");
  }

  const server = await startRuntimeServer(projectPath ? { host, port, defaultProjectPath: projectPath } : { host, port });

  console.log(`Runtime server listening on http://${server.host}:${server.port}`);
  if (projectPath) {
    console.log(`Default project: ${projectPath}`);
  }

  await new Promise<void>(() => {
    // Keep the process alive until interrupted.
  });
}

async function handleRun(args: string[]): Promise<void> {
  const taskKind = args[0];
  if (taskKind !== "task") {
    throw new Error("Only `novel run task <goal>` is supported in the current foundation build.");
  }

  const projectPath = getFlagValue(args, "--project") ?? process.cwd();
  const filteredArgs = args.filter((value, index) => value !== "--project" && args[index - 1] !== "--project");
  const goal = filteredArgs.slice(1).join(" ").trim();

  if (!goal) {
    throw new Error("Missing user goal for `novel run task`.");
  }

  const run = await createTaskRun(projectPath, goal, "task");
  console.log(`Created run ${run.runId}`);
  console.log(`Artifacts: ${run.runDirectory}`);
}

async function handleEngines(args: string[]): Promise<void> {
  const subcommand = args[0];
  if (subcommand !== "test") {
    throw new Error("Only `novel engines test` is supported in the current foundation build.");
  }

  const projectPath = getFlagValue(args, "--project") ?? process.cwd();
  const { config, paths } = await loadWorkspace(projectPath);
  const bindings = await resolveEngines(config);
  const results = Object.entries(bindings.roles).map(([role, providerName]) => {
    const provider = bindings.providers[providerName];
    return {
      role,
      provider: providerName,
      configured: Boolean(provider),
      model: provider?.model ?? null,
      adapter: provider?.adapter ?? null,
      apiKeyPresent: provider?.apiKey ? true : provider?.apiKeyEnv ? Boolean(process.env[provider.apiKeyEnv]) : false,
    };
  });

  console.log(
    JSON.stringify(
      {
        projectRoot: paths.root,
        roles: results,
        policies: bindings.policies,
      },
      null,
      2,
    ),
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];
  const rest = args.slice(1);

  switch (command) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      printHelp();
      return;
    case "init":
      await handleInit(rest);
      return;
    case "inspect":
      await handleInspect(rest);
      return;
    case "plan":
      await handlePlan(rest);
      return;
    case "write":
      await handleWrite(rest);
      return;
    case "check":
      await handleCheck(rest);
      return;
    case "serve":
      await handleServe(rest);
      return;
    case "run":
      await handleRun(rest);
      return;
    case "engines":
      await handleEngines(rest);
      return;
    default:
      throw new Error(`Unknown command: ${command}`);
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`error: ${message}`);
  process.exitCode = 1;
});
