import { homedir } from "node:os";
import path from "node:path";
import { readFile } from "node:fs/promises";

import type { ProjectConfig, ResolvedEngineBindings, UserEngineConfig } from "./types.js";

type LooseYamlScalar = string | number | boolean | null;
interface LooseYamlArray extends Array<LooseYamlValue> {}
interface LooseYamlObject {
  [key: string]: LooseYamlValue;
}
type LooseYamlValue = LooseYamlScalar | LooseYamlObject | LooseYamlArray;

function parseScalar(rawValue: string): LooseYamlValue {
  const value = rawValue.trim();

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  if (value === "null") {
    return null;
  }

  if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }

  const numericValue = Number(value);
  if (!Number.isNaN(numericValue) && value !== "") {
    return numericValue;
  }

  return value;
}

function parseLooseYaml(content: string): LooseYamlObject {
  const trimmed = content.trim();
  if (trimmed === "") {
    return {};
  }

  if (trimmed.startsWith("{")) {
    return JSON.parse(trimmed) as LooseYamlObject;
  }

  const root: LooseYamlObject = {};
  const stack: Array<{ indent: number; value: LooseYamlObject }> = [{ indent: -1, value: root }];

  for (const rawLine of content.split(/\r?\n/)) {
    if (rawLine.trim() === "" || rawLine.trimStart().startsWith("#")) {
      continue;
    }

    const match = rawLine.match(/^(\s*)([^:#]+):(.*)$/);
    if (!match) {
      throw new Error(`Unsupported YAML syntax: ${rawLine}`);
    }

    const indentation = match[1] ?? "";
    const rawKey = match[2] ?? "";
    const rawValue = match[3] ?? "";
    const indent = indentation.length;
    const key = rawKey.trim();
    const valueText = rawValue.trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1]!.indent) {
      stack.pop();
    }

    const current = stack[stack.length - 1]!.value;
    if (valueText === "") {
      const nested: LooseYamlObject = {};
      current[key] = nested;
      stack.push({ indent, value: nested });
      continue;
    }

    current[key] = parseScalar(valueText);
  }

  return root;
}

function toYaml(value: LooseYamlValue, indent = 0): string {
  if (value === null) {
    return "null";
  }

  if (typeof value === "boolean" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "string") {
    return /[:#\n]/.test(value) ? JSON.stringify(value) : value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => `${" ".repeat(indent)}- ${toYaml(item, indent + 2)}`).join("\n");
  }

  return Object.entries(value)
    .map(([key, entryValue]) => {
      if (entryValue !== null && typeof entryValue === "object") {
        const nested = toYaml(entryValue, indent + 2);
        const prefix = `${" ".repeat(indent)}${key}:`;
        return nested === "" ? prefix : `${prefix}\n${nested}`;
      }

      return `${" ".repeat(indent)}${key}: ${toYaml(entryValue, indent + 2)}`;
    })
    .join("\n");
}

export function parseProjectConfig(content: string): ProjectConfig {
  return parseLooseYaml(content) as unknown as ProjectConfig;
}

export function serializeProjectConfig(config: ProjectConfig): string {
  return `${toYaml(config as unknown as LooseYamlObject)}\n`;
}

export async function readProjectConfig(configFile: string): Promise<ProjectConfig> {
  const content = await readFile(configFile, "utf8");
  return parseProjectConfig(content);
}

export async function readUserEngineConfig(filePath = path.join(homedir(), ".open-novel", "engines.yaml")): Promise<UserEngineConfig> {
  try {
    const content = await readFile(filePath, "utf8");
    return parseLooseYaml(content) as UserEngineConfig;
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError.code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

export async function resolveEngines(projectConfig: ProjectConfig): Promise<ResolvedEngineBindings> {
  const userConfig = await readUserEngineConfig();
  const providers = {
    ...(userConfig.providers ?? {}),
    ...(projectConfig.engines?.providers ?? {}),
  };
  const defaults = userConfig.defaults ?? {};
  const roles = {
    ...defaults,
    ...(projectConfig.engines?.roles ?? {}),
  };

  return {
    providers,
    roles,
    policies: {
      allowFallback: projectConfig.engines?.policies?.allowFallback ?? true,
      redactSecretsInLogs: projectConfig.engines?.policies?.redactSecretsInLogs ?? true,
      maxRetries: projectConfig.engines?.policies?.maxRetries ?? 2,
    },
  };
}
