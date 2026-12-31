"""Tier 1 Connector: PMMP Bons de commande (Symfony GET /bdc/entreprise/consultation/)."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedOffer, NormalizedTender
from src.connectors.prado_shared import DEFAULT_HEADERS
from src.core.parsing import parse_fr_datetime, parse_mad_amount


class PmmpBdcConnector(BaseSourceConnector):
    source_code = "pmmp_bdc"
    base_url = "https://www.marchespublics.gov.ma"
    list_url = "https://www.marchespublics.gov.ma/bdc/entreprise/consultation/"

    def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                resp = client.get(
                    self.list_url,
                    params={"page": page, "search_consultation_entreprise[pageSize]": 50},
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select("article.bdc-card, div.bdc-card")
                if not cards:
                    break

                for card in cards:
                    link = card.select_one("a[href*='/bdc/entreprise/consultation/show/']")
                    if not link:
                        continue
                    href = link.get("href", "")
                    m_id = re.search(r"/show/(\d+)", href)
                    ext_id = m_id.group(1) if m_id else href
                    title = " ".join(link.get_text(" ", strip=True).split())
                    card_text = " ".join(card.get_text(" ", strip=True).split())

                    is_cancelled = bool(re.search(r"\bannul[ée]\b", card_text, re.I))
                    ref_el = card.select_one("span.bdc-card__ref")
                    ref = ref_el.get_text(" ", strip=True).lstrip("#").strip() if ref_el else None
                    if not ref:
                        m_ref = re.search(r"#?\b(\d{1,5}/(?:20)?\d{2})\b", card_text)
                        ref = m_ref.group(1) if m_ref else None

                    m_date = re.search(r"(\d{1,2}\s+[a-zéû.]+\s+\d{4}(?:\s+[àa]\s*\d{1,2}:\d{2})?)", card_text, re.I)
                    deadline = parse_fr_datetime(m_date.group(1)) if m_date else None

                    # Extract buyer & location metadata spans
                    meta_spans = [
                        " ".join(sp.get_text(" ", strip=True).split())
                        for sp in card.select("div.bdc-card__meta span, div.bdc-card-meta span, ul li, p")
                        if sp.get_text(strip=True)
                    ]
                    buyer_name = meta_spans[0] if meta_spans else None
                    location_raw = meta_spans[1] if len(meta_spans) > 1 else None

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=urljoin(self.base_url, href),
                            tender_kind="bdc",
                            procedure_type="bdc",
                            reference=ref,
                            buyer_name=buyer_name,
                            location_raw=location_raw,
                            deadline_at=deadline,
                            status="cancelled" if is_cancelled else "open",
                            extra_json={"raw_card_excerpt": card_text[:400]},
                        )
                    )
        return items

    def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            resp = client.get(tender.source_url)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")

            for a in soup.select("a[href*='/download/']"):
                doc_url = urljoin(self.base_url, a.get("href", ""))
                doc_title = " ".join(a.get_text(" ", strip=True).split()) or "Pièce BDC"
                if not any(d.source_url == doc_url for d in tender.documents):
                    tender.documents.append(
                        NormalizedDocument(doc_type="dce", title=doc_title, source_url=doc_url)
                    )

            lines = [" ".join(ln.split()) for ln in soup.get_text("\n").splitlines()]
            lines = [ln for ln in lines if ln]

            if not tender.reference:
                title_txt = soup.title.get_text(" ", strip=True) if soup.title else ""
                m_ref = re.search(r"#(\d{1,5}/(?:20)?\d{2})", title_txt) or re.search(
                    r"#(\d{1,5}/(?:20)?\d{2})", " ".join(lines[:30])
                )
                if m_ref:
                    tender.reference = m_ref.group(1)

            def _next_after(label_prefix: str) -> str | None:
                low_prefix = label_prefix.lower()
                for idx, ln in enumerate(lines):
                    low = ln.lower().rstrip(":")
                    if low == low_prefix and idx + 1 < len(lines):
                        return lines[idx + 1]
                    if low.startswith(f"{low_prefix}:") and len(ln) > len(label_prefix) + 1:
                        return ln.split(":", 1)[1].strip()
                return None

            pub_raw = _next_after("Date mise en ligne")
            if pub_raw and tender.published_at is None:
                tender.published_at = parse_fr_datetime(pub_raw)

            lieu_raw = _next_after("Lieu d'exécution") or _next_after("Lieu d’exécution")
            if lieu_raw:
                tender.location_raw = lieu_raw
                tender.extra_json["lieu_execution"] = lieu_raw

            cat_raw = _next_after("Catégorie principale")
            if cat_raw:
                tender.category_raw = cat_raw
                tender.extra_json["categorie"] = cat_raw

            nat_raw = _next_after("Nature de prestation")
            if nat_raw:
                tender.domain_raw = nat_raw
                tender.extra_json["nature_prestation"] = nat_raw

            articles = [
                " ".join(h2.get_text(" ", strip=True).split())
                for h2 in soup.select("h2")
                if h2.get_text(strip=True).startswith("#")
            ][:8]
            if articles:
                tender.extra_json["articles"] = articles

        return tender

    def fetch_results(self, max_pages: int = 3) -> list[NormalizedTender]:
        """Fetch BDC attribution/award results (/bdc/entreprise/consultation/resultat)."""
        results_url = "https://www.marchespublics.gov.ma/bdc/entreprise/consultation/resultat"
        items: list[NormalizedTender] = []
        with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
            for page in range(1, max_pages + 1):
                resp = client.get(
                    results_url,
                    params={"page": page},
                )
                resp.raise_for_status()
                soup = BeautifulSoup(resp.text, "lxml")
                cards = soup.select("article.bdc-card, div.bdc-card")
                if not cards:
                    break

                for card in cards:
                    ref_el = card.select_one("span.bdc-card__ref")
                    title_el = card.select_one(".bdc-card__title")
                    buyer_el = card.select_one("div.bdc-card__meta span")
                    side_v = card.select_one(".bdc-card__v")
                    side_s = card.select_one(".bdc-card__s")
                    winner_el = card.select_one(".bdc-card__winner")
                    money_el = card.select_one(".bdc-card__money")

                    ref = ref_el.get_text(strip=True) if ref_el else None
                    title = " ".join(title_el.get_text(" ", strip=True).split()) if title_el else ""
                    if not title:
                        continue
                    buyer = " ".join(buyer_el.get_text(" ", strip=True).split()) if buyer_el else None
                    status_txt = (side_v.get_text(strip=True) if side_v else "").lower()
                    winner = " ".join(winner_el.get_text(" ", strip=True).split()) if winner_el else None
                    montant = parse_mad_amount(money_el.get_text(strip=True)) if money_el else None

                    pub_dt = None
                    if side_s:
                        m_dt = re.search(r"(\d{2}/\d{2}/\d{4})", side_s.get_text(strip=True))
                        if m_dt:
                            pub_dt = parse_fr_datetime(m_dt.group(1))

                    # Count devis if present in dl.bdc-card__facts
                    devis_count = None
                    for div in card.select("dl.bdc-card__facts > div"):
                        dt_txt = (div.find("dt").get_text(strip=True) if div.find("dt") else "").lower()
                        if "devis" in dt_txt and div.find("dd"):
                            dd_txt = div.find("dd").get_text(strip=True)
                            if dd_txt.isdigit():
                                devis_count = int(dd_txt)

                    ext_id = f"res_{re.sub(r'[^A-Za-z0-9_-]+', '_', ref or title[:32])}"
                    offers = []
                    if winner:
                        offers.append(
                            NormalizedOffer(
                                bidder_name=winner,
                                offre_apres_mad=montant,
                                is_winner=True,
                                rang=1,
                                award_date=pub_dt.date().isoformat() if pub_dt else None,
                                extra_json={"nombre_devis": devis_count} if devis_count is not None else {},
                            )
                        )

                    items.append(
                        NormalizedTender(
                            source_code=self.source_code,
                            external_id=ext_id,
                            title=title,
                            source_url=results_url,
                            tender_kind="bdc",
                            procedure_type="bdc",
                            reference=ref,
                            buyer_name=buyer,
                            published_at=pub_dt,
                            estimation_mad=montant,
                            status="unsuccessful" if "infruct" in status_txt else "awarded",
                            offers=offers,
                            extra_json={"nombre_devis": devis_count, "result_status": status_txt},
                        )
                    )
        return items
