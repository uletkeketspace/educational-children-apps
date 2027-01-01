export type Box = [number, number, number, number];

export interface Job {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  progress: number;
  error: string | null;
}

export interface ProjectSummary {
  id: string;
  title: string;
  created_at: string;
  note_count: number;
  job: Job;
}

export interface PageInfo {
  number: number;
  width: number;
  height: number;
  rotation: number;
  text_source: "pdf" | "ocr" | "none" | "broken";
}

export interface Project extends ProjectSummary {
  pages: PageInfo[];
}

export interface Word {
  idx: number;
  text: string;
  box: Box;
}

export interface Note {
  id: string;
  page: number;
  phrase: string;
  word_indexes: number[];
  boxes: Box[];
  explanation: string;
}

export interface NoteInput {
  page: number;
  word_indexes: number[];
  explanation: string;
}

/** Dispatched when this device has to enter the PIN. */
export const PIN_NEEDED = "pin-needed";

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new Error("Can't reach the app. Check that it is still running on your computer.");
  }
  if (response.ok) return response;
  if (response.status === 401) window.dispatchEvent(new Event(PIN_NEEDED));
  const body = await response.json().catch(() => null);
  const detail = body?.detail;
  throw new Error(typeof detail === "string" ? detail : `Something went wrong (error ${response.status}).`);
}

function json(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

const read = async <T>(path: string, init?: RequestInit): Promise<T> => (await request(path, init)).json();

export const api = {
  pair: (pin: string) => request("/api/pair", json("POST", { pin })),
  projects: () => read<ProjectSummary[]>("/api/projects"),
  project: (id: string) => read<Project>(`/api/projects/${id}`),
  importPdf: (file: File) =>
    read<{ id: string }>(`/api/projects?filename=${encodeURIComponent(file.name)}`, {
      method: "POST",
      headers: { "Content-Type": "application/pdf" },
      body: file,
    }),
  deleteProject: (id: string) => request(`/api/projects/${id}`, { method: "DELETE" }),
  deleteEverything: () => request("/api/data", { method: "DELETE" }),
  retry: (jobId: string) => request(`/api/jobs/${jobId}/retry`, { method: "POST" }),
  words: (id: string, page: number) => read<Word[]>(`/api/projects/${id}/pages/${page}/words`),
  notes: (id: string) => read<Note[]>(`/api/projects/${id}/notes`),
  addNote: (id: string, note: NoteInput) => read<Note>(`/api/projects/${id}/notes`, json("POST", note)),
  editNote: (noteId: string, note: NoteInput) => read<Note>(`/api/notes/${noteId}`, json("PUT", note)),
  deleteNote: (noteId: string) => request(`/api/notes/${noteId}`, { method: "DELETE" }),
  exportPdf: async (id: string) => (await request(`/api/projects/${id}/export`)).blob(),
};

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
