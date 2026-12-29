"""Shared French/Arabic date and MAD currency parsing helpers."""

from __future__ import annotations

import re
from datetime import datetime, timezone

FR_MONTHS: dict[str, int] = {
    "janv": 1, "janvier": 1, "jan": 1,
    "fevr": 2, "fevrier": 2, "fev": 2, "feb": 2,
    "mars": 3, "mar": 3,
    "avr": 4, "avril": 4, "apr": 4,
    "mai": 5, "may": 5,
    "juin": 6, "jun": 6,
    "juil": 7, "juillet": 7, "jul": 7,
    "aout": 8, "aug": 8,
    "sept": 9, "septembre": 9, "sep": 9,
    "oct": 10, "octobre": 10,
    "nov": 11, "novembre": 11,
    "dec": 12, "decembre": 12,
}


def parse_mad_amount(text: str | None) -> float | None:
    """Parse Moroccan currency strings like '4 000 000,00 DH' or '18.500.000 MAD'."""
    if not text:
        return None
    cleaned = text.replace("\xa0", " ").replace("\u202f", " ")
    m = re.search(r"(\d[\d\s.,]*)", cleaned)
    if not m:
        return None
    raw = m.group(1).strip()
    # Handle French decimal comma vs thousands separators (spaces or dots)
    if "," in raw and "." in raw:
        raw = raw.replace(".", "").replace(",", ".")
    elif "," in raw:
        parts = raw.split(",")
        if len(parts[-1]) <= 2:
            raw = raw.replace(" ", "").replace(",", ".")
        else:
            raw = raw.replace(",", "")
    elif "." in raw:
        parts = raw.split(".")
        if len(parts) > 2 or len(parts[-1]) == 3:
            raw = raw.replace(".", "")
    raw = raw.replace(" ", "")
    try:
        val = float(raw)
        return val if val > 0 else None
    except ValueError:
        return None


def parse_fr_datetime(text: str | None) -> datetime | None:
    """Parse numeric or French month date/time strings into UTC-aware datetime."""
    if not text:
        return None
    s = (
        text.lower()
        .replace("\xa0", " ")
        .replace("é", "e")
        .replace("û", "u")
        .replace("à", " ")
        .strip()
    )
    # 1. Numeric DD/MM/YYYY [HH[:h]MM]
    m_num = re.search(r"(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[^\d]+(\d{1,2})\s*[:h]\s*(\d{2}))?", s)
    if m_num:
        day, month, year = int(m_num.group(1)), int(m_num.group(2)), int(m_num.group(3))
        hour = int(m_num.group(4) or 0)
        minute = int(m_num.group(5) or 0)
        try:
            return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)
        except ValueError:
            return None

    # 2. Named month: '11 janv. 2027 10:00' or '29 dec 2026 10h00'
    m_txt = re.search(r"(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})(?:[^\d]+(\d{1,2})\s*[:h]\s*(\d{2}))?", s)
    if m_txt:
        day = int(m_txt.group(1))
        month_key = m_txt.group(2)
        year = int(m_txt.group(3))
        month = FR_MONTHS.get(month_key) or FR_MONTHS.get(month_key[:4]) or FR_MONTHS.get(month_key[:3])
        if not month:
            return None
        hour = int(m_txt.group(4) or 0)
        minute = int(m_txt.group(5) or 0)
        try:
            return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)
        except ValueError:
            return None

    # 3. ISO YYYY-MM-DD
    m_iso = re.search(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m_iso:
        try:
            return datetime(int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3)), tzinfo=timezone.utc)
        except ValueError:
            return None
    return None
