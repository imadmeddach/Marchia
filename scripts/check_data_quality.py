"""Automated data-quality audit & region backfill utility for Marchia."""

from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import psycopg
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.core.geo import resolve_location  # noqa: E402


def backfill_missing_regions(conn: psycopg.Connection) -> int:
    """Resolve region_id / province_id for existing tenders where region_id IS NULL."""
    with conn.cursor() as cur:
        cur.execute("SELECT id, code FROM regions")
        reg_map = {code: rid for rid, code in cur.fetchall()}
        cur.execute("SELECT id, code FROM provinces")
        prov_map = {code: pid for pid, code in cur.fetchall()}

        cur.execute(
            """
            SELECT id, location_raw, buyer_name, title
            FROM tenders
            WHERE region_id IS NULL
            """
        )
        rows = cur.fetchall()
        updated = 0
        for tid, loc, buyer, title in rows:
            reg_code, prov_code = resolve_location(f"{loc or ''} {buyer or ''} {title or ''}")
            rid = reg_map.get(reg_code) if reg_code else None
            pid = prov_map.get(prov_code) if prov_code else None
            if rid:
                cur.execute(
                    """
                    UPDATE tenders
                    SET region_id = %s,
                        province_id = COALESCE(%s, province_id),
                        updated_at = NOW()
                    WHERE id = %s
                    """,
                    (rid, pid, tid),
                )
                updated += 1
        return updated


def print_quality_report(conn: psycopg.Connection) -> int:
    """Print per-source freshness & field completeness; return non-zero on critical regressions."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                s.code,
                s.tier,
                s.last_synced_at,
                COUNT(DISTINCT ts.canonical_tender_id) AS total_linked,
                COUNT(DISTINCT CASE WHEN t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()) THEN t.id END) AS open_active,
                COUNT(DISTINCT CASE WHEN t.status IN ('open', 'modified') AND t.deadline_at >= NOW() THEN t.id END) AS with_future_dl,
                COUNT(DISTINCT CASE WHEN t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()) AND t.estimation_mad IS NOT NULL THEN t.id END) AS with_est,
                COUNT(DISTINCT CASE WHEN t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()) AND t.caution_mad IS NOT NULL THEN t.id END) AS with_caut,
                COUNT(DISTINCT CASE WHEN t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()) AND t.region_id IS NOT NULL THEN t.id END) AS with_reg
            FROM sources s
            LEFT JOIN tender_sources ts ON ts.source_id = s.id
            LEFT JOIN tenders t ON t.id = ts.canonical_tender_id
            WHERE s.is_active = TRUE
            GROUP BY s.id
            ORDER BY s.tier, total_linked DESC, s.code
            """
        )
        rows = cur.fetchall()

    print(f"=== MARCHIA DATA QUALITY ({datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}) ===")
    total_open = 0
    for code, tier, synced_at, total, open_active, with_dl, with_est, with_caut, with_reg in rows:
        total_open += open_active
        ts_str = synced_at.strftime("%Y-%m-%d %H:%M") if synced_at else "NEVER"
        print(
            f"[{tier}] {code:12s} | synced={ts_str:16s} | total={total:4d} | open={open_active:4d} "
            f"| dl={with_dl:4d} | est={with_est:4d} | caut={with_caut:4d} | reg={with_reg:4d}"
        )

    if total_open == 0:
        print("ERROR: Zero open tenders found in Neon database.")
        return 1
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Marchia data quality & optionally backfill regions")
    parser.add_argument("--backfill-geo", action="store_true", help="Backfill missing region_id / province_id")
    args = parser.parse_args()

    load_dotenv(".env")
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        raise RuntimeError("DATABASE_URL is not set")

    with psycopg.connect(dsn) as conn:
        if args.backfill_geo:
            n = backfill_missing_regions(conn)
            print(f"Backfilled region_id on {n} tenders.")
        rc = print_quality_report(conn)
        conn.commit()
        return rc


if __name__ == "__main__":
    raise SystemExit(main())
