"""Tier 2 Connector: Tanger Med TMSA & Subsidiaries (WordPress listing)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class TangerMedConnector(BaseSourceConnector):
    source_code = "tangermed"
    base_url = "https://www.tangermed.ma"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                url = (
                    f"{self.base_url}/fr/appels-doffres/"
                    if page == 1
                    else f"{self.base_url}/fr/appels-doffres/page/{page}/"
                )
                resp = client.get(url)
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")

                rows = soup.select("table tbody tr, table tr")
                if not rows:
                    break

                for tr in rows:
                    tds = tr.find_all("td")
                    if len(tds) < 4:
                        continue
                    ref = " ".join(tds[0].get_text(" ", strip=True).split())
                    title = " ".join(tds[1].get_text(" ", strip=True).split())
                    if not ref or not title:
                        continue

                    # Live table may have 4 or 5 columns (with an empty spacer cell before the deadline)
                    deadline = None
                    for cell in tds[2:-1]:
                        cell_txt = " ".join(cell.get_text(" ", strip=True).split())
                        if cell_txt:
                            deadline = parse_fr_datetime(cell_txt)
                            if deadline:
                                break
                    if deadline is None and len(tds) > 2:
                        deadline = parse_fr_datetime(" ".join(tds[2].get_text(" ", strip=True).split()))

                    status_txt = " ".join(tds[-1].get_text(" ", strip=True).split()).lower()
                    if "adjug" in status_txt:
                        status = "awarded"
                    elif "annul" in status_txt:
                        status = "cancelled"
                    elif "clot" in status_txt or "clôt" in status_txt or "clos" in status_txt or "infruct" in status_txt:
                        status = "closed"
                    else:
                        status = "open"

                    link = tr.select_one("a[href*='formulaire-de-soumission'], a[href]")
                    href = link["href"] if link and link.get("href") else url
                    m_id = re.search(r"idAppelOffre=(\d+)", href)
                    ext_id = m_id.group(1) if m_id else re.sub(r"[^A-Za-z0-9_-]+", "_", ref)

                    buyer = "Tanger Med (TMSA)"
                    prefix = ref.split("_")[0].split("-")[0].upper()
                    if prefix in {"MEDHUB", "TMPA", "TMU", "FTM", "TMSA"}:
                        buyer = f"Tanger Med · {prefix}"

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, href),
                            tender_kind="ao",
                            procedure_type="aoo",
                            reference=ref,
                            buyer_name=buyer,
                            location_raw="Tanger-Assilah",
                            deadline_at=deadline,
                            status=status,
                        )
                    )
        return items
