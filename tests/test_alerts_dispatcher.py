"""Unit tests for Marchia customizable alert matcher and Telegram formatter."""

from datetime import datetime, timedelta, timezone

from src.workers.alerts_dispatcher import (
    build_children_map,
    build_telegram_reply_markup,
    expand_sector_ids,
    format_telegram_alert,
    tender_matches_rule,
)


def _sample_tender(**overrides):
    now = datetime(2027, 1, 10, 12, 0, tzinfo=timezone.utc)
    base = {
        "id": "11111111-1111-1111-1111-111111111111",
        "tender_kind": "ao",
        "reference": "AO-42/2027",
        "title": "Travaux de réhabilitation voirie et éclairage public à Tanger",
        "buyer_name": "Commune de Tanger",
        "region_id": 1,
        "region_name": "Tanger-Tétouan-Al Hoceïma",
        "location_raw": "Tanger",
        "deadline_at": now + timedelta(days=10),
        "estimation_mad": 1_200_000.0,
        "caution_mad": 20_000.0,
        "status": "open",
        "source_code": "pmmp_ao",
        "source_name": "PMMP",
        "source_url": "https://www.marchespublics.gov.ma/example",
        "sector_ids": [12],
        "event_type": "new",
        "change_type": "initial",
        "version_no": 1,
    }
    base.update(overrides)
    return base, now


def test_sector_hierarchy_expansion_and_profile_fallback():
    children = build_children_map([(1, None), (10, 1), (12, 10), (2, None)])
    expanded = expand_sector_ids([], [1], True, children)
    assert expanded == {1, 10, 12}
    # Explicit rule sectors override profile fallback
    assert expand_sector_ids([2], [1], True, children) == {2}


def test_rule_matching_metrics_and_exclusions():
    children = build_children_map([(1, None), (12, 1)])
    profile = {"sector_ids": [1], "region_ids": [1]}
    rule = {
        "id": 7,
        "name": "BTP Tanger <= 2M",
        "query_text": "voirie, route",
        "tender_kinds": ["ao"],
        "sector_ids": [],
        "use_profile_sectors": True,
        "region_ids": [1],
        "source_codes": ["pmmp_ao"],
        "min_budget_mad": 500_000,
        "max_budget_mad": 2_000_000,
        "max_caution_mad": 25_000,
        "min_days_left": 3,
        "notify_on_new": True,
        "notify_on_rectificatif": True,
        "exclude_keywords": ["gardiennage"],
    }

    tender, now = _sample_tender()
    ok, ev = tender_matches_rule(tender, rule, profile, children, now=now)
    assert ok is True
    assert ev == "new"

    # Caution too high -> rejected
    high_caution, _ = _sample_tender(caution_mad=40_000.0)
    assert tender_matches_rule(high_caution, rule, profile, children, now=now) == (False, "")

    # Deadline too close (< min_days_left=3) -> rejected
    urgent, _ = _sample_tender(deadline_at=now + timedelta(days=1))
    assert tender_matches_rule(urgent, rule, profile, children, now=now) == (False, "")

    # Excluded keyword -> rejected
    excluded, _ = _sample_tender(title="Travaux voirie et gardiennage de chantier")
    assert tender_matches_rule(excluded, rule, profile, children, now=now) == (False, "")

    # BDC excluded when rule is AO-only -> rejected
    bdc, _ = _sample_tender(tender_kind="bdc")
    assert tender_matches_rule(bdc, rule, profile, children, now=now) == (False, "")


def test_rectificatif_matching_and_telegram_formatting():
    children = build_children_map([(1, None)])
    rule = {
        "name": "Suivi BTP",
        "tender_kinds": ["ao", "bdc"],
        "sector_ids": [1],
        "use_profile_sectors": False,
        "notify_on_new": False,
        "notify_on_rectificatif": True,
        "min_days_left": 1,
    }
    tender, now = _sample_tender(
        sector_ids=[1],
        event_type="rectificatif",
        change_type="report",
        version_no=2,
        title="Travaux <A&B> réhabilitation",
    )
    ok, ev = tender_matches_rule(tender, rule, {}, children, now=now)
    assert ok is True
    assert ev == "rectif:2"

    msg = format_telegram_alert(tender, rule["name"], ev, now=now)
    assert "REPORT D'ÉCHÉANCE" in msg
    assert "Travaux &lt;A&amp;B&gt; réhabilitation" in msg
    assert "20 000 DH" in msg

    markup = build_telegram_reply_markup(tender["id"], tender["source_url"], "https://marchia-web.aiberg-startup.workers.dev")
    assert markup["inline_keyboard"][0][0]["callback_data"] == f"save:{tender['id']}"
    assert markup["inline_keyboard"][0][1]["url"].endswith(f"/app?tender={tender['id']}")
    assert markup["inline_keyboard"][1][0]["url"] == tender["source_url"]


def test_annulation_matches_past_deadline_and_bdc_format():
    children = build_children_map([(1, None)])
    rule = {
        "name": "Suivi Annulations",
        "tender_kinds": ["ao", "bdc"],
        "sector_ids": [1],
        "use_profile_sectors": False,
        "notify_on_new": False,
        "notify_on_rectificatif": True,
        "min_days_left": 5,
    }
    now_past = datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc)
    tender, now = _sample_tender(
        tender_kind="bdc",
        sector_ids=[1],
        status="cancelled",
        deadline_at=now_past,
        estimation_mad=None,
        caution_mad=None,
        event_type="rectificatif",
        change_type="annulation",
        version_no=3,
    )
    assert now_past < now
    ok, ev = tender_matches_rule(tender, rule, {}, children, now=now)
    assert ok is True
    assert ev == "rectif:3"

    msg = format_telegram_alert(tender, rule["name"], ev, now=now)
    assert "ANNULATION DÉTECTÉE" in msg
    assert "Sur devis (BDC)" in msg
