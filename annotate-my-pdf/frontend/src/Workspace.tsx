import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, messageOf, type Note, type Project, type Word } from "./api";
import { NotesPanel } from "./NotesPanel";
import { PdfViewer } from "./PdfViewer";

/** A note being written. `noteId` is null for a new one. */
export interface Draft {
  noteId: string | null;
  page: number;
  indexes: number[];
  text: string;
  savedText: string;
}

export function Workspace({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [words, setWords] = useState<Record<number, Word[]>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false); // phones only
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requested = useRef(new Set<number>());

  const load = useCallback(async () => {
    try {
      const loaded = await api.project(projectId);
      if (loaded.job.status === "done") setNotes(await api.notes(projectId));
      setProject(loaded);
    } catch (e) {
      setError(messageOf(e));
    }
  }, [projectId]);

  useEffect(() => void load(), [load]);

  const status = project?.job.status;
  useEffect(() => {
    if (status !== "queued" && status !== "running") return;
    const timer = setInterval(load, 700);
    return () => clearInterval(timer);
  }, [status, load]);

  const loadWords = useCallback(
    async (page: number) => {
      if (requested.current.has(page)) return;
      requested.current.add(page);
      try {
        const loaded = await api.words(projectId, page);
        setWords((all) => ({ ...all, [page]: loaded }));
      } catch (e) {
        requested.current.delete(page);
        setError(messageOf(e));
      }
    },
    [projectId],
  );

  const unsaved = draft !== null && draft.text !== draft.savedText;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const mayDiscard = () => !unsaved || confirm("Discard the note you are writing?");

  function pickWord(page: number, idx: number) {
    if (draft) {
      // While writing, each tap adds or removes a word. Another page starts afresh.
      const indexes =
        draft.page !== page
          ? [idx]
          : draft.indexes.includes(idx)
            ? draft.indexes.filter((i) => i !== idx)
            : [...draft.indexes, idx].sort((a, b) => a - b);
      setDraft({ ...draft, page, indexes });
      return;
    }
    const here = notes.filter((n) => n.page === page && n.word_indexes.includes(idx));
    if (here.length > 0) {
      const next = here[(here.findIndex((n) => n.id === activeId) + 1) % here.length];
      setActiveId(next.id);
    } else {
      startDraft(page, [idx]);
    }
  }

  function pickRange(page: number, from: number, to: number) {
    const [first, last] = from < to ? [from, to] : [to, from];
    const indexes = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    if (draft) setDraft({ ...draft, page, indexes });
    else startDraft(page, indexes);
  }

  function startDraft(page: number, indexes: number[]) {
    setActiveId(null);
    setDraft({ noteId: null, page, indexes, text: "", savedText: "" });
  }

  function editNote(note: Note) {
    setDraft({
      noteId: note.id,
      page: note.page,
      indexes: note.word_indexes,
      text: note.explanation,
      savedText: note.explanation,
    });
  }

  /** Run an action that changes something, showing progress and any error. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      if (!draft) return;
      const input = { page: draft.page, word_indexes: draft.indexes, explanation: draft.text };
      const saved = draft.noteId ? await api.editNote(draft.noteId, input) : await api.addNote(projectId, input);
      setNotes(await api.notes(projectId));
      setDraft(null);
      setActiveId(saved.id);
    });

  const remove = (note: Note) => {
    if (!confirm("Delete this note?")) return;
    void run(async () => {
      await api.deleteNote(note.id);
      setNotes((all) => all.filter((n) => n.id !== note.id));
      setActiveId(null);
    });
  };

  const exportPdf = () =>
    run(async () => {
      const url = URL.createObjectURL(await api.exportPdf(projectId));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project?.title ?? "document"}-annotated.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    });

  const draftPhrase = useMemo(() => {
    if (!draft) return "";
    const chosen = new Set(draft.indexes);
    return (words[draft.page] ?? []).filter((w) => chosen.has(w.idx)).map((w) => w.text).join(" ");
  }, [draft, words]);

  const sheetOpen = draft !== null || activeId !== null || listOpen;

  return (
    <div className={`workspace ${sheetOpen ? "sheet-open" : ""}`}>
      <header>
        <a
          href="#/"
          className="back"
          onClick={(e) => {
            if (!mayDiscard()) e.preventDefault();
          }}
        >
          All PDFs
        </a>
        <h1>
          <bdi>{project?.title}</bdi>
        </h1>
        <button className="phone-only" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>
          Notes ({notes.length})
        </button>
        <button className="primary" disabled={busy || notes.length === 0} onClick={exportPdf}>
          Export<span className="desktop-only"> annotated PDF</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="banner">
          <span>{error}</span>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {project?.job.status === "done" ? (
        <div className="columns">
          <PdfViewer
            project={project}
            notes={notes}
            words={words}
            draft={draft}
            activeId={activeId}
            loadWords={loadWords}
            onWord={pickWord}
            onRange={pickRange}
          />
          <NotesPanel
            notes={notes}
            draft={draft}
            draftPhrase={draftPhrase}
            activeId={activeId}
            listOpen={listOpen}
            busy={busy}
            onText={(text) => setDraft((d) => d && { ...d, text })}
            onSave={save}
            onCancel={() => {
              if (mayDiscard()) setDraft(null);
            }}
            onOpen={setActiveId}
            onEdit={editNote}
            onDelete={remove}
            onAddAnother={(note) => startDraft(note.page, note.word_indexes)}
          />
        </div>
      ) : (
        project && (
          <div className="waiting">
            {project.job.status === "failed" ? (
              <>
                <p role="alert" className="error">{project.job.error}</p>
                <button
                  className="primary"
                  onClick={() => run(async () => void (await api.retry(project.job.id), await load()))}
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <label htmlFor="reading">Reading the words in your PDF…</label>
                <progress id="reading" value={project.job.progress} />
              </>
            )}
          </div>
        )
      )}
    </div>
  );
}
