async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }
  return payload as T;
}

export const api = {
  health: () => request<{ ok: boolean; chat: boolean; intelligence: IntelligenceStatus; codex: CodexStatus }>("/api/health"),
  intelligence: () => request<IntelligenceStatus>("/api/intelligence"),
  intelligenceLogin: (id: string) =>
    request<ProviderStatus & { started?: boolean }>(`/api/intelligence/${id}/login`, { method: "POST" }),
  codexStatus: () => request<CodexStatus>("/api/codex/status"),
  codexLogin: () => request<CodexStatus & { started: boolean }>("/api/codex/login", { method: "POST" }),
  templates: () => request<{ templates: Template[] }>("/api/templates"),
  projects: () => request<{ projects: Project[] }>("/api/projects"),
  createProject: (body: { name: string; templateId: string; database?: string }) =>
    request<{ project: Project; preview: Preview }>("/api/projects", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  project: (id: string) =>
    request<{ project: Project; preview: Preview; history: string[] }>(`/api/projects/${id}`),
  files: (id: string) => request<{ files: FileNode[] }>(`/api/projects/${id}/files`),
  file: (id: string, path: string) =>
    request<{ path: string; contents: string }>(`/api/projects/${id}/file?path=${encodeURIComponent(path)}`),
  saveFile: (id: string, path: string, contents: string) =>
    request(`/api/projects/${id}/file`, { method: "PUT", body: JSON.stringify({ path, contents }) }),
  chat: (id: string, messages: ChatMessage[]) =>
    request<{ reply: string }>(`/api/projects/${id}/chat`, {
      method: "POST",
      body: JSON.stringify({ messages }),
    }),
  data: (id: string) => request<{ driver: string; collections: Collection[] }>(`/api/projects/${id}/data`),
  records: (id: string, collection: string, q = "") =>
    request<{ records: Record<string, unknown>[] }>(
      `/api/projects/${id}/data/${collection}?q=${encodeURIComponent(q)}`,
    ),
  createRecord: (id: string, collection: string, body: Record<string, unknown>) =>
    request(`/api/projects/${id}/data/${collection}`, { method: "POST", body: JSON.stringify(body) }),
  updateRecord: (id: string, collection: string, recordId: string, body: Record<string, unknown>) =>
    request(`/api/projects/${id}/data/${collection}/${recordId}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteRecord: (id: string, collection: string, recordId: string) =>
    request(`/api/projects/${id}/data/${collection}/${recordId}`, { method: "DELETE" }),
  editContent: (id: string, key: string, value: string) =>
    request(`/api/projects/${id}/content`, { method: "POST", body: JSON.stringify({ key, value }) }),
  undo: (id: string) => request(`/api/projects/${id}/undo`, { method: "POST" }),
  exportProject: (id: string) =>
    request<{ archive: string; folder: string }>(`/api/projects/${id}/export`, { method: "POST" }),
  publish: (id: string) => request<{ url: string }>(`/api/projects/${id}/publish`, { method: "POST" }),
};

export type Template = {
  id: string;
  name: string;
  summary: string;
  category: string;
  database: string;
  auth: boolean;
};

export type Project = {
  id: string;
  name: string;
  template: string;
  database: string;
  previewPort: number;
  summary?: string;
};

export type Preview = { running: boolean; url?: string; port?: number };
export type FileNode = { path: string; type: "file" | "dir"; children?: FileNode[] };
export type Collection = { name: string; label: string; fields: { name: string; type: string }[] };
export type ChatMessage = { role: "user" | "assistant"; content: string };
export type CodexStatus = {
  installed: boolean;
  loggedIn: boolean;
  method: string;
  detail: string;
  version?: string;
  started?: boolean;
};

export type ProviderStatus = {
  id: string;
  name: string;
  summary: string;
  implemented: boolean;
  ready: boolean;
  loggedIn: boolean;
  method: string;
  detail: string;
  version?: string;
  auth?: string;
  started?: boolean;
};

export type IntelligenceStatus = {
  active: string;
  ready: boolean;
  providers: ProviderStatus[];
};
