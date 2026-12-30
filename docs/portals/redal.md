# Redal (`redal`)

- **Tier:** T3 Utilities / Gov
- **Audit Date:** 2026-12-28 (re-checked 2026-12-30)
- **Status:** `captcha_gated` *(was `active_hybrid`; HTTP 403 `cf-mitigated: challenge` / Cloudflare Turnstile observed on 2026-12-30)*
- **PMMP Overlap:** `partial_overlap` (standard Redal tenders e.g. `58/2026/C` publish actively on PMMP [34 matches]; delegated-management audit notices `03/AD/2026` & `02/AD/2026` were absent from PMMP)
- **Connector Recommendation:** `httpx_lxml` (single flat Drupal page + `resultats-appels-doffres` with direct PDF links & awardee names; dedup against PMMP)

## Entry & Endpoints
- **Listing URL:** `https://www.redal.ma/fr/media/appels-doffres/avis-appels-doffres-cours`
- **Parent Section:** `https://www.redal.ma/fr/media/appels-doffres`
- **Results / Awards URL:** `https://www.redal.ma/fr/media/appels-doffres/resultats-appels-doffres`

## Tech Stack & Pagination
- **Stack:** Drupal CMS (Veolia custom theme `veo_site`, server-rendered HTML)
- **Counts Observed:** 127 `Date de remise` entries on active page (`15-02-2023` to `05-10-2026`, including 5 entries dated 2026); 169 links on results page (`Date d'affichage` up to `18-12-2026`).
- **Pagination:** None (`hasPager: 0`, all entries rendered inline on one page).

## Field Map
- **Listing (inline, no HTML detail page):** Reference + title/object (and lot breakdown), `Date de l'insertion`, `Date de remise`, short reference label, document links (`Avis de presse` PDF, `Avis modificatif`/`report`/`annulation`/`Eclaircissement` PDFs, plus `Cahier des charges` ZIP & `Avis d'information` DOCX on 2023–2025 entries). Buyer (Redal), estimation, and caution are not separate HTML fields.
- **Results:** Reference, title, `Date d'affichage`, direct `resultat definitif` PDF links (filenames often include awardee, e.g. `A.O 44-2026-E STE ECTE.pdf`).

## DCE & Gates
- **DCE Flow:** Direct static file links under `/sites/g/files/dvc3366/files/document/...` without login or CAPTCHA. Older 2023–2025 notices include direct `.zip` DCEs; 2026 notices post press/modificatif PDFs locally and note that notices/DCEs remain accessible on PMMP (banner mentions PMMP without a clickable link).
- **Gates / Errors:** Dismissible cookie consent modal; minor 404 on mobile `Logo.jpg`.

## Verified Samples
- `AO N° 03/AD/2026` (Insertion `11-08-2026`, Remise `21-09-2026`, not on PMMP): *Réalisation d’une mission d’audit du rendement du réseau de distribution d’eau potable exploité par Redal dans le périmètre de la Gestion Déléguée.*
- `AO N° 02/AD/2026` (Insertion `11-08-2026`, Remise `21-09-2026` / reported `05-10-2026`, not on PMMP): *Réalisation d’une mission d’audit du rendement du réseau de distribution d’électricité exploité par Redal.*
