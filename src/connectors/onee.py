"""Tier 2 Connector: ONEE Électricité & Branche Eau (Next.js SSR)."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime, parse_mad_amount


class OneeConnector(BaseSourceConnector):
    source_code = "onee"
    base_url = "https://www.onee.ma"
    list_url = "https://www.onee.ma/fr/espace-achats/appels-offres"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                resp = client.get(
                    self.list_url,
                    params={"etat": "en_cours", "page": page, "parPage": 20},
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")

                links = soup.select("a[href*='/fr/espace-achats/appels-offres/']")
                seen: set[str] = set()
                for a in links:
                    href = a.get("href", "")
                    slug = href.rstrip("/").split("/")[-1]
                    if not slug or slug == "appels-offres" or slug in seen:
                        continue
                    seen.add(slug)

                    card = a.find_parent("article") or a.find_parent("div", class_=True) or a
                    text = " ".join(card.get_text(" ", strip=True).split())
                    if len(text) < 20:
                        continue

                    m_est = re.search(r"Estimation\s*[:\s]*([\d\s.,]+(?:DH|MAD))", text, re.I)
                    m_caut = re.search(r"Caution\s*[:\s]*([\d\s.,]+(?:DH|MAD))", text, re.I)
                    m_date = re.search(r"(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{1,2}\s+[a-zéû.]+\s+\d{4})", text, re.I)
                    branche = "Eau" if "eau" in text.lower() and "électricité" not in text.lower() else "Électricité"

                    title_el = card.select_one("h2, h3")
                    title = " ".join(title_el.get_text(" ", strip=True).split()) if title_el else text[:220]

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=slug,
                            title=title,
                            source_url=urljoin(self.base_url, href),
                            tender_kind="ao",
                            procedure_type="aoo",
                            reference=slug.upper(),
                            buyer_name=f"ONEE Branche {branche}",
                            deadline_at=parse_fr_datetime(m_date.group(1)) if m_date else None,
                            estimation_mad=parse_mad_amount(m_est.group(1)) if m_est else None,
                            caution_mad=parse_mad_amount(m_caut.group(1)) if m_caut else None,
                            status="open",
                        )
                    )
        return items

    def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
        """Enrich ONEE tender with deadline, caution, estimation, domain, and location from detail page."""
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            resp = client.get(tender.source_url)
            if resp.status_code != 200:
                return tender
        soup = BeautifulSoup(resp.text, "lxml")
        main = soup.select_one("main") or soup
        text = " ".join(main.get_text(" | ", strip=True).split())

        m_dl = re.search(
            r"Date limite de remise des offres\s*\|\s*(?:le\s+)?(?:[a-zéû]+\s+)?(\d{1,2}\s+[a-zéû.]+\s+\d{4}(?:\s*[àa]\s*\d{1,2}\s*[:h]\s*\d{2})?)",
            text,
            re.I,
        )
        if m_dl:
            dl = parse_fr_datetime(m_dl.group(1))
            if dl:
                tender.deadline_at = dl
                if dl < datetime.now(timezone.utc):
                    tender.status = "closed"

        m_est = re.search(r"Estimation\s*\|\s*([\d\s.,]+\s*(?:DH|MAD))", text, re.I)
        if m_est:
            tender.estimation_mad = parse_mad_amount(m_est.group(1)) or tender.estimation_mad

        m_caut = re.search(r"Caution\s*\|\s*(Sans|[\d\s.,]+\s*(?:DH|MAD))", text, re.I)
        if m_caut and m_caut.group(1).lower() != "sans":
            tender.caution_mad = parse_mad_amount(m_caut.group(1)) or tender.caution_mad

        m_loc = re.search(r"Lieu de retrait du cahier des charges\s*\|\s*([^|]+)", text, re.I)
        if m_loc:
            loc = m_loc.group(1).strip()
            if loc and len(loc) <= 120:
                tender.location_raw = loc

        m_dom = re.search(r"Domaine\s*\|\s*([^|]+)", text, re.I)
        if m_dom:
            tender.extra_json["domaine"] = m_dom.group(1).strip()

        m_nat = re.search(r"Nature de l[’']achat\s*\|\s*([^|]+)", text, re.I)
        if m_nat:
            tender.extra_json["nature"] = m_nat.group(1).strip()

        return tender
