import { startTransition, useEffect, useMemo, useState } from "react";

interface WorkspaceSummary {
  root: string;
  title: string;
  language: string;
  draftCount: number;
  chapterOutlineCount: number;
  runCount: number;
  revisionCount: number;
  databaseFile: string;
}

interface RunListItem {
  runId: string;
  taskType: string;
  userGoal: string;
  status: string;
  createdAt: string;
  summary?: string;
  warnings: string[];
}

interface WorkspaceSnapshot {
  summary: WorkspaceSummary;
  projectTree: string[];
  selectedChapterCode: string;
  chapterCard: string;
  draftText: string;
  consistencyReportPath?: string;
  consistencyReportText?: string;
  latestRuns: RunListItem[];
}

const apiBase = import.meta.env.VITE_OPEN_NOVEL_API_BASE ?? "http://127.0.0.1:4310";

function queryParam(key: string): string {
  return new URLSearchParams(window.location.search).get(key) ?? "";
}

function formatRunTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function previewLines(content: string, fallback: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .slice(0, 6)
    .concat(content.trim() === "" ? [fallback] : []);
}

export default function App() {
  const [projectPath, setProjectPath] = useState(queryParam("projectPath"));
  const [chapterCode, setChapterCode] = useState(queryParam("chapterCode") || "ch001");
  const [goal, setGoal] = useState("强化本章的冲突和结尾钩子");
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLabel, setActionLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const commandPreview = useMemo(() => {
    const projectFlag = projectPath.trim() === "" ? "" : ` --project ${projectPath}`;
    return `novel write chapter ${chapterCode}${projectFlag} --goal "${goal}"`;
  }, [chapterCode, goal, projectPath]);

  async function loadWorkspace(nextProjectPath = projectPath, nextChapterCode = chapterCode): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const url = new URL("/api/workspace", apiBase);
      if (nextProjectPath.trim() !== "") {
        url.searchParams.set("projectPath", nextProjectPath);
      }
      url.searchParams.set("chapterCode", nextChapterCode);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = (await response.json()) as WorkspaceSnapshot;
      startTransition(() => {
        setSnapshot(data);
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setLoading(false);
    }
  }

  async function runAction(
    endpoint: "/api/plan-chapter" | "/api/write-chapter" | "/api/check-consistency",
    label: string,
    body: Record<string, unknown>,
  ): Promise<void> {
    setActionLabel(label);
    setError(null);

    try {
      const response = await fetch(new URL(endpoint, apiBase), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectPath,
          chapterCode,
          ...body,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      await loadWorkspace(projectPath, chapterCode);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setActionLabel(null);
    }
  }

  useEffect(() => {
    void loadWorkspace(projectPath, chapterCode);
  }, []);

  const chapterCardLines = previewLines(snapshot?.chapterCard ?? "", "章节卡仍为空。");
  const reportLines = previewLines(snapshot?.consistencyReportText ?? "", "还没有一致性报告。");
  const latestRun = snapshot?.latestRuns[0] ?? null;

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Open Novel</p>
          <h1>{snapshot?.summary.title ?? "Novel Workspace"}</h1>
          <p className="muted meta">
            {snapshot ? `${snapshot.summary.language} · ${snapshot.summary.runCount} runs · ${snapshot.summary.revisionCount} revisions` : "等待 runtime 响应"}
          </p>
        </div>
        <div className="command">{commandPreview}</div>
      </header>

      <section className="panel controls">
        <div className="field">
          <label htmlFor="projectPath">Project</label>
          <input id="projectPath" value={projectPath} onChange={(event) => setProjectPath(event.target.value)} placeholder="/path/to/project" />
        </div>
        <div className="field compact">
          <label htmlFor="chapterCode">Chapter</label>
          <input id="chapterCode" value={chapterCode} onChange={(event) => setChapterCode(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="goal">Goal</label>
          <input id="goal" value={goal} onChange={(event) => setGoal(event.target.value)} />
        </div>
        <div className="actions">
          <button type="button" onClick={() => void loadWorkspace(projectPath, chapterCode)} disabled={loading || actionLabel !== null}>
            Refresh
          </button>
          <button type="button" onClick={() => void runAction("/api/plan-chapter", "Planning", { goal })} disabled={loading || actionLabel !== null}>
            Plan
          </button>
          <button type="button" onClick={() => void runAction("/api/write-chapter", "Writing", { goal, apply: false })} disabled={loading || actionLabel !== null}>
            Write Patch
          </button>
          <button type="button" className="strong" onClick={() => void runAction("/api/write-chapter", "Applying", { goal, apply: true })} disabled={loading || actionLabel !== null}>
            Apply Draft
          </button>
          <button type="button" onClick={() => void runAction("/api/check-consistency", "Checking", {})} disabled={loading || actionLabel !== null}>
            Check
          </button>
        </div>
        <div className="status">
          <span>{loading ? "Loading workspace…" : actionLabel ? `${actionLabel}…` : "Idle"}</span>
          {error ? <span className="error">{error}</span> : null}
        </div>
      </section>

      <main className="layout">
        <section className="panel tree">
          <h2>Project Tree</h2>
          <ul>
            {(snapshot?.projectTree ?? []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="panel editor">
          <div className="editor-head">
            <div>
              <h2>Editor</h2>
              <p className="muted">{snapshot?.summary.root ?? "等待项目目录"}</p>
            </div>
            <div className="badge">{snapshot?.selectedChapterCode ?? chapterCode}</div>
          </div>
          <div className="editor-card">
            <p className="muted">Draft</p>
            <pre>{snapshot?.draftText || "还没有可显示的草稿内容。"}</pre>
          </div>
        </section>

        <section className="panel side">
          <div className="subpanel">
            <h2>Context</h2>
            <ul>
              {chapterCardLines.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="subpanel">
            <h2>Diff / Report</h2>
            <p className="muted path">{snapshot?.consistencyReportPath ?? "No report path yet"}</p>
            <ul>
              {reportLines.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="subpanel">
            <h2>Task Log</h2>
            {latestRun ? (
              <div className="run-card">
                <p className="run-title">{latestRun.taskType}</p>
                <p className="muted">{formatRunTime(latestRun.createdAt)}</p>
                <p>{latestRun.summary ?? latestRun.userGoal}</p>
              </div>
            ) : null}
            <ul>
              {(snapshot?.latestRuns ?? []).map((run) => (
                <li key={run.runId}>
                  <strong>{run.taskType}</strong> {run.status} · {run.userGoal}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
