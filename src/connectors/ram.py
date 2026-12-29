"""Tier 2 Connector: Royal Air Maroc (JAGGAER eSourcing public opportunities)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class RamConnector(BaseSourceConnector):
    source_code = "ram"
    base_url = "https://ram-esourcing.royalairmaroc.com"
    guest_entry_url = (
        "https://ram-esourcing.royalairmaroc.com/esop/guest/go/public/opportunity/current"
        "?locale=fr_FR&customLoginPage=/web/login.html"
    )
    list_url = "https://ram-esourcing.royalairmaroc.com/esop/toolkit/opportunity/current/list.si"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            # Hit public guest entry first to establish JAGGAER session cookies
            guest_resp = client.get(self.guest_entry_url)
            guest_resp.raise_for_status()
            html = guest_resp.text
            if "detail.si" not in html:
                resp = client.get(self.list_url, params={"reset": "true", "resetstored": "true"})
                resp.raise_for_status()
                html = resp.text

            soup = BeautifulSoup(html, "lxml")
            for tr in soup.select("table tbody tr, table tr"):
                link = tr.select_one("a[href*='/detail.si']")
                if not link:
                    continue
                href = link.get("href", "")
                m_id = re.search(r"/current/(\d+)/detail\.si", href)
                ext_id = m_id.group(1) if m_id else href
                tds = tr.find_all("td")
                row_txt = " ".join(tr.get_text(" ", strip=True).split())
                title = " ".join(link.get_text(" ", strip=True).split())
                buyer = " ".join(tds[2].get_text(" ", strip=True).split()) if len(tds) > 2 else "Royal Air Maroc"
                category = " ".join(tds[4].get_text(" ", strip=True).split()) if len(tds) > 4 else None
                m_date = re.search(r"(\d{1,2}/\d{1,2}/\d{4}\s+\d{1,2}:\d{2})", row_txt)

                items.append(
                    NormalizedTender(
                        source_code=self.source_code,
                        external_id=ext_id,
                        title=title,
                        source_url=urljoin(self.base_url, href),
                        tender_kind="ao",
                        procedure_type="aoo",
                        reference=f"DOSSIER_{ext_id}",
                        buyer_name=buyer,
                        location_raw="Casablanca",
                        deadline_at=parse_fr_datetime(m_date.group(1)) if m_date else None,
                        category_raw=category,
                        status="open",
                    )
                )
        return items
