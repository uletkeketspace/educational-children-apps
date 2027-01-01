import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { useEffect, useRef, useState } from "react";
import type { Note, Project, Word } from "./api";
import { PageView } from "./PageView";
import type { Draft } from "./Workspace";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];
const MAX_FIT_WIDTH = 900;

interface Props {
  project: Project;
  notes: Note[];
  words: Record<number, Word[]>;
  draft: Draft | null;
  activeId: string | null;
  loadWords: (page: number) => void;
  onWord: (page: number, idx: number) => void;
  onRange: (page: number, from: number, to: number) => void;
}

export function PdfViewer({ project, notes, words, draft, activeId, loadWords, onWord, onRange }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [error, setError] = useState("");
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(0);

  useEffect(() => {
    const task = pdfjs.getDocument({
      url: `/api/projects/${project.id}/pdf`,
      cMapUrl: "/pdfjs/cmaps/",
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
      iccUrl: "/pdfjs/iccs/",
    });
    let cancelled = false;
    task.promise.then(
      (loaded) => !cancelled && setPdf(loaded),
      () => !cancelled && setError("This PDF could not be displayed. Reload the page to try again."),
    );
    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [project.id]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(scroller.current!);
    return () => observer.disconnect();
  }, []);

  // Bring the chosen note's page into view. PageView then centres the words.
  useEffect(() => {
    const note = notes.find((n) => n.id === activeId);
    if (!note || document.querySelector(`[data-note="${note.id}"]`)) return;
    document.getElementById(`page-${note.page}`)?.scrollIntoView();
  }, [activeId, notes]);

  /** Zoom while keeping the same part of the document in view. */
  function changeZoom(step: number) {
    const element = scroller.current!;
    const position = element.scrollTop / element.scrollHeight;
    setZoom((z) => z + step);
    requestAnimationFrame(() => (element.scrollTop = position * element.scrollHeight));
  }

  const widest = Math.max(...project.pages.map((p) => p.width));
  const scale = (Math.min(width, MAX_FIT_WIDTH) / widest) * ZOOMS[zoom];

  return (
    <section className="viewer" aria-label="PDF">
      <div className="scroller" ref={scroller}>
        {error && <p role="alert" className="error">{error}</p>}
        {width > 0 &&
          project.pages.map((page) => (
            <PageView
              key={page.number}
              pdf={pdf}
              info={page}
              scale={scale}
              scroller={scroller}
              words={words[page.number]}
              notes={notes.filter((n) => n.page === page.number)}
              selection={draft?.page === page.number ? draft.indexes : undefined}
              editingId={draft?.noteId ?? null}
              activeId={activeId}
              loadWords={loadWords}
              onWord={onWord}
              onRange={onRange}
            />
          ))}
      </div>
      <div className="zoom" role="group" aria-label="Zoom">
        <button aria-label="Zoom out" disabled={zoom === 0} onClick={() => changeZoom(-1)}>−</button>
        <output>{Math.round(ZOOMS[zoom] * 100)}%</output>
        <button aria-label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => changeZoom(1)}>+</button>
      </div>
    </section>
  );
}
