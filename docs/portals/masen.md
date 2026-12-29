# MASEN (`masen`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `unreachable`
- **PMMP Overlap:** `unknown_gated` (dedicated portal timed out; `www.masen.ma` has no local listings)
- **Connector Recommendation:** `blocked_manual_or_auth` (re-audit `masen.local-trust.com` later or inspect via `httpx` with higher timeout / Morocco egress)

## Entry & Endpoints
- **Corporate Site:** `https://www.masen.ma/` (HTTP 200; footer link `"Appels d'offres"` points to Local-Trust)
- **Procurement Portal:** `https://masen.local-trust.com/?page=entreprise.EntrepriseHome&goto=`

## Tech Stack & Pagination
- **Stack:** `www.masen.ma` is Drupal (FORNET); `masen.local-trust.com` URL pattern (`?page=entreprise.EntrepriseHome&goto=`) matches ATEXO / Local-Trust e-procurement.
- **Counts Observed:** Unobserved (`ERR_CONNECTION_TIMED_OUT`).

## Field Map
- Unobserved due to connection timeout on `masen.local-trust.com`.

## DCE & Gates
- **Gates / Errors:** `https://masen.local-trust.com/?page=entreprise.EntrepriseHome&goto=` failed with `net::ERR_CONNECTION_TIMED_OUT` (10,000 ms navigation timeout exceeded).

## Verified Samples
- None accessible during audit.
