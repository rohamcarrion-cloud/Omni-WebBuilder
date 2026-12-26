import { useEffect, useMemo, useRef, useState } from "react";
import { api, type ChatMessage, type Collection, type FileNode, type IntelligenceStatus, type Project, type Template } from "./api";

type Tab = "preview" | "code" | "data";

export default function App() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chatReady, setChatReady] = useState(false);
  const [intelligence, setIntelligence] = useState<IntelligenceStatus | null>(null);
  const [active, setActive] = useState<Project | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [tab, setTab] = useState<Tab>("preview");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [editMode, setEditMode] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [error, setError] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  async function refreshHome() {
    const [templatePayload, projectPayload, health] = await Promise.all([
      api.templates(),
      api.projects(),
      api.health(),
    ]);
    setTemplates(templatePayload.templates);
    setProjects(projectPayload.projects);
    setChatReady(health.chat);
    setIntelligence(health.intelligence);
  }

  async function signInCodex() {
    setError("");
    try {
      const payload = await api.intelligenceLogin("codex");
      await refreshHome();
      setStatus(payload.detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start Codex sign-in");
    }
  }

  useEffect(() => {
    refreshHome().catch((err) => setError(err.message));
  }, []);

  async function openProject(id: string) {
    setError("");
    setStatus("Opening project");
    const payload = await api.project(id);
    setActive(payload.project);
    setPreviewUrl(payload.preview.url || "");
    setTab("preview");
    setStatus("Preview ready");
  }

  async function createFromTemplate(template: Template, database?: string) {
    setError("");
    setStatus(`Creating ${template.name}`);
    try {
      const payload = await api.createProject({
        name: template.name,
        templateId: template.id,
        database: database || template.database,
      });
      await refreshHome();
      setActive(payload.project);
      setPreviewUrl(payload.preview.url || "");
      setTab("preview");
      setStatus("Project created");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project");
    }
  }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.data?.type !== "omni-select" || !active) return;
      const next = window.prompt(`Edit ${event.data.key}`, event.data.value);
      if (next == null) return;
      api.editContent(active.id, event.data.key, next).then(() => {
        iframeRef.current?.contentWindow?.location.reload();
      });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [active]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: "omni-edit-mode", enabled: editMode }, "*");
  }, [editMode, previewUrl, tab]);

  if (!active) {
    return (
      <div className="home">
        <header className="home-hero">
          <p className="eyebrow">Personal studio</p>
          <h1>Omni WebBuilder</h1>
          <p>Create a site from a template, then keep editing it here or in Codex. SQLite is the default database. MySQL is available when you want a server engine.</p>
        </header>
        <IntelligenceBar intelligence={intelligence} onSignIn={signInCodex} onRefresh={refreshHome} />
        {error ? <p className="error">{error}</p> : null}
        <section>
          <h2>Templates</h2>
          <div className="cards">
            {templates.map((template) => (
              <article key={template.id} className="card">
                <p className="eyebrow">{template.category}</p>
                <h3>{template.name}</h3>
                <p>{template.summary}</p>
                <div className="row">
                  <button onClick={() => createFromTemplate(template)}>Use template</button>
                  {template.database !== "none" ? (
                    <button className="ghost" onClick={() => createFromTemplate(template, "mysql")}>
                      Use with MySQL
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
        <section>
          <h2>Projects</h2>
          <div className="list">
            {projects.map((project) => (
              <button key={project.id} className="project-row" onClick={() => openProject(project.id)}>
                <strong>{project.name}</strong>
                <span>{project.template} · {project.database}</span>
              </button>
            ))}
            {!projects.length ? <p>No projects yet.</p> : null}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="studio">
      <aside className="rail">
        <button className="ghost" onClick={() => setActive(null)}>All projects</button>
        <h1>{active.name}</h1>
        <p>{active.template} · {active.database}</p>
        <ChatPanel
          projectId={active.id}
          chatReady={chatReady}
          intelligence={intelligence}
          onSignIn={signInCodex}
          onEdited={() => iframeRef.current?.contentWindow?.location.reload()}
        />
      </aside>
      <main>
        <div className="toolbar">
          <div className="row">
            <button className={tab === "preview" ? "" : "ghost"} onClick={() => setTab("preview")}>Preview</button>
            <button className={tab === "code" ? "" : "ghost"} onClick={() => setTab("code")}>Code</button>
            <button className={tab === "data" ? "" : "ghost"} onClick={() => setTab("data")}>Data</button>
          </div>
          <div className="row">
            <button className="ghost" onClick={() => setDevice(device === "desktop" ? "mobile" : "desktop")}>
              {device === "desktop" ? "Mobile" : "Desktop"}
            </button>
            <button className={editMode ? "" : "ghost"} onClick={() => setEditMode(!editMode)}>Select and edit</button>
            <button className="ghost" onClick={() => api.undo(active.id).then(() => iframeRef.current?.contentWindow?.location.reload())}>Undo</button>
            <button className="ghost" onClick={() => api.publish(active.id).then((payload) => window.open(payload.url, "_blank"))}>Publish locally</button>
            <button onClick={() => api.exportProject(active.id).then((payload) => setStatus(`Exported ${payload.archive}`))}>Export</button>
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <p className="status">{status}</p>
        {tab === "preview" ? (
          <div className={`preview-frame ${device}`}>
            <iframe
              ref={iframeRef}
              title="Preview"
              src={previewUrl}
              onLoad={() => iframeRef.current?.contentWindow?.postMessage({ type: "omni-edit-mode", enabled: editMode }, "*")}
            />
          </div>
        ) : null}
        {tab === "code" ? <CodePanel projectId={active.id} /> : null}
        {tab === "data" ? <DataPanel projectId={active.id} /> : null}
      </main>
    </div>
  );
}

function IntelligenceBar({
  intelligence,
  onSignIn,
  onRefresh,
}: {
  intelligence: IntelligenceStatus | null;
  onSignIn: () => void;
  onRefresh: () => void;
}) {
  const active = intelligence?.providers.find((provider) => provider.id === intelligence.active);
  const signedIn = Boolean(active?.ready);
  return (
    <div className="codex-bar">
      <div>
        <strong>{active?.name || "Codex"}</strong>
        <p className="hint">
          {signedIn
            ? "Signed in with ChatGPT. Omni chat uses your OpenAI plan."
            : "Sign in with Codex to use your ChatGPT plan."}
        </p>
        <div className="provider-list">
          {(intelligence?.providers || []).map((provider) => (
            <span key={provider.id} className={provider.ready ? "provider ready" : "provider"}>
              {provider.name}
              {provider.implemented ? (provider.ready ? " · ready" : " · sign in") : " · later"}
            </span>
          ))}
        </div>
      </div>
      <div className="row">
        {signedIn ? null : <button onClick={onSignIn}>Sign in with Codex</button>}
        <button className="ghost" onClick={onRefresh}>Refresh status</button>
      </div>
    </div>
  );
}

function ChatPanel({
  projectId,
  chatReady,
  intelligence,
  onSignIn,
  onEdited,
}: {
  projectId: string;
  chatReady: boolean;
  intelligence: IntelligenceStatus | null;
  onSignIn: () => void;
  onEdited: () => void;
}) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    if (!input.trim()) return;
    const next = [...messages, { role: "user" as const, content: input.trim() }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const payload = await api.chat(projectId, next);
      setMessages([...next, { role: "assistant", content: payload.reply }]);
      onEdited();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <h2>Chat</h2>
      {!chatReady ? (
        <div className="hint">
          <p>Sign in with Codex to use your ChatGPT plan. Omni chat does not use an API key.</p>
          <button onClick={onSignIn}>Sign in with Codex</button>
          {intelligence?.providers.find((provider) => provider.id === intelligence.active)?.detail ? (
            <p>{intelligence.providers.find((provider) => provider.id === intelligence.active)?.detail}</p>
          ) : null}
        </div>
      ) : (
        <p className="hint">Using Codex with your ChatGPT plan.</p>
      )}
      <div className="thread">
        {messages.map((message, index) => (
          <p key={index} className={message.role}>{message.content}</p>
        ))}
      </div>
      {error ? <p className="error">{error}</p> : null}
      <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder="Describe the change" />
      <button disabled={busy} onClick={send}>{busy ? "Working" : "Send"}</button>
    </div>
  );
}

function flatten(nodes: FileNode[], acc: string[] = []) {
  for (const node of nodes) {
    if (node.type === "file") acc.push(node.path);
    if (node.children) flatten(node.children, acc);
  }
  return acc;
}

function CodePanel({ projectId }: { projectId: string }) {
  const [files, setFiles] = useState<string[]>([]);
  const [path, setPath] = useState("");
  const [contents, setContents] = useState("");

  useEffect(() => {
    api.files(projectId).then((payload) => {
      const list = flatten(payload.files);
      setFiles(list);
      if (list[0]) setPath(list[0]);
    });
  }, [projectId]);

  useEffect(() => {
    if (!path) return;
    api.file(projectId, path).then((payload) => setContents(payload.contents));
  }, [projectId, path]);

  return (
    <div className="code">
      <select value={path} onChange={(event) => setPath(event.target.value)}>
        {files.map((file) => <option key={file}>{file}</option>)}
      </select>
      <textarea value={contents} onChange={(event) => setContents(event.target.value)} />
      <button onClick={() => api.saveFile(projectId, path, contents)}>Save file</button>
    </div>
  );
}

function DataPanel({ projectId }: { projectId: string }) {
  const [driver, setDriver] = useState("none");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [active, setActive] = useState("");
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [query, setQuery] = useState("");
  const collection = useMemo(() => collections.find((item) => item.name === active), [collections, active]);

  async function reload(name = active) {
    const payload = await api.data(projectId);
    setDriver(payload.driver);
    setCollections(payload.collections);
    const preferred = payload.collections.find((item) => !["users", "sessions", "files"].includes(item.name));
    const next = name || preferred?.name || payload.collections[0]?.name || "";
    setActive(next);
    if (next) {
      const rows = await api.records(projectId, next, query);
      setRecords(rows.records);
    }
  }

  useEffect(() => {
    reload().catch(() => undefined);
  }, [projectId]);

  if (driver === "none") {
    return <p className="empty">This project has no database. Start from Directory, Dashboard, or Member Desk to use the Data tab.</p>;
  }

  return (
    <div className="data">
      <aside>
        <p>Driver: {driver}</p>
        {collections.map((item) => (
          <button key={item.name} className={item.name === active ? "" : "ghost"} onClick={() => reload(item.name)}>
            {item.label}
          </button>
        ))}
      </aside>
      <section>
        <div className="row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter records" />
          <button className="ghost" onClick={() => reload(active)}>Filter</button>
          <button
            onClick={async () => {
              const body: Record<string, string> = {};
              for (const field of collection?.fields || []) {
                body[field.name] = window.prompt(field.name) || "";
              }
              await api.createRecord(projectId, active, body);
              await reload(active);
            }}
          >
            Add record
          </button>
        </div>
        <table>
          <thead>
            <tr>
              {(collection?.fields || []).map((field) => <th key={field.name}>{field.name}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={String(record.id)}>
                {(collection?.fields || []).map((field) => (
                  <td key={field.name}>{String(record[field.name] ?? "")}</td>
                ))}
                <td>
                  <button
                    className="ghost"
                    onClick={async () => {
                      await api.deleteRecord(projectId, active, String(record.id));
                      await reload(active);
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
