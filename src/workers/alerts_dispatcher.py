"""Customizable Marchia alert matcher and Telegram notification dispatcher."""

from __future__ import annotations

import html
import logging
import re
import time
import unicodedata
from collections import deque
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo

import httpx
import psycopg

logger = logging.getLogger("marchia.alerts")


def _strip_accents_lower(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch)).lower()


def build_children_map(rows: list[tuple[int, int | None]]) -> dict[int, list[int]]:
    """Build parent_id -> [child_id, ...] adjacency map from sectors table rows."""
    children: dict[int, list[int]] = {}
    for sector_id, parent_id in rows:
        if parent_id is not None:
            children.setdefault(int(parent_id), []).append(int(sector_id))
    return children


def expand_sector_ids(
    rule_sector_ids: list[int] | None,
    profile_sector_ids: list[int] | None,
    use_profile_sectors: bool,
    children_by_parent: dict[int, list[int]],
) -> set[int]:
    """Resolve effective sector IDs including all descendant sub-sectors."""
    roots = list(rule_sector_ids or [])
    if not roots and use_profile_sectors:
        roots = list(profile_sector_ids or [])
    if not roots:
        return set()

    expanded: set[int] = set()
    queue: deque[int] = deque(int(s) for s in roots)
    while queue:
        sid = queue.popleft()
        if sid in expanded:
            continue
        expanded.add(sid)
        for child_id in children_by_parent.get(sid, []):
            if child_id not in expanded:
                queue.append(child_id)
    return expanded


def _matches_query_text(query_text: str | None, haystack_norm: str) -> bool:
    if not query_text or not query_text.strip():
        return True
    # Comma-separated clauses act as OR; space-separated tokens inside a clause act as AND.
    clauses = [c.strip() for c in query_text.split(",") if c.strip()]
    if not clauses:
        return True
    for clause in clauses:
        tokens = [t for t in re.split(r"\s+", _strip_accents_lower(clause)) if t]
        if tokens and all(tok in haystack_norm for tok in tokens):
            return True
    return False


def _matches_excluded_keywords(exclude_keywords: list[str] | None, haystack_norm: str) -> bool:
    if not exclude_keywords:
        return False
    for kw in exclude_keywords:
        norm_kw = _strip_accents_lower(str(kw).strip())
        if norm_kw and norm_kw in haystack_norm:
            return True
    return False


def tender_matches_rule(
    tender: dict[str, Any],
    rule: dict[str, Any],
    profile: dict[str, Any],
    children_by_parent: dict[int, list[int]],
    *,
    now: datetime | None = None,
) -> tuple[bool, str]:
    """Evaluate whether a candidate tender/rectificatif matches a user's alert rule."""
    current = now or datetime.now(timezone.utc)
    event_type = str(tender.get("event_type") or "new")
    change_type = str(tender.get("change_type") or "")

    if event_type == "rectificatif":
        if not rule.get("notify_on_rectificatif", True):
            return False, ""
        version_no = tender.get("version_no") or 1
        event_key = f"rectif:{version_no}"
    else:
        if not rule.get("notify_on_new", True):
            return False, ""
        event_key = "new"

    status = str(tender.get("status") or "open")
    if event_type == "new" and status not in ("open", "modified"):
        return False, ""
    if event_type == "rectificatif" and status not in ("open", "modified", "cancelled"):
        return False, ""

    # Deadline check
    deadline_at = tender.get("deadline_at")
    min_days_left = rule.get("min_days_left")
    if min_days_left is None:
        min_days_left = 1
    if deadline_at is not None and change_type != "annulation":
        if isinstance(deadline_at, str):
            deadline_at = datetime.fromisoformat(deadline_at.replace("Z", "+00:00"))
        if deadline_at.tzinfo is None:
            deadline_at = deadline_at.replace(tzinfo=timezone.utc)
        cutoff = current + timedelta(days=max(0, int(min_days_left)))
        if deadline_at < cutoff:
            return False, ""

    # Kind filter (ao | bdc | donor | concession)
    allowed_kinds = [str(k) for k in (rule.get("tender_kinds") or []) if k]
    if allowed_kinds and str(tender.get("tender_kind") or "") not in allowed_kinds:
        return False, ""

    # Source portal filter
    allowed_sources = [str(s) for s in (rule.get("source_codes") or []) if s]
    if allowed_sources and str(tender.get("source_code") or "") not in allowed_sources:
        return False, ""

    # Region filter (empty = all Morocco)
    allowed_regions = [int(r) for r in (rule.get("region_ids") or []) if r is not None]
    if allowed_regions:
        t_region = tender.get("region_id")
        if t_region is None or int(t_region) not in allowed_regions:
            return False, ""

    # Hierarchical sector filter (inherits profile sectors when rule has none and use_profile_sectors=True)
    effective_sectors = expand_sector_ids(
        rule.get("sector_ids"),
        profile.get("sector_ids"),
        bool(rule.get("use_profile_sectors", True)),
        children_by_parent,
    )
    if effective_sectors:
        tender_sectors = {int(s) for s in (tender.get("sector_ids") or []) if s is not None}
        if not (tender_sectors & effective_sectors):
            return False, ""

    # Estimation / budget bounds (MAD)
    est = tender.get("estimation_mad")
    est_val = float(est) if est is not None else None
    min_budget = rule.get("min_budget_mad")
    if min_budget is not None:
        if est_val is None or est_val < float(min_budget):
            return False, ""
    max_budget = rule.get("max_budget_mad")
    if max_budget is not None and est_val is not None:
        if est_val > float(max_budget):
            return False, ""

    # Caution provisoire cap (MAD)
    max_caution = rule.get("max_caution_mad")
    caution = tender.get("caution_mad")
    if max_caution is not None and caution is not None:
        if float(caution) > float(max_caution):
            return False, ""

    # Keyword include / exclude
    haystack = " ".join(
        str(part)
        for part in (
            tender.get("title") or "",
            tender.get("buyer_name") or "",
            tender.get("reference") or "",
            tender.get("location_raw") or "",
        )
        if part
    )
    haystack_norm = _strip_accents_lower(haystack)
    if not _matches_query_text(rule.get("query_text"), haystack_norm):
        return False, ""
    if _matches_excluded_keywords(rule.get("exclude_keywords"), haystack_norm):
        return False, ""

    return True, event_key


def _format_mad(amount: Any) -> str:
    if amount is None:
        return "Non communiquée"
    val = float(amount)
    return f"{int(round(val)):,}".replace(",", " ") + " DH"


def format_telegram_alert(
    tender: dict[str, Any],
    rule_name: str,
    event_key: str,
    *,
    now: datetime | None = None,
) -> str:
    """Format a crisp, structured French Telegram HTML alert card for a matched tender."""
    current = now or datetime.now(timezone.utc)
    is_rectif = event_key.startswith("rectif:")
    change_type = str(tender.get("change_type") or "")

    if is_rectif:
        if change_type == "annulation":
            badge = "🚫 <b>ANNULATION DÉTECTÉE</b>"
        elif change_type == "report":
            badge = "⏳ <b>REPORT D'ÉCHÉANCE</b>"
        else:
            badge = "🔄 <b>RECTIFICATIF DÉTECTÉ</b>"
    else:
        badge = "🔔 <b>NOUVEAU MARCHÉ</b>"

    kind = str(tender.get("tender_kind") or "ao")
    kind_label = {"bdc": "BDC", "donor": "Bailleur", "concession": "Concession"}.get(kind, "AO")

    title_raw = str(tender.get("title") or "Avis sans titre").strip()
    title_raw = re.sub(r"\s*D[ée]tail\s*(?:\.\.\.|…)?$", "", title_raw, flags=re.IGNORECASE).strip()
    if len(title_raw) > 200:
        title_raw = title_raw[:197].rstrip() + "..."

    deadline_str = "Non précisée"
    deadline_at = tender.get("deadline_at")
    if deadline_at is not None:
        if isinstance(deadline_at, str):
            deadline_at = datetime.fromisoformat(deadline_at.replace("Z", "+00:00"))
        if deadline_at.tzinfo is None:
            deadline_at = deadline_at.replace(tzinfo=timezone.utc)
        local_dt = deadline_at.astimezone(ZoneInfo("Africa/Casablanca"))
        days_left = max(0, int((deadline_at - current).total_seconds() // 86400))
        deadline_str = f"<b>{local_dt.strftime('%d/%m/%Y · %H:%M')}</b> <i>(J-{days_left})</i>"

    src_label = html.escape(str(tender.get("source_name") or tender.get("source_code") or "PMMP"))
    ref_part = f" · Réf. <code>{html.escape(str(tender['reference']))}</code>" if tender.get("reference") else ""

    zone_parts = [
        str(p).strip()
        for p in (tender.get("region_name"), tender.get("location_raw"))
        if p and str(p).strip()
    ]
    zone = " · ".join(dict.fromkeys(zone_parts)) if zone_parts else "Maroc"

    est = tender.get("estimation_mad")
    caution = tender.get("caution_mad")
    if est is not None or caution is not None:
        fin_line = f"• <b>Estimation :</b> <b>{_format_mad(est)}</b>"
        if caution is not None:
            fin_line += f" · Caution : <b>{_format_mad(caution)}</b>"
    elif kind == "bdc":
        fin_line = "• <b>Budget :</b> Sur devis (BDC)"
    else:
        fin_line = "• <b>Estimation :</b> Non communiquée"

    lines = [
        f"{badge} · <code>{kind_label}</code> · <code>{src_label}</code>{ref_part}",
        f"🎯 <i>{html.escape(rule_name)}</i>",
        "",
        f"<b>{html.escape(title_raw)}</b>",
        "━━━━━━━━━━━━━━━━━━",
        f"• <b>Acheteur :</b> {html.escape(str(tender.get('buyer_name') or 'Organisme public'))}",
        f"• <b>Zone :</b> {html.escape(zone)}",
        fin_line,
        f"• <b>Clôture :</b> {deadline_str}",
    ]

    nature = tender.get("nature_prestation")
    if nature:
        lines.append(f"• <b>Nature :</b> {html.escape(str(nature)[:110])}")

    qualification = str(tender.get("qualification") or "").strip()
    if qualification:
        lines.append(f"🏷 <b>Qualification :</b> {html.escape(qualification[:100])}")
    visite_lieux = str(tender.get("visite_lieux") or "").strip()
    if visite_lieux:
        lines.append(f"📍 <b>Visite :</b> {html.escape(visite_lieux[:100])}")
    delai_execution = str(tender.get("delai_execution") or "").strip()
    if delai_execution:
        lines.append(f"⏱ <b>Délai :</b> {html.escape(delai_execution[:80])}")

    return "\n".join(lines)


def build_telegram_reply_markup(
    tender_id: str,
    source_url: str | None,
    web_app_url: str | None = None,
) -> dict[str, Any]:
    """Build Telegram inline buttons syncing directly with Marchia saved_items."""
    row1: list[dict[str, str]] = [
        {"text": "🔖 Suivre ce marché", "callback_data": f"save:{tender_id}"}
    ]
    if web_app_url and web_app_url.startswith("https://"):
        base = web_app_url.rstrip("/")
        row1.append({"text": "📊 Fiche Marchia", "url": f"{base}/app?tender={tender_id}"})

    rows: list[list[dict[str, str]]] = [row1]
    if source_url and source_url.startswith("https://"):
        rows.append([{"text": "🌐 Portail officiel ↗", "url": source_url}])

    return {"inline_keyboard": rows}


@dataclass
class DispatchStats:
    rules_evaluated: int = 0
    matched_events: int = 0
    telegram_sent: int = 0
    telegram_failed: int = 0
    telegram_capped: int = 0
    skipped_already_sent: int = 0


def _load_active_telegram_rules(conn: psycopg.Connection) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                r.id,
                r.user_id,
                r.name,
                r.query_text,
                r.tender_kinds,
                r.sector_ids,
                r.region_ids,
                r.source_codes,
                r.min_budget_mad,
                r.max_budget_mad,
                r.max_caution_mad,
                r.min_days_left,
                r.notify_on_new,
                r.notify_on_rectificatif,
                r.exclude_keywords,
                r.use_profile_sectors,
                r.channels,
                u.telegram_chat_id,
                u.sector_ids AS profile_sector_ids,
                u.region_ids AS profile_region_ids
            FROM alert_rules r
            JOIN user_profiles u ON u.user_id = r.user_id
            WHERE r.is_active = TRUE
              AND 'telegram' = ANY(r.channels)
              AND u.telegram_chat_id IS NOT NULL
            ORDER BY r.user_id, r.created_at ASC
            """
        )
        cols = [d.name for d in cur.description]
        return [dict(zip(cols, row)) for row in cur.fetchall()]


def _load_candidate_events(conn: psycopg.Connection, hours: int) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            WITH recent_new AS (
                SELECT
                    t.id,
                    t.tender_kind,
                    t.reference,
                    t.title,
                    t.buyer_name,
                    t.region_id,
                    t.location_raw,
                    t.deadline_at,
                    t.estimation_mad,
                    t.caution_mad,
                    t.status,
                    t.source_url,
                    t.extra_json->>'nature_prestation' AS nature_prestation,
                    t.extra_json->>'qualification' AS qualification,
                    t.extra_json->>'visite_lieux' AS visite_lieux,
                    t.extra_json->>'delai_execution' AS delai_execution,
                    src.code AS source_code,
                    src.name AS source_name,
                    reg.name_fr AS region_name,
                    'new'::text AS event_type,
                    'initial'::text AS change_type,
                    1 AS version_no,
                    GREATEST(t.created_at, COALESCE(t.published_at, t.created_at)) AS event_ts
                FROM tenders t
                JOIN sources src ON src.id = t.source_id
                LEFT JOIN regions reg ON reg.id = t.region_id
                WHERE t.status IN ('open', 'modified')
                  AND (t.deadline_at IS NULL OR t.deadline_at >= NOW())
                  AND GREATEST(t.created_at, COALESCE(t.published_at, t.created_at)) >= NOW() - make_interval(hours => %s)
            ),
            recent_rectifs AS (
                SELECT
                    t.id,
                    t.tender_kind,
                    t.reference,
                    t.title,
                    t.buyer_name,
                    t.region_id,
                    t.location_raw,
                    t.deadline_at,
                    t.estimation_mad,
                    t.caution_mad,
                    t.status,
                    t.source_url,
                    t.extra_json->>'nature_prestation' AS nature_prestation,
                    t.extra_json->>'qualification' AS qualification,
                    t.extra_json->>'visite_lieux' AS visite_lieux,
                    t.extra_json->>'delai_execution' AS delai_execution,
                    src.code AS source_code,
                    src.name AS source_name,
                    reg.name_fr AS region_name,
                    'rectificatif'::text AS event_type,
                    tv.change_type,
                    tv.version_no,
                    tv.detected_at AS event_ts
                FROM tender_versions tv
                JOIN tenders t ON t.id = tv.tender_id
                JOIN sources src ON src.id = t.source_id
                LEFT JOIN regions reg ON reg.id = t.region_id
                WHERE tv.change_type IN ('rectificatif', 'report', 'annulation')
                  AND tv.detected_at >= NOW() - make_interval(hours => %s)
                  AND (t.deadline_at IS NULL OR t.deadline_at >= NOW() OR tv.change_type = 'annulation')
            ),
            combined AS (
                SELECT * FROM recent_new
                UNION ALL
                SELECT * FROM recent_rectifs
            )
            SELECT
                c.*,
                COALESCE(
                    (SELECT ARRAY_AGG(ts.sector_id) FROM tender_sectors ts WHERE ts.tender_id = c.id),
                    '{}'::integer[]
                ) AS sector_ids
            FROM combined c
            ORDER BY c.event_ts DESC, c.deadline_at ASC NULLS LAST
            """,
            (hours, hours),
        )
        cols = [d.name for d in cur.description]
        return [dict(zip(cols, row)) for row in cur.fetchall()]


def _load_existing_delivery_keys(conn: psycopg.Connection, rule_ids: list[int]) -> set[tuple[int, str, str]]:
    if not rule_ids:
        return set()
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT alert_rule_id, tender_id::text, event_key
            FROM notification_logs
            WHERE alert_rule_id = ANY(%s)
              AND channel = 'telegram'
              AND status IN ('sent', 'capped', 'blocked')
            """,
            (rule_ids,),
        )
        return {(int(rid), str(tid), str(ev)) for rid, tid, ev in cur.fetchall()}


def _record_delivery(
    conn: psycopg.Connection,
    *,
    rule_id: int,
    tender_id: str,
    event_key: str,
    status: str,
    error_message: str | None = None,
) -> None:
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO notification_logs (alert_rule_id, tender_id, event_key, channel, status, error_message)
            VALUES (%s, %s::uuid, %s, 'telegram', %s, %s)
            ON CONFLICT (alert_rule_id, tender_id, event_key, channel) DO UPDATE SET
                status = EXCLUDED.status,
                error_message = EXCLUDED.error_message,
                sent_at = NOW()
            """,
            (rule_id, tender_id, event_key, status, error_message),
        )
        if status == "sent":
            cur.execute("UPDATE alert_rules SET last_triggered_at = NOW() WHERE id = %s", (rule_id,))


def _send_telegram_message(
    client: httpx.Client,
    bot_token: str,
    chat_id: str,
    text: str,
    reply_markup: dict[str, Any] | None = None,
) -> tuple[bool, int, str | None]:
    payload: dict[str, Any] = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }
    if reply_markup:
        payload["reply_markup"] = reply_markup

    try:
        for attempt in range(2):
            resp = client.post(f"https://api.telegram.org/bot{bot_token}/sendMessage", json=payload)
            if resp.status_code == 200:
                time.sleep(0.05)
                return True, 200, None
            if resp.status_code == 429 and attempt == 0:
                retry_after = 1.5
                try:
                    retry_after = float(resp.json().get("parameters", {}).get("retry_after", 1.5))
                except Exception:
                    pass
                time.sleep(min(max(retry_after, 0.5), 5.0))
                continue
            return False, resp.status_code, resp.text[:300]
        return False, 429, "Rate limited"
    except Exception as exc:
        return False, 0, str(exc)[:300]


def dispatch_telegram_alerts(
    conn: psycopg.Connection,
    *,
    bot_token: str,
    web_app_url: str | None = None,
    hours: int = 48,
    limit_per_user: int = 10,
    dry_run: bool = False,
) -> DispatchStats:
    """Match recent tenders/rectificatifs against active Telegram rules and send alerts."""
    stats = DispatchStats()
    rules = _load_active_telegram_rules(conn)
    if not rules:
        return stats

    with conn.cursor() as cur:
        cur.execute("SELECT id, parent_id FROM sectors")
        children_by_parent = build_children_map(cur.fetchall())

    events = _load_candidate_events(conn, hours=hours)
    if not events:
        stats.rules_evaluated = len(rules)
        return stats

    existing_keys = _load_existing_delivery_keys(conn, [int(r["id"]) for r in rules])
    now = datetime.now(timezone.utc)

    # Group matches by user so a single tender isn't sent twice across overlapping rules in one run.
    pending_by_user: dict[str, list[tuple[dict[str, Any], dict[str, Any], str]]] = {}
    for rule in rules:
        stats.rules_evaluated += 1
        profile = {
            "sector_ids": rule.get("profile_sector_ids") or [],
            "region_ids": rule.get("profile_region_ids") or [],
        }
        rule_id = int(rule["id"])
        user_id = str(rule["user_id"])
        for tender in events:
            matched, event_key = tender_matches_rule(tender, rule, profile, children_by_parent, now=now)
            if not matched:
                continue
            tid = str(tender["id"])
            if (rule_id, tid, event_key) in existing_keys:
                stats.skipped_already_sent += 1
                continue
            stats.matched_events += 1
            pending_by_user.setdefault(user_id, []).append((rule, tender, event_key))

    with httpx.Client(timeout=15.0) as client:
        for user_id, matches in pending_by_user.items():
            sent_for_user = 0
            capped_count = 0
            chat_id = str(matches[0][0]["telegram_chat_id"])
            seen_in_batch: set[tuple[str, str]] = set()

            for rule, tender, event_key in matches:
                rule_id = int(rule["id"])
                tid = str(tender["id"])
                dedup_key = (tid, event_key)
                if dedup_key in seen_in_batch:
                    if not dry_run:
                        _record_delivery(conn, rule_id=rule_id, tender_id=tid, event_key=event_key, status="sent")
                    continue

                if sent_for_user >= limit_per_user:
                    capped_count += 1
                    stats.telegram_capped += 1
                    if not dry_run:
                        _record_delivery(
                            conn,
                            rule_id=rule_id,
                            tender_id=tid,
                            event_key=event_key,
                            status="capped",
                            error_message="Per-run limit reached",
                        )
                    continue

                text = format_telegram_alert(tender, str(rule["name"]), event_key, now=now)
                markup = build_telegram_reply_markup(tid, tender.get("source_url"), web_app_url)
                seen_in_batch.add(dedup_key)

                if dry_run:
                    logger.info("[DRY-RUN] Would send to chat %s (%s): %s", chat_id, rule["name"], tender["title"][:80])
                    sent_for_user += 1
                    stats.telegram_sent += 1
                    continue

                ok, status_code, err = _send_telegram_message(client, bot_token, chat_id, text, markup)
                if ok:
                    sent_for_user += 1
                    stats.telegram_sent += 1
                    _record_delivery(conn, rule_id=rule_id, tender_id=tid, event_key=event_key, status="sent")
                else:
                    stats.telegram_failed += 1
                    log_status = "blocked" if status_code in (400, 403) else "failed"
                    _record_delivery(
                        conn,
                        rule_id=rule_id,
                        tender_id=tid,
                        event_key=event_key,
                        status=log_status,
                        error_message=err,
                    )

            if capped_count > 0 and not dry_run and sent_for_user > 0:
                overflow_msg = (
                    f"💡 <b>+{capped_count} autre(s) marché(s)</b> correspondent à vos alertes.\n"
                    "Tapez /normal pour voir votre sélection ou ouvrez l'app Marchia."
                )
                _send_telegram_message(client, bot_token, chat_id, overflow_msg, None)

        if not dry_run:
            conn.commit()

    return stats
