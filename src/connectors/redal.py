"""Tier 3 Connector: Redal (Drupal flat tender notices + direct PDFs)."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class RedalConnector(BaseSourceConnector):
    source_code = "redal"
    base_url = "https://www.redal.ma"
    list_url = "https://www.redal.ma/fr/media/appels-doffres/avis-appels-doffres-cours"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            resp = client.get(self.list_url)
            if (
                resp.status_code == 403
                or resp.headers.get("cf-mitigated") == "challenge"
                or "challenges.cloudflare.com" in resp.text
            ):
                print("[redal] Blocked by Cloudflare challenge (HTTP 403); skipping gracefully")
                return items
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            main = soup.select_one("main") or soup
            blocks = main.select("div.wysiwyg")
            seen: set[str] = set()
            pending_title: tuple[str, str] | None = None
            now_utc = datetime.now(timezone.utc)

            for blk in blocks:
                txt = " ".join(blk.get_text(" ", strip=True).split())
                if len(txt) < 15 or len(txt) > 3000:
                    continue

                m_ao_head = re.match(r"^(AO\s*(?:N[°ºᵒ]?|n[°ºᵒ]?)?\s*[A-Za-z0-9/-]+)\s*[:\-–]\s*(.+)$", txt, re.I)
                if m_ao_head and "date de remise" not in txt.lower():
                    pending_title = (m_ao_head.group(1).strip(), m_ao_head.group(2).strip())
                    continue

                if "date de remise" in txt.lower() or blk.select_one("a[href*='/files/document/']"):
                    m_ref = re.search(r"(AO\s*(?:N[°ºᵒ]?)?\s*\d{1,4}[-/][A-Za-z0-9/-]+)", txt, re.I)
                    ref = pending_title[0] if pending_title else (m_ref.group(1) if m_ref else None)
                    title = pending_title[1] if pending_title else txt[:240]
                    pending_title = None
                    if not ref:
                        continue

                    m_rep = re.search(r"report\s*:\s*([\d/-]+)", txt, re.I)
                    m_rem = re.search(r"Date\s+de\s+remise\s*:\s*([\d/-]+)", txt, re.I)
                    deadline = parse_fr_datetime(m_rep.group(1)) if m_rep else None
                    if deadline is None and m_rem:
                        deadline = parse_fr_datetime(m_rem.group(1))

                    ext_id = re.sub(r"[^A-Za-z0-9_-]+", "_", ref).strip("_")
                    if not ext_id or ext_id in seen:
                        continue
                    seen.add(ext_id)

                    docs = [
                        NormalizedDocument(
                            doc_type="avis",
                            title=" ".join(a.get_text(" ", strip=True).split()) or "Document Redal",
                            source_url=urljoin(self.base_url, a["href"]),
                            mime_type="application/pdf",
                        )
                        for a in blk.select("a[href*='/files/document/'], a[href$='.pdf']")
                        if a.get("href")
                    ]

                    status = "closed" if (deadline and deadline < now_utc) else "open"

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title[:260],
                            source_url=docs[0].source_url if docs else self.list_url,
                            tender_kind="ao",
                            procedure_type="aoo",
                            reference=ref,
                            buyer_name="Redal",
                            location_raw="Rabat-Salé-Kénitra",
                            deadline_at=deadline,
                            status=status,
                            documents=docs,
                            extra_json={"raw_card_excerpt": txt[:400]},
                        )
                    )
        return items
