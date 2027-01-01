import type { PageViewport, PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react";
import type { Box, Note, PageInfo, Word } from "./api";

// Phones refuse to draw canvases that are larger than about 16 million pixels.
const MAX_CANVAS_PIXELS = 16_000_000;

interface Props {
  pdf: PDFDocumentProxy | null;
  info: PageInfo;
  scale: number;
  scroller: RefObject<HTMLDivElement | null>;
  words: Word[] | undefined;
  notes: Note[];
  selection: number[] | undefined;
  editingId: string | null;
  activeId: string | null;
  loadWords: (page: number) => void;
  onWord: (page: number, idx: number) => void;
  onRange: (page: number, from: number, to: number) => void;
}

export function PageView(props: Props) {
  const { pdf, info, scale, scroller, words, selection, editingId, activeId, loadWords } = props;
  // The note being edited is shown by its selected words instead.
  const notes = props.notes.filter((note) => note.id !== editingId);
  const element = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [failed, setFailed] = useState(false);

  // Only draw pages close to the screen, so long PDFs stay light on a phone.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), {
      root: scroller.current,
      rootMargin: "800px 0px",
    });
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [scroller]);

  useEffect(() => {
    if (!near || !pdf) return;
    let cancelled = false;
    loadWords(info.number);
    pdf.getPage(info.number).then(
      (loaded) => !cancelled && setPage(loaded),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [near, pdf, info.number, loadWords]);

  const viewport = useMemo(() => page?.getViewport({ scale }), [page, scale]);

  useEffect(() => {
    if (!near || !page || !viewport) return;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)),
    );
    // Draw off screen first, so that zooming does not flash a blank page.
    const buffer = document.createElement("canvas");
    buffer.width = Math.floor(viewport.width * ratio);
    buffer.height = Math.floor(viewport.height * ratio);
    const task = page.render({ canvas: buffer, viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
    task.promise.then(
      () => {
        const target = canvas.current;
        if (!target) return;
        target.width = buffer.width;
        target.height = buffer.height;
        target.getContext("2d")!.drawImage(buffer, 0, 0);
        setFailed(false);
      },
      (error) => error?.name !== "RenderingCancelledException" && setFailed(true),
    );
    return () => task.cancel();
  }, [near, page, viewport]);

  const size = {
    width: viewport?.width ?? info.width * scale,
    height: viewport?.height ?? info.height * scale,
  };

  return (
    <div className="page" id={`page-${info.number}`} ref={element} style={size} aria-label={`Page ${info.number}`}>
      {near && <canvas ref={canvas} />}
      {near && viewport && (
        <>
          {notes.map((note) => (
            <Highlight key={note.id} note={note} viewport={viewport} active={note.id === activeId} />
          ))}
          {words && <WordLayer {...props} notes={notes} words={words} viewport={viewport} selection={selection} />}
        </>
      )}
      {failed && <p className="page-message">This page could not be displayed.</p>}
      {(info.text_source === "none" || info.text_source === "broken") && (
        <p className="page-message">
          {info.text_source === "none"
            ? "No selectable text here. This page may be a scan, and scans can't be annotated yet."
            : "The text on this page is stored in a form that can't be read, so it can't be annotated yet."}
        </p>
      )}
    </div>
  );
}

function place(box: Box, viewport: PageViewport): CSSProperties {
  const [x0, y0] = viewport.convertToViewportPoint(box[0], box[1]);
  const [x1, y1] = viewport.convertToViewportPoint(box[2], box[3]);
  return {
    left: Math.min(x0, x1),
    top: Math.min(y0, y1),
    width: Math.abs(x1 - x0),
    height: Math.abs(y1 - y0),
  };
}

function Highlight({ note, viewport, active }: { note: Note; viewport: PageViewport; active: boolean }) {
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active) first.current?.scrollIntoView({ block: "center", inline: "nearest" });
  }, [active]);
  return note.boxes.map((box, i) => (
    <div
      key={i}
      ref={i === 0 ? first : undefined}
      data-note={note.id}
      className={`highlight ${active ? "active" : ""}`}
      style={place(box, viewport)}
    />
  ));
}

function WordLayer({
  info,
  words,
  notes,
  selection,
  viewport,
  onWord,
  onRange,
}: Props & { words: Word[]; viewport: PageViewport }) {
  const layer = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const [focused, setFocused] = useState(0);
  const annotated = new Set(notes.flatMap((n) => n.word_indexes));
  const selected = useMemo(() => new Set(selection), [selection]);

  // Keep the chosen word visible when the note form opens over the page.
  useEffect(() => {
    if (!selection?.length) return;
    const frame = requestAnimationFrame(() =>
      layer.current?.querySelector(".selected")?.scrollIntoView({ block: "nearest", inline: "nearest" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [selection]);

  useEffect(() => {
    const stop = () => (dragStart.current = null);
    window.addEventListener("pointerup", stop);
    return () => window.removeEventListener("pointerup", stop);
  }, []);

  // Tab reaches the page once; the arrow keys then move from word to word.
  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(Math.max(focused + step, 0), words.length - 1);
    setFocused(next);
    (layer.current?.children[next] as HTMLElement | undefined)?.focus();
  }

  return (
    <div className="words" ref={layer} onKeyDown={onKeyDown}>
      {words.map((word, position) => (
        <button
          key={word.idx}
          className={selected.has(word.idx) ? "selected" : ""}
          style={place(word.box, viewport)}
          tabIndex={position === focused ? 0 : -1}
          aria-label={annotated.has(word.idx) ? `${word.text}, has a note` : word.text}
          aria-pressed={selected.has(word.idx)}
          onFocus={() => setFocused(position)}
          onPointerDown={(e) => {
            // Dragging selects with a mouse. On touch screens it scrolls.
            if (e.pointerType === "mouse" && e.button === 0) dragStart.current = word.idx;
          }}
          onPointerEnter={() => {
            if (dragStart.current !== null) onRange(info.number, dragStart.current, word.idx);
          }}
          onDragStart={(e) => e.preventDefault()}
          onClick={() => onWord(info.number, word.idx)}
        />
      ))}
    </div>
  );
}
