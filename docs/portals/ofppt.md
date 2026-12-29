# OFPPT (`ofppt`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `unreachable`
- **PMMP Overlap:** `partial_overlap` / `full_overlap` (OFPPT actively publishes on PMMP; observed in PMMP `Telecom` search results)
- **Connector Recommendation:** `skip_pmmp_covered` (website unreachable; OFPPT tenders already appear on PMMP)

## Entry & Endpoints
- **Tested URLs:** `https://www.ofppt.ma/` (`net::ERR_CONNECTION_TIMED_OUT` after 20s) and `https://ofppt.ma/` (`net::ERR_NAME_NOT_RESOLVED`)

## Tech Stack & Pagination
- **Stack:** Unobserved.
- **Counts Observed:** Unobserved.

## Field Map
- Unobserved.

## DCE & Gates
- **Gates / Errors:** `https://www.ofppt.ma/` timed out; `https://ofppt.ma/` failed DNS resolution.

## Verified Samples
- None accessible during audit.
