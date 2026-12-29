"""Shared PRADO / Atexo PHP portal client & parser for PMMP, Marsa Maroc, and ADM."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import NormalizedTender
from src.core.parsing import parse_fr_datetime, parse_mad_amount


DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
}


def extract_prado_hidden_fields(soup: BeautifulSoup) -> dict[str, str]:
    """Collect PRADO_PAGESTATE and hidden inputs required for stateful POSTs."""
    fields: dict[str, str] = {}
    for inp in soup.select("input[type='hidden'][name]"):
        name = inp.get("name")
        if name:
            fields[name] = inp.get("value", "")
    return fields


def parse_prado_cards(
    html: str,
    base_url: str,
    source_code: str,
    default_org: str | None = None,
) -> list[NormalizedTender]:
    """Parse Atexo/PRADO search result rows or div.contentColumn cards."""
    soup = BeautifulSoup(html, "lxml")
    items: list[NormalizedTender] = []

    # Pattern A: PMMP / Atexo card divs with onclick or detail anchor
    cards = soup.select("div.contentColumn, tr.table-row, div.item_consultation, div.consultation-item")
    if not cards:
        # Fallback: locate links to EntrepriseDetailsConsultation
        for link in soup.select("a[href*='EntrepriseDetailsConsultation']"):
            parent = link.find_parent("tr") or link.find_parent("div", class_=True)
            if parent and parent not in cards:
                cards.append(parent)

    seen_ids: set[str] = set()
    for card in cards:
        text = " ".join(card.get_text(" ", strip=True).split())
        if len(text) < 15:
            continue

        detail_href = None
        onclick = card.get("onclick", "")
        m_click = re.search(r"['\"]([^'\"]*EntrepriseDetailsConsultation[^'\"]*)['\"]", onclick)
        if m_click:
            detail_href = m_click.group(1)
        if not detail_href:
            a = card.select_one("a[href*='EntrepriseDetailsConsultation']")
            if a:
                detail_href = a.get("href")
        if not detail_href:
            continue

        m_ref_id = re.search(r"refConsultation=(\d+)", detail_href)
        m_org = re.search(r"orgAcronyme=([A-Za-z0-9]+)", detail_href)
        ext_id = m_ref_id.group(1) if m_ref_id else detail_href
        if ext_id in seen_ids:
            continue
        seen_ids.add(ext_id)

        source_url = urljoin(base_url, detail_href)

        # Extract common labeled fields from card text
        m_ref = re.search(r"R[ée]f[ée]rence\s*:\s*([^\s|]+(?:\s*/\s*[^\s|]+)*)", text, re.I)
        ref = m_ref.group(1).strip() if m_ref else None

        m_obj = re.search(r"Objet\s*:\s*(.+?)(?=(?:Acheteur|Entit[ée]|Date|Estimation|Caution|Lieu|$))", text, re.I)
        title = m_obj.group(1).strip(" :-") if m_obj else text[:220]

        m_buyer = re.search(r"(?:Acheteur(?:\s+public)?|Entit[ée])\s*:\s*(.+?)(?=(?:Date|Estimation|Caution|Lieu|$))", text, re.I)
        buyer = m_buyer.group(1).strip(" :-") if m_buyer else default_org

        m_est = re.search(r"Estimation(?:\s+TTC)?(?:\s*\([^)]+\))?\s*:\s*([\d\s.,]+(?:DH|MAD)?)", text, re.I)
        estimation = parse_mad_amount(m_est.group(1)) if m_est else None

        m_caut = re.search(r"Caution(?:\s+provisoire)?(?:\s*\([^)]+\))?\s*:\s*([\d\s.,]+(?:DH|MAD)?)", text, re.I)
        caution = parse_mad_amount(m_caut.group(1)) if m_caut else None

        m_date = re.search(r"(\d{1,2}/\d{1,2}/\d{4}\s*(?:à|a)?\s*\d{1,2}[:h]\d{2}|\d{1,2}\s+[A-Za-zéû.]+\s+\d{4}\s+\d{1,2}[:h]\d{2})", text, re.I)
        deadline = parse_fr_datetime(m_date.group(1)) if m_date else None

        proc_match = re.match(r"^\s*(AOO[A-Z]*|AOR[A-Z]*|CONC[A-Z]*|AO)\b", text)
        proc = proc_match.group(1).lower() if proc_match else "aoo"

        m_loc = re.search(r"Lieu\s+d['’]ex[ée]cution\s*:\s*(.+?)(?=(?:Estimation|Caution|Modalit|$))", text, re.I)
        location_raw = m_loc.group(1).strip(" :-") if m_loc else None

        items.append(
            NormalizedTender(
                source_code=source_code,
                external_id=ext_id,
                title=title,
                source_url=source_url,
                tender_kind="ao",
                procedure_type=proc,
                reference=ref,
                buyer_name=buyer,
                location_raw=location_raw,
                deadline_at=deadline,
                estimation_mad=estimation,
                caution_mad=caution,
                status="open",
                extra_json={
                    "org_acronyme": m_org.group(1) if m_org else None,
                    "raw_card_excerpt": text[:500],
                },
            )
        )
    return items


def fetch_prado_listing(
    entry_url: str,
    base_url: str,
    source_code: str,
    max_pages: int = 2,
    default_org: str | None = None,
    page_size: int = 50,
) -> list[NormalizedTender]:
    """Fetch PRADO listing (initial GET + stateful PRADO search POST + pagination)."""
    results: list[NormalizedTender] = []
    with httpx.Client(headers=DEFAULT_HEADERS, timeout=25.0, follow_redirects=True) as client:
        resp = client.get(entry_url)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "lxml")

        # Try parsing direct GET page first (in case results are already rendered)
        direct_items = parse_prado_cards(resp.text, base_url, source_code, default_org=default_org)
        if direct_items:
            results.extend(direct_items)
            return results

        hidden = extract_prado_hidden_fields(soup)
        if not hidden.get("PRADO_PAGESTATE"):
            return results

        form_action = entry_url
        form = soup.select_one("form#mainForm, form[method='post']")
        if form and form.get("action"):
            form_action = urljoin(base_url, form["action"])

        payload = dict(hidden)
        payload["PRADO_POSTBACK_TARGET"] = "ctl0$CONTENU_PAGE$AdvancedSearch$lancerRecherche"
        payload["PRADO_POSTBACK_PARAMETER"] = ""
        # Set pageSize if select exists
        for sel in soup.select("select[name*='pageSize'], select[name*='nbResultats']"):
            if sel.get("name"):
                payload[sel["name"]] = str(page_size)

        post_resp = client.post(form_action, data=payload)
        post_resp.raise_for_status()
        results.extend(parse_prado_cards(post_resp.text, base_url, source_code, default_org=default_org))

        # Additional pages via PRADO pager postback if present
        current_html = post_resp.text
        for page_idx in range(2, max_pages + 1):
            p_soup = BeautifulSoup(current_html, "lxml")
            next_btn = p_soup.select_one("a[id*='PagerTop_ctl2'], a[id*='Pager_suivant']")
            if not next_btn:
                break
            href = next_btn.get("href", "")
            m_target = re.search(r"__doPostBack\('([^']*)'", href)
            if not m_target:
                break
            p_payload = extract_prado_hidden_fields(p_soup)
            p_payload["PRADO_POSTBACK_TARGET"] = m_target.group(1)
            p_payload["PRADO_POSTBACK_PARAMETER"] = str(page_idx)
            p_resp = client.post(form_action, data=p_payload)
            p_resp.raise_for_status()
            current_html = p_resp.text
            page_items = parse_prado_cards(current_html, base_url, source_code, default_org=default_org)
            if not page_items:
                break
            results.extend(page_items)

    return results
