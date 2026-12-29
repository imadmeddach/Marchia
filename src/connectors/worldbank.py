"""Tier 4 Connector: World Bank Morocco Procurement (Public v2 JSON API)."""

from __future__ import annotations

import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.core.parsing import parse_fr_datetime


class WorldBankConnector(BaseSourceConnector):
    source_code = "worldbank"
    api_url = "https://search.worldbank.org/api/v2/procnotices"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        rows = 20
        with httpx.Client(timeout=25.0) as client:
            for page in range(max_pages):
                params = {
                    "format": "json",
                    "apilang": "en",
                    "fl": "id,bid_description,project_ctry_name,project_name,notice_type,notice_status,notice_lang_name,submission_date,noticedate,bid_reference_no",
                    "srt": "noticedate desc,id asc",
                    "rows": rows,
                    "os": page * rows,
                    "project_ctry_name_exact": "Morocco",
                }
                resp = client.get(self.api_url, params=params)
                resp.raise_for_status()
                payload = resp.json()
                notices = payload.get("procnotices", {})
                if isinstance(notices, dict):
                    rows_list = [v for k, v in notices.items() if k != "facets" and isinstance(v, dict)]
                elif isinstance(notices, list):
                    rows_list = notices
                else:
                    rows_list = []

                if not rows_list:
                    break

                for row in rows_list:
                    ext_id = str(row.get("id", "")).strip()
                    title = str(row.get("bid_description") or row.get("project_name") or "").strip()
                    if not ext_id or not title:
                        continue
                    deadline = parse_fr_datetime(row.get("submission_date"))
                    published = parse_fr_datetime(row.get("noticedate"))
                    notice_type = str(row.get("notice_type") or "ifb").lower()

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=f"https://projects.worldbank.org/en/projects-operations/procurement-detail/{ext_id}",
                            tender_kind="donor",
                            procedure_type=notice_type,
                            reference=row.get("bid_reference_no") or ext_id,
                            buyer_name=row.get("project_name") or "World Bank / Morocco",
                            location_raw="Morocco",
                            published_at=published,
                            deadline_at=deadline,
                            currency="USD",
                            status="open" if row.get("notice_status") == "Published" else "closed",
                            extra_json=row,
                        )
                    )
        return items
