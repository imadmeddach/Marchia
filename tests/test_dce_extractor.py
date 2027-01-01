"""Unit tests for Marchia DCE/Avis PDF & ZIP extractor."""

from __future__ import annotations

import io
import json
import zipfile

import httpx

from src.workers.dce_extractor import (
    chunk_pages,
    extract_dce_metadata,
    extract_pages_from_bytes,
    process_pending_documents,
)


def _build_minimal_pdf(text: str) -> bytes:
    """Build a minimal valid single-page PDF containing the given ASCII text."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET".encode("latin-1", errors="replace")
    objs = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        f"5 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("ascii")
        + stream
        + b"\nendstream\nendobj\n",
    ]

    buf = io.BytesIO()
    buf.write(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objs:
        offsets.append(buf.tell())
        buf.write(obj)
    xref_pos = buf.tell()
    buf.write(f"xref\n0 {len(objs) + 1}\n".encode("ascii"))
    buf.write(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        buf.write(f"{off:010d} 00000 n \n".encode("ascii"))
    buf.write(
        f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return buf.getvalue()


def test_extract_dce_metadata_moroccan_procurement():
    sample = """
    ROYAUME DU MAROC
    AVIS D'APPEL D'OFFRES OUVERT N° 14/2027
    Objet : Travaux de construction et d'aménagement de la route provinciale RP 4012 sur 12 km.
    Qualification et classification : Secteur A - Classe 1 (Travaux routiers)
    Visite des lieux : obligatoire le 18/02/2027 à 10h00 au siège de la direction.
    Délai d'exécution : 90 jours calendaires
    Allotissement : 2 lots (Lot 1 : Terrassement, Lot 2 : Revêtement)
    """
    meta = extract_dce_metadata(sample)
    assert "Secteur A - Classe 1" in meta["qualification"]
    assert "obligatoire" in meta["visite_lieux"].lower()
    assert "18/02/2027" in meta["visite_lieux"]
    assert meta["delai_execution"] == "90 jours calendaires"
    assert "2 lots" in meta["lots_summary"]
    assert meta["dce_summary"].startswith("Travaux de construction")
    assert len(meta["dce_summary"]) <= 200
    assert extract_dce_metadata("   \n\t ") == {}


def test_chunk_pages_with_overlap_and_empty_skip():
    pages = [
        (1, "   "),
        (2, "Page deux courte."),
        (3, "A" * 150),
    ]
    chunks = chunk_pages(pages, chunk_size=100, overlap=20)
    assert chunks[0] == (0, 2, "Page deux courte.")
    assert chunks[1] == (1, 3, "A" * 100)
    assert chunks[2] == (2, 3, "A" * 70)
    assert [c[0] for c in chunks] == [0, 1, 2]


def test_extract_pages_from_pdf_and_zip():
    pdf_bytes = _build_minimal_pdf("Objet : Fourniture de materiel informatique. Delai d'execution : 6 mois.")
    pages, page_count, mime, locked = extract_pages_from_bytes(
        pdf_bytes, content_type="application/pdf", source_url="https://example.com/avis.pdf"
    )
    assert locked is False
    assert mime == "application/pdf"
    assert page_count == 1
    assert len(pages) == 1
    assert "Fourniture de materiel informatique" in pages[0][1]

    # ZIP containing a PDF
    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w") as zf:
        zf.writestr("__MACOSX/._ignored.pdf", b"junk")
        zf.writestr("dce/cps.pdf", pdf_bytes)
    z_pages, z_count, z_mime, z_locked = extract_pages_from_bytes(
        zip_buf.getvalue(), content_type="application/zip", source_url="https://example.com/dce.zip"
    )
    assert z_locked is False
    assert z_mime == "application/pdf"
    assert z_count == 1
    assert "6 mois" in z_pages[0][1]

    # ZIP containing only a TXT file
    txt_zip_buf = io.BytesIO()
    with zipfile.ZipFile(txt_zip_buf, "w") as zf:
        zf.writestr("notice.txt", "Délai d'exécution : 45 jours")
    t_pages, t_count, t_mime, _ = extract_pages_from_bytes(
        txt_zip_buf.getvalue(), source_url="https://example.com/notice.zip"
    )
    assert t_mime == "text/plain"
    assert t_count == 1
    assert "45 jours" in t_pages[0][1]


class _FakeCursor:
    def __init__(self, pending_rows, executed):
        self._pending = pending_rows
        self._executed = executed
        self._last_select = False

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params=None):
        self._executed.append((sql.strip(), params))
        self._last_select = sql.lstrip().upper().startswith("SELECT")

    def executemany(self, sql, seq_params):
        self._executed.append((sql.strip(), list(seq_params)))

    def fetchall(self):
        return self._pending if self._last_select else []


class _FakeConn:
    def __init__(self, pending_rows):
        self.pending_rows = pending_rows
        self.executed = []
        self.commits = 0
        self.rollbacks = 0

    def cursor(self):
        return _FakeCursor(self.pending_rows, self.executed)

    def commit(self):
        self.commits += 1

    def rollback(self):
        self.rollbacks += 1


def test_process_pending_documents_handles_errors_and_updates_db():
    pdf_bytes = _build_minimal_pdf("Objet : Etude technique. Delai d'execution : 3 mois. Lot unique.")
    empty_pdf = _build_minimal_pdf("")

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/avis.pdf":
            return httpx.Response(200, content=pdf_bytes, headers={"content-type": "application/pdf"})
        if request.url.path == "/scanned.pdf":
            return httpx.Response(200, content=empty_pdf, headers={"content-type": "application/pdf"})
        return httpx.Response(404, text="Not Found")

    pending = [
        (10, "tender-1", "avis", "https://portal.ma/avis.pdf", None),
        (11, "tender-2", "cps", "https://portal.ma/scanned.pdf", None),
        (12, "tender-3", "dce", "https://portal.ma/missing.pdf", None),
    ]
    conn = _FakeConn(pending)
    client = httpx.Client(transport=httpx.MockTransport(handler))

    stats = process_pending_documents(conn, limit=25, client=client)
    assert stats["processed"] == 2
    assert stats["chunks_written"] == 1
    assert stats["metadata_updated"] == 1
    assert stats["skipped_empty"] == 1
    assert stats["errors"] == 1
    assert conn.commits == 2

    extra_updates = [
        json.loads(params[0])
        for sql, params in conn.executed
        if "UPDATE tenders" in sql
    ]
    assert len(extra_updates) == 1
    assert extra_updates[0]["delai_execution"] == "3 mois"
    assert extra_updates[0]["lots_summary"] == "Lot unique"
