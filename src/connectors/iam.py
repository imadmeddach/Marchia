"""Tier 3 Connector: Maroc Telecom / IAM (Exclusive outside PMMP, Liferay portal)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class IamConnector(BaseSourceConnector):
    source_code = "iam"
    base_url = "https://www.iam.ma"
    list_url = "https://www.iam.ma/groupe-maroc-telecom/appels-d-offres"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                params = {"p_p_id": None}
                resp = client.get(self.list_url if page == 1 else f"{self.list_url}?delta=6&start={page}")
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")

                links = soup.select("a[href*='/w/']")
                seen: set[str] = set()
                for a in links:
                    href = a.get("href", "")
                    if not href or href in seen:
                        continue
                    seen.add(href)
                    card = a.find_parent("div", class_=True) or a.parent
                    card_txt = " ".join(card.get_text(" ", strip=True).split()) if card else ""
                    if "PR" not in card_txt and "APPEL" not in card_txt.upper():
                        continue

                    m_ref = re.search(r"\b(PR[0-9A-Za-z/_-]+)\b", card_txt)
                    ref = m_ref.group(1) if m_ref else None
                    m_date = re.search(r"(\d{1,2}/\d{1,2}/\d{4})", card_txt)
                    deadline = parse_fr_datetime(m_date.group(1)) if m_date else None
                    ext_id = href.rstrip("/").split("/")[-1][:120]

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=card_txt[:240],
                            source_url=urljoin(self.base_url, href),
                            tender_kind="ao",
                            procedure_type="aoo",
                            reference=ref,
                            buyer_name="Maroc Telecom (IAM)",
                            deadline_at=deadline,
                            status="open",
                        )
                    )
        return items
