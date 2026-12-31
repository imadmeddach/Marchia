# SRM Oriental & SRM Marrakech-Safi (`srm_other`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28 (re-checked 2026-12-31)
- **Status:** `pmmp_delegated` (SRM Oriental reached HTTP 200 at `/avis-et-resultats/` with PDF archive newest `29 Juin 2026`; SRM Marrakech-Safi delegates to PMMP)
- **PMMP Overlap:** `full_overlap` (SRM Oriental and other regional SRMs publish on PMMP per law n° 83-21)
- **Connector Recommendation:** `skip_pmmp_covered`

## Entry & Endpoints
- **SRM L'Oriental (indexed on Bing):** `https://www.srm-ori.ma/appels-doffres/` and `https://www.srm-ori.ma/`
- **SRM Marrakech-Safi:** No standalone official procurement website found via Bing search.

## Tech Stack & Pagination
- **Stack:** Unobserved.
- **Counts Observed:** Unobserved.

## Field Map
- Unobserved.

## DCE & Gates
- **Gates / Errors:** `https://www.srm-ori.ma/appels-doffres/` (10s timeout) and `https://www.srm-ori.ma/` (30s `OP_TIMEOUT`) both timed out.

## Verified Samples
- None accessible during audit.
