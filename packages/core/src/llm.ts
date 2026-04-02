import { resolveEngines } from "./config.js";
import type { ChatMessage, ProjectConfig, ProviderConfig, ResolvedEngineBindings } from "./types.js";

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength)}...`;
}

function resolveApiKey(provider: ProviderConfig): string | null {
  if (provider.apiKey) {
    return provider.apiKey;
  }

  if (provider.apiKeyEnv) {
    return process.env[provider.apiKeyEnv] ?? null;
  }

  return null;
}

export async function resolveRoleProvider(projectConfig: ProjectConfig, role: string): Promise<{
  bindings: ResolvedEngineBindings;
  providerName: string;
  provider: ProviderConfig;
} | null> {
  const bindings = await resolveEngines(projectConfig);
  const providerName = bindings.roles[role];
  if (!providerName) {
    return null;
  }

  const provider = bindings.providers[providerName];
  if (!provider) {
    throw new Error(`Engine role \`${role}\` points to unknown provider \`${providerName}\`.`);
  }

  return {
    bindings,
    providerName,
    provider,
  };
}

export async function chatCompletion(
  provider: ProviderConfig,
  messages: ChatMessage[],
  options?: { temperature?: number; responseFormat?: "json_object" },
): Promise<string> {
  if (provider.adapter !== "openai-compatible") {
    throw new Error(`Unsupported adapter: ${provider.adapter}`);
  }

  const apiKey = resolveApiKey(provider);
  if (!apiKey) {
    throw new Error(`Provider ${provider.model} is missing an API key or configured env var.`);
  }

  const baseUrl = provider.baseUrl?.replace(/\/$/, "");
  if (!baseUrl) {
    throw new Error(`Provider ${provider.model} is missing baseUrl.`);
  }

  const controller = new AbortController();
  const timeoutMs = provider.timeoutMs ?? 60_000;
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature: options?.temperature ?? 0.6,
        ...(options?.responseFormat ? { response_format: { type: options.responseFormat } } : {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Model request failed: ${response.status} ${truncate(await response.text(), 600)}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };

    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Model response did not contain message content.");
    }

    return content;
  } finally {
    clearTimeout(timeout);
  }
}

export function extractJsonObject<T>(content: string): T {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw new Error("Model response did not contain a JSON object.");
  }

  return JSON.parse(content.slice(start, end + 1)) as T;
}
