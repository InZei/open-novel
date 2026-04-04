export interface ParsedArgs {
  _: string[];
  [key: string]: string | boolean | string[] | undefined;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = { _: [] };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]!;
    if (!token.startsWith("--")) {
      parsed._.push(token);
      continue;
    }

    if (token.startsWith("--no-")) {
      parsed[token.slice(5)] = false;
      continue;
    }

    const [rawKey, inlineValue] = token.slice(2).split("=", 2);
    const key = (rawKey ?? "").trim();
    if (inlineValue !== undefined) {
      parsed[key] = inlineValue;
      continue;
    }

    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith("--")) {
      parsed[key] = next;
      index += 1;
      continue;
    }

    parsed[key] = true;
  }

  return parsed;
}

export function requireStringArg(args: ParsedArgs, key: string): string {
  const value = args[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Missing required argument --${key}`);
  }
  return value;
}

export function optionalStringArg(args: ParsedArgs, key: string, fallback = ""): string {
  const value = args[key];
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
}

export function booleanArg(args: ParsedArgs, key: string): boolean {
  return args[key] === true;
}
