"""Tier 4 Connector: AfDB African Development Bank Morocco (Drupal Views tid=332)."""

from __future__ import annotations

from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class AfdbConnector(BaseSourceConnector):
    source_code = "afdb"
    base_url = "https://www.afdb.org"
    list_url = "https://www.afdb.org/en/projects-and-operations/procurement"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(max_pages):
                resp = client.get(
                    self.list_url,
                    params={"title": "", "tid": "332", "tid_1": "All", "page": page},
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")

                rows = soup.select("div.views-row, article")
                if not rows:
                    break
                for row in rows:
                    a = row.select_one("a[href*='/en/documents/']")
                    if not a or not a.get("href"):
                        continue
                    href = a["href"]
                    ext_id = href.rstrip("/").split("/")[-1]
                    title = " ".join(a.get_text(" ", strip=True).split())
                    date_el = row.select_one("time, span.date-display-single")
                    published = parse_fr_datetime(date_el.get_text(strip=True)) if date_el else None

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, href),
                            tender_kind="donor",
                            procedure_type="afdb",
                            reference=ext_id[:40],
                            buyer_name="African Development Bank (Morocco)",
                            location_raw="Morocco",
                            published_at=published,
                            currency="EUR",
                            status="open",
                        )
                    )
        return items
