"""Idempotent sync runner with batched Neon lookups, cross-portal dedup, and version diffing."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from typing import Any, Iterable

import psycopg
from dotenv import load_dotenv

from src.connectors.base import NormalizedTender
from src.connectors.registry import CONNECTORS, get_connector
from src.core.geo import resolve_location
from src.core.normalizer import (
    build_fingerprint,
    compute_snapshot_hash,
    compute_version_diff,
    normalize_text,
)
from src.core.sectors import classify_sectors


@dataclass
class SyncStats:
    source_code: str
    fetched: int = 0
    inserted: int = 0
    updated: int = 0
    dedup_linked: int = 0
    versions_added: int = 0
    unchanged: int = 0


def ingest_tenders(
    items: Iterable[NormalizedTender],
    source_code: str,
    dsn: str | None = None,
) -> SyncStats:
    """Idempotently upsert normalized tenders into Neon PostgreSQL."""
    load_dotenv()
    conn_str = dsn or os.environ.get("DATABASE_URL")
    if not conn_str:
        raise RuntimeError("DATABASE_URL is not set")

    items_list = list(items)
    stats = SyncStats(source_code=source_code, fetched=len(items_list))
    if not items_list:
        return stats

    # Pre-compute normalized metadata in Python before touching DB
    prepared: list[dict[str, Any]] = []
    fingerprints: list[str] = []
    for item in items_list:
        title_norm = normalize_text(item.title)
        buyer_norm = normalize_text(item.buyer_name)
        reg_code, prov_code = resolve_location(f"{item.location_raw or ''} {item.buyer_name or ''} {item.title}")
        fp = build_fingerprint(item.reference, item.title, item.buyer_name, item.deadline_at)
        snapshot_dict = {
            "title": item.title,
            "status": item.status,
            "deadline_at": item.deadline_at.isoformat() if item.deadline_at else None,
            "estimation_mad": item.estimation_mad,
            "caution_mad": item.caution_mad,
            "lots_count": item.lots_count,
        }
        snap_hash = compute_snapshot_hash(snapshot_dict)
        fingerprints.append(fp)
        prepared.append(
            {
                "item": item,
                "title_norm": title_norm,
                "buyer_norm": buyer_norm,
                "reg_code": reg_code,
                "prov_code": prov_code,
                "fingerprint": fp,
                "snapshot_dict": snapshot_dict,
                "snap_hash": snap_hash,
            }
        )

    with psycopg.connect(conn_str) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id, code FROM sources")
            source_map = {code: sid for sid, code in cur.fetchall()}
            if source_code not in source_map:
                raise RuntimeError(f"Source '{source_code}' missing from sources table; run src.db.seed first")
            source_id = source_map[source_code]

            cur.execute("SELECT id, code FROM regions")
            region_map = {code: rid for rid, code in cur.fetchall()}
            cur.execute("SELECT id, code FROM provinces")
            province_map = {code: pid for pid, code in cur.fetchall()}
            cur.execute("SELECT id, code FROM sectors")
            sector_map = {code: sid for sid, code in cur.fetchall()}

            # Batch-load existing links for this source
            cur.execute(
                """
                SELECT ts.external_id, ts.canonical_tender_id, ts.is_primary,
                       t.reference, t.title, t.status, t.deadline_at, t.estimation_mad, t.caution_mad, t.lots_count,
                       COALESCE(lv.version_no, 0), lv.snapshot_hash,
                       t.buyer_name, t.location_raw, t.region_id,
                       COALESCE(t.extra_json, '{}'::jsonb),
                       COALESCE(ts.extra_json, '{}'::jsonb)
                FROM tender_sources ts
                JOIN tenders t ON t.id = ts.canonical_tender_id
                LEFT JOIN LATERAL (
                    SELECT version_no, snapshot_hash
                    FROM tender_versions
                    WHERE tender_id = t.id
                    ORDER BY version_no DESC
                    LIMIT 1
                ) lv ON TRUE
                WHERE ts.source_id = %s
                """,
                (source_id,),
            )
            existing_by_ext: dict[str, tuple[Any, ...]] = {row[0]: row[1:] for row in cur.fetchall()}

            # Batch-load fingerprint matches
            cur.execute(
                "SELECT fingerprint, id FROM tenders WHERE fingerprint = ANY(%s)",
                (list(set(fingerprints)),),
            )
            fp_to_id: dict[str, Any] = dict(cur.fetchall())

            doc_rows: list[tuple[Any, ...]] = []
            offer_rows: list[tuple[Any, ...]] = []
            sector_rows: list[tuple[Any, ...]] = []
            seen_batch_ext: set[str] = set()

            for entry in prepared:
                item: NormalizedTender = entry["item"]
                if item.external_id in seen_batch_ext:
                    continue
                seen_batch_ext.add(item.external_id)

                region_id = region_map.get(entry["reg_code"]) if entry["reg_code"] else None
                province_id = province_map.get(entry["prov_code"]) if entry["prov_code"] else None
                snap_hash = entry["snap_hash"]
                snapshot_dict = entry["snapshot_dict"]
                fp = entry["fingerprint"]

                existing = existing_by_ext.get(item.external_id)
                if existing:
                    (
                        canonical_id,
                        is_primary,
                        old_ref,
                        old_title,
                        old_status,
                        old_dl,
                        old_est,
                        old_caut,
                        old_lots,
                        last_ver_no,
                        last_hash,
                        old_buyer,
                        old_loc,
                        old_reg,
                        old_t_extra,
                        old_ts_extra,
                    ) = existing
                    old_t_extra = old_t_extra if isinstance(old_t_extra, dict) else {}
                    old_ts_extra = old_ts_extra if isinstance(old_ts_extra, dict) else {}
                    extra_payload_json = json.dumps(item.extra_json, ensure_ascii=False)
                    needs_meta_fill = (
                        (old_ref is None and item.reference is not None)
                        or (old_buyer is None and item.buyer_name is not None)
                        or (old_loc is None and item.location_raw is not None)
                        or (old_reg is None and region_id is not None)
                        or (old_dl is None and item.deadline_at is not None)
                        or (old_est is None and item.estimation_mad is not None)
                        or (old_caut is None and item.caution_mad is not None)
                    )
                    needs_detail_flag_merge = bool(item.extra_json.get("detail_fetched")) and (
                        not old_ts_extra.get("detail_fetched")
                        or (is_primary and not old_t_extra.get("detail_fetched"))
                    )
                    if is_primary and last_hash != snap_hash:
                        prev_dict = {
                            "title": old_title,
                            "status": old_status,
                            "deadline_at": old_dl.isoformat() if old_dl else None,
                            "estimation_mad": float(old_est) if old_est is not None else None,
                            "caution_mad": float(old_caut) if old_caut is not None else None,
                            "lots_count": old_lots,
                        }
                        change_type, diff = compute_version_diff(prev_dict, snapshot_dict)
                        if change_type != "unchanged":
                            cur.execute(
                                """
                                UPDATE tenders SET
                                    title = %s,
                                    title_norm = %s,
                                    buyer_name = COALESCE(%s, buyer_name),
                                    buyer_norm = COALESCE(%s, buyer_norm),
                                    location_raw = COALESCE(%s, location_raw),
                                    region_id = COALESCE(%s, region_id),
                                    province_id = COALESCE(%s, province_id),
                                    status = %s,
                                    deadline_at = COALESCE(%s, deadline_at),
                                    estimation_mad = COALESCE(%s, estimation_mad),
                                    caution_mad = COALESCE(%s, caution_mad),
                                    lots_count = %s,
                                    extra_json = COALESCE(tenders.extra_json, '{}'::jsonb) || %s::jsonb,
                                    updated_at = NOW()
                                WHERE id = %s
                                """,
                                (
                                    item.title,
                                    entry["title_norm"],
                                    item.buyer_name,
                                    entry["buyer_norm"],
                                    item.location_raw,
                                    region_id,
                                    province_id,
                                    item.status,
                                    item.deadline_at,
                                    item.estimation_mad,
                                    item.caution_mad,
                                    item.lots_count,
                                    extra_payload_json,
                                    canonical_id,
                                ),
                            )
                            if item.extra_json:
                                cur.execute(
                                    """
                                    UPDATE tender_sources
                                    SET extra_json = COALESCE(tender_sources.extra_json, '{}'::jsonb) || %s::jsonb
                                    WHERE source_id = %s AND external_id = %s
                                    """,
                                    (extra_payload_json, source_id, item.external_id),
                                )
                            cur.execute(
                                """
                                INSERT INTO tender_versions (tender_id, version_no, change_type, diff_json, snapshot_hash)
                                VALUES (%s, %s, %s, %s::jsonb, %s)
                                """,
                                (
                                    canonical_id,
                                    last_ver_no + 1,
                                    change_type,
                                    json.dumps(diff, ensure_ascii=False),
                                    snap_hash,
                                ),
                            )
                            stats.versions_added += 1
                            stats.updated += 1
                        elif needs_detail_flag_merge:
                            cur.execute(
                                """
                                UPDATE tenders SET
                                    extra_json = COALESCE(tenders.extra_json, '{}'::jsonb) || %s::jsonb,
                                    updated_at = NOW()
                                WHERE id = %s
                                """,
                                (extra_payload_json, canonical_id),
                            )
                            cur.execute(
                                """
                                UPDATE tender_sources
                                SET extra_json = COALESCE(tender_sources.extra_json, '{}'::jsonb) || %s::jsonb
                                WHERE source_id = %s AND external_id = %s
                                """,
                                (extra_payload_json, source_id, item.external_id),
                            )
                            stats.updated += 1
                        else:
                            stats.unchanged += 1
                            continue
                    elif is_primary and needs_meta_fill:
                        cur.execute(
                            """
                            UPDATE tenders SET
                                reference = COALESCE(%s, reference),
                                buyer_name = COALESCE(%s, buyer_name),
                                buyer_norm = COALESCE(%s, buyer_norm),
                                location_raw = COALESCE(%s, location_raw),
                                region_id = COALESCE(%s, region_id),
                                province_id = COALESCE(%s, province_id),
                                estimation_mad = COALESCE(%s, estimation_mad),
                                caution_mad = COALESCE(%s, caution_mad),
                                extra_json = COALESCE(tenders.extra_json, '{}'::jsonb) || %s::jsonb,
                                updated_at = NOW()
                            WHERE id = %s
                            """,
                            (
                                item.reference,
                                item.buyer_name,
                                entry["buyer_norm"],
                                item.location_raw,
                                region_id,
                                province_id,
                                item.estimation_mad,
                                item.caution_mad,
                                extra_payload_json,
                                canonical_id,
                            ),
                        )
                        if item.extra_json:
                            cur.execute(
                                """
                                UPDATE tender_sources
                                SET extra_json = COALESCE(tender_sources.extra_json, '{}'::jsonb) || %s::jsonb
                                WHERE source_id = %s AND external_id = %s
                                """,
                                (extra_payload_json, source_id, item.external_id),
                            )
                        stats.updated += 1
                    elif needs_detail_flag_merge:
                        if is_primary:
                            cur.execute(
                                """
                                UPDATE tenders SET
                                    extra_json = COALESCE(tenders.extra_json, '{}'::jsonb) || %s::jsonb,
                                    updated_at = NOW()
                                WHERE id = %s
                                """,
                                (extra_payload_json, canonical_id),
                            )
                        cur.execute(
                            """
                            UPDATE tender_sources
                            SET extra_json = COALESCE(tender_sources.extra_json, '{}'::jsonb) || %s::jsonb
                            WHERE source_id = %s AND external_id = %s
                            """,
                            (extra_payload_json, source_id, item.external_id),
                        )
                        stats.updated += 1
                    else:
                        stats.unchanged += 1
                        continue
                elif fp in fp_to_id:
                    canonical_id = fp_to_id[fp]
                    cur.execute(
                        """
                        INSERT INTO tender_sources (canonical_tender_id, source_id, external_id, source_url, is_primary, extra_json)
                        VALUES (%s, %s, %s, %s, FALSE, %s::jsonb)
                        ON CONFLICT (source_id, external_id) DO NOTHING
                        """,
                        (
                            canonical_id,
                            source_id,
                            item.external_id,
                            item.source_url,
                            json.dumps(item.extra_json, ensure_ascii=False),
                        ),
                    )
                    stats.dedup_linked += 1
                else:
                    cur.execute(
                        """
                        INSERT INTO tenders (
                            source_id, external_id, fingerprint, tender_kind, procedure_type,
                            reference, title, title_norm, buyer_name, buyer_norm,
                            region_id, province_id, location_raw, published_at, deadline_at,
                            estimation_mad, caution_mad, currency, status, source_url,
                            lots_count, extra_json
                        ) VALUES (
                            %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s,
                            %s, %s::jsonb
                        )
                        ON CONFLICT (source_id, external_id) DO UPDATE SET updated_at = NOW()
                        RETURNING id
                        """,
                        (
                            source_id,
                            item.external_id,
                            fp,
                            item.tender_kind,
                            item.procedure_type,
                            item.reference,
                            item.title,
                            entry["title_norm"],
                            item.buyer_name,
                            entry["buyer_norm"],
                            region_id,
                            province_id,
                            item.location_raw,
                            item.published_at,
                            item.deadline_at,
                            item.estimation_mad,
                            item.caution_mad,
                            item.currency,
                            item.status,
                            item.source_url,
                            item.lots_count,
                            json.dumps(item.extra_json, ensure_ascii=False),
                        ),
                    )
                    canonical_id = cur.fetchone()[0]
                    fp_to_id[fp] = canonical_id
                    cur.execute(
                        """
                        INSERT INTO tender_sources (canonical_tender_id, source_id, external_id, source_url, is_primary, extra_json)
                        VALUES (%s, %s, %s, %s, TRUE, %s::jsonb)
                        ON CONFLICT (source_id, external_id) DO NOTHING
                        """,
                        (
                            canonical_id,
                            source_id,
                            item.external_id,
                            item.source_url,
                            json.dumps(item.extra_json, ensure_ascii=False),
                        ),
                    )
                    cur.execute(
                        """
                        INSERT INTO tender_versions (tender_id, version_no, change_type, diff_json, snapshot_hash)
                        VALUES (%s, 1, 'initial', '{}'::jsonb, %s)
                        ON CONFLICT (tender_id, version_no) DO NOTHING
                        """,
                        (canonical_id, snap_hash),
                    )
                    stats.inserted += 1

                for doc in item.documents:
                    doc_rows.append((canonical_id, doc.doc_type, doc.title, doc.source_url, doc.mime_type, doc.size_bytes))

                for off in item.offers:
                    offer_rows.append(
                        (
                            canonical_id,
                            off.lot_no,
                            off.bidder_name,
                            off.statut_enveloppe_1,
                            off.statut_technique,
                            off.statut_financier,
                            off.offre_avant_mad,
                            off.offre_apres_mad,
                            off.is_winner,
                            off.rang,
                            off.ex_aequo,
                            off.award_date,
                            json.dumps(off.extra_json, ensure_ascii=False),
                        )
                    )

                for sec_code, conf in classify_sectors(item.title, item.category_raw, item.domain_raw):
                    sec_id = sector_map.get(sec_code)
                    if sec_id:
                        sector_rows.append((canonical_id, sec_id, conf))

            if doc_rows:
                cur.executemany(
                    """
                    INSERT INTO tender_documents (tender_id, doc_type, title, source_url, mime_type, size_bytes)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (tender_id, source_url) DO NOTHING
                    """,
                    doc_rows,
                )

            if offer_rows:
                cur.executemany(
                    """
                    INSERT INTO tender_offers (
                        tender_id, lot_no, bidder_name, statut_enveloppe_1, statut_technique,
                        statut_financier, offre_avant_mad, offre_apres_mad, is_winner, rang,
                        ex_aequo, award_date, extra_json
                    )
                    SELECT %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::date, %s::jsonb
                    WHERE NOT EXISTS (
                        SELECT 1 FROM tender_offers WHERE tender_id = %s AND lot_no = %s AND bidder_name = %s
                    )
                    """,
                    [row + (row[0], row[1], row[2]) for row in offer_rows],
                )

            if sector_rows:
                cur.executemany(
                    """
                    INSERT INTO tender_sectors (tender_id, sector_id, confidence)
                    VALUES (%s, %s, %s)
                    ON CONFLICT (tender_id, sector_id) DO UPDATE SET
                        confidence = GREATEST(tender_sectors.confidence, EXCLUDED.confidence)
                    """,
                    sector_rows,
                )

            cur.execute("UPDATE sources SET last_synced_at = NOW() WHERE id = %s", (source_id,))
        conn.commit()

    return stats


def _fetch_detail_fetched_ids(
    source_code: str,
    external_ids: list[str],
    dsn: str | None = None,
) -> set[str]:
    """Batch-lookup external_ids in Neon that already have extra_json->>'detail_fetched' = 'true'."""
    if not external_ids:
        return set()
    load_dotenv()
    conn_str = dsn or os.environ.get("DATABASE_URL")
    if not conn_str:
        return set()

    unique_ids = list(dict.fromkeys(external_ids))
    with psycopg.connect(conn_str) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT ts.external_id
                FROM tender_sources ts
                JOIN sources s ON s.id = ts.source_id
                JOIN tenders t ON t.id = ts.canonical_tender_id
                WHERE s.code = %s
                  AND ts.external_id = ANY(%s)
                  AND (
                      ts.extra_json->>'detail_fetched' = 'true'
                      OR (ts.is_primary AND t.extra_json->>'detail_fetched' = 'true')
                  )
                """,
                (source_code, unique_ids),
            )
            return {row[0] for row in cur.fetchall()}


def run_sync(
    source: str = "all",
    pages: int = 1,
    fetch_details: bool = False,
    include_results: bool = False,
    dsn: str | None = None,
) -> list[SyncStats]:
    """Run connector discovery (and optional awards/results) and ingest into Neon."""
    targets = list(CONNECTORS.keys()) if source == "all" else [source]
    all_stats: list[SyncStats] = []

    for code in targets:
        try:
            connector = get_connector(code)
            tenders = connector.discover(max_pages=pages)
            if fetch_details:
                enriched_list: list[NormalizedTender] = []
                for t in tenders:
                    enriched = connector.fetch_detail(t)
                    enriched.extra_json["detail_fetched"] = True
                    enriched_list.append(enriched)
                tenders = enriched_list
            elif code in ("pmmp_ao", "pmmp_bdc", "adm", "marsa_maroc", "onee"):
                # Selectively fetch details on items still missing key fields or un-fetched details,
                # skipping items already marked detail_fetched in Neon from earlier runs.
                def _needs_detail(t: NormalizedTender) -> bool:
                    if (t.procedure_type or "").lower().startswith("cons") or t.extra_json.get("detail_fetched"):
                        return False
                    if code == "pmmp_bdc":
                        return t.status == "open" and (not t.reference or not t.domain_raw)
                    if code == "onee":
                        return t.deadline_at is None or t.estimation_mad is None
                    return t.caution_mad is None or (code == "pmmp_ao" and t.estimation_mad is None)

                candidate_ids = [t.external_id for t in tenders if _needs_detail(t)]
                already_detail_fetched = _fetch_detail_fetched_ids(code, candidate_ids, dsn=dsn)
                enriched_count = 0
                max_detail_batch = 25 if code == "pmmp_bdc" else 40
                updated_tenders: list[NormalizedTender] = []
                for t in tenders:
                    if enriched_count < max_detail_batch and t.external_id not in already_detail_fetched and _needs_detail(t):
                        enriched = connector.fetch_detail(t)
                        enriched.extra_json["detail_fetched"] = True
                        updated_tenders.append(enriched)
                        enriched_count += 1
                    else:
                        updated_tenders.append(t)
                tenders = updated_tenders
            if include_results:
                res_items = connector.fetch_results(max_pages=min(pages, 5))
                tenders.extend(res_items)
            stats = ingest_tenders(tenders, source_code=code, dsn=dsn)
            all_stats.append(stats)
        except Exception as exc:
            print(f"[{code}] SYNC_ERROR: {exc}")
            all_stats.append(SyncStats(source_code=code))
    return all_stats
