# Bank Al-Maghrib (`bkam`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_independent` (public notices & PVs on `www.bkam.ma`; transactional `portailachats.bankalmaghrib.ma` is WAF + CAPTCHA/OTP login gated)
- **PMMP Overlap:** `exclusive_outside_pmmp` (0 matches on PMMP for `155/AOO/BKAM/2026`, `BKAM`, or `Bank Al-Maghrib` as buyer)
- **Connector Recommendation:** `httpx_lxml` (clean server-rendered eZ Publish HTML tables + direct Avis/PV PDFs on `www.bkam.ma`; do not scrape `portailachats.bankalmaghrib.ma`)

## Entry & Endpoints
- **Listing URL:** `https://www.bkam.ma/Achats/Appels-d-offres/Avis-d-appels-d-offres`
- **Results / PV URL:** `https://www.bkam.ma/Achats/Proces-verbaux/Resultat-des-appels-d-offres` *(note: `/Achats/Appels-d-offres/Proces-verbaux/Resultat-des-appels-d-offres` returns HTTP 404)*
- **Sibling Pages:** `/Achats/Appels-d-offres/Seances-d-ouverture-des-plis2`, `/Achats/Proces-verbaux/Visite-des-lieux`, `/Achats/Marches-attribues-aux-tres-petites-petites-et-moyennes-entreprises`
- **Transactional Portal (Gated):** `https://portailachats.bankalmaghrib.ma/` (redirects via F5 Shape/TSPD to `?page=entreprise.EntrepriseHome&goto=`)

## Tech Stack & Pagination
- **Stack:** `www.bkam.ma`: eZ Publish CMS (`/content/download/<id>/<attr>/version/<v>/file/...`), server-rendered HTML. `portailachats.bankalmaghrib.ma`: Atexo `ISS_PASSATION` behind F5 BIG-IP ASM WAF + TSPD.
- **Counts Observed:** 504 rows in `Avis-d-appels-d-offres` (back to 2023); `Resultat-des-appels-d-offres` covers 2019–2026 (375 links on page 1).
- **Pagination:** Avis listing is a single unpaginated `<table>`; Results are grouped by year and paginated per year block (`?limit=0&block=<hash>&offset=<n>`) at 50 items/page.

## Field Map
- **Listing Table:** `Référence du marché`, `Objet du marché`, `Date limite de dépôt des offres`, `Avis` (direct PDF link, rarely `.docx`). No separate HTML detail pages; estimation/caution/category live inside the Avis PDF.
- **Results / PV:** Paired PDFs per tender (`Extrait du PV de l'appel d'offres n°...` and `Résultats définitifs de l'appel d'offres n°...`), plus cancellations and TPME annual awards PDFs.

## DCE & Gates
- **DCE Flow:** Avis PDFs and PV/Result PDFs on `www.bkam.ma` download directly without login or CAPTCHA. Full DCE withdrawal/e-submission lives on `portailachats.bankalmaghrib.ma`, which requires CAPTCHA + email OTP login and blocks public `?page=entreprise.EntrepriseAdvancedSearch` routes with F5 BIG-IP ASM `"Request Rejected"`.
- **Gates / Errors:** Public `www.bkam.ma` pages have zero gates.

## Verified Samples
- `155/AOO/BKAM/2026` (Deadline `29/01/2027 à 10h00`): *La mise en place d’un prestataire pour l’expertise et le contrôle technique des bâtiments de la zone sud de Bank Al-Maghrib - Marché cadre de 5 ans*
- `149/AOO/BKAM/2026` (Deadline `28/01/2027 à 10h00`): *La réalisation de la prestation relative à l’étude et la conception des plans d'évacuation et d'intervention au niveau des sites à caractère social de Bank Al Maghrib*
