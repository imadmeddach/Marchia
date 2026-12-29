# MEF — Ministère de l'Économie et des Finances (`mef`)

- **Tier:** T3 Utilities / Gov
- **Audit Date:** 2026-12-28
- **Status:** `unreachable`
- **PMMP Overlap:** `unknown_gated` (ministries normally publish on PMMP; site unreachable during audit)
- **Connector Recommendation:** `blocked_manual_or_auth` (re-check `www.finances.gov.ma` later; likely delegates to PMMP as a central ministry)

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
