# SRM Souss-Massa (`srm_sm`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `active_hybrid`
- **PMMP Overlap:** `partial_overlap` (publishes actively on PMMP under `SOCIETE REGIONALE MULTISERVICES SOUSS - MASSA SA` [e.g. `10013309`], while local PDF ref `AAO2600002` was not found on PMMP)
- **Connector Recommendation:** `httpx_lxml` (single WordPress HTML table + PDF text extraction needed because HTML titles are generic `"Avis d'appels d'offres"`; dedup against PMMP)

## Entry & Endpoints
- **Listing URL:** `https://www.srm-sm.ma/espace-fournisseur/avis-dappels-doffres-2/` (HTTP 200)

## Tech Stack & Pagination
- **Stack:** WordPress (`wp-content/uploads/...`, custom `srmsm-doc-table`)
- **Counts Observed:** 12 PDF notices (`12/08/2026` to `23/12/2026`).
- **Pagination:** None (all 12 rows on one page, year filter dropdown).

## Field Map
- **Listing Table:** `Description` (generic label *"Avis d'appels d'offres"*), `Date d’insertion`, `Lien` (*Consulter* PDF link). Actual tender ref/object/deadline live inside the linked PDF.

## DCE & Gates
- **DCE Flow:** Direct PDF links under `/wp-content/uploads/...` without login or CAPTCHA.
- **Gates / Errors:** None.

## Verified Samples
- `23/12/2026` — `https://www.srm-sm.ma/wp-content/uploads/2026/12/23-12-2026-Avis-AO.pdf`
- `02/09/2026` (`AAO2600002`, not on PMMP) — `https://www.srm-sm.ma/wp-content/uploads/2026/08/AAO2600002.pdf`
