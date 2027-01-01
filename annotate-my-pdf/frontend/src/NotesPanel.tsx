import { useEffect, useRef } from "react";
import type { Note } from "./api";
import type { Draft } from "./Workspace";

interface Props {
  notes: Note[];
  draft: Draft | null;
  draftPhrase: string;
  activeId: string | null;
  listOpen: boolean;
  busy: boolean;
  onText: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onOpen: (id: string | null) => void;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onAddAnother: (note: Note) => void;
}

export function NotesPanel(props: Props) {
  const { notes, draft, activeId, listOpen, onOpen } = props;
  if (draft) return <Composer key={draft.noteId ?? "new"} {...props} draft={draft} />;

  return (
    <aside className={`panel ${listOpen ? "list-open" : ""}`} aria-label="Notes">
      {notes.length === 0 ? (
        <p className="empty">
          Select a word to add your first note.
          <span className="desktop-only"> Drag across several words to select a phrase.</span>
        </p>
      ) : (
        <ul>
          {notes.map((note) => (
            <NoteItem key={note.id} {...props} note={note} active={note.id === activeId} />
          ))}
        </ul>
      )}
      {activeId && !listOpen && (
        <button className="phone-only" onClick={() => onOpen(null)}>
          Close
        </button>
      )}
    </aside>
  );
}

function NoteItem({
  note,
  active,
  onOpen,
  onEdit,
  onDelete,
  onAddAnother,
  busy,
}: Props & { note: Note; active: boolean }) {
  const element = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (active) element.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <li ref={element} className={active ? "active" : ""}>
      <button className="note" aria-expanded={active} onClick={() => onOpen(active ? null : note.id)}>
        <span className="phrase" dir="auto">{note.phrase}</span>
        <span className="explanation" dir="auto">{note.explanation}</span>
        <small>Page {note.page}</small>
      </button>
      {active && (
        <div className="actions">
          <button disabled={busy} onClick={() => onEdit(note)}>Edit or move</button>
          <button disabled={busy} onClick={() => onAddAnother(note)}>Add another</button>
          <button disabled={busy} className="quiet danger" onClick={() => onDelete(note)}>Delete</button>
        </div>
      )}
    </li>
  );
}

function Composer({ draft, draftPhrase, busy, onText, onSave, onCancel }: Props & { draft: Draft }) {
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // On a phone this would open the keyboard before more words can be chosen.
    if (matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, []);

  const ready = draft.indexes.length > 0 && draft.text.trim() !== "" && !busy;
  return (
    <aside className="panel" aria-label="Note">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSave();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && ready) onSave();
        }}
      >
        <p className="phrase" dir="auto">{draftPhrase || "No words selected"}</p>
        <p className="hint">Select words in the PDF to add or remove them.</p>
        <label htmlFor="explanation">{draft.noteId ? "Edit note" : "New note"}</label>
        <textarea
          id="explanation"
          ref={input}
          dir="auto"
          rows={4}
          maxLength={10000}
          value={draft.text}
          onChange={(e) => onText(e.target.value)}
        />
        <div className="actions">
          <button className="primary" disabled={!ready}>{busy ? "Saving…" : "Save note"}</button>
          <button type="button" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </aside>
  );
}
