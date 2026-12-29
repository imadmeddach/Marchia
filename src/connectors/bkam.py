"""Tier 2 Connector: Bank Al-Maghrib (Exclusive outside PMMP, eZ Publish HTML tables)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class BkamConnector(BaseSourceConnector):
    source_code = "bkam"
    base_url = "https://www.bkam.ma"
    list_url = "https://www.bkam.ma/Achats/Appels-d-offres/Avis-d-appels-d-offres"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            resp = client.get(self.list_url)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            for tr in soup.select("table tbody tr, table tr"):
                tds = tr.find_all("td")
                if len(tds) < 3:
                    continue
                ref = " ".join(tds[0].get_text(" ", strip=True).split())
                title = " ".join(tds[1].get_text(" ", strip=True).split())
                deadline_txt = " ".join(tds[2].get_text(" ", strip=True).split())
                if not ref or not title:
                    continue

                link = tr.select_one("a[href*='/content/download/'], a[href$='.pdf'], a[href$='.docx']")
                doc_url = urljoin(self.base_url, link["href"]) if link and link.get("href") else self.list_url
                ext_id = re.sub(r"[^A-Za-z0-9_-]+", "_", ref).strip("_")
                deadline = parse_fr_datetime(deadline_txt)
                is_cancelled = bool(re.search(r"\bannul[ée]", title, re.I))

                docs: list[NormalizedDocument] = []
                if link and link.get("href"):
                    docs.append(
                        NormalizedDocument(
                            doc_type="avis",
                            title=f"Avis {ref}",
                            source_url=doc_url,
                            mime_type="application/pdf" if doc_url.lower().endswith(".pdf") else None,
                        )
                    )

                items.append(
                    NormalizedTender(
                        source_code=self.source_code,
                        external_id=ext_id,
                        title=title,
                        source_url=doc_url,
                        tender_kind="ao",
                        procedure_type="aoo",
                        reference=ref,
                        buyer_name="Bank Al-Maghrib",
                        deadline_at=deadline,
                        status="cancelled" if is_cancelled else "open",
                        documents=docs,
                    )
                )
        return items
