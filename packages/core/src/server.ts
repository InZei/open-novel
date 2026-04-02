import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { buildWorkspaceSnapshot } from "./runtime-api.js";
import { checkConsistency, planChapter, writeChapter } from "./workflows.js";
import type { ServerHandle, ServerOptions } from "./types.js";

interface JsonRequest {
  projectPath?: string;
  chapterCode?: string;
  goal?: string;
  apply?: boolean;
}

function sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(`${JSON.stringify(payload, null, 2)}\n`);
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function resolveProjectPath(url: URL, body: JsonRequest, defaultProjectPath?: string): string {
  return body.projectPath ?? url.searchParams.get("projectPath") ?? defaultProjectPath ?? process.cwd();
}

function resolveChapterCode(url: URL, body: JsonRequest): string {
  return body.chapterCode ?? url.searchParams.get("chapterCode") ?? "ch001";
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, defaultProjectPath?: string): Promise<void> {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");

  if (request.method === "OPTIONS") {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method === "GET" && url.pathname === "/health") {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/workspace") {
    const snapshot = await buildWorkspaceSnapshot(resolveProjectPath(url, {}, defaultProjectPath), resolveChapterCode(url, {}));
    sendJson(response, 200, snapshot);
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 404, { error: "Not found" });
    return;
  }

  const bodyText = await readBody(request);
  const body = bodyText.trim() === "" ? {} : (JSON.parse(bodyText) as JsonRequest);
  const projectPath = resolveProjectPath(url, body, defaultProjectPath);
  const chapterCode = resolveChapterCode(url, body);

  if (url.pathname === "/api/plan-chapter") {
    sendJson(response, 200, await planChapter(projectPath, chapterCode, body.goal ?? ""));
    return;
  }

  if (url.pathname === "/api/write-chapter") {
    sendJson(
      response,
      200,
      await writeChapter(projectPath, chapterCode, {
        apply: body.apply ?? false,
        userGoal: body.goal ?? "",
      }),
    );
    return;
  }

  if (url.pathname === "/api/check-consistency") {
    sendJson(response, 200, await checkConsistency(projectPath, body.chapterCode));
    return;
  }

  sendJson(response, 404, { error: "Not found" });
}

export async function startRuntimeServer(options?: ServerOptions): Promise<ServerHandle> {
  const host = options?.host ?? "127.0.0.1";
  const port = options?.port ?? 4310;
  const server = createServer((request, response) => {
    handleRequest(request, response, options?.defaultProjectPath).catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      sendJson(response, 500, { error: message });
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve();
    });
  });

  return {
    host,
    port,
    close: async () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      }),
  };
}
