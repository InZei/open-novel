import { createDefaultBudgetPlan } from "./context-budget.js";
import { formatChapterTitle } from "./chapters.js";
import type {
  ChapterBrief,
  ChapterContext,
  ConsistencyReport,
  ContinuityIssue,
  DirectorPlan,
  ScenePlanItem,
} from "./types.js";

function meaningfulLines(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#") && !line.startsWith("- "));
}

function bulletLines(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim());
}

function firstMeaningful(content: string, fallback: string): string {
  return meaningfulLines(content)[0] ?? fallback;
}

function inferPovCharacter(content: string): string {
  const patterns = [
    /POV\s*[:：]\s*(.+)$/im,
    /视角\s*[:：]\s*(.+)$/im,
    /pov_character\s*[:：]\s*(.+)$/im,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return "未指定 POV";
}

function inferConflict(context: ChapterContext): string {
  const bullets = bulletLines(context.chapterCardContent);
  if (bullets.length > 0) {
    return bullets[0]!;
  }

  return firstMeaningful(context.chapterCardContent, "让主角在本章面对一个无法继续回避的压力点。");
}

export function runDirector(context: ChapterContext, userGoal: string): DirectorPlan {
  const selectedFiles = [
    "novel.yaml",
    "bible/premise.md",
    "bible/style-guide.md",
    `outline/chapters/${context.chapterCode}.md`,
    `drafts/${context.chapterCode}_draft.md`,
    "outline/timeline.md",
  ];

  return {
    chapterCode: context.chapterCode,
    userGoal,
    selectedFiles,
    selectedAgents: ["director", "architect", "writer", "continuity"],
    budget: createDefaultBudgetPlan(),
    notes: [
      "Keep chapter-level constraints ahead of stylistic examples.",
      "Prefer local patch output over whole-project rewrites.",
      "Hold POV as a hard constraint during generation and review.",
    ],
  };
}

export function runArchitect(context: ChapterContext, userGoal: string): { chapterBrief: ChapterBrief; scenePlan: ScenePlanItem[] } {
  const premiseAnchor = firstMeaningful(context.premiseContent, "故事承诺待补充。");
  const centralConflict = inferConflict(context);
  const povCharacter = inferPovCharacter(context.chapterCardContent);
  const chapterTitle = formatChapterTitle(context.chapterCode);
  const chapterBullets = bulletLines(context.chapterCardContent);
  const secondaryBeat = chapterBullets[1] ?? "让角色在推进表面目标时暴露新的代价。";
  const closingBeat = chapterBullets[2] ?? "在结尾留下一个会迫使下一章继续推进的钩子。";

  const chapterBrief: ChapterBrief = {
    chapterCode: context.chapterCode,
    title: chapterTitle,
    premiseAnchor,
    centralConflict,
    emotionalTarget: "让主角的表面控制出现细小裂缝，但还不允许彻底摊牌。",
    pacingNotes: "前段稳住信息，中段加压，尾段用动作或沉默制造钩子。",
    povCharacter,
    sensoryFocusPrimary: "空气里的旧味道和迟疑造成的身体反应",
    sensoryFocusSecondary: "金属、布料或桌面被触碰时的细小声音",
    subtextDirective: "角色表面上处理眼前事务，真正目的是试探对方是否可信。",
    endingHook: "让章节结尾留下一个尚未说破、但已经无法回避的问题。",
    risks: [
      povCharacter === "未指定 POV" ? "Chapter card does not declare a POV character." : "Avoid slipping into other characters' interior certainty.",
      "Do not explain the subtext directly in dialogue.",
    ],
  };

  const scenePlan: ScenePlanItem[] = [
    {
      sceneId: `${context.chapterCode}_scene_1`,
      sceneIndex: 1,
      label: "Setup Pressure",
      purpose: "稳定场景并明确本章表面任务。",
      surfaceGoal: centralConflict,
      hiddenIntent: "先确认对方的态度边界，再决定是否暴露真实焦虑。",
      subtextPressure: "medium",
      sensoryFocusPrimary: chapterBrief.sensoryFocusPrimary,
      sensoryFocusSecondary: "门缝、杯沿或椅脚带来的轻微噪音",
      povCharacter,
      entryState: "主角仍想维持局面可控。",
      exitState: "主角开始意识到对方没有按预期配合。",
    },
    {
      sceneId: `${context.chapterCode}_scene_2`,
      sceneIndex: 2,
      label: "Escalation",
      purpose: "把隐含冲突推到必须选择的程度。",
      surfaceGoal: secondaryBeat,
      hiddenIntent: "逼迫对方先露出破绽，同时掩饰自己的真实代价。",
      subtextPressure: "high",
      sensoryFocusPrimary: "呼吸节奏、衣料摩擦、桌面震动",
      sensoryFocusSecondary: chapterBrief.sensoryFocusSecondary,
      povCharacter,
      entryState: "双方都还维持礼貌或表面秩序。",
      exitState: "至少一方已无法完全维持体面。",
    },
    {
      sceneId: `${context.chapterCode}_scene_3`,
      sceneIndex: 3,
      label: "Hook",
      purpose: "收束本章并把读者推向下一章。",
      surfaceGoal: closingBeat,
      hiddenIntent: "让表面结论成立，但真正的问题留在动作或沉默里。",
      subtextPressure: "medium",
      sensoryFocusPrimary: "环境突然安静下来后的细节变化",
      sensoryFocusSecondary: "手势停顿与视线回避",
      povCharacter,
      entryState: "冲突已经留下后果。",
      exitState: "主角带着新的不确定性离开场景。",
    },
  ];

  if (userGoal.trim() !== "") {
    chapterBrief.risks.push(`User goal to honor: ${userGoal}`);
  }

  return { chapterBrief, scenePlan };
}

export function runWriter(context: ChapterContext, chapterBrief: ChapterBrief, scenePlan: ScenePlanItem[]): string {
  const existingDraft = meaningfulLines(context.draftContent);
  const draftSeed = existingDraft[0] ?? "草稿仍为空，需要先建立清晰的章内张力。";
  const narrationLead = chapterBrief.povCharacter === "未指定 POV" ? "主视角人物" : chapterBrief.povCharacter;

  const sections = scenePlan.map((scene) => {
    const prose = [
      `## Scene ${scene.sceneIndex}: ${scene.label}`,
      "",
      `${narrationLead}先抓住一件具体的小事，让场面看起来仍在控制之中。${scene.sensoryFocusPrimary}先进入读者感知，避免直接说明情绪。`,
      "",
      `表面任务是“${scene.surfaceGoal}”，但真正的拉扯在于“${scene.hiddenIntent}”。对白不要把答案说满，让停顿、转移话题和动作承担信息。`,
      "",
      `当场面推进到这一段时，要让角色从“${scene.entryState}”走到“${scene.exitState}”。结尾处保留一个没有被正式命名的压力点。`,
      "",
    ];

    return prose.join("\n");
  });

  return [
    `# ${chapterBrief.title}`,
    "",
    `> Draft intent: ${chapterBrief.centralConflict}`,
    `> Existing seed: ${draftSeed}`,
    "",
    `本章锚点：${chapterBrief.premiseAnchor}`,
    "",
    ...sections,
    `结尾钩子：${chapterBrief.endingHook}`,
    "",
  ].join("\n");
}

function collectIssue(type: ContinuityIssue["type"], severity: ContinuityIssue["severity"], message: string, evidence?: string): ContinuityIssue {
  return evidence === undefined ? { type, severity, message } : { type, severity, message, evidence };
}

export function runContinuity(draftText: string, chapterBrief: ChapterBrief, context: ChapterContext): ConsistencyReport {
  const issues: ContinuityIssue[] = [];

  if (chapterBrief.povCharacter === "未指定 POV") {
    issues.push(collectIssue("pov_missing", "warning", "Chapter card does not declare a POV character."));
  }

  const omniscientPatterns = [
    /所有人都知道/g,
    /她不知道的是/g,
    /他不知道的是/g,
    /与此同时，[^。\n]{0,30}(心想|意识到)/g,
  ];

  for (const pattern of omniscientPatterns) {
    const match = draftText.match(pattern);
    if (match?.[0]) {
      issues.push(collectIssue("omniscient_leak", "warning", "Draft contains phrasing that may break chapter POV.", match[0]));
    }
  }

  const expositionPatterns = [/其实/g, /事实上/g, /换句话说/g, /也就是说/g];
  for (const pattern of expositionPatterns) {
    const match = draftText.match(pattern);
    if (match?.[0]) {
      issues.push(collectIssue("exposition", "info", "Draft leans on explanatory phrasing that the editor should tighten.", match[0]));
      break;
    }
  }

  if (!context.timelineContent.includes(context.chapterCode)) {
    issues.push(
      collectIssue(
        "timeline_gap",
        "info",
        "Timeline file does not explicitly reference this chapter yet; continuity sync will need follow-up.",
      ),
    );
  }

  return {
    chapterCode: context.chapterCode,
    passed: issues.every((issue) => issue.severity !== "warning"),
    issues,
    summary:
      issues.length === 0
        ? "No obvious continuity issues were detected in the deterministic baseline review."
        : `Detected ${issues.length} continuity signals that should stay visible in review.`,
  };
}
