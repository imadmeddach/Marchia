"""Tier 3 Connector: FST-USMBA Fès (WordPress exclusive university tenders)."""

from __future__ import annotations

import re
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


def parse_fst_usmba_page(
    html: str,
    base_url: str = "https://fst-usmba.ac.ma",
    *,
    now: datetime | None = None,
) -> list[NormalizedTender]:
    """Parse the FST-USMBA WordPress DataTable HTML into NormalizedTender entries."""
    soup = BeautifulSoup(html, "lxml")
    items: list[NormalizedTender] = []
    seen_ids: set[str] = set()
    current = now or datetime.now(timezone.utc)
    active_cutoff = current - timedelta(days=45)

    for tr in soup.select("table tbody tr"):
        tds = tr.find_all("td")
        if len(tds) < 3:
            continue
        ref = " ".join(tds[0].get_text(" ", strip=True).split())
        title = " ".join(tds[1].get_text(" ", strip=True).split())
        date_raw = " ".join(tds[2].get_text(" ", strip=True).split())
        if not title or ref.lower().strip() == "ao n°":
            continue

        pub_dt = parse_fr_datetime(date_raw)
        docs: list[NormalizedDocument] = []
        primary_url: str | None = None

        link = tr.select_one("a[href]")
        if link and link.get("href"):
            abs_url = urljoin(base_url, str(link.get("href")))
            primary_url = abs_url
            is_pdf = ".pdf" in abs_url.lower()
            docs.append(
                NormalizedDocument(
                    doc_type="dce",
                    title="Dossier d'appel d'offres",
                    source_url=abs_url,
                    mime_type="application/pdf" if is_pdf else None,
                )
            )

        ext_id = re.sub(r"[^A-Za-z0-9_-]+", "_", ref or title[:36]).strip("_")
        if not ext_id or ext_id in seen_ids:
            continue
        seen_ids.add(ext_id)

        is_recent = pub_dt is not None and pub_dt >= active_cutoff
        status = "open" if is_recent else "closed"

        items.append(
            NormalizedTender(
                source_code="fst_usmba",
                external_id=ext_id,
                title=title,
                source_url=primary_url or f"{base_url}/appel-doffres/",
                tender_kind="ao",
                procedure_type="aon" if "national" in ref.lower() else "aoo",
                reference=ref or None,
                buyer_name="Faculté des Sciences et Techniques de Fès (FST-USMBA)",
                location_raw="Fès",
                published_at=pub_dt,
                status=status,
                documents=docs,
                extra_json={"date_raw": date_raw},
            )
        )

    return items


class FstUsmbaConnector(BaseSourceConnector):
    source_code = "fst_usmba"
    base_url = "https://fst-usmba.ac.ma"
    list_url = "https://fst-usmba.ac.ma/appel-doffres/"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        resp = None
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for attempt in range(2):
                try:
                    resp = client.get(self.list_url)
                    break
                except httpx.TransportError as exc:
                    if attempt == 0:
                        time.sleep(0.8)
                        continue
                    print(f"[fst_usmba] Connection error ({exc}); skipping gracefully")
                    return []

        if resp is None or resp.status_code >= 400:
            return []
        return parse_fst_usmba_page(resp.text, self.base_url)
