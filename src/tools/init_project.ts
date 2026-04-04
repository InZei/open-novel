import path from "node:path";

import { optionalStringArg, parseArgs } from "../lib/args.js";
import { ensureProjectInitialized, getWorkspacePaths } from "../lib/project.js";

export async function main(argv: string[]): Promise<unknown> {
  const args = parseArgs(argv);
  const root = path.resolve(optionalStringArg(args, "root", args._[0] ?? "."));
  const title = optionalStringArg(args, "title", path.basename(root));
  const language = optionalStringArg(args, "language", "zh-CN");
  const paths = await ensureProjectInitialized(root, title, language);
  return {
    root: paths.root,
    novelYaml: getWorkspacePaths(root).novelYaml,
    message: `Initialized novel workspace at ${root}.`,
  };
}
