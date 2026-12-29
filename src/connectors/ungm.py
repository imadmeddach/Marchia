"""Tier 4 Connector: UNGM Morocco Active Notices (POST /Public/Notice/Search)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class UngmConnector(BaseSourceConnector):
    source_code = "ungm"
    base_url = "https://www.ungm.org"
    notice_page_url = "https://www.ungm.org/Public/Notice"
    search_url = "https://www.ungm.org/Public/Notice/Search"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            client.get(self.notice_page_url)
            for page_idx in range(max_pages):
                payload = {
                    "PageIndex": page_idx,
                    "PageSize": 15,
                    "Countries": ["Morocco"],
                    "IsActive": True,
                    "SortField": "DatePublished",
                    "SortAscending": False,
                }
                resp = client.post(
                    self.search_url,
                    json=payload,
                    headers={"X-Requested-With": "XMLHttpRequest", "Content-Type": "application/json"},
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")
                rows = soup.select("div[role='row'][data-noticeid], div.tableRow[data-noticeid]")
                if not rows:
                    break

                for row in rows:
                    ext_id = row.get("data-noticeid", "").strip()
                    link = row.select_one("a[href*='/Public/Notice/']")
                    title = " ".join(link.get_text(" ", strip=True).split()) if link else ""
                    if not ext_id or not title:
                        continue

                    cells = [" ".join(c.get_text(" ", strip=True).split()) for c in row.select("div[role='cell'], div.tableCell")]
                    row_txt = " ".join(cells)
                    m_dates = re.findall(r"(\d{1,2}-[A-Za-z]{3}-\d{4})", row_txt)
                    deadline = parse_fr_datetime(m_dates[0].replace("-", " ")) if m_dates else None
                    published = parse_fr_datetime(m_dates[1].replace("-", " ")) if len(m_dates) > 1 else None
                    org = cells[4] if len(cells) > 4 else "UN Agency"
                    ref = cells[6] if len(cells) > 6 else ext_id

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, f"/Public/Notice/{ext_id}"),
                            tender_kind="donor",
                            procedure_type="ungm",
                            reference=ref,
                            buyer_name=org,
                            location_raw="Morocco",
                            published_at=published,
                            deadline_at=deadline,
                            currency="USD",
                            status="open",
                        )
                    )
        return items
