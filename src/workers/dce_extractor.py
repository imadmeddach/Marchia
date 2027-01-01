"""Extract text, chunks, and structured procurement metadata from Avis/DCE PDFs & ZIPs."""

from __future__ import annotations

import io
import json
import logging
import re
import zipfile
from typing import Any

import httpx
from pypdf import PdfReader

from src.connectors.prado_shared import DEFAULT_HEADERS

logger = logging.getLogger(__name__)

_WHITESPACE_RE = re.compile(r"\s+")

_QUALIFICATION_PATTERNS = [
    re.compile(
        r"(?:qualifications?\s*(?:et\s*classifications?)?|secteur\s*/?\s*classe|agr[ée]ment)\s*[:\-–]\s*([^\n\r;]{4,180})",
        re.IGNORECASE,
    ),
    re.compile(
        r"(secteur\s+[A-Z0-9][^\n\r;]{0,80}?classe\s+[A-Z0-9][^\n\r;]{0,40})",
        re.IGNORECASE,
    ),
]

_VISITE_PATTERNS = [
    re.compile(
        r"(visite\s+des\s+lieux[^\n\r]{0,180})",
        re.IGNORECASE,
    ),
]

_DELAI_PATTERNS = [
    re.compile(
        r"d[ée]lai\s+(?:global\s+)?d['’]ex[ée]cution\s*(?:est\s+fix[ée]\s+[àa]|[:\-–])?\s*(\d+\s*(?:jours?|mois|ans?)(?:\s+calendaires?)?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"dur[ée]e\s+(?:du\s+march[ée]|d['’]ex[ée]cution)\s*(?:est\s+fix[ée]e?\s+[àa]|[:\-–])?\s*(\d+\s*(?:jours?|mois|ans?))",
        re.IGNORECASE,
    ),
]

_LOTS_PATTERNS = [
    re.compile(
        r"(allotissement\s*[:\-–]\s*[^\n\r]{3,180})",
        re.IGNORECASE,
    ),
    re.compile(
        r"((?:lot\s+unique|\d+\s+lots?)\s*(?:[:\-–(][^\n\r]{0,160})?)",
        re.IGNORECASE,
    ),
]

_OBJET_RE = re.compile(
    r"(?:objet\s*(?:de\s+l['’]appel\s+d['’]offres|du\s+march[ée])?|article\s+1\s*[:\-–]\s*objet)\s*[:\-–]?\s*(.+)",
    re.IGNORECASE | re.DOTALL,
)


def _clean_line(value: str, max_len: int = 200) -> str:
    cleaned = _WHITESPACE_RE.sub(" ", value).strip(" \t\r\n:-–•")
    if len(cleaned) <= max_len:
        return cleaned
    clipped = cleaned[: max_len - 1].rsplit(" ", 1)[0].strip()
    return f"{clipped}…" if clipped else cleaned[:max_len]


def extract_dce_metadata(text: str) -> dict[str, str]:
    """Extract Moroccan procurement metadata fields from PDF/DCE text."""
    if not text or not text.strip():
        return {}

    meta: dict[str, str] = {}

    for pat in _QUALIFICATION_PATTERNS:
        m = pat.search(text)
        if m:
            val = _clean_line(m.group(1), 180)
            if val:
                meta["qualification"] = val
                break

    for pat in _VISITE_PATTERNS:
        m = pat.search(text)
        if m:
            raw = _clean_line(m.group(1), 180)
            if raw:
                if "obligatoire" in raw.lower() and not raw.lower().startswith("obligatoire"):
                    meta["visite_lieux"] = raw
                else:
                    meta["visite_lieux"] = raw
                break

    for pat in _DELAI_PATTERNS:
        m = pat.search(text)
        if m:
            val = _clean_line(m.group(1), 60)
            if val:
                meta["delai_execution"] = val
                break

    for pat in _LOTS_PATTERNS:
        m = pat.search(text)
        if m:
            val = _clean_line(m.group(1), 180)
            if val:
                meta["lots_summary"] = val
                break

    m_obj = _OBJET_RE.search(text)
    summary_source = m_obj.group(1) if m_obj else text
    summary = _clean_line(summary_source, 200)
    if summary:
        meta["dce_summary"] = summary

    return meta


def chunk_pages(
    pages: list[tuple[int, str]],
    chunk_size: int = 900,
    overlap: int = 120,
) -> list[tuple[int, int, str]]:
    """Split extracted (page_no, text) pairs into (chunk_index, page_no, content) tuples."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    step = max(1, chunk_size - max(0, overlap))
    chunks: list[tuple[int, int, str]] = []
    chunk_idx = 0

    for page_no, raw_text in pages:
        cleaned = _WHITESPACE_RE.sub(" ", raw_text or "").strip()
        if not cleaned:
            continue
        if len(cleaned) <= chunk_size:
            chunks.append((chunk_idx, page_no, cleaned))
            chunk_idx += 1
            continue

        start = 0
        text_len = len(cleaned)
        while start < text_len:
            end = min(start + chunk_size, text_len)
            segment = cleaned[start:end].strip()
            if segment:
                chunks.append((chunk_idx, page_no, segment))
                chunk_idx += 1
            if end >= text_len:
                break
            start += step

    return chunks


def _extract_pages_from_pdf_bytes(pdf_bytes: bytes) -> tuple[list[tuple[int, str]], int, bool]:
    """Return (pages, page_count, is_encrypted_locked) from raw PDF bytes."""
    reader = PdfReader(io.BytesIO(pdf_bytes))
    if reader.is_encrypted:
        try:
            res = reader.decrypt("")
            if res == 0:
                return [], len(reader.pages), True
        except Exception:
            return [], 0, True

    page_count = len(reader.pages)
    pages: list[tuple[int, str]] = []
    for idx, page in enumerate(reader.pages, start=1):
        try:
            txt = page.extract_text() or ""
        except Exception:
            txt = ""
        if txt.strip():
            pages.append((idx, txt))
    return pages, page_count, False


def extract_pages_from_bytes(
    data: bytes,
    *,
    content_type: str | None = None,
    source_url: str = "",
) -> tuple[list[tuple[int, str]], int, str, bool]:
    """Extract (pages, page_count, detected_mime, encrypted_locked) from PDF or ZIP bytes."""
    ct_lower = (content_type or "").split(";")[0].strip().lower()
    url_lower = source_url.lower()
    is_zip = (
        data.startswith(b"PK\x03\x04")
        or "zip" in ct_lower
        or url_lower.endswith(".zip")
    )

    if is_zip:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            members = [
                info
                for info in zf.infolist()
                if not info.is_dir() and not info.filename.startswith("__MACOSX/")
            ]
            pdf_members = [m for m in members if m.filename.lower().endswith(".pdf")]
            txt_members = [m for m in members if m.filename.lower().endswith(".txt")]

            if pdf_members:
                pdf_bytes = zf.read(pdf_members[0])
                pages, page_count, locked = _extract_pages_from_pdf_bytes(pdf_bytes)
                return pages, page_count, "application/pdf", locked

            if txt_members:
                raw_txt = zf.read(txt_members[0]).decode("utf-8", errors="replace")
                pages = [(1, raw_txt)] if raw_txt.strip() else []
                return pages, 1, "text/plain", False

            return [], 0, ct_lower or "application/zip", False

    is_pdf = (
        data.startswith(b"%PDF")
        or "pdf" in ct_lower
        or url_lower.endswith(".pdf")
    )
    if is_pdf:
        pages, page_count, locked = _extract_pages_from_pdf_bytes(data)
        return pages, page_count, "application/pdf", locked

    if ct_lower.startswith("text/"):
        raw_txt = data.decode("utf-8", errors="replace")
        pages = [(1, raw_txt)] if raw_txt.strip() else []
        return pages, 1, ct_lower, False

    return [], 0, ct_lower or "application/octet-stream", False


def process_pending_documents(
    conn: Any,
    *,
    limit: int = 25,
    client: httpx.Client | None = None,
) -> dict[str, int]:
    """Download pending Avis/DCE/CPS/BPU documents, chunk text, and enrich tenders.extra_json."""
    stats = {
        "processed": 0,
        "chunks_written": 0,
        "metadata_updated": 0,
        "skipped_empty": 0,
        "errors": 0,
    }

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT td.id, td.tender_id, td.doc_type, td.source_url, td.mime_type
            FROM tender_documents td
            JOIN tenders t ON t.id = td.tender_id
            WHERE t.status IN ('open', 'modified')
              AND td.text_extracted = FALSE
              AND td.doc_type IN ('avis', 'dce', 'cps', 'bpu')
            ORDER BY
              CASE td.doc_type
                WHEN 'avis' THEN 0
                WHEN 'cps' THEN 1
                WHEN 'bpu' THEN 2
                ELSE 3
              END,
              td.created_at DESC
            LIMIT %s
            """,
            (max(1, limit),),
        )
        pending = cur.fetchall()

    if not pending:
        return stats

    owns_client = client is None
    http_client = client or httpx.Client(
        headers=DEFAULT_HEADERS,
        follow_redirects=True,
        timeout=httpx.Timeout(30.0, connect=10.0),
    )

    try:
        for doc_id, tender_id, doc_type, source_url, existing_mime in pending:
            try:
                resp = http_client.get(source_url)
                resp.raise_for_status()
                raw_bytes = resp.content
                content_type = resp.headers.get("content-type") or existing_mime
            except Exception as exc:
                logger.warning("Failed downloading doc %s (%s): %s", doc_id, source_url, exc)
                stats["errors"] += 1
                continue

            size_bytes = len(raw_bytes)
            try:
                pages, page_count, detected_mime, locked = extract_pages_from_bytes(
                    raw_bytes,
                    content_type=content_type,
                    source_url=source_url,
                )
            except Exception as exc:
                logger.warning("Failed parsing doc %s (%s): %s", doc_id, source_url, exc)
                stats["errors"] += 1
                continue

            chunks = chunk_pages(pages) if (pages and not locked) else []
            full_text = "\n\n".join(text for _, text in pages)
            meta = extract_dce_metadata(full_text) if full_text.strip() else {}

            try:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        UPDATE tender_documents
                        SET page_count = %s,
                            size_bytes = %s,
                            mime_type = %s,
                            text_extracted = TRUE
                        WHERE id = %s
                        """,
                        (page_count, size_bytes, detected_mime, doc_id),
                    )

                    if chunks:
                        cur.executemany(
                            """
                            INSERT INTO tender_doc_chunks (document_id, chunk_index, page_no, content)
                            VALUES (%s, %s, %s, %s)
                            ON CONFLICT (document_id, chunk_index)
                            DO UPDATE SET page_no = EXCLUDED.page_no, content = EXCLUDED.content
                            """,
                            [(doc_id, idx, pno, content) for idx, pno, content in chunks],
                        )
                        stats["chunks_written"] += len(chunks)
                    else:
                        stats["skipped_empty"] += 1

                    if meta:
                        cur.execute(
                            """
                            UPDATE tenders
                            SET extra_json = COALESCE(extra_json, '{}'::jsonb) || %s::jsonb,
                                updated_at = NOW()
                            WHERE id = %s
                            """,
                            (json.dumps(meta, ensure_ascii=False), tender_id),
                        )
                        stats["metadata_updated"] += 1

                conn.commit()
                stats["processed"] += 1
            except Exception as exc:
                conn.rollback()
                logger.warning("DB update failed for doc %s (%s): %s", doc_id, doc_type, exc)
                stats["errors"] += 1
    finally:
        if owns_client:
            http_client.close()

    return stats
