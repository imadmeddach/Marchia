"""Tests for date/currency parsing, idempotent Neon sync deduplication, and detail_fetched skip."""

import os
from datetime import datetime, timezone

import httpx
import psycopg
from dotenv import load_dotenv

from src.connectors.afdb import AfdbConnector
from src.connectors.base import BaseSourceConnector, NormalizedDocument, NormalizedTender
from src.connectors.fst_usmba import parse_fst_usmba_page
from src.connectors.iam import IamConnector
from src.connectors.poste_ma import parse_poste_ma_page
from src.connectors.ram import RamConnector
from src.connectors.redal import RedalConnector
from src.connectors.ungm import UngmConnector
from src.core.parsing import parse_fr_datetime, parse_mad_amount
from src.workers import sync_runner
from src.workers.sync_runner import ingest_tenders, run_sync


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
    load_dotenv()
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM tenders WHERE external_id = 'TEST-999999'")
            cur.execute("DELETE FROM tender_sources WHERE external_id IN ('TEST-999999', 'PMMP-TEST-999999')")
        conn.commit()


def test_detail_fetched_skip_and_extra_json_merge(monkeypatch):
    load_dotenv()
    ext_ids = ["TEST-DF-A", "TEST-DF-CONC", "TEST-DF-FULL", "TEST-DF-PRE"]

    def _cleanup():
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM tenders WHERE external_id = ANY(%s)", (ext_ids,))
                cur.execute("DELETE FROM tender_sources WHERE external_id = ANY(%s)", (ext_ids,))
            conn.commit()

    _cleanup()
    try:
        # Pre-seed TEST-DF-PRE in Neon WITHOUT detail_fetched to test updating an existing unchanged-hash row
        pre_item = NormalizedTender(
            source_code="pmmp_ao",
            external_id="TEST-DF-PRE",
            title="Preexisting AO without caution",
            source_url="https://www.marchespublics.gov.ma/test/df-pre",
            reference="DF-PRE/2026",
            buyer_name="Test Buyer",
            deadline_at=datetime(2027, 2, 1, 10, 0, tzinfo=timezone.utc),
            extra_json={"org_acronyme": "abc"},
        )
        ingest_tenders([pre_item], source_code="pmmp_ao")

        detail_calls: list[str] = []

        class FakePmmpAoConnector(BaseSourceConnector):
            source_code = "pmmp_ao"

            def __init__(self, deadline: datetime):
                self.deadline = deadline

            def discover(self, max_pages: int = 2) -> list[NormalizedTender]:
                return [
                    NormalizedTender(
                        source_code="pmmp_ao",
                        external_id="TEST-DF-A",
                        title="AO sans caution sur detail",
                        source_url="https://www.marchespublics.gov.ma/test/df-a",
                        reference="DF-A/2026",
                        buyer_name="Test Buyer",
                        deadline_at=self.deadline,
                        extra_json={"org_acronyme": "xyz"},
                    ),
                    NormalizedTender(
                        source_code="pmmp_ao",
                        external_id="TEST-DF-PRE",
                        title="Preexisting AO without caution",
                        source_url="https://www.marchespublics.gov.ma/test/df-pre",
                        reference="DF-PRE/2026",
                        buyer_name="Test Buyer",
                        deadline_at=datetime(2027, 2, 1, 10, 0, tzinfo=timezone.utc),
                        extra_json={"org_acronyme": "abc"},
                    ),
                    NormalizedTender(
                        source_code="pmmp_ao",
                        external_id="TEST-DF-CONC",
                        title="Concours architectural",
                        source_url="https://www.marchespublics.gov.ma/test/df-conc",
                        procedure_type="cons",
                        reference="DF-CONC/2026",
                        buyer_name="Test Buyer",
                        deadline_at=self.deadline,
                    ),
                    NormalizedTender(
                        source_code="pmmp_ao",
                        external_id="TEST-DF-FULL",
                        title="AO complet avec caution et estimation",
                        source_url="https://www.marchespublics.gov.ma/test/df-full",
                        reference="DF-FULL/2026",
                        buyer_name="Test Buyer",
                        deadline_at=self.deadline,
                        estimation_mad=300_000.0,
                        caution_mad=5_000.0,
                    ),
                ]

            def fetch_detail(self, tender: NormalizedTender) -> NormalizedTender:
                detail_calls.append(tender.external_id)
                # Simulate portal genuinely having no caution/estimation on detail page
                tender.extra_json["lots_excerpt"] = "Lot unique"
                return tender

        dl1 = datetime(2027, 2, 10, 10, 0, tzinfo=timezone.utc)
        monkeypatch.setattr(sync_runner, "get_connector", lambda code: FakePmmpAoConnector(dl1))

        # Run 1: fetches detail ONLY for TEST-DF-A and TEST-DF-PRE (not CONC or FULL)
        res1 = run_sync(source="pmmp_ao", pages=1)
        assert detail_calls == ["TEST-DF-A", "TEST-DF-PRE"]
        assert res1[0].inserted == 3
        assert res1[0].updated == 1  # TEST-DF-PRE got detail_fetched=True merged

        # Verify detail_fetched=True persisted in both tenders and tender_sources
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT t.external_id, t.extra_json, ts.extra_json
                    FROM tenders t
                    JOIN tender_sources ts ON ts.canonical_tender_id = t.id
                    WHERE t.external_id IN ('TEST-DF-A', 'TEST-DF-PRE')
                    ORDER BY t.external_id
                    """
                )
                rows = cur.fetchall()
                assert len(rows) == 2
                for _, t_extra, ts_extra in rows:
                    assert t_extra.get("detail_fetched") is True
                    assert ts_extra.get("detail_fetched") is True

        # Run 2: repeat sync -> 0 fetch_detail calls!
        detail_calls.clear()
        res2 = run_sync(source="pmmp_ao", pages=1)
        assert detail_calls == []
        assert res2[0].unchanged == 4

        # Run 3: rectificatif on TEST-DF-A updates deadline without wiping detail_fetched
        dl2 = datetime(2027, 2, 20, 10, 0, tzinfo=timezone.utc)
        monkeypatch.setattr(sync_runner, "get_connector", lambda code: FakePmmpAoConnector(dl2))
        res3 = run_sync(source="pmmp_ao", pages=1)
        assert detail_calls == []  # still skipped because detail_fetched is true in Neon!
        assert res3[0].versions_added >= 1

        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT extra_json FROM tenders WHERE external_id = 'TEST-DF-A'")
                merged_extra = cur.fetchone()[0]
                assert merged_extra.get("detail_fetched") is True
                assert merged_extra.get("org_acronyme") == "xyz"
                assert merged_extra.get("lots_excerpt") == "Lot unique"
    finally:
        _cleanup()


def test_connectors_parse_and_challenge_handling(monkeypatch):
    # 1. RAM goToDetail onclick + <th> row number
    ram_html = """
    <table class="list-table">
      <tr class="table_cnt_head"><th>#</th><th>Type</th><th>Org</th><th>Titre</th><th>Cat</th><th>Date</th></tr>
      <tr class="table_cnt_body_a">
        <th scope="row">1</th>
        <td>UE - Procédure ouverte</td>
        <td>RAM Handling</td>
        <td><a class="detailLink" href="#fh" onclick="javascript:goToDetail('9659', '02490');">Medical lift</a></td>
        <td>Fournitures</td>
        <td>06/01/2027 17:00</td>
      </tr>
    </table>
    """

    # 2. UNGM token + span.ungm-title
    ungm_init = '<input name="__RequestVerificationToken" value="TOK123" /><select id="selNoticeCountry"><option value="2431">Morocco</option></select>'
    ungm_rows = """
    <div class="tableRow" data-noticeid="326756" role="row">
      <div class="tableCell" role="cell">actions</div>
      <div class="tableCell resultTitle" role="cell">
        <span class="ungm-title ungm-title--small">Supply of Vaccines</span>
        <a href="/Public/Notice/326756"><svg><title>Open in a new window</title></svg></a>
      </div>
      <div class="tableCell deadline" role="cell"><span>03-Feb-2027 14:30 (GMT 1.00)</span></div>
      <div class="tableCell" role="cell"><span>30-Dec-2026</span></div>
      <div class="tableCell resultAgency" role="cell"><span>UNICEF</span></div>
      <div class="tableCell" role="cell"><span>Request for proposal</span></div>
      <div class="tableCell" data-description="Reference" role="cell"><span>RFP-2026-1</span></div>
      <div class="tableCell" role="cell"><span>Morocco</span></div>
    </div>
    """

    # 3. AfDB Bootstrap Grid cards
    afdb_html = """
    <article><div class="view-content"><div class="row">
      <div class="col-md-4">
        <span class="date-display-single" content="2026-11-30T00:00:00+00:00">30-Nov-2026</span>
        <a href="/en/documents/ppm-maroc-1">PPM - Maroc - Projet 1</a>
      </div>
      <div class="col-md-4">
        <span class="date-display-single" content="2026-11-16T00:00:00+00:00">16-Nov-2026</span>
        <a href="/en/documents/agpm-maroc-2">AGPM - Maroc - Projet 2</a>
      </div>
    </div></div></article>
    """

    class FakeClient:
        def __init__(self, handler):
            self.handler = handler

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def get(self, url, params=None):
            return self.handler("GET", url, None, None)

        def post(self, url, json=None, headers=None):
            return self.handler("POST", url, json, headers)

    def make_resp(status, text, url, headers=None):
        return httpx.Response(status, text=text, headers=headers or {}, request=httpx.Request("GET", url))

    # RAM test
    monkeypatch.setattr("src.connectors.ram.httpx.Client", lambda **kw: FakeClient(lambda m, u, j, h: make_resp(200, ram_html, u)))
    ram_items = RamConnector().discover()
    assert len(ram_items) == 1
    assert ram_items[0].external_id == "9659"
    assert ram_items[0].buyer_name == "RAM Handling"
    assert ram_items[0].category_raw == "Fournitures"
    assert ram_items[0].deadline_at == datetime(2027, 1, 6, 17, 0, tzinfo=timezone.utc)

    # UNGM test
    def ungm_handler(m, u, j, h):
        if m == "GET":
            return make_resp(200, ungm_init, u)
        assert h.get("RequestVerificationToken") == "TOK123"
        assert j["Countries"] == ["2431"]
        return make_resp(200, ungm_rows, u)

    monkeypatch.setattr("src.connectors.ungm.httpx.Client", lambda **kw: FakeClient(ungm_handler))
    ungm_items = UngmConnector().discover()
    assert len(ungm_items) == 1
    assert ungm_items[0].title == "Supply of Vaccines"
    assert ungm_items[0].buyer_name == "UNICEF"
    assert ungm_items[0].reference == "RFP-2026-1"
    assert ungm_items[0].deadline_at == datetime(2027, 2, 3, 14, 30, tzinfo=timezone.utc)

    # AfDB test
    monkeypatch.setattr("src.connectors.afdb.httpx.Client", lambda **kw: FakeClient(lambda m, u, j, h: make_resp(200, afdb_html, u)))
    afdb_items = AfdbConnector().discover(max_pages=1)
    assert len(afdb_items) == 2
    assert afdb_items[1].external_id == "agpm-maroc-2"
    assert afdb_items[0].published_at == datetime(2026, 11, 30, 0, 0, tzinfo=timezone.utc)

    # Cloudflare 403 challenge graceful return for Redal and IAM
    cf_headers = {"cf-mitigated": "challenge"}
    monkeypatch.setattr(
        "src.connectors.redal.httpx.Client",
        lambda **kw: FakeClient(lambda m, u, j, h: make_resp(403, "<title>Just a moment...</title>", u, cf_headers)),
    )
    assert RedalConnector().discover() == []

    monkeypatch.setattr(
        "src.connectors.iam.httpx.Client",
        lambda **kw: FakeClient(lambda m, u, j, h: make_resp(403, "<title>Just a moment...</title>", u, cf_headers)),
    )
    assert IamConnector().discover() == []


def test_poste_ma_and_fst_usmba_parsers():
    poste_html = """
    <table class="content tundra">
      <tr><th>N° AO</th><th>Type</th><th>Organisme</th><th>Objet</th><th>Date</th><th>CPS</th><th>Statut</th></tr>
      <tr>
        <td class="utilbox"> 01/2027 </td>
        <td>Ouvert</td>
        <td>Groupe BAM</td>
        <td><p>L'exécution de transport du personnel</p></td>
        <td>06/01/2027 à 10h00</td>
        <td><a onclick="window.open('/wps/PA_bamao/appeloffre/createResultatClick?appelOffreId=2436','_blank');">DCE_01_2027.zip</a></td>
        <td>En cours</td>
      </tr>
    </table>
    <a href="/wps/portal/GPM/EFourniss/AO/p=action=listAppelOffre/p=page=2/-/">2</a>
    """
    poste_items, pages = parse_poste_ma_page(poste_html)
    assert len(poste_items) == 1
    assert poste_items[0].external_id == "2436"
    assert poste_items[0].reference == "01/2027"
    assert poste_items[0].deadline_at == datetime(2027, 1, 6, 10, 0, tzinfo=timezone.utc)
    assert poste_items[0].documents[0].source_url.endswith("appelOffreId=2436")
    assert 2 in pages

    fst_html = """
    <table><tbody>
      <tr>
        <td>DAOS N°05-2026</td>
        <td>Achat de matériel informatique et logiciels FST Fès</td>
        <td>20/12/2026</td>
        <td><a href="https://drive.google.com/file/d/abc/view">Télécharger</a></td>
      </tr>
      <tr>
        <td>AO N°01-2022</td>
        <td>Ancien appel d'offres</td>
        <td>10/01/2022</td>
        <td><a href="https://fst-usmba.ac.ma/old.zip">Télécharger</a></td>
      </tr>
    </tbody></table>
    """
    now_ref = datetime(2026, 12, 31, 18, 0, tzinfo=timezone.utc)
    fst_items = parse_fst_usmba_page(fst_html, now=now_ref)
    assert len(fst_items) == 2
    assert fst_items[0].status == "open"
    assert fst_items[0].documents[0].source_url == "https://drive.google.com/file/d/abc/view"
    assert fst_items[1].status == "closed"
