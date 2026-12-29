"""Tier 3 Connector: Redal (Drupal flat tender notices + direct PDFs)."""

from __future__ import annotations

import re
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
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            main = soup.select_one("main") or soup
            blocks = main.select("div.views-row, article, section, tr")
            if not blocks:
                blocks = [p.parent for p in main.select("a[href*='/files/document/']") if p.parent]

            seen: set[str] = set()
            for blk in blocks:
                txt = " ".join(blk.get_text(" ", strip=True).split())
                if "date de remise" not in txt.lower():
                    continue
                m_ref = re.search(r"(AO\s*N°\s*[^\s,;]+|A\.?O\.?\s*[^\s,;]+)", txt, re.I)
                ref = m_ref.group(1) if m_ref else None
                m_rem = re.search(r"Date\s+de\s+remise\s*:\s*([\d-]+)", txt, re.I)
                deadline = parse_fr_datetime(m_rem.group(1)) if m_rem else None
                ext_id = re.sub(r"[^A-Za-z0-9_-]+", "_", ref or txt[:40]).strip("_")
                if ext_id in seen:
                    continue
                seen.add(ext_id)

                docs = [
                    NormalizedDocument(
                        doc_type="avis",
                        title=" ".join(a.get_text(" ", strip=True).split()) or "Document Redal",
                        source_url=urljoin(self.base_url, a["href"]),
                    )
                    for a in blk.select("a[href*='/files/document/']")
                    if a.get("href")
                ]

                items.append(
                    NormalizedTender(
                        source_code=self.source_code,
                        external_id=ext_id,
                        title=txt[:260],
                        source_url=docs[0].source_url if docs else self.list_url,
                        tender_kind="ao",
                        procedure_type="aoo",
                        reference=ref,
                        buyer_name="Redal",
                        location_raw="Rabat-Salé-Kénitra",
                        deadline_at=deadline,
                        status="open",
                        documents=docs,
                    )
                )
        return items
