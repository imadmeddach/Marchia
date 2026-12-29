# CDG — Caisse de Dépôt et de Gestion (`cdg`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `unreachable`
- **PMMP Overlap:** `unknown_gated` (`safakat.cdg.ma` timed out; `www.cdg.ma` & `madaef.ma` host no local listings)
- **Connector Recommendation:** `blocked_manual_or_auth` (re-audit `safakat.cdg.ma` later with higher timeout / Morocco egress; URL pattern matches Atexo PRADO)

## Entry & Endpoints
- **Corporate Site:** `https://www.cdg.ma/fr` (HTTP 200; footer `"Safakat"` links to `safakat.cdg.ma`)
- **Subsidiary Madaëf:** `https://madaef.ma/call-off/` (HTTP 200; points to `https://safakat.cdg.ma/madaef`)
- **Procurement Portal:** `https://safakat.cdg.ma/?page=entreprise.EntrepriseHome&goto=` and `https://safakat.cdg.ma/madaef`

## Tech Stack & Pagination
- **Stack:** `www.cdg.ma` is Drupal; `madaef.ma` is WordPress 7.1.5; `safakat.cdg.ma` URL pattern (`?page=entreprise.EntrepriseHome&goto=`) matches Atexo e-procurement.
- **Counts Observed:** Unobserved (`ERR_CONNECTION_TIMED_OUT`).

## Field Map
- Unobserved due to connection timeout on `safakat.cdg.ma`.

## DCE & Gates
- **Gates / Errors:** Both `https://safakat.cdg.ma/?page=entreprise.EntrepriseHome&goto=` and `https://safakat.cdg.ma/madaef` failed with `net::ERR_CONNECTION_TIMED_OUT` (10,000 ms navigation timeout exceeded).

## Verified Samples
- None accessible during audit.
