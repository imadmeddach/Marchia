"""Shared PRADO / Atexo PHP portal client & parser for PMMP, Marsa Maroc, and ADM."""

from __future__ import annotations

import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import httpx

from src.connectors.base import NormalizedTender
from src.core.parsing import parse_fr_datetime, parse_mad_amount


DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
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


def canonicalize_prado_detail_url(href: str, base_url: str) -> str:
    """Strip sub-tab params like &echanges so PMMP links open on the main consultation summary."""
    cleaned = href.replace("&amp;", "&")
    cleaned = re.sub(r"([?&])echanges(?:=[^&]*)?(&?)", lambda m: m.group(1) if m.group(2) else "", cleaned)
    cleaned = re.sub(r"[?&]+$", "", cleaned)
    return urljoin(base_url, cleaned)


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
            anchors = card.select("a[href*='EntrepriseDetailsConsultation']")
            non_echanges = [a for a in anchors if "echanges" not in (a.get("href") or "")]
            chosen = non_echanges[0] if non_echanges else (anchors[0] if anchors else None)
            if chosen:
                detail_href = chosen.get("href")
        if not detail_href:
            continue

        m_ref_id = re.search(r"refConsultation=(\d+)", detail_href)
        m_org = re.search(r"orgAcronyme=([A-Za-z0-9]+)", detail_href)
        ext_id = m_ref_id.group(1) if m_ref_id else detail_href
        if ext_id in seen_ids:
            continue
        seen_ids.add(ext_id)

        source_url = canonicalize_prado_detail_url(detail_href, base_url)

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
        for sel in soup.select("select[name*='pageSize'], select[name*='nbResultats'], select[name*='listePageSize']"):
            if sel.get("name"):
                payload[sel["name"]] = str(page_size)

        post_resp = client.post(form_action, data=payload)
        post_resp.raise_for_status()
        current_html = post_resp.text

        # If listePageSizeTop / pageSize selector only renders on result view, switch to page_size=50 now
        p1_soup = BeautifulSoup(current_html, "lxml")
        size_sel = p1_soup.select_one("select[name*='listePageSizeTop'], select[name*='pageSize'], select[name*='nbResultats']")
        if size_sel and size_sel.get("name"):
            sel_name = size_sel["name"]
            valid_vals = {opt.get("value") for opt in size_sel.select("option") if opt.get("value")}
            target_val = str(page_size) if str(page_size) in valid_vals else (max(valid_vals, key=lambda x: int(x) if x.isdigit() else 0) if valid_vals else None)
            selected_opt = size_sel.select_one("option[selected]")
            current_val = selected_opt.get("value") if selected_opt else None
            if target_val and current_val != target_val:
                sz_payload = extract_prado_hidden_fields(p1_soup)
                sz_payload[sel_name] = target_val
                sz_payload["PRADO_POSTBACK_TARGET"] = sel_name
                sz_payload["PRADO_POSTBACK_PARAMETER"] = ""
                sz_resp = client.post(form_action, data=sz_payload)
                if sz_resp.status_code == 200:
                    current_html = sz_resp.text

        seen_ext: set[str] = set()
        page1_items = parse_prado_cards(current_html, base_url, source_code, default_org=default_org)
        for it in page1_items:
            if it.external_id not in seen_ext:
                seen_ext.add(it.external_id)
                results.append(it)

        # Additional pages via PRADO pager postback if present
        for page_idx in range(2, max_pages + 1):
            p_soup = BeautifulSoup(current_html, "lxml")
            next_btn = p_soup.select_one(
                "a[id*='PagerTop_ctl2'], a[id*='Pager_suivant'], a[title*='page suivante']"
            )
            if not next_btn:
                img_next = p_soup.select_one("img[alt*='page suivante'], img[title*='page suivante']")
                next_btn = img_next.find_parent("a") if img_next else None
            if not next_btn:
                break

            href = next_btn.get("href", "") or next_btn.get("onclick", "")
            btn_id = str(next_btn.get("id") or "")
            m_target = re.search(r"__doPostBack\('([^']*)'", href)
            m_prado = (
                re.search(
                    rf"'ID'\s*:\s*['\"]{re.escape(btn_id)}['\"]\s*,\s*'EventTarget'\s*:\s*['\"]([^'\"]+)['\"]",
                    current_html,
                )
                if btn_id
                else None
            )
            if m_prado:
                target = m_prado.group(1)
            elif m_target:
                target = m_target.group(1)
            elif "javascript:;//" in href:
                raw_id = href.split("javascript:;//", 1)[1].strip()
                target = raw_id.replace("CONTENU_PAGE", "CONTENU__PAGE").replace("_", "$").replace("CONTENU$$PAGE", "CONTENU_PAGE")
            elif btn_id:
                target = btn_id.replace("CONTENU_PAGE", "CONTENU__PAGE").replace("_", "$").replace("CONTENU$$PAGE", "CONTENU_PAGE")
            else:
                break

            p_payload = extract_prado_hidden_fields(p_soup)
            if size_sel and size_sel.get("name"):
                p_payload[size_sel["name"]] = str(page_size)
            p_payload["PRADO_POSTBACK_TARGET"] = target
            p_payload["PRADO_POSTBACK_PARAMETER"] = ""
            p_resp = client.post(form_action, data=p_payload)
            p_resp.raise_for_status()
            current_html = p_resp.text
            page_items = parse_prado_cards(current_html, base_url, source_code, default_org=default_org)
            new_items = [it for it in page_items if it.external_id not in seen_ext]
            if not new_items:
                break
            for it in new_items:
                seen_ext.add(it.external_id)
                results.append(it)

    return results


def fetch_prado_detail(
    tender: NormalizedTender,
    base_url: str,
    default_org: str | None = None,
    client: httpx.Client | None = None,
) -> NormalizedTender:
    """Enrich a PRADO NormalizedTender from EntrepriseDetailsConsultation & PopUpDetailLots."""
    own_client = client is None
    if own_client:
        client = httpx.Client(headers=DEFAULT_HEADERS, timeout=20.0, follow_redirects=True)
    try:
        tender.source_url = canonicalize_prado_detail_url(tender.source_url, base_url)
        resp = client.get(tender.source_url)
        if resp.status_code != 200:
            return tender
        tender.extra_json["detail_fetched"] = True
        html = resp.text
        soup = BeautifulSoup(html, "lxml")
        text = " ".join(soup.get_text(" ", strip=True).split())

        if tender.caution_mad is None:
            m_caut = re.search(
                r"Caution\s+provisoire(?:\s*\([^)]+\))?(?:\s*\*)?\s*:\s*([\d\s.,]+(?:DH|MAD)?)",
                text,
                re.I,
            )
            if m_caut:
                amt = parse_mad_amount(m_caut.group(1))
                if amt:
                    tender.caution_mad = amt

        if tender.estimation_mad is None:
            m_est = re.search(
                r"Estimation(?:\s+TTC)?(?:\s*\([^)]+\))?(?:\s*\*)?\s*:\s*([\d\s.,]+(?:DH|MAD)?)",
                text,
                re.I,
            )
            if m_est:
                amt = parse_mad_amount(m_est.group(1))
                if amt:
                    tender.estimation_mad = amt

        if not tender.buyer_name:
            m_buyer = re.search(
                r"(?:Acheteur\s+public|Entit[ée])\s*:\s*(.+?)(?=(?:R[ée]f[ée]rence|Type\s+d['’]annonce|Objet|Cat[ée]gorie|$))",
                text,
                re.I,
            )
            if m_buyer:
                tender.buyer_name = m_buyer.group(1).strip(" :-")
        if not tender.buyer_name and default_org:
            tender.buyer_name = default_org

        if not tender.location_raw:
            m_loc = re.search(
                r"Lieu\s+d['’]ex[ée]cution\s*:\s*(.+?)(?=(?:Domaines|Cat[ée]gorie|Allotissement|Date|$))",
                text,
                re.I,
            )
            if m_loc:
                tender.location_raw = m_loc.group(1).strip(" :-")

        m_dom = re.search(
            r"Domaines\s+d['’]activit[ée]\s*:\s*(.+?)(?=(?:Adresse|Date|Caution|Estimation|Allotissement|$))",
            text,
            re.I,
        )
        if m_dom and not tender.domain_raw:
            tender.domain_raw = m_dom.group(1).strip(" :-")

        m_cat = re.search(r"Cat[ée]gorie\s+principale\s*:\s*([A-Za-zÀ-ÿ\s]+?)(?=(?:Lieu|Domaines|$))", text, re.I)
        if m_cat and not tender.category_raw:
            tender.category_raw = m_cat.group(1).strip(" :-")

        m_lots = re.search(r"Allotissement\s*:\s*(\d+)\s*Lots?", text, re.I)
        if m_lots:
            tender.lots_count = int(m_lots.group(1))

        # Check PopUpDetailLots for multi-lot estimation & caution sums
        m_popup = re.search(r"(index\.php\?page=commun\.PopUpDetailLots[^\"'\s<>]+)", html)
        if m_popup and (tender.caution_mad is None or tender.estimation_mad is None or tender.lots_count > 1):
            popup_url = urljoin(base_url, m_popup.group(1).replace("&amp;", "&"))
            pr = client.get(popup_url)
            if pr.status_code == 200:
                p_text = " ".join(BeautifulSoup(pr.text, "lxml").get_text(" ", strip=True).split())
                est_vals = [
                    v for v in (parse_mad_amount(m) for m in re.findall(r"Estimation\s*(?:\([^)]+\))?\s*:\s*([\d\s.,]+(?:DH|MAD)?)", p_text, re.I))
                    if v is not None and v > 0
                ]
                caut_vals = [
                    v for v in (parse_mad_amount(m) for m in re.findall(r"Caution\s+provisoire\s*(?:\([^)]+\))?\s*:\s*([\d\s.,]+(?:DH|MAD)?)", p_text, re.I))
                    if v is not None and v > 0
                ]
                if tender.estimation_mad is None and est_vals:
                    tender.estimation_mad = round(sum(est_vals), 2)
                if tender.caution_mad is None and caut_vals:
                    tender.caution_mad = round(sum(caut_vals), 2)
                tender.extra_json["lots_excerpt"] = p_text[:600]
    except Exception:
        pass
    finally:
        if own_client and client is not None:
            client.close()
    return tender
