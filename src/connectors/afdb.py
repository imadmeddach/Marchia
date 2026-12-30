"""Tier 4 Connector: AfDB African Development Bank Morocco (Drupal Views tid=332)."""

from __future__ import annotations

import time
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
        seen_ids: set[str] = set()
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(max_pages):
                if page > 0:
                    time.sleep(0.5)
                resp = client.get(
                    self.list_url,
                    params={"title": "", "tid": "332", "tid_1": "All", "page": page},
                )
                if (
                    resp.status_code == 403
                    or resp.headers.get("cf-mitigated") == "challenge"
                    or "challenges.cloudflare.com" in resp.text
                ):
                    print(f"[afdb] Blocked by Cloudflare challenge (HTTP {resp.status_code}) on page {page}; skipping gracefully")
                    break
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")

                rows = soup.select("div.view-content div.row > div, div.views-row")
                page_found = 0
                for row in rows:
                    a = row.select_one("a[href*='/en/documents/'], a[href*='/fr/documents/']")
                    if not a or not a.get("href"):
                        continue
                    href = a["href"]
                    ext_id = href.rstrip("/").split("/")[-1]
                    if not ext_id or ext_id in seen_ids:
                        continue
                    seen_ids.add(ext_id)
                    title = " ".join(a.get_text(" ", strip=True).split())
                    date_el = row.select_one("span.date-display-single, time")
                    date_raw = (date_el.get("content") or date_el.get_text(strip=True)) if date_el else None
                    published = parse_fr_datetime(date_raw)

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
                    page_found += 1
                if page_found == 0:
                    break
        return items
