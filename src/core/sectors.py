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
    SectorSpec(
        "btp",
        None,
        "group",
        "BTP, Génie civil & Travaux",
        "الأشغال والبناء والهندسة المدنية",
        (
            "travaux de construction",
            "genie civil",
            "batiment",
            "rehabilitation",
            "chaussee",
            "voirie",
            "portuaire",
            "petrolier",
            "assainissement",
            "travaux d amenagement",
            "amenagement routier",
            "terrassement",
            "gros oeuvre",
            "etancheite",
        ),
    ),
    SectorSpec(
        "it",
        None,
        "group",
        "IT, Réseaux & Télécoms",
        "المعلوميات والشبكات والاتصالات",
        (
            "informatique",
            "logiciel",
            "progiciel",
            "cloud",
            "infogerance",
            "reseau informatique",
            "reseaux informatiques",
            "cablage informatique",
            "cablage reseau",
            "cybersecurite",
            "telecom",
            "telecommunication",
            "telecommunications",
            "eir",
            "adc",
            "plateforme",
            "systeme d information",
            "systemes d information",
            "serveur",
            "serveurs",
            "digitalisation",
            "wi fi",
            "wifi",
            "pare feu",
            "firewall",
            "datacenter",
        ),
    ),
    SectorSpec(
        "energie_eau",
        None,
        "group",
        "Énergie, Eau & Électricité",
        "الطاقة والماء والكهرباء",
        (
            "electricite",
            "electrique",
            "centrale",
            "turbine",
            "photovoltaique",
            "panneaux solaires",
            "eau potable",
            "station de traitement",
            "station d epuration",
            "eclairage public",
            "poste electrique",
            "reseau de distribution",
            "extinction incendie",
            "detection incendie",
            "debitmetre",
            "debitmetres",
            "adduction",
        ),
    ),
    SectorSpec(
        "etudes",
        None,
        "group",
        "Études, Ingénierie & Conseil",
        "الدراسات والهندسة والاستشارة",
        (
            "etude technique",
            "etudes techniques",
            "etude geotechnique",
            "etude d impact",
            "etude architecturale",
            "bureau d etudes",
            "controle technique",
            "maitrise d oeuvre",
            "assistance a maitrise",
            "opc",
            "conception architecturale",
            "assistance technique",
            "audit technique",
            "audit financier",
            "audit organisationnel",
            "cabinet de conseil",
            "plan d evacuation",
            "diagnostique technique",
            "diagnostic technique",
        ),
    ),
    SectorSpec(
        "fournitures",
        None,
        "group",
        "Fournitures & Équipements",
        "التوريدات والمعدات",
        (
            "fourniture de bureau",
            "fournitures de bureau",
            "mobilier",
            "equipement technique",
            "ascenseur",
            "piece de rechange",
            "pieces de rechange",
            "climatisation",
            "outillage",
        ),
    ),
    SectorSpec(
        "transport",
        None,
        "group",
        "Transport, Véhicules & Logistique",
        "النقل والسيارات واللوجستيك",
        (
            "transport du personnel",
            "transport de personnel",
            "vehicule",
            "vehicules",
            "automobile",
            "location de longue duree",
            "billeterie",
            "billetterie",
            "logistique",
        ),
    ),
    SectorSpec(
        "sante",
        None,
        "group",
        "Santé, Médical & Laboratoire",
        "الصحة والمعدات الطبية والمختبرات",
        (
            "medical",
            "medicaux",
            "biomedical",
            "medicament",
            "medicaments",
            "chimiotherapie",
            "hopital",
            "laboratoire",
            "reactif",
            "reactifs",
            "fluides medicaux",
            "radiologie",
            "imagerie",
        ),
    ),
    SectorSpec(
        "services",
        None,
        "group",
        "Services généraux, Nettoyage & Gardiennage",
        "الخدمات العامة والنظافة والحراسة",
        (
            "nettoyage",
            "gardiennage",
            "surveillance",
            "jardinage",
            "espaces verts",
            "restauration",
            "traiteur",
            "hebergement",
            "hotellerie",
            "evenementiel",
            "impression",
            "desinsectisation",
            "deratisation",
        ),
    ),
    # Legacy core child domaines (kept stable for tests & quick rules)
    SectorSpec("btp_batiment", "btp", "domaine", "Bâtiment & Construction", "البناء والتشييد", ("batiment", "cite universitaire", "construction de", "ascenseur", "toiture", "gros oeuvre")),
    SectorSpec("btp_routes", "btp", "domaine", "Routes, Autoroutes & VRD", "الطرق والتهيئة", ("chaussee", "autoroute", "route", "vrd", "echangeur", "goudronnage")),
    SectorSpec("btp_portuaire", "btp", "domaine", "Travaux portuaires & Maritimes", "الأشغال البحرية والموانئ", ("port", "portuaire", "poste petrolier", "jorf lasfar", "quai", "maritime")),
    SectorSpec("it_infra", "it", "domaine", "Infrastructure, Cloud & Sécurité", "البنية التحتية السحابية والأمن المعلوماتي", ("cloud", "infogerance", "cybersecurite", "serveur", "plateforme", "eir", "adc", "cablage informatique")),
    SectorSpec("it_materiel", "it", "nature_bdc", "Matériel informatique & Logiciels", "عتاد معلوماتي وبرامج", ("materiel informatique", "materiels informatiques", "fournitures informatiques", "logiciel", "logiciels", "ordinateur", "ordinateurs", "imprimante", "toner", "tonner")),
    SectorSpec("energie_incendie", "energie_eau", "domaine", "Sécurité incendie & Équipements industriels", "السلامة من الحرائق والتجهيزات الصناعية", ("extinction incendie", "detection incendie", "lutte contre l incendie", "centrale", "turbine")),
    SectorSpec("energie_eau_traitement", "energie_eau", "domaine", "Traitement & Réseaux d'eau", "معالجة وتوزيع المياه", ("eau potable", "station de traitement", "station d epuration", "rendement du reseau", "adduction", "debitmetre")),
    SectorSpec("etudes_audit", "etudes", "domaine", "Audit, Contrôle technique & Architecture", "التدقيق والمراقبة التقنية والهندسة", ("audit technique", "audit financier", "controle technique", "conception architecturale", "plan d evacuation", "etude geotechnique")),
    SectorSpec("transport_personnel", "transport", "nature_bdc", "Transport de personnel & Location de véhicules", "نقل المستخدمين وكراء السيارات", ("transport du personnel", "transport de personnel", "location de vehicules", "location de longue duree")),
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
    "travaux", "fourniture", "fournitures", "services", "service", "materiel", "materiels",
    "equipement", "equipements", "produits", "produit", "articles", "article", "pieces",
    "piece", "rechange", "autres", "autre", "divers", "diverses", "avec", "sans", "pour",
    "dans", "des", "les", "une", "prestation", "prestations", "mise", "oeuvre", "achat",
    "achats", "acquisition", "technique", "techniques", "systeme", "systemes", "installation",
    "installations", "amenagement", "amenagements", "conseil", "conseils", "audit", "audits",
    "etude", "etudes", "securite", "maintenance", "entretien", "pilotage", "coordination",
    "accompagnement", "projet", "projets", "contre", "directeur", "schema", "organisationnel",
    "connexes", "espaces", "espace", "domaine", "exception", "gestion",
    "realisation", "developpement", "integration", "public", "publiques", "publics",
    "national", "nationale", "regional", "regionale", "centre", "centres", "etablissement",
    "etablissements", "lutte", "correction", "premieres", "matieres", "nouvelles",
    "elaboration", "support", "moyens", "generaux", "generale", "locaux", "local",
    "batiments", "ouvrages", "ouvrage", "specialises", "specialisees",
    "specifiques", "specifique", "l", "d", "n", "information", "reseau", "reseaux",
    "transport", "location", "controle", "assistance", "maitrise", "conception",
    "fournir", "execution", "maroc", "marocain", "marocaine", "exploitation",
    "hebergement", "hygiene",
}

_PMMP_EXTRA_KW: dict[str, tuple[str, ...]] = {
    "pmmp_0_12": (
        "espaces verts",
        "espace vert",
        "jardinage",
        "jardins",
        "jardin",
        "reboisement",
        "elagage",
        "gazon",
        "plantation",
        "pepiniere",
        "arrosage",
        "horticole",
    ),
    "pmmp_1_11": (
        "materiel informatique",
        "materiels informatiques",
        "fournitures informatiques",
        "equipements informatiques",
        "serveur",
        "imprimante",
        "photocopieur",
        "toner",
    ),
    "pmmp_2_9": (
        "informatique",
        "reseau informatique",
        "hebergement web",
        "hebergement cloud",
        "hebergement informatique",
        "wi fi",
        "wifi",
        "cybersecurite",
        "cloud",
        "progiciel",
        "telecommunications",
    ),
}


def _norm(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^\w\u0600-\u06FF]+", " ", stripped.lower())
    return " ".join(cleaned.split())


def _extract_pmmp_keywords(name: str, leaves: list[dict[str, str]]) -> tuple[str, ...]:
    """Extract precise multi-word phrases and high-signal single domain nouns for PMMP groups."""
    kws: list[str] = []
    seen: set[str] = set()
    candidates = [name] + [str(lf.get("label", "")) for lf in leaves]
    for raw in candidates:
        # Remove parenthetical caveats such as "(à l'exception du domaine des nouvelles technologies)"
        cleaned_raw = re.sub(r"\([^)]*\)", " ", raw)
        n = _norm(cleaned_raw)
        if n and len(n) >= 6 and n not in seen:
            seen.add(n)
            kws.append(n)
        tokens = n.split()
        # Add concise 2-word and 3-word phrases for stronger recall without single-word noise
        for i in range(len(tokens) - 1):
            bi = f"{tokens[i]} {tokens[i + 1]}"
            if (
                len(tokens[i]) >= 4
                and len(tokens[i + 1]) >= 4
                and not (tokens[i] in _STOP_KW and tokens[i + 1] in _STOP_KW)
                and bi not in seen
            ):
                seen.add(bi)
                kws.append(bi)
        # Only keep highly unambiguous single domain nouns (len >= 7 and outside _STOP_KW)
        for token in tokens:
            if len(token) >= 7 and token not in _STOP_KW and token not in seen:
                seen.add(token)
                kws.append(token)
        if len(kws) >= 36:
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
                    keywords=tuple(
                        dict.fromkeys(
                            _extract_pmmp_keywords(name_fr, leaves)
                            + _PMMP_EXTRA_KW.get(code, ())
                        )
                    ),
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
    title_norm = _norm(title)
    portal_meta_norm = _norm(" ".join(p for p in (category_raw or "", domain_raw or "") if p))
    text = f" {title_norm} {portal_meta_norm} ".strip()
    text = f" {text} " if text else " "
    portal_text = f" {portal_meta_norm} " if portal_meta_norm else " "
    matched: dict[str, float] = {}

    for sector in SECTORS:
        phrase_hits = 0
        token_hits = 0
        portal_domain_match = False

        if sector.name_fr and sector.code.startswith("pmmp_") and portal_meta_norm:
            clean_sec = _norm(sector.name_fr.split("·")[-1])
            if clean_sec and clean_sec in portal_text:
                portal_domain_match = True

        for kw in sector.keywords:
            n_kw = _norm(kw)
            if not n_kw:
                continue
            if f" {n_kw} " in text:
                if " " in n_kw:
                    phrase_hits += 1
                else:
                    token_hits += 1

        if portal_domain_match:
            conf = 0.98
        elif phrase_hits > 0:
            conf = min(1.0, 0.72 + 0.14 * phrase_hits + 0.06 * token_hits)
        elif token_hits > 0:
            conf = min(0.92, 0.65 + 0.12 * token_hits)
        else:
            continue

        matched[sector.code] = max(matched.get(sector.code, 0.0), conf)
        if sector.parent_code:
            matched[sector.parent_code] = max(matched.get(sector.parent_code, 0.0), conf)

    return sorted(matched.items(), key=lambda item: (-item[1], item[0]))
