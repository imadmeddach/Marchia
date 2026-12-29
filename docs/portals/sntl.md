# SNTL (`sntl`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `unreachable`
- **PMMP Overlap:** `unknown_gated` (`digiflow.sntl.ma` failed DNS; `www.sntl.ma` hosts no tenders)
- **Connector Recommendation:** `blocked_manual_or_auth` (re-check `digiflow.sntl.ma` DNS/reachability later)

## Entry & Endpoints
- **Corporate Site:** `https://www.sntl.ma/` (top nav *Appels d'offres* links to `digiflow.sntl.ma`; `/e-docs` contains only transport/vignette forms)
- **Procurement Portal:** `https://digiflow.sntl.ma/` -> `net::ERR_NAME_NOT_RESOLVED`

## Tech Stack & Pagination
- **Stack:** Unobserved (`digiflow.sntl.ma` DNS failed).
- **Counts Observed:** 0 on `www.sntl.ma`; `digiflow.sntl.ma` unreachable.

## Field Map
- Unobserved.

## DCE & Gates
- **Gates / Errors:** `https://digiflow.sntl.ma/` failed with `net::ERR_NAME_NOT_RESOLVED`.

## Verified Samples
- None accessible during audit.
