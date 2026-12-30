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
            init_resp = client.get(self.notice_page_url)
            init_resp.raise_for_status()
            init_soup = BeautifulSoup(init_resp.text, "lxml")

            token_el = init_soup.select_one("input[name='__RequestVerificationToken']")
            anti_forgery = token_el.get("value", "") if token_el else ""

            country_id = "2431"
            for opt in init_soup.select("#selNoticeCountry option"):
                if "morocco" in opt.get_text(" ", strip=True).lower() and opt.get("value"):
                    country_id = opt["value"].strip()
                    break

            req_headers = {
                "X-Requested-With": "XMLHttpRequest",
                "Content-Type": "application/json; charset=utf-8",
            }
            if anti_forgery:
                req_headers["RequestVerificationToken"] = anti_forgery

            for page_idx in range(max_pages):
                payload = {
                    "PageIndex": page_idx,
                    "PageSize": 15,
                    "Title": "",
                    "Description": "",
                    "Reference": "",
                    "PublishedFrom": "",
                    "PublishedTo": "",
                    "DeadlineFrom": "",
                    "DeadlineTo": "",
                    "Countries": [country_id],
                    "Agencies": [],
                    "UNSPSCs": [],
                    "NoticeTypes": [],
                    "SortField": "DatePublished",
                    "SortAscending": False,
                    "isPicker": False,
                    "IsSustainable": False,
                    "IsActive": True,
                    "NoticeDisplayType": None,
                    "NoticeSearchTotalLabelId": "noticeSearchTotal",
                    "TypeOfCompetitions": [],
                }
                resp = client.post(
                    self.search_url,
                    json=payload,
                    headers=req_headers,
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")
                rows = soup.select("div[role='row'][data-noticeid], div.tableRow[data-noticeid]")
                if not rows:
                    break

                for row in rows:
                    ext_id = row.get("data-noticeid", "").strip()
                    title_el = row.select_one("span.ungm-title")
                    if title_el:
                        title = " ".join(title_el.get_text(" ", strip=True).split())
                    else:
                        link = row.select_one("a[href*='/Public/Notice/']")
                        title = " ".join(link.get_text(" ", strip=True).split()) if link else ""
                    if not ext_id or not title:
                        continue

                    cells = [" ".join(c.get_text(" ", strip=True).split()) for c in row.select("div[role='cell'], div.tableCell")]
                    dl_cell = row.select_one("div.deadline")
                    dl_txt = " ".join(dl_cell.get_text(" ", strip=True).split()) if dl_cell else " ".join(cells)
                    m_dl = re.search(r"(\d{1,2}-[A-Za-z]{3}-\d{4}(?:\s+\d{1,2}:\d{2})?)", dl_txt)
                    deadline = parse_fr_datetime(m_dl.group(1).replace("-", " ")) if m_dl else None

                    pub_txt = cells[3] if len(cells) > 3 else ""
                    m_pub = re.search(r"(\d{1,2}-[A-Za-z]{3}-\d{4})", pub_txt)
                    published = parse_fr_datetime(m_pub.group(1).replace("-", " ")) if m_pub else None

                    org_el = row.select_one("div.resultAgency")
                    org = " ".join(org_el.get_text(" ", strip=True).split()) if org_el else (cells[4] if len(cells) > 4 else "UN Agency")
                    notice_type = cells[5] if len(cells) > 5 else "ungm"
                    ref_el = row.select_one("div[data-description='Reference']")
                    ref = " ".join(ref_el.get_text(" ", strip=True).split()) if ref_el else (cells[6] if len(cells) > 6 else ext_id)
                    country_txt = cells[7] if len(cells) > 7 else "Morocco"

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, f"/Public/Notice/{ext_id}"),
                            tender_kind="donor",
                            procedure_type=notice_type.lower()[:32] if notice_type else "ungm",
                            reference=ref or ext_id,
                            buyer_name=org or "UN Agency",
                            location_raw=country_txt or "Morocco",
                            published_at=published,
                            deadline_at=deadline,
                            currency="USD",
                            status="open",
                        )
                    )
        return items
