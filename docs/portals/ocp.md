# OCP Group (`ocp`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `captcha_gated` / `unreachable`
- **PMMP Overlap:** `unknown_gated` (OCP historically operates its own supplier panel, not audited due to blocks)
- **Connector Recommendation:** `blocked_manual_or_auth` (Cloudflare bot challenge on `www.ocpgroup.ma`; connection refused on `supplier.ocpgroup.ma`)

## Entry & Endpoints
- **Supplier Portal:** `https://supplier.ocpgroup.ma/` -> `net::ERR_CONNECTION_REFUSED`
- **Corporate Site:** `https://www.ocpgroup.ma/` -> HTTP 403 Cloudflare challenge

## Tech Stack & Pagination
- **Stack:** Cloudflare WAF / bot protection on `www.ocpgroup.ma`.
- **Counts Observed:** Unobserved.

## Field Map
- Unobserved due to connection refusal and HTTP 403 Cloudflare gate.

## DCE & Gates
- **Gates / Errors:** `supplier.ocpgroup.ma` refused connections (`net::ERR_CONNECTION_REFUSED`); `www.ocpgroup.ma` returned HTTP 403 Cloudflare `"Vérification de sécurité en cours"` (Ray ID `a710592a1af9ec8e`). Not bypassed per project rules.

## Verified Samples
- None accessible during audit.
