"""Unit tests for core Morocco geo, sectors, pricing, and dedup normalization."""

from src.core.geo import PROVINCES, REGIONS, resolve_location
from src.core.normalizer import build_fingerprint, compute_version_diff, normalize_reference
from src.core.pricing import calculate_reference_price, compute_scoped_band
from src.core.sectors import classify_sectors


def test_morocco_geo_counts_and_resolution():
    assert len(REGIONS) == 12
    assert len(PROVINCES) == 75
    assert resolve_location("Port de Jorf Lasfar, El Jadida") == ("CSK", "CSK-ELJ")
    assert resolve_location("Tanger-Assilah") == ("TTA", "TTA-TNG")
    assert resolve_location("الرباط") == ("RSK", "RSK-RBT")
    assert resolve_location("Marrakech-Safi") == ("MSF", None)
    assert resolve_location("Marrakech / Marrakech-Safi") == ("MSF", "MSF-MAR")


def test_sector_classifier_maps_non_pmmp_portals():
    marsa = dict(classify_sectors("Études et travaux d'aménagement d'un nouveau poste pétrolier P8bis au port de Jorf Lasfar"))
    assert "btp_portuaire" in marsa
    assert "btp" in marsa

    iam = dict(classify_sectors("La Refonte des plateformes EIR et ADC - Cloud & Infrastructure"))
    assert "it" in iam
    assert "it_infra" in iam

    onee = dict(classify_sectors("Travaux d'installation d'un système de détection et d'extinction incendie de la Centrale Turbines à Gaz"))
    assert "energie_incendie" in onee
    assert "energie_eau" in onee

    # Precision guardrails: generic words must not cross-pollute IT or Jardinage
    catering = dict(classify_sectors("Restauration Des Participants Aux Réunions Du Conseil D'administration"))
    assert "it" not in catering
    assert "pmmp_0_12" not in catering

    flow_meters = dict(classify_sectors("Normalisation des postes de comptage et installation des débitmètres"))
    assert "energie_eau" in flow_meters
    assert "pmmp_0_12" not in flow_meters

    gardens = dict(classify_sectors("Travaux d'aménagement et entretien des espaces verts"))
    assert "pmmp_0_12" in gardens


def test_decree_reference_price_and_abnormal_screening():
    # Estimation s = 1,000,000; offers include an abnormally low 700,000 (-30%) and high 1,300,000 (+30%)
    res = calculate_reference_price(
        estimation_mad=1_000_000,
        offers_mad=[700_000, 900_000, 950_000, 1_100_000, 1_300_000],
        kind="travaux",
    )
    # Valid offers within [800k, 1.2M]: 900k, 950k, 1.1M -> mean = 983,333.33
    assert res.valid_offers == (900_000.0, 950_000.0, 1_100_000.0)
    assert res.reference_price_mad == round((1_000_000 + (900_000 + 950_000 + 1_100_000) / 3) / 2, 2)
    assert res.best_bid_under_reference_mad == 950_000.0

    # Fournitures/services screens < -25% only (no upper cap)
    res_sup = calculate_reference_price(
        estimation_mad=1_000_000,
        offers_mad=[700_000, 760_000, 1_300_000],
        kind="fournitures_services",
    )
    assert res_sup.valid_offers == (760_000.0, 1_300_000.0)


def test_scoped_p25_p75_band():
    band = compute_scoped_band([100, 200, 300, 400, 500])
    assert band is not None
    assert band.sample_count == 5
    assert band.p25 == 200.0
    assert band.p50 == 300.0
    assert band.p75 == 400.0


def test_fingerprint_dedup_and_version_diff():
    assert normalize_reference("N° 81/DT/2026") == "81/dt/2026"
    fp_a = build_fingerprint(
        "N° 76/26/S",
        "Travaux d'entretien de la chaussée des autoroutes",
        "Autoroutes du Maroc",
        "2027-01-07T10:00:00Z",
    )
    fp_b = build_fingerprint(
        "76/26/S",
        "Travaux d’entretien de la chaussee des autoroutes!",
        "Autoroutes du Maroc (ADM)",
        "2027-01-07",
    )
    assert fp_a == fp_b

    change_type, diff = compute_version_diff(
        {"title": "AO test", "status": "open", "deadline_at": "2027-01-10"},
        {"title": "AO test", "status": "open", "deadline_at": "2027-01-20"},
    )
    assert change_type == "report"
    assert "deadline_at" in diff
