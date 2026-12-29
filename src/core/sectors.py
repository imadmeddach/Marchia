"""Unified Moroccan procurement sector tree and multi-portal auto-classifier."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass


@dataclass(frozen=True)
class SectorSpec:
    code: str
    parent_code: str | None
    kind: str  # 'group' | 'domaine' | 'nature_bdc' | 'qualification'
    name_fr: str
    name_ar: str
    keywords: tuple[str, ...]


SECTORS: tuple[SectorSpec, ...] = (
    # Top-level Sector Groups
    SectorSpec("btp", None, "group", "BTP, Génie civil & Travaux", "الأشغال والبناء والهندسة المدنية", ("travaux", "btp", "genie civil", "construction", "amenagement", "rehabilitation", "chaussee", "voirie", "batiment", "portuaire", "petrolier", "assainissement")),
    SectorSpec("it", None, "group", "IT, Réseaux & Télécoms", "المعلوميات والشبكات والاتصالات", ("informatique", "logiciel", "cloud", "infogerance", "reseau", "cybersecurite", "telecom", "eir", "adc", "plateforme", "systeme d information", "serveur", "digitalisation")),
    SectorSpec("energie_eau", None, "group", "Énergie, Eau & Électricité", "الطاقة والماء والكهرباء", ("electricite", "centrale", "turbine", "solaire", "eau potable", "station de traitement", "filtre", "eclairage", "poste electrique", "reseau de distribution", "extinction incendie")),
    SectorSpec("etudes", None, "group", "Études, Ingénierie & Conseil", "الدراسات والهندسة والاستشارة", ("etude", "audit", "controle technique", "maitrise d oeuvre", "opc", "conception", "assistance technique", "conseil", "consultant", "plan d evacuation")),
    SectorSpec("fournitures", None, "group", "Fournitures & Équipements", "التوريدات والمعدات", ("fourniture", "achat", "acquisition", "materiel", "mobilier", "equipement", "ascenseur", "piece de rechange")),
    SectorSpec("transport", None, "group", "Transport, Véhicules & Logistique", "النقل والسيارات واللوجستيك", ("transport", "vehicule", "location de longue duree", "billeterie", "billets", "catering", "logistique")),
    SectorSpec("sante", None, "group", "Santé, Médical & Laboratoire", "الصحة والمعدات الطبية والمختبرات", ("medical", "medicament", "chimiotherapie", "hopital", "laboratoire", "reactif", "sanitaire", "hygiene")),
    SectorSpec("services", None, "group", "Services généraux, Nettoyage & Gardiennage", "الخدمات العامة والنظافة والحراسة", ("nettoyage", "gardiennage", "entretien", "maintenance", "jardinage", "restauration", "impression", "evenement")),
    # Child Domaines / Sub-sectors & BDC Natures
    SectorSpec("btp_batiment", "btp", "domaine", "Bâtiment & Construction", "البناء والتشييد", ("batiment", "cite universitaire", "construction", "ascenseur", "bureaux", "toiture")),
    SectorSpec("btp_routes", "btp", "domaine", "Routes, Autoroutes & VRD", "الطرق والتهيئة", ("chaussee", "autoroute", "route", "vrd", "echangeur")),
    SectorSpec("btp_portuaire", "btp", "domaine", "Travaux portuaires & Maritimes", "الأشغال البحرية والموانئ", ("port", "portuaire", "poste petrolier", "jorf lasfar", "quai")),
    SectorSpec("it_infra", "it", "domaine", "Infrastructure, Cloud & Sécurité", "البنية التحتية السحابية والأمن المعلوماتي", ("cloud", "infogerance", "cybersecurite", "serveur", "plateforme", "eir", "adc")),
    SectorSpec("it_materiel", "it", "nature_bdc", "Matériel informatique & Logiciels", "عتاد معلوماتي وبرامج", ("materiel informatique", "logiciel", "ordinateur", "imprimante")),
    SectorSpec("energie_incendie", "energie_eau", "domaine", "Sécurité incendie & Équipements industriels", "السلامة من الحرائق والتجهيزات الصناعية", ("extinction incendie", "detection incendie", "centrale", "turbine")),
    SectorSpec("energie_eau_traitement", "energie_eau", "domaine", "Traitement & Réseaux d'eau", "معالجة وتوزيع المياه", ("eau potable", "station de traitement", "filtre", "rendement du reseau")),
    SectorSpec("etudes_audit", "etudes", "domaine", "Audit, Contrôle technique & Architecture", "التدقيق والمراقبة التقنية والهندسة", ("audit", "controle technique", "conception architecturale", "evacuation")),
    SectorSpec("transport_personnel", "transport", "nature_bdc", "Transport de personnel & Location de véhicules", "نقل المستخدمين وكراء السيارات", ("transport du personnel", "transport de personnel", "vehicule", "location")),
    SectorSpec("services_nettoyage", "services", "nature_bdc", "Nettoyage, Gardiennage & Maintenance", "النظافة والحراسة والصيانة", ("nettoyage", "gardiennage", "maintenance preventive", "dechets")),
)


def _norm(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^\w\u0600-\u06FF]+", " ", stripped.lower())
    return " ".join(cleaned.split())


def classify_sectors(
    title: str,
    category_raw: str | None = None,
    domain_raw: str | None = None,
) -> list[tuple[str, float]]:
    """Map tender text into matching unified sector codes with confidence scores."""
    text = f" {_norm(' '.join(p for p in (title, category_raw or '', domain_raw or '') if p))} "
    matched: dict[str, float] = {}

    for sector in SECTORS:
        hits = 0
        for kw in sector.keywords:
            n_kw = _norm(kw)
            if n_kw and f" {n_kw} " in text:
                hits += 1
        if hits > 0:
            conf = min(1.0, 0.65 + 0.15 * hits)
            matched[sector.code] = max(matched.get(sector.code, 0.0), conf)
            if sector.parent_code:
                matched[sector.parent_code] = max(matched.get(sector.parent_code, 0.0), conf)

    return sorted(matched.items(), key=lambda item: (-item[1], item[0]))
