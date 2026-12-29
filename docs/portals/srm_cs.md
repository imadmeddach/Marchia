# SRM Casablanca-Settat & Lydec (`srm_cs`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `delegates_to_pmmp` (explicitly states active tenders are published on PMMP)
- **Connector Recommendation:** `skip_pmmp_covered`

## Entry & Endpoints
- **Legacy Lydec:** `https://www.lydec.ma/` -> redirects to `https://client.lydec.ma/site/` (no tenders; links to `http://www.srm-cs.ma/`)
- **SRM Casablanca-Settat Tenders Page:** `https://www.srm-cs.ma/appels-offres/`
- **Provisional Program:** `https://www.srm-cs.ma/marches-prev/` -> `https://www.srm-cs.ma/marches/`

## Tech Stack & Pagination
- **Stack:** Server-rendered site; *Consultations en cours* and *Résultats des appels d’offres* cards contain no links.
- **Counts Observed:** 0 active local tender notices.

## Field Map
- Only the 2026 *Programme prévisionnel des marchés* is hosted on `/marches/`.

## DCE & Gates
- **DCE Flow:** Delegated to PMMP.
- **Gates / Errors:** None.

## Verified Samples
- None on `srm-cs.ma`.
