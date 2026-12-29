# ONDA — Aéroports du Maroc (`onda`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `captcha_gated`
- **PMMP Overlap:** `unknown_gated` (not audited behind Cloudflare WAF; verify on PMMP separately if needed)
- **Connector Recommendation:** `blocked_manual_or_auth` (Cloudflare bot-verification challenge returns HTTP 403; do not bypass)

## Entry & Endpoints
- **Tested URL:** `https://www.onda.ma/mobile/Je-suis-Professionnel/Appels-d'offres/Appels-d'offres-Achats`
- **Redirect / Gate Observed:** Redirected with `?__cf_chl_rt_tk=...` and returned **HTTP 403** (`"Vérification de sécurité en cours"`, `challenges.cloudflare.com`, Ray ID `a710586cdf44e3bc`).

## Tech Stack & Pagination
- **Stack:** Protected by Cloudflare WAF / Challenge; underlying CMS and pagination not reachable.
- **Counts Observed:** Unobserved (gated).

## Field Map
- Unobserved due to Cloudflare HTTP 403 challenge.

## DCE & Gates
- **Gates / Errors:** Cloudflare bot-verification challenge (`HTTP 403`). Per project rules, no bypass attempted; desktop/results URLs on `www.onda.ma` not probed behind the challenge.

## Verified Samples
- None accessible during audit.
