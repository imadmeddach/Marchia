"""Tier 4 Connector: EBRD ECEPP Morocco Notices (DataTables embedded HTML)."""

from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class EbrdConnector(BaseSourceConnector):
    source_code = "ebrd"
    base_url = "https://ecepp.ebrd.com"
    list_url = "https://ecepp.ebrd.com/delta/noticeSearchResults.html?locale=en"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        now_utc = datetime.now(timezone.utc)
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=30.0, follow_redirects=True) as client:
            resp = client.get(self.list_url)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            for tr in soup.select("table tbody tr"):
                row_txt = " ".join(tr.get_text(" ", strip=True).split())
                if "morocco" not in row_txt.lower():
                    continue
                link = tr.select_one("a[href*='viewNotice.html']")
                if not link or not link.get("href"):
                    continue
                href = link["href"]
                m_id = re.search(r"displayNoticeId=(\d+)", href)
                ext_id = m_id.group(1) if m_id else href
                tds = tr.find_all("td")
                title = " ".join(link.get_text(" ", strip=True).split())
                notice_type = " ".join(tds[1].get_text(" ", strip=True).split()) if len(tds) > 1 else "ebrd"
                pub_txt = " ".join(tds[3].get_text(" ", strip=True).split()) if len(tds) > 3 else None
                close_txt = " ".join(tds[4].get_text(" ", strip=True).split()) if len(tds) > 4 else None
                state_txt = " ".join(tds[5].get_text(" ", strip=True).split()).lower() if len(tds) > 5 else "open"

                pub_dt = parse_fr_datetime(pub_txt)
                close_dt = parse_fr_datetime(close_txt)
                nt_low = notice_type.lower()
                if "award" in nt_low:
                    status = "awarded"
                elif "cancel" in state_txt or "cancel" in nt_low:
                    status = "cancelled"
                elif "closed" in state_txt or (close_dt and close_dt < now_utc) or (
                    close_dt is None and pub_dt is not None and pub_dt < now_utc - timedelta(days=120)
                ):
                    status = "closed"
                else:
                    status = "open"

                items.append(
                    NormalizedTender(
                        source_code=self.source_code,
                        external_id=ext_id,
                        title=title,
                        source_url=urljoin(self.base_url, href),
                        tender_kind="donor",
                        procedure_type=notice_type.lower()[:32],
                        reference=ext_id,
                        buyer_name="EBRD / Morocco",
                        location_raw="Morocco",
                        published_at=pub_dt,
                        deadline_at=close_dt,
                        currency="EUR",
                        status=status,
                    )
                )
        return items
