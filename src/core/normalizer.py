"""Normalization, cross-portal deduplication fingerprinting, and version diffing."""

from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from datetime import datetime
from typing import Any


def normalize_text(value: str | None) -> str:
    """Lowercase, strip French diacritics, and collapse whitespace for matching."""
    if not value:
        return ""
    decomposed = unicodedata.normalize("NFKD", value)
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^\w\u0600-\u06FF]+", " ", stripped.lower())
    return " ".join(cleaned.split())


def normalize_reference(ref: str | None) -> str:
    """Normalize tender reference codes (e.g. 'N° 81/DT/2026' -> '81/dt/2026')."""
    if not ref:
        return ""
    cleaned = re.sub(r"(?:^|[\s/])(n°|nº|no|num|ref|aoo?|aoon|bdc)(?=[\s.:/-]|$)", " ", ref.lower())
    cleaned = re.sub(r"[\s._-]+", "/", cleaned).strip("/")
    return cleaned


def build_fingerprint(
    reference: str | None,
    title: str,
    buyer_name: str | None,
    deadline_at: datetime | str | None,
) -> str:
    """Build deterministic cross-portal dedup fingerprint.

    Portals like ONEE, ADM, Redal, and Poste Maroc dual-publish on PMMP with
    slightly different spacing, buyer abbreviations, or ref prefixes; hashing
    normalized reference + title prefix + deadline date links them cleanly.
    """
    ref_norm = normalize_reference(reference)
    title_tokens = " ".join(normalize_text(title).split()[:8])

    if isinstance(deadline_at, datetime):
        deadline_day = deadline_at.date().isoformat()
    elif isinstance(deadline_at, str) and len(deadline_at) >= 10:
        deadline_day = deadline_at[:10]
    else:
        deadline_day = ""

    buyer_fallback = "" if ref_norm else " ".join(normalize_text(buyer_name).split()[:3])
    payload = f"{ref_norm}|{title_tokens}|{buyer_fallback}|{deadline_day}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:32]


def compute_snapshot_hash(record: dict[str, Any]) -> str:
    """Compute stable hash over tracked mutable tender fields for version diffing."""
    tracked = {
        "title": record.get("title"),
        "status": record.get("status"),
        "deadline_at": str(record.get("deadline_at") or ""),
        "estimation_mad": str(record.get("estimation_mad") or ""),
        "caution_mad": str(record.get("caution_mad") or ""),
        "lots_count": record.get("lots_count"),
    }
    encoded = json.dumps(tracked, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def compute_version_diff(
    previous: dict[str, Any],
    current: dict[str, Any],
) -> tuple[str, dict[str, dict[str, Any]]]:
    """Compare old vs new tender snapshots and classify rectificatif/report/annulation."""
    fields = ("title", "status", "deadline_at", "estimation_mad", "caution_mad", "lots_count")
    diff: dict[str, dict[str, Any]] = {}
    for key in fields:
        old_val = previous.get(key)
        new_val = current.get(key)
        if str(old_val or "") != str(new_val or ""):
            diff[key] = {"old": old_val, "new": new_val}

    if not diff:
        return ("unchanged", {})

    if current.get("status") == "cancelled" and previous.get("status") != "cancelled":
        return ("annulation", diff)
    if "deadline_at" in diff and len(diff) == 1:
        return ("report", diff)
    return ("rectificatif", diff)
