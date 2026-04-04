export function novelYamlTemplate(title: string, language: string): string {
  return `version: 1
project:
  title: ${title}
  language: ${language}
defaults:
  paragraph_mode: web-serial-natural
  chapter_title_mode: optional
`;
}

export function chapterCardTemplate(chapterCode: string, goal = "", pov = "TBD"): string {
  return `# ${chapterCode} Chapter Card

Chapter Goal: ${goal || "TBD"}
Conflict: TBD
POV: ${pov}
Emotional Start: TBD
Emotional End: TBD
Ending Hook: TBD
Draft Level: rough
Working Title: TBD
Primary Style Driver: TBD
Support Style Driver: TBD
Forbidden Drift: TBD

## Must Include
- TBD

## Must Avoid
- TBD

## Title Candidates
- TBD

## Pressure Return
- TBD

## Temporary Assumptions
- TBD

## Canon Dependencies
- TBD
`;
}

export function sceneCardsTemplate(chapterCode: string, count = 3): string {
  const blocks = Array.from({ length: count }, (_, index) => {
    const sceneNumber = index + 1;
    return `## Scene ${sceneNumber}
Purpose: TBD
Surface Goal: TBD
Hidden Intent: TBD
Subtext Pressure: medium
Sensory Anchor: TBD
Pacing Tag: beat
POV: TBD
Entry State: TBD
Exit State: TBD`;
  });

  return `# ${chapterCode} Scene Cards

${blocks.join("\n\n")}
`;
}

export function premiseTemplate(): string {
  return "# Premise\n\n- Premise: TBD\n- Story Promise: TBD\n- Emotional Promise: TBD\n";
}

export function themesTemplate(): string {
  return "# Themes\n\n- Theme 1: TBD\n";
}

export function styleGuideTemplate(): string {
  return "# Style Guide\n\n- Tone: TBD\n- Sentence Style: TBD\n- Dialogue Notes: TBD\n";
}

export function worldTemplate(): string {
  return "# World\n\n## Rules\n- TBD\n";
}

export function arcsTemplate(): string {
  return "# Arcs\n\n## Book Arc\n- TBD\n";
}

export function timelineTemplate(): string {
  return "# Timeline\n\n- TBD\n";
}

export function draftTemplate(chapterCode: string): string {
  return `# ${chapterCode}\n\n`;
}

export function bibleChangelogTemplate(): string {
  return "# Bible Changelog\n\n";
}
