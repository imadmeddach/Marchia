"""Idempotent reference data seeder for sources, 12 regions, 75 provinces, and sectors."""

from __future__ import annotations

import json
import os
import psycopg
from dotenv import load_dotenv

from src.core.geo import PROVINCES, REGIONS
from src.core.sectors import SECTORS

SOURCES: tuple[tuple[str, str, str, str, str, bool], ...] = (
    ("pmmp_ao", "PMMP — Appels d'offres", "T1", "https://www.marchespublics.gov.ma/", "primary", True),
    ("pmmp_bdc", "PMMP — Bons de commande", "T1", "https://www.marchespublics.gov.ma/bdc/entreprise/consultation/", "primary", True),
    ("marsa_maroc", "Marsa Maroc", "T2", "https://achats.marsamaroc.co.ma/", "exclusive", True),
    ("bkam", "Bank Al-Maghrib", "T2", "https://www.bkam.ma/Achats/Appels-d-offres/Avis-d-appels-d-offres", "exclusive", True),
    ("iam", "Maroc Telecom (IAM)", "T3", "https://www.iam.ma/groupe-maroc-telecom/appels-d-offres", "exclusive", True),
    ("ram", "Royal Air Maroc", "T2", "https://ram-esourcing.royalairmaroc.com/", "exclusive", True),
    ("tangermed", "Tanger Med (TMSA / MEDHUB)", "T2", "https://www.tangermed.ma/fr/appels-doffres/", "hybrid", True),
    ("onee", "ONEE (Électricité & Eau)", "T2", "https://www.onee.ma/fr/espace-achats/appels-offres", "hybrid", True),
    ("adm", "Autoroutes du Maroc (ADM)", "T2", "https://achats.adm.co.ma/", "hybrid", True),
    ("redal", "Redal", "T3", "https://www.redal.ma/fr/media/appels-doffres/avis-appels-doffres-cours", "hybrid", True),
    ("srm_sm", "SRM Souss-Massa", "T3", "https://www.srm-sm.ma/espace-fournisseur/avis-dappels-doffres-2/", "hybrid", True),
    ("poste_ma", "Barid Al Maghrib (Poste Maroc)", "T3", "https://www.poste.ma/wps/portal/GPM/EFourniss/AO", "hybrid", True),
    ("fst_usmba", "FST-USMBA Fès", "T3", "https://fst-usmba.ac.ma/appel-doffres/", "exclusive", True),
    ("worldbank", "World Bank (Morocco)", "T4", "https://projects.worldbank.org/en/projects-operations/procurement", "hybrid", True),
    ("ungm", "UNGM (Morocco)", "T4", "https://www.ungm.org/public/notice", "exclusive", True),
    ("afdb", "African Development Bank (Morocco)", "T4", "https://www.afdb.org/en/projects-and-operations/procurement", "hybrid", True),
    ("ebrd", "EBRD ECEPP (Morocco)", "T4", "https://ecepp.ebrd.com/delta/noticeSearchResults.html?locale=en", "exclusive", True),
)


def seed_reference_data(dsn: str | None = None) -> dict[str, int]:
    """Upsert sources, regions, provinces, and sectors into Neon PostgreSQL."""
    load_dotenv()
    conn_str = dsn or os.environ.get("DATABASE_URL")
    if not conn_str:
        raise RuntimeError("DATABASE_URL is not set")

    with psycopg.connect(conn_str) as conn:
        with conn.cursor() as cur:
            for code, name, tier, base_url, overlap_mode, is_active in SOURCES:
                cur.execute(
                    """
                    INSERT INTO sources (code, name, tier, base_url, overlap_mode, is_active)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (code) DO UPDATE SET
                        name = EXCLUDED.name,
                        tier = EXCLUDED.tier,
                        base_url = EXCLUDED.base_url,
                        overlap_mode = EXCLUDED.overlap_mode,
                        is_active = EXCLUDED.is_active
                    """,
                    (code, name, tier, base_url, overlap_mode, is_active),
                )

            region_ids: dict[str, int] = {}
            for reg in REGIONS:
                cur.execute(
                    """
                    INSERT INTO regions (code, name_fr, name_ar, aliases)
                    VALUES (%s, %s, %s, %s::jsonb)
                    ON CONFLICT (code) DO UPDATE SET
                        name_fr = EXCLUDED.name_fr,
                        name_ar = EXCLUDED.name_ar,
                        aliases = EXCLUDED.aliases
                    RETURNING id
                    """,
                    (reg.code, reg.name_fr, reg.name_ar, json.dumps(list(reg.aliases), ensure_ascii=False)),
                )
                region_ids[reg.code] = cur.fetchone()[0]

            for prov in PROVINCES:
                cur.execute(
                    """
                    INSERT INTO provinces (region_id, code, name_fr, name_ar, aliases)
                    VALUES (%s, %s, %s, %s, %s::jsonb)
                    ON CONFLICT (code) DO UPDATE SET
                        region_id = EXCLUDED.region_id,
                        name_fr = EXCLUDED.name_fr,
                        name_ar = EXCLUDED.name_ar,
                        aliases = EXCLUDED.aliases
                    """,
                    (
                        region_ids[prov.region_code],
                        prov.code,
                        prov.name_fr,
                        prov.name_ar,
                        json.dumps(list(prov.aliases), ensure_ascii=False),
                    ),
                )

            sector_ids: dict[str, int] = {}
            # Insert parents first, then children
            for pass_children in (False, True):
                for sec in SECTORS:
                    if bool(sec.parent_code) != pass_children:
                        continue
                    parent_id = sector_ids.get(sec.parent_code) if sec.parent_code else None
                    cur.execute(
                        """
                        INSERT INTO sectors (parent_id, code, kind, name_fr, name_ar, keywords)
                        VALUES (%s, %s, %s, %s, %s, %s::jsonb)
                        ON CONFLICT (code) DO UPDATE SET
                            parent_id = EXCLUDED.parent_id,
                            kind = EXCLUDED.kind,
                            name_fr = EXCLUDED.name_fr,
                            name_ar = EXCLUDED.name_ar,
                            keywords = EXCLUDED.keywords
                        RETURNING id
                        """,
                        (
                            parent_id,
                            sec.code,
                            sec.kind,
                            sec.name_fr,
                            sec.name_ar,
                            json.dumps(list(sec.keywords), ensure_ascii=False),
                        ),
                    )
                    sector_ids[sec.code] = cur.fetchone()[0]

            conn.commit()
            cur.execute(
                """
                SELECT
                    (SELECT COUNT(*) FROM sources),
                    (SELECT COUNT(*) FROM regions),
                    (SELECT COUNT(*) FROM provinces),
                    (SELECT COUNT(*) FROM sectors)
                """
            )
            counts = cur.fetchone()
            return {
                "sources": counts[0],
                "regions": counts[1],
                "provinces": counts[2],
                "sectors": counts[3],
            }


if __name__ == "__main__":
    totals = seed_reference_data()
    print("Seeded Neon reference data:", totals)
