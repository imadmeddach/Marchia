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
        seen_ids: set[str] = set()
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                url = self.list_url if page == 1 else f"{self.list_url}?cur={page}"
                resp = client.get(url)
                if (
                    resp.status_code == 403
                    or resp.headers.get("cf-mitigated") == "challenge"
                    or "challenges.cloudflare.com" in resp.text
                ):
                    print(f"[iam] Blocked by Cloudflare challenge (HTTP {resp.status_code}) on page {page}; skipping gracefully")
                    break
                if resp.status_code >= 400 and len(resp.text) < 2000:
                    break
                soup = BeautifulSoup(resp.text, "lxml")

                cards = soup.select("div.appel-offre-card, div.card-bd")
                if not cards:
                    cards = [
                        a.find_parent("div", class_=re.compile(r"card|journal-content-article")) or a.parent
                        for a in soup.select("a[href*='/w/']")
                    ]

                for card in cards:
                    if not card:
                        continue
                    a = card.select_one("a[href*='/w/']")
                    if not a:
                        continue
                    href = a.get("href", "")
                    ext_id = href.rstrip("/").split("/")[-1][:120]
                    if not ext_id or ext_id in seen_ids:
                        continue
                    card_txt = " ".join(card.get_text(" ", strip=True).split())
                    if len(card_txt) < 15:
                        continue
                    seen_ids.add(ext_id)

                    m_ref = re.search(r"\b(PR[0-9A-Za-z/_-]+)\b", card_txt)
                    ref = m_ref.group(1) if m_ref else None
                    m_obj = re.search(r"R[ée]f[ée]rence\s*:\s*(.+?)(?=(?:Date\s+limite|Plus\s+de\s+d[ée]tails|$))", card_txt, re.I)
                    title = m_obj.group(1).strip(" .:-") if m_obj else card_txt[:240]
                    m_date = re.search(r"Date\s+limite\s*:\s*(\d{1,2}/\d{1,2}/\d{4})", card_txt, re.I)
                    deadline = parse_fr_datetime(m_date.group(1)) if m_date else None

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, href),
                            tender_kind="ao",
                            procedure_type="aoo",
                            reference=ref,
                            buyer_name="Maroc Telecom (IAM)",
                            deadline_at=deadline,
                            status="open",
                            extra_json={"raw_card_excerpt": card_txt[:400]},
                        )
                    )
        return items
