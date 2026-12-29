"""Tests for date/currency parsing and idempotent Neon sync deduplication."""

from datetime import datetime, timezone

from src.connectors.base import NormalizedDocument, NormalizedTender
from src.core.parsing import parse_fr_datetime, parse_mad_amount
from src.workers.sync_runner import ingest_tenders


def test_parse_mad_amount_and_fr_datetime():
    assert parse_mad_amount("4 000 000,00 MAD") == 4_000_000.0
    assert parse_mad_amount("18.500.000 DH") == 18_500_000.0
    assert parse_mad_amount("150 000,50 DH") == 150_000.5

    dt1 = parse_fr_datetime("11 janv. 2027 à 10:00")
    assert dt1 == datetime(2027, 1, 11, 10, 0, tzinfo=timezone.utc)

    dt2 = parse_fr_datetime("29/01/2027 à 10h00")
    assert dt2 == datetime(2027, 1, 29, 10, 0, tzinfo=timezone.utc)


def test_idempotent_upsert_and_cross_portal_dedup():
    sample = NormalizedTender(
        source_code="marsa_maroc",
        external_id="TEST-999999",
        title="Études et travaux de test portuaire Jorf Lasfar",
        source_url="https://achats.marsamaroc.co.ma/test/999999",
        reference="999/TEST/2026",
        buyer_name="Marsa Maroc",
        location_raw="El Jadida",
        deadline_at=datetime(2027, 1, 11, 10, 0, tzinfo=timezone.utc),
        caution_mad=4_000_000.0,
        documents=[
            NormalizedDocument(doc_type="avis", title="Avis Test", source_url="https://achats.marsamaroc.co.ma/avis.pdf")
        ],
    )

    first = ingest_tenders([sample], source_code="marsa_maroc")
    second = ingest_tenders([sample], source_code="marsa_maroc")
    assert first.inserted + first.unchanged + first.dedup_linked == 1
    assert second.inserted == 0
    assert second.unchanged == 1

    # Cross-portal duplicate with identical fingerprint from pmmp_ao should link instead of inserting a duplicate
    dup_from_pmmp = NormalizedTender(
        source_code="pmmp_ao",
        external_id="PMMP-TEST-999999",
        title="Études et travaux de test portuaire Jorf Lasfar",
        source_url="https://www.marchespublics.gov.ma/test/999999",
        reference="N° 999/TEST/2026",
        buyer_name="Marsa Maroc S.A.",
        location_raw="El Jadida",
        deadline_at=datetime(2027, 1, 11, 10, 0, tzinfo=timezone.utc),
    )
    linked = ingest_tenders([dup_from_pmmp], source_code="pmmp_ao")
    assert linked.inserted == 0
    assert linked.dedup_linked == 1 or linked.unchanged == 1

    # Clean up test records
    import os
    import psycopg
    from dotenv import load_dotenv

    load_dotenv()
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM tenders WHERE external_id = 'TEST-999999'")
            cur.execute("DELETE FROM tender_sources WHERE external_id IN ('TEST-999999', 'PMMP-TEST-999999')")
        conn.commit()
