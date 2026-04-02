const projectTree = [
  "novel.yaml",
  "bible/premise.md",
  "bible/world.md",
  "outline/arcs.md",
  "outline/timeline.md",
  "drafts/ch001_draft.md",
  "reports/consistency/ch001.json",
];

const contextItems = [
  "当前章摘要",
  "涉及角色",
  "时间线节点",
  "相关伏笔",
  "canon facts",
];

const diffItems = [
  "drafts/ch001_draft.md",
  "outline/timeline.md",
  "bible/characters/protagonist.md",
  ".open_novel/canon.sqlite3",
];

const logItems = [
  "loaded novel.yaml",
  "scanned outline/timeline.md",
  "selected writer + continuity agents",
  "prepared patch candidates",
];

export default function App() {
  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Open Novel</p>
          <h1>Novel Workspace</h1>
        </div>
        <div className="command">novel run task "重写第 12 章并同步设定"</div>
      </header>

      <main className="layout">
        <section className="panel tree">
          <h2>Project Tree</h2>
          <ul>
            {projectTree.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="panel editor">
          <h2>Editor</h2>
          <div className="editor-card">
            <p className="muted">Chapter Draft</p>
            <pre>{`# Chapter 1

Scene goal: establish the protagonist's false control.

Conflict seeds:
- the promise already made
- the cost hidden from the protagonist
`}</pre>
          </div>
        </section>

        <section className="panel side">
          <div className="subpanel">
            <h2>Context</h2>
            <ul>
              {contextItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="subpanel">
            <h2>Diff</h2>
            <ul>
              {diffItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="subpanel">
            <h2>Task Log</h2>
            <ul>
              {logItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

