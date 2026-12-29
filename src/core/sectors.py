"""Unified Moroccan procurement sector tree and multi-portal auto-classifier."""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class SectorSpec:
    code: str
    parent_code: str | None
    kind: str  # 'group' | 'domaine' | 'nature_bdc' | 'qualification'
    name_fr: str
    name_ar: str
    keywords: tuple[str, ...]


_BASE_SECTORS: tuple[SectorSpec, ...] = (
    # 8 Intuitive Top-Level Sector Groups
    SectorSpec("btp", None, "group", "BTP, Génie civil & Travaux", "الأشغال والبناء والهندسة المدنية", ("travaux", "btp", "genie civil", "construction", "amenagement", "rehabilitation", "chaussee", "voirie", "batiment", "portuaire", "petrolier", "assainissement")),
    SectorSpec("it", None, "group", "IT, Réseaux & Télécoms", "المعلوميات والشبكات والاتصالات", ("informatique", "logiciel", "cloud", "infogerance", "reseau", "cybersecurite", "telecom", "eir", "adc", "plateforme", "systeme d information", "serveur", "digitalisation")),
    SectorSpec("energie_eau", None, "group", "Énergie, Eau & Électricité", "الطاقة والماء والكهرباء", ("electricite", "centrale", "turbine", "solaire", "eau potable", "station de traitement", "filtre", "eclairage", "poste electrique", "reseau de distribution", "extinction incendie")),
    SectorSpec("etudes", None, "group", "Études, Ingénierie & Conseil", "الدراسات والهندسة والاستشارة", ("etude", "audit", "controle technique", "maitrise d oeuvre", "opc", "conception", "assistance technique", "conseil", "consultant", "plan d evacuation")),
    SectorSpec("fournitures", None, "group", "Fournitures & Équipements", "التوريدات والمعدات", ("fourniture", "achat", "acquisition", "materiel", "mobilier", "equipement", "ascenseur", "piece de rechange")),
    SectorSpec("transport", None, "group", "Transport, Véhicules & Logistique", "النقل والسيارات واللوجستيك", ("transport", "vehicule", "location de longue duree", "billeterie", "billets", "catering", "logistique")),
    SectorSpec("sante", None, "group", "Santé, Médical & Laboratoire", "الصحة والمعدات الطبية والمختبرات", ("medical", "medicament", "chimiotherapie", "hopital", "laboratoire", "reactif", "sanitaire", "hygiene")),
    SectorSpec("services", None, "group", "Services généraux, Nettoyage & Gardiennage", "الخدمات العامة والنظافة والحراسة", ("nettoyage", "gardiennage", "entretien", "maintenance", "jardinage", "restauration", "impression", "evenement")),
    # Legacy core child domaines (kept stable for tests & quick rules)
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

_PMMP_PARENT_MAP: dict[str, str] = {
    "sous-cat_0_0": "btp",
    "sous-cat_0_1": "btp",
    "sous-cat_0_2": "btp",
    "sous-cat_0_3": "energie_eau",
    "sous-cat_0_4": "btp",
    "sous-cat_0_5": "btp",
    "sous-cat_0_6": "btp",
    "sous-cat_0_7": "energie_eau",
    "sous-cat_0_8": "btp",
    "sous-cat_0_9": "btp",
    "sous-cat_0_10": "btp",
    "sous-cat_0_11": "btp",
    "sous-cat_0_12": "btp",
    "sous-cat_0_13": "btp",
    "sous-cat_1_0": "fournitures",
    "sous-cat_1_1": "energie_eau",
    "sous-cat_1_2": "fournitures",
    "sous-cat_1_3": "fournitures",
    "sous-cat_1_4": "fournitures",
    "sous-cat_1_5": "fournitures",
    "sous-cat_1_6": "fournitures",
    "sous-cat_1_7": "fournitures",
    "sous-cat_1_8": "sante",
    "sous-cat_1_9": "btp",
    "sous-cat_1_10": "fournitures",
    "sous-cat_1_11": "it",
    "sous-cat_1_12": "fournitures",
    "sous-cat_1_13": "energie_eau",
    "sous-cat_1_14": "energie_eau",
    "sous-cat_1_15": "btp",
    "sous-cat_1_16": "transport",
    "sous-cat_1_17": "fournitures",
    "sous-cat_1_18": "fournitures",
    "sous-cat_2_0": "etudes",
    "sous-cat_2_1": "etudes",
    "sous-cat_2_2": "services",
    "sous-cat_2_3": "services",
    "sous-cat_2_4": "transport",
    "sous-cat_2_5": "services",
    "sous-cat_2_6": "etudes",
    "sous-cat_2_7": "etudes",
    "sous-cat_2_8": "services",
    "sous-cat_2_9": "it",
    "sous-cat_2_10": "services",
    "sous-cat_2_11": "services",
    "sous-cat_2_12": "sante",
}

_STOP_KW = {
    "travaux", "fourniture", "fournitures", "services", "materiel", "equipement", "equipements",
    "produits", "articles", "pieces", "rechange", "autres", "divers", "avec", "sans", "pour",
    "dans", "des", "les", "une", "prestation", "prestations", "mise", "oeuvre", "achat",
}


def _norm(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^\w\u0600-\u06FF]+", " ", stripped.lower())
    return " ".join(cleaned.split())


def _extract_pmmp_keywords(name: str, leaves: list[dict[str, str]]) -> tuple[str, ...]:
    kws: list[str] = []
    seen: set[str] = set()
    candidates = [name] + [str(lf.get("label", "")) for lf in leaves]
    for raw in candidates:
        n = _norm(raw)
        if n and len(n) >= 5 and n not in seen:
            seen.add(n)
            kws.append(n)
        for token in n.split():
            if len(token) >= 5 and token not in _STOP_KW and token not in seen:
                seen.add(token)
                kws.append(token)
        if len(kws) >= 24:
            break
    return tuple(kws)


def _load_pmmp_hierarchical_sectors() -> tuple[SectorSpec, ...]:
    raw_path = Path(__file__).resolve().with_name("pmmp_domains_raw.json")
    if not raw_path.exists():
        return ()
    data = json.loads(raw_path.read_text(encoding="utf-8"))
    specs: list[SectorSpec] = []
    for cat_block in data:
        cat_label = str(cat_block.get("category", ""))
        for grp in cat_block.get("groups", []):
            gid = str(grp.get("id", ""))
            parent_code = _PMMP_PARENT_MAP.get(gid, "services")
            code = f"pmmp_{gid.replace('sous-cat_', '')}"
            name_fr = str(grp.get("name", "")).strip()
            leaves = grp.get("leaves", [])
            specs.append(
                SectorSpec(
                    code=code,
                    parent_code=parent_code,
                    kind="domaine",
                    name_fr=f"{cat_label} · {name_fr}",
                    name_ar="",
                    keywords=_extract_pmmp_keywords(name_fr, leaves),
                )
            )
    return tuple(specs)


SECTORS: tuple[SectorSpec, ...] = _BASE_SECTORS + _load_pmmp_hierarchical_sectors()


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
