"""Morocco 12 Regions and 75 Provinces/Prefectures (FR/AR + aliases) resolver."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass


@dataclass(frozen=True)
class RegionSpec:
    code: str
    name_fr: str
    name_ar: str
    aliases: tuple[str, ...] = ()


@dataclass(frozen=True)
class ProvinceSpec:
    region_code: str
    code: str
    name_fr: str
    name_ar: str
    aliases: tuple[str, ...] = ()


REGIONS: tuple[RegionSpec, ...] = (
    RegionSpec("TTA", "Tanger-Tétouan-Al Hoceïma", "طنجة-تطوان-الحسيمة", ("tanger tetouan", "tangier")),
    RegionSpec("ORI", "L'Oriental", "الشرق", ("oriental", "oujda")),
    RegionSpec("FMK", "Fès-Meknès", "فاس-مكناس", ("fes meknes",)),
    RegionSpec("RSK", "Rabat-Salé-Kénitra", "الرباط-سلا-القنيطرة", ("rabat sale kenitra",)),
    RegionSpec("BMK", "Béni Mellal-Khénifra", "بني ملال-خنيفرة", ("beni mellal khenifra",)),
    RegionSpec("CSK", "Casablanca-Settat", "الدار البيضاء-سطات", ("casa settat", "grand casablanca")),
    RegionSpec("MSF", "Marrakech-Safi", "مراكش-آسفي", ("marrakech safi",)),
    RegionSpec("DTF", "Drâa-Tafilalet", "درعة-تافيلالت", ("draa tafilalet",)),
    RegionSpec("SMA", "Souss-Massa", "سوس-ماسة", ("souss massa",)),
    RegionSpec("GON", "Guelmim-Oued Noun", "كلميم-واد نون", ("guelmim oued noun",)),
    RegionSpec("LSH", "Laâyoune-Sakia El Hamra", "العيون-الساقية الحمراء", ("laayoune sakia el hamra",)),
    RegionSpec("DOD", "Dakhla-Oued Ed-Dahab", "الداخلة-وادي الذهب", ("dakhla oued ed dahab",)),
)

PROVINCES: tuple[ProvinceSpec, ...] = (
    # 1. Tanger-Tétouan-Al Hoceïma (8)
    ProvinceSpec("TTA", "TTA-TNG", "Tanger-Assilah", "طنجة-أصيلة", ("tanger", "tangier", "assilah", "tanger med")),
    ProvinceSpec("TTA", "TTA-MDF", "M'diq-Fnideq", "المضيق-الفنيدق", ("mdiq", "fnideq", "martil")),
    ProvinceSpec("TTA", "TTA-TET", "Tétouan", "تطوان", ("tetouan",)),
    ProvinceSpec("TTA", "TTA-FAH", "Fahs-Anjra", "فحص-أنجرة", ("fahs anjra", "ksar sghir")),
    ProvinceSpec("TTA", "TTA-LAR", "Larache", "العرائش", ("larache", "ksar el kebir")),
    ProvinceSpec("TTA", "TTA-HOC", "Al Hoceïma", "الحسيمة", ("al hoceima", "hoceima")),
    ProvinceSpec("TTA", "TTA-CHF", "Chefchaouen", "شفشاون", ("chefchaouen",)),
    ProvinceSpec("TTA", "TTA-OUZ", "Ouezzane", "وزان", ("ouezzane",)),
    # 2. L'Oriental (8)
    ProvinceSpec("ORI", "ORI-OUJ", "Oujda-Angad", "وجدة-أنجاد", ("oujda",)),
    ProvinceSpec("ORI", "ORI-NAD", "Nador", "الناظور", ("nador",)),
    ProvinceSpec("ORI", "ORI-DRI", "Driouch", "الدريوش", ("driouch",)),
    ProvinceSpec("ORI", "ORI-JER", "Jerada", "جرادة", ("jerada",)),
    ProvinceSpec("ORI", "ORI-BER", "Berkane", "بركان", ("berkane",)),
    ProvinceSpec("ORI", "ORI-TAO", "Taourirt", "تاوريرت", ("taourirt",)),
    ProvinceSpec("ORI", "ORI-GUE", "Guercif", "جرسيف", ("guercif",)),
    ProvinceSpec("ORI", "ORI-FIG", "Figuig", "فجيج", ("figuig", "bouarfa")),
    # 3. Fès-Meknès (9)
    ProvinceSpec("FMK", "FMK-FES", "Fès", "فاس", ("fes", "fez")),
    ProvinceSpec("FMK", "FMK-MEK", "Meknès", "مكناس", ("meknes",)),
    ProvinceSpec("FMK", "FMK-HAJ", "El Hajeb", "الحاجب", ("el hajeb",)),
    ProvinceSpec("FMK", "FMK-IFR", "Ifrane", "إفران", ("ifrane", "azrou")),
    ProvinceSpec("FMK", "FMK-MYC", "Moulay Yacoub", "مولاي يعقوب", ("moulay yacoub",)),
    ProvinceSpec("FMK", "FMK-SEF", "Sefrou", "صفرو", ("sefrou",)),
    ProvinceSpec("FMK", "FMK-BOU", "Boulemane", "بولمان", ("boulemane", "missour")),
    ProvinceSpec("FMK", "FMK-TAO", "Taounate", "تاونات", ("taounate",)),
    ProvinceSpec("FMK", "FMK-TAZ", "Taza", "تازة", ("taza",)),
    # 4. Rabat-Salé-Kénitra (7)
    ProvinceSpec("RSK", "RSK-RBT", "Rabat", "الرباط", ("rabat",)),
    ProvinceSpec("RSK", "RSK-SAL", "Salé", "سلا", ("sale",)),
    ProvinceSpec("RSK", "RSK-SKT", "Skhirate-Témara", "الصخيرات-تمارة", ("temara", "skhirat", "skhirate")),
    ProvinceSpec("RSK", "RSK-KEN", "Kénitra", "القنيطرة", ("kenitra",)),
    ProvinceSpec("RSK", "RSK-KHM", "Khémisset", "الخميسات", ("khemisset", "tiflet")),
    ProvinceSpec("RSK", "RSK-SKC", "Sidi Kacem", "سيدي قاسم", ("sidi kacem",)),
    ProvinceSpec("RSK", "RSK-SSL", "Sidi Slimane", "سيدي سليمان", ("sidi slimane",)),
    # 5. Béni Mellal-Khénifra (5)
    ProvinceSpec("BMK", "BMK-BML", "Béni Mellal", "بني ملال", ("beni mellal", "zaouiat cheikh")),
    ProvinceSpec("BMK", "BMK-AZI", "Azilal", "أزيلال", ("azilal",)),
    ProvinceSpec("BMK", "BMK-FBS", "Fquih Ben Salah", "الفقيه بن صالح", ("fquih ben salah", "souk sebt")),
    ProvinceSpec("BMK", "BMK-KHN", "Khénifra", "خنيفرة", ("khenifra",)),
    ProvinceSpec("BMK", "BMK-KHG", "Khouribga", "خريبكة", ("khouribga", "oued zem")),
    # 6. Casablanca-Settat (9)
    ProvinceSpec("CSK", "CSK-CAS", "Casablanca", "الدار البيضاء", ("casablanca", "casa", "dar el beida", "hay hassani", "ain sebaa", "sidi bernoussi", "maarif", "anfa", "roches noires", "ben msick", "moulay rachid", "al fida")),
    ProvinceSpec("CSK", "CSK-MOH", "Mohammédia", "المحمدية", ("mohammedia",)),
    ProvinceSpec("CSK", "CSK-ELJ", "El Jadida", "الجديدة", ("el jadida", "jorf lasfar", "azemmour", "bir jdid")),
    ProvinceSpec("CSK", "CSK-NOU", "Nouaceur", "النواصر", ("nouaceur", "bouskoura", "dar bouazza")),
    ProvinceSpec("CSK", "CSK-MED", "Médiouna", "مديونة", ("mediouna", "tit mellil")),
    ProvinceSpec("CSK", "CSK-BSL", "Benslimane", "بن سليمان", ("benslimane", "bouznika")),
    ProvinceSpec("CSK", "CSK-BER", "Berrechid", "برشيد", ("berrechid", "had soualem")),
    ProvinceSpec("CSK", "CSK-SET", "Settat", "سطات", ("settat",)),
    ProvinceSpec("CSK", "CSK-SBN", "Sidi Bennour", "سيدي بنور", ("sidi bennour",)),
    # 7. Marrakech-Safi (8)
    ProvinceSpec("MSF", "MSF-MAR", "Marrakech", "مراكش", ("marrakech", "marrakesh")),
    ProvinceSpec("MSF", "MSF-CHI", "Chichaoua", "شيشاوة", ("chichaoua",)),
    ProvinceSpec("MSF", "MSF-HAO", "Al Haouz", "الحوز", ("al haouz", "tahannaout")),
    ProvinceSpec("MSF", "MSF-KEL", "El Kelâa des Sraghna", "قلعة السراغنة", ("kelaa des sraghna", "kelaat sraghna", "el kelaa")),
    ProvinceSpec("MSF", "MSF-ESS", "Essaouira", "الصويرة", ("essaouira",)),
    ProvinceSpec("MSF", "MSF-REH", "Rehamna", "الرحامنة", ("rehamna", "benguerir")),
    ProvinceSpec("MSF", "MSF-SAF", "Safi", "آسفي", ("safi",)),
    ProvinceSpec("MSF", "MSF-YOU", "Youssoufia", "اليوسفية", ("youssoufia",)),
    # 8. Drâa-Tafilalet (5)
    ProvinceSpec("DTF", "DTF-ERR", "Errachidia", "الرشيدية", ("errachidia",)),
    ProvinceSpec("DTF", "DTF-OUA", "Ouarzazate", "ورزازات", ("ouarzazate",)),
    ProvinceSpec("DTF", "DTF-MID", "Midelt", "ميدلت", ("midelt",)),
    ProvinceSpec("DTF", "DTF-TIN", "Tinghir", "تنغير", ("tinghir",)),
    ProvinceSpec("DTF", "DTF-ZAG", "Zagora", "زاكورة", ("zagora",)),
    # 9. Souss-Massa (6)
    ProvinceSpec("SMA", "SMA-AGA", "Agadir Ida-Outanane", "أكادير إداوتنان", ("agadir", "ida outanane")),
    ProvinceSpec("SMA", "SMA-INZ", "Inezgane-Aït Melloul", "إنزكان-آيت ملول", ("inezgane", "ait melloul")),
    ProvinceSpec("SMA", "SMA-CHT", "Chtouka-Aït Baha", "شتوكة-آيت باها", ("chtouka", "biougra")),
    ProvinceSpec("SMA", "SMA-TAR", "Taroudant", "تارودانت", ("taroudant",)),
    ProvinceSpec("SMA", "SMA-TIZ", "Tiznit", "تيزنيت", ("tiznit",)),
    ProvinceSpec("SMA", "SMA-TAT", "Tata", "طاطا", ("tata",)),
    # 10. Guelmim-Oued Noun (4)
    ProvinceSpec("GON", "GON-GUE", "Guelmim", "كلميم", ("guelmim",)),
    ProvinceSpec("GON", "GON-ASS", "Assa-Zag", "آسا-الزاك", ("assa zag",)),
    ProvinceSpec("GON", "GON-TAN", "Tan-Tan", "طانطان", ("tan tan", "tantan")),
    ProvinceSpec("GON", "GON-SIF", "Sidi Ifni", "سيدي إفني", ("sidi ifni",)),
    # 11. Laâyoune-Sakia El Hamra (4)
    ProvinceSpec("LSH", "LSH-LAA", "Laâyoune", "العيون", ("laayoune",)),
    ProvinceSpec("LSH", "LSH-BOU", "Boujdour", "بوجدور", ("boujdour",)),
    ProvinceSpec("LSH", "LSH-TAR", "Tarfaya", "طرفاية", ("tarfaya",)),
    ProvinceSpec("LSH", "LSH-ESM", "Es-Semara", "السمارة", ("es semara", "smara")),
    # 12. Dakhla-Oued Ed-Dahab (2)
    ProvinceSpec("DOD", "DOD-OED", "Oued Ed-Dahab", "وادي الذهب", ("dakhla", "oued ed dahab")),
    ProvinceSpec("DOD", "DOD-AOU", "Aousserd", "أوسرد", ("aousserd",)),
)


def _norm(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^\w\u0600-\u06FF]+", " ", stripped.lower())
    return " ".join(cleaned.split())


def resolve_location(text: str | None) -> tuple[str | None, str | None]:
    """Return (region_code, province_code) matching a raw location/title string."""
    if not text:
        return (None, None)
    haystack = f" {_norm(text)} "

    # Detect explicit region name first so region-only strings (e.g. "Marrakech-Safi")
    # are not misattributed to the capital province ("Marrakech").
    matched_region: tuple[int, str, RegionSpec] | None = None
    for reg in REGIONS:
        for cand in (reg.name_fr, reg.name_ar, *reg.aliases):
            token = _norm(cand)
            if token and f" {token} " in haystack:
                score = len(token)
                if matched_region is None or score > matched_region[0]:
                    matched_region = (score, token, reg)

    province_haystack = haystack
    if matched_region is not None:
        province_haystack = haystack.replace(f" {matched_region[1]} ", " ")

    best_province: tuple[int, ProvinceSpec] | None = None
    for prov in PROVINCES:
        candidates = (prov.name_fr, prov.name_ar, *prov.aliases)
        for cand in candidates:
            token = _norm(cand)
            if token and f" {token} " in province_haystack:
                score = len(token)
                if best_province is None or score > best_province[0]:
                    best_province = (score, prov)
    if best_province is not None:
        return (best_province[1].region_code, best_province[1].code)

    if matched_region is not None:
        return (matched_region[2].code, None)

    return (None, None)
