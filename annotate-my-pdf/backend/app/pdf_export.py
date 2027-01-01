"""Write reviewed notes into a copy of the PDF as standard highlights."""

from dataclasses import dataclass
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from pypdf.generic import (
    ArrayObject,
    BooleanObject,
    DecodedStreamObject,
    DictionaryObject,
    FloatObject,
    NameObject,
    NumberObject,
    TextStringObject,
)

AUTHOR = "Annotate My PDF"
COLOUR = (1.0, 0.83, 0.2)


@dataclass
class Note:
    id: str
    page: int
    boxes: list[list[float]]
    explanation: str
    quote: str | None = None
    start_time: float | None = None
    end_time: float | None = None


def export_pdf(source: Path, notes: list[Note]) -> bytes:
    """Return a new annotated PDF. The source file is only read."""
    reader = PdfReader(source)
    writer = PdfWriter(clone_from=reader)
    for note in notes:
        _add_highlight(writer, writer.pages[note.page - 1], note)
    out = BytesIO()
    writer.write(out)
    return out.getvalue()


def _contents(note: Note) -> str:
    text = note.explanation
    if note.quote:
        text += f"\n\n“{note.quote}”"
    if note.start_time is not None:
        text += f"\n[{_clock(note.start_time)}"
        text += f"–{_clock(note.end_time)}]" if note.end_time is not None else "]"
    return text


def _clock(seconds: float) -> str:
    minutes, seconds = divmod(int(seconds), 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours}:{minutes:02}:{seconds:02}" if hours else f"{minutes:02}:{seconds:02}"


def _add_highlight(writer: PdfWriter, page, note: Note) -> None:
    rect = [
        min(b[0] for b in note.boxes),
        min(b[1] for b in note.boxes),
        max(b[2] for b in note.boxes),
        max(b[3] for b in note.boxes),
    ]
    today = TextStringObject(datetime.now(timezone.utc).strftime("D:%Y%m%d%H%M%S+00'00'"))
    quads = [v for box in note.boxes for v in _quad(box, page.rotation % 360)]
    highlight = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Annot"),
            NameObject("/Subtype"): NameObject("/Highlight"),
            NameObject("/Rect"): _numbers(rect),
            NameObject("/QuadPoints"): _numbers(quads),
            NameObject("/Contents"): TextStringObject(_contents(note)),
            NameObject("/T"): TextStringObject(AUTHOR),
            NameObject("/NM"): TextStringObject(note.id),
            NameObject("/CreationDate"): today,
            NameObject("/M"): today,
            NameObject("/C"): _numbers(COLOUR),
            NameObject("/F"): NumberObject(4),  # printable
            NameObject("/P"): page.indirect_reference,
            # Some readers show nothing unless the drawing is included.
            NameObject("/AP"): DictionaryObject(
                {NameObject("/N"): writer._add_object(_appearance(note.boxes, rect))}
            ),
        }
    )
    reference = writer._add_object(highlight)
    popup = writer._add_object(
        DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Annot"),
                NameObject("/Subtype"): NameObject("/Popup"),
                NameObject("/Rect"): _numbers([rect[2], rect[1] - 100, rect[2] + 200, rect[1]]),
                NameObject("/Parent"): reference,
                NameObject("/Open"): BooleanObject(False),
                NameObject("/P"): page.indirect_reference,
            }
        )
    )
    highlight[NameObject("/Popup")] = popup

    # A new list, in case the original pages share one.
    existing = page.get("/Annots")
    existing = existing.get_object() if existing is not None else []
    page[NameObject("/Annots")] = ArrayObject([*existing, reference, popup])


def _quad(box: list[float], rotation: int) -> list[float]:
    """Corners as the reader sees them: top-left, top-right, bottom-left, bottom-right."""
    x0, y0, x1, y1 = box
    corners = [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]  # clockwise from top left
    shift = -(rotation // 90) % 4
    tl, tr, br, bl = corners[shift:] + corners[:shift]
    return [*tl, *tr, *bl, *br]


def _appearance(boxes: list[list[float]], rect: list[float]) -> DecodedStreamObject:
    form = DecodedStreamObject()
    drawing = [f"{COLOUR[0]} {COLOUR[1]} {COLOUR[2]} rg /M gs"]
    for x0, y0, x1, y1 in boxes:
        drawing.append(f"{x0:.3f} {y0:.3f} {x1 - x0:.3f} {y1 - y0:.3f} re f")
    form.set_data("\n".join(drawing).encode())
    state = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/ExtGState"),
            NameObject("/BM"): NameObject("/Multiply"),  # keep the text visible
        }
    )
    form.update(
        {
            NameObject("/Type"): NameObject("/XObject"),
            NameObject("/Subtype"): NameObject("/Form"),
            NameObject("/BBox"): _numbers(rect),
            NameObject("/Resources"): DictionaryObject(
                {NameObject("/ExtGState"): DictionaryObject({NameObject("/M"): state})}
            ),
            NameObject("/Group"): DictionaryObject(
                {NameObject("/S"): NameObject("/Transparency")}
            ),
        }
    )
    return form


def _numbers(values) -> ArrayObject:
    return ArrayObject(FloatObject(round(v, 3)) for v in values)
