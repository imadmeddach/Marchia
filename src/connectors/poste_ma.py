"""Tier 3 Connector: Barid Al Maghrib / Poste Maroc (IBM WebSphere HTTPS portal)."""

from __future__ import annotations

import re
import time
from datetime import datetime, timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime


def _clean_text(node) -> str:
    return " ".join(node.get_text(" ", strip=True).split())


def parse_poste_ma_page(html: str, base_url: str = "https://www.poste.ma") -> tuple[list[NormalizedTender], dict[int, str]]:
    """Parse one HTML page of Poste Maroc AO listings and return tenders + pagination URLs."""
    soup = BeautifulSoup(html, "lxml")
    items: list[NormalizedTender] = []
    now_utc = datetime.now(timezone.utc)
    seen_ext: set[str] = set()

    for tr in soup.select("tr"):
        if tr.find("table"):
            continue
        tds = tr.find_all("td", recursive=False)
        if len(tds) < 7:
            continue

        ref = _clean_text(tds[0])
        proc_raw = _clean_text(tds[1])
        org = _clean_text(tds[2])
        title = _clean_text(tds[3])
        deadline_raw = _clean_text(tds[4])
        status_raw = _clean_text(tds[6])

        if not title or ref.lower().startswith("n° ao"):
            continue

        deadline = parse_fr_datetime(deadline_raw)
        docs: list[NormalizedDocument] = []
        primary_doc_url: str | None = None
        ext_id: str | None = None

        for a in tds[5].select("a"):
            doc_title = _clean_text(a) or "DCE Poste Maroc"
            rel_url: str | None = None
            onclick = a.get("onclick") or ""
            m_open = re.search(r"window\.open\(['\"]([^'\"]+)['\"]", onclick)
            if m_open:
                rel_url = m_open.group(1)
            elif a.get("href") and a.get("href") != "#":
                rel_url = str(a.get("href"))

            if rel_url:
                abs_url = urljoin(base_url, rel_url)
                if primary_doc_url is None:
                    primary_doc_url = abs_url
                if ext_id is None:
                    m_id = re.search(r"appelOffreId=(\d+)", abs_url)
                    if m_id:
                        ext_id = m_id.group(1)
                is_pdf = doc_title.lower().endswith(".pdf") or ".pdf" in abs_url.lower()
                docs.append(
                    NormalizedDocument(
                        doc_type="avis" if is_pdf else "dce",
                        title=doc_title[:160],
                        source_url=abs_url,
                        mime_type="application/pdf" if is_pdf else "application/zip",
                    )
                )

        if not ext_id:
            slug = re.sub(r"[^A-Za-z0-9_-]+", "_", ref or title[:32]).strip("_")
            ext_id = slug or f"row_{len(items)}"
        if ext_id in seen_ext:
            continue
        seen_ext.add(ext_id)

        st_low = status_raw.lower()
        if "annul" in st_low:
            status = "cancelled"
        elif any(k in st_low for k in ("attribu", "adjug", "résultat", "resultat")):
            status = "awarded"
        elif "clôtur" in st_low or "clotur" in st_low or (deadline and deadline < now_utc):
            status = "closed"
        else:
            status = "open"

        proc_type = "aor" if "restreint" in proc_raw.lower() else "aoo"
        buyer = f"Barid Al Maghrib ({org})" if org else "Barid Al Maghrib"

        items.append(
            NormalizedTender(
                source_code="poste_ma",
                external_id=ext_id,
                title=title,
                source_url=primary_doc_url or f"{base_url}/wps/portal/GPM/EFourniss/AO",
                tender_kind="ao",
                procedure_type=proc_type,
                reference=ref or None,
                buyer_name=buyer,
                location_raw="Rabat",
                deadline_at=deadline,
                status=status,
                documents=docs,
                extra_json={"organisme": org, "statut_raw": status_raw},
            )
        )

    page_urls: dict[int, str] = {}
    for a in soup.select("a[href*='p=action=listAppelOffre/p=page=']"):
        href = str(a.get("href") or "")
        m_pg = re.search(r"p=page=(\d+)", href)
        if m_pg:
            page_urls[int(m_pg.group(1))] = urljoin(base_url, href)

    return items, page_urls


class PosteMaConnector(BaseSourceConnector):
    source_code = "poste_ma"
    base_url = "https://www.poste.ma"
    list_url = "https://www.poste.ma/wps/portal/GPM/EFourniss/AO"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        all_items: list[NormalizedTender] = []
        seen_ids: set[str] = set()
        next_url: str | None = self.list_url

        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                if not next_url:
                    break
                resp = None
                for attempt in range(3):
                    try:
                        resp = client.get(next_url)
                        break
                    except httpx.TransportError as exc:
                        if attempt < 2:
                            time.sleep(0.8 * (attempt + 1))
                            continue
                        print(f"[poste_ma] Connection error on page {page} ({exc}); returning {len(all_items)} items")
                        return all_items

                if resp is None or resp.status_code >= 400:
                    break

                page_items, page_urls = parse_poste_ma_page(resp.text, self.base_url)
                if not page_items:
                    break
                for it in page_items:
                    if it.external_id not in seen_ids:
                        seen_ids.add(it.external_id)
                        all_items.append(it)

                next_url = page_urls.get(page + 1)

        return all_items
