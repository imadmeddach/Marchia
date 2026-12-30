"""Tier 3 Connector: SRM Souss-Massa (WordPress direct PDF notice table)."""

from __future__ import annotations

import re
import time
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


class SrmSmConnector(BaseSourceConnector):
    source_code = "srm_sm"
    base_url = "https://www.srm-sm.ma"
    list_url = "https://www.srm-sm.ma/espace-fournisseur/avis-dappels-doffres-2/"

    def discover(self, max_pages: int = 1) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        resp = None
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for attempt in range(2):
                try:
                    resp = client.get(self.list_url)
                    break
                except httpx.TransportError as exc:
                    if attempt == 0:
                        time.sleep(0.8)
                        continue
                    print(f"[srm_sm] Connection error ({exc}); skipping gracefully")
                    return items

            if resp is None:
                return items
            if (
                resp.status_code == 403
                or resp.headers.get("cf-mitigated") == "challenge"
                or "challenges.cloudflare.com" in resp.text
            ):
                print(f"[srm_sm] Blocked by challenge (HTTP {resp.status_code}); skipping gracefully")
                return items
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            for tr in soup.select("table.srmsm-doc-table tbody tr, table tbody tr, table tr"):
                link = tr.select_one("a[href*='.pdf']")
                if not link or not link.get("href"):
                    continue
                tds = tr.find_all("td")
                desc = " ".join(tds[0].get_text(" ", strip=True).split()) if tds else "Avis d'appel d'offres"
                date_txt = " ".join(tds[1].get_text(" ", strip=True).split()) if len(tds) > 1 else ""
                doc_url = urljoin(self.base_url, link["href"])
                filename = doc_url.rstrip("/").split("/")[-1]
                ref = filename.rsplit(".", 1)[0]
                ext_id = re.sub(r"[^A-Za-z0-9_-]+", "_", ref).strip("_")

                items.append(
                    NormalizedTender(
                        source_code=self.source_code,
                        external_id=ext_id,
                        title=f"{desc} — {ref}",
                        source_url=doc_url,
                        tender_kind="ao",
                        procedure_type="aoo",
                        reference=ref,
                        buyer_name="SRM Souss-Massa",
                        location_raw="Souss-Massa",
                        published_at=parse_fr_datetime(date_txt),
                        status="open",
                        documents=[
                            NormalizedDocument(
                                doc_type="avis",
                                title=filename,
                                source_url=doc_url,
                                mime_type="application/pdf",
                            )
                        ],
                    )
                )
        return items
