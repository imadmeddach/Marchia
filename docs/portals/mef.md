# MEF — Ministère de l'Économie et des Finances (`mef`)

- **Tier:** T3 Utilities / Gov
- **Audit Date:** 2026-12-28 (re-checked 2026-12-31)
- **Status:** `pmmp_delegated` *(site reached HTTP 200 on 2026-12-31; SharePoint table lists 566 historical entries ending `29/08/2023`, zero active notices)*
- **PMMP Overlap:** `full_overlap` (MEF now publishes current tenders directly on PMMP)
- **Connector Recommendation:** `skip_pmmp_covered` (legacy 2023 SharePoint archive only)

## Entry & Endpoints
- **Tested Listing URL:** `https://www.finances.gov.ma/fr/vous-orientez/Pages/appels-offres.aspx` -> `net::ERR_NAME_NOT_RESOLVED`
- **Root URL:** `https://www.finances.gov.ma/` -> 10s navigation timeout (`net::ERR_ABORTED`)

## Tech Stack & Pagination
- **Stack:** Unobserved (`.aspx` / `/Pages/` URL pattern suggests SharePoint, unconfirmed due to DNS failure).
- **Counts Observed:** Unobserved.

## Field Map
- Unobserved due to network failure.

## DCE & Gates
- **Gates / Errors:** DNS resolution failure (`net::ERR_NAME_NOT_RESOLVED`) on listing URL and timeout on root domain.

## Verified Samples
- None accessible during audit.
