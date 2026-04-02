import { chatCompletion, extractJsonObject, resolveRoleProvider } from "./llm.js";
import { runArchitect, runContinuity, runWriter } from "./agents.js";
import type {
  ChapterBrief,
  ChapterContext,
  ConsistencyReport,
  RoleExecutionResult,
  ScenePlanItem,
} from "./types.js";

interface ArchitectPayload {
  chapterBrief: ChapterBrief;
  scenePlan: ScenePlanItem[];
}

interface ContinuityPayload {
  passed: boolean;
  issues: ConsistencyReport["issues"];
  summary: string;
}

function normalizeContinuityType(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized.includes("pov")) {
    return "pov_missing";
  }
  if (normalized.includes("omniscient")) {
    return "omniscient_leak";
  }
  if (normalized.includes("timeline")) {
    return "timeline_gap";
  }
  if (normalized.includes("exposition") || normalized.includes("expository")) {
    return "exposition";
  }

  return normalized || "consistency";
}

function normalizeContinuitySeverity(value: string): ConsistencyReport["issues"][number]["severity"] {
  const normalized = value.trim().toLowerCase();
  switch (normalized) {
    case "critical":
    case "high":
    case "medium":
    case "low":
    case "warning":
    case "info":
      return normalized;
    default:
      return "warning";
  }
}

function modelWarning(role: string, providerName: string, message: string): string {
  return `[${role}:${providerName}] ${message}`;
}

function validateScenePlan(scenePlan: ScenePlanItem[], chapterCode: string): ScenePlanItem[] {
  return scenePlan.map((scene, index) => ({
    sceneId: scene.sceneId || `${chapterCode}_scene_${index + 1}`,
    sceneIndex: scene.sceneIndex || index + 1,
    label: scene.label || `Scene ${index + 1}`,
    purpose: scene.purpose || "推进章节任务。",
    surfaceGoal: scene.surfaceGoal || "推进当前场景表面任务。",
    hiddenIntent: scene.hiddenIntent || "在对话或动作里保留真正目标。",
    subtextPressure: scene.subtextPressure || "medium",
    sensoryFocusPrimary: scene.sensoryFocusPrimary || "环境里的细小变化",
    sensoryFocusSecondary: scene.sensoryFocusSecondary || "动作和触感",
    povCharacter: scene.povCharacter || "未指定 POV",
    entryState: scene.entryState || "角色带着未完成的问题进入场景。",
    exitState: scene.exitState || "场景结束时局面发生变化。",
  }));
}

function meaningfulSourceDensity(value: string): number {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#")).join("").length;
}

function isArchitectInputTooSparse(context: ChapterContext): boolean {
  return meaningfulSourceDensity(context.premiseContent) < 20 && meaningfulSourceDensity(context.chapterCardContent) < 20;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }

  if (typeof value === "string" && value.trim() !== "") {
    return [value];
  }

  return [];
}

async function withFallback<T>(
  context: ChapterContext,
  role: string,
  fallbackFactory: () => T,
  execute: (providerName: string) => Promise<T>,
): Promise<RoleExecutionResult<T>> {
  const resolved = await resolveRoleProvider(context.projectConfig, role);
  if (!resolved) {
    return {
      value: fallbackFactory(),
      warnings: [],
    };
  }

  try {
    return {
      value: await execute(resolved.providerName),
      warnings: [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (resolved.bindings.policies.allowFallback === false) {
      throw error;
    }

    return {
      value: fallbackFactory(),
      warnings: [modelWarning(role, resolved.providerName, `Model call failed; fell back to deterministic flow. ${message}`)],
    };
  }
}

export async function maybeRunArchitectModel(
  context: ChapterContext,
  userGoal: string,
): Promise<RoleExecutionResult<{ chapterBrief: ChapterBrief; scenePlan: ScenePlanItem[] }>> {
  const fallback = () => runArchitect(context, userGoal);
  if (isArchitectInputTooSparse(context)) {
    return {
      value: fallback(),
      warnings: ["[architect] Source premise/chapter card is too sparse for reliable model planning; used deterministic flow."],
    };
  }

  const resolved = await resolveRoleProvider(context.projectConfig, "architect");
  if (!resolved) {
    return { value: fallback(), warnings: [] };
  }

  try {
    const content = await chatCompletion(
      resolved.provider,
      [
        {
          role: "system",
          content:
            "你是小说工作台里的 Architect。只输出 JSON，不要输出解释。JSON 格式必须是 {\"chapterBrief\": {...}, \"scenePlan\": [...]}。",
        },
        {
          role: "user",
          content: [
            `项目：${context.projectTitle}`,
            `语言：${context.language}`,
            `章节：${context.chapterCode}`,
            `用户目标：${userGoal || "无额外目标"}`,
            "",
            "请根据以下材料生成 chapterBrief 和 scenePlan。",
            "不要凭空发明世界观大设定、人物姓名、组织名称，除非输入材料里已经出现。",
            "如果输入信息不足，请保持抽象、局部、可执行，而不是补完整本书背景。",
            "chapterBrief 必须包含：chapterCode,title,premiseAnchor,centralConflict,emotionalTarget,pacingNotes,povCharacter,sensoryFocusPrimary,sensoryFocusSecondary,subtextDirective,endingHook,risks。",
            "scenePlan 每个场景必须包含：sceneId,sceneIndex,label,purpose,surfaceGoal,hiddenIntent,subtextPressure,sensoryFocusPrimary,sensoryFocusSecondary,povCharacter,entryState,exitState。",
            "只返回 JSON，不要 markdown。",
            "",
            "Premise:",
            context.premiseContent,
            "",
            "Chapter Card:",
            context.chapterCardContent,
            "",
            "Timeline:",
            context.timelineContent,
          ].join("\n"),
        },
      ],
      { temperature: 0.7, responseFormat: "json_object" },
    );

    const payload = extractJsonObject<ArchitectPayload>(content);
    const chapterBrief: ChapterBrief = {
      ...payload.chapterBrief,
      chapterCode: payload.chapterBrief.chapterCode || context.chapterCode,
      title: payload.chapterBrief.title || `Chapter ${context.chapterCode}`,
      risks: toStringArray(payload.chapterBrief.risks),
    };

    return {
      value: {
        chapterBrief,
        scenePlan: validateScenePlan(payload.scenePlan ?? [], context.chapterCode),
      },
      warnings: [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (resolved.bindings.policies.allowFallback === false) {
      throw error;
    }

    return {
      value: fallback(),
      warnings: [modelWarning("architect", resolved.providerName, `Model call failed; fell back to deterministic flow. ${message}`)],
    };
  }
}

export async function maybeRunWriterModel(
  context: ChapterContext,
  chapterBrief: ChapterBrief,
  scenePlan: ScenePlanItem[],
): Promise<RoleExecutionResult<string>> {
  return withFallback(
    context,
    "writer",
    () => runWriter(context, chapterBrief, scenePlan),
    async () =>
      chatCompletion(
        (await resolveRoleProvider(context.projectConfig, "writer"))!.provider,
        [
          {
            role: "system",
            content: "你是小说工作台里的 Writer。输出章节草稿 markdown，不要输出解释。",
          },
          {
            role: "user",
            content: [
              `项目：${context.projectTitle}`,
              `语言：${context.language}`,
              `章节：${context.chapterCode}`,
              "",
              "请根据以下 chapterBrief 和 scenePlan 写出章节草稿。要求：",
              "1. 保持 POV 一致。",
              "2. 不要把潜台词直接解释出来。",
              "3. 让感官锚点落在正文里。",
              "4. 输出 markdown 正文。",
              "",
              "Chapter Brief:",
              JSON.stringify(chapterBrief, null, 2),
              "",
              "Scene Plan:",
              JSON.stringify(scenePlan, null, 2),
              "",
              "Existing Draft:",
              context.draftContent,
            ].join("\n"),
          },
        ],
        { temperature: 0.85 },
      ),
  );
}

export async function maybeRunContinuityModel(
  context: ChapterContext,
  chapterBrief: ChapterBrief,
  draftText: string,
): Promise<RoleExecutionResult<ConsistencyReport>> {
  const fallback = () => runContinuity(draftText, chapterBrief, context);
  const resolved = await resolveRoleProvider(context.projectConfig, "continuity");
  if (!resolved) {
    return { value: fallback(), warnings: [] };
  }

  try {
    const content = await chatCompletion(
      resolved.provider,
      [
        {
          role: "system",
          content:
            "你是小说工作台里的 Continuity 审核器。只输出 JSON，不要输出解释。JSON 格式必须是 {\"passed\": boolean, \"issues\": [{\"type\": string, \"severity\": string, \"message\": string, \"evidence\": string?}], \"summary\": string}。",
        },
        {
          role: "user",
          content: [
            `章节：${context.chapterCode}`,
            "请检查 POV、一致性、时间线、解释性语言。",
            "",
            "Chapter Brief:",
            JSON.stringify(chapterBrief, null, 2),
            "",
            "Timeline:",
            context.timelineContent,
            "",
            "Draft:",
            draftText,
          ].join("\n"),
        },
      ],
      { temperature: 0.2, responseFormat: "json_object" },
    );

    const payload = extractJsonObject<ContinuityPayload>(content);
    return {
      value: {
        chapterCode: context.chapterCode,
        passed: payload.passed,
        issues: (payload.issues ?? []).map((issue) => ({
          ...issue,
          type: normalizeContinuityType(issue.type),
          severity: normalizeContinuitySeverity(issue.severity),
        })),
        summary: payload.summary || "Model continuity review completed.",
      },
      warnings: [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (resolved.bindings.policies.allowFallback === false) {
      throw error;
    }

    return {
      value: fallback(),
      warnings: [modelWarning("continuity", resolved.providerName, `Model call failed; fell back to deterministic flow. ${message}`)],
    };
  }
}
