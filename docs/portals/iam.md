# Maroc Telecom — IAM (`iam`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28 (re-checked 2026-12-30)
- **Status:** `active_independent` *(intermittent HTTP 403 `cf-mitigated: challenge` from Cloudflare observed on 2026-12-30; connector skips challenge responses gracefully)*
- **PMMP Overlap:** `exclusive_outside_pmmp` (0 buyer entries and 0 tenders on PMMP for `Maroc Telecom` / `Itissalat Al-Maghrib` / `PR639457`)
- **Connector Recommendation:** `httpx_lxml` (Liferay server-rendered HTML cards + detail pages `/w/...`; high-value exclusive private/telecom buyer)

## Entry & Endpoints
- **Listing URL:** `https://www.iam.ma/groupe-maroc-telecom/appels-d-offres`
- **Detail URL Pattern:** `https://www.iam.ma/w/<slug>`

## Tech Stack & Pagination
- **Stack:** Liferay Portal (`/w/...`)
- **Counts Observed:** `20 Résultats` shown on current filtered view; pager runs `1, 2, 3 ... 91` (6 cards/page on page 1) with year filter (`2026`, `2025`).
- **Pagination:** Numbered Liferay pagination (`1..91`).

## Field Map
- **Listing Cards:** Card title (procedure type + reference), `Référence` (subject text), `Date limite`, `Plus de détails` link.
- **Detail Page (`/w/...`):** Full notice text including procedure, reference, subject, deadline, and `@iam.ma` contact emails.

## DCE & Gates
- **DCE Flow:** No public DCE file download; detail pages instruct bidders to request the cahier des charges via `@iam.ma` email contacts. No login or CAPTCHA on listing/detail pages.
- **Gates / Errors:** One sampled detail page (`.../cou/env-copier-`) rendered full notice text cleanly despite returning an HTTP `503` status code in network telemetry (handle `503` with non-empty body check or fallback).

## Verified Samples
- `PR639457/COU/CR` (Deadline `22/01/2027`): *MAROC TELECOM - AVIS D’APPEL D’OFFRES OUVERT : PR639457/COU/CR — La Refonte des plateformes EIR et ADC*
- `N° PR641147/BA` (Deadline `15/01/2027`): *MAROC TELECOM - AVIS D’APPEL D’OFFRES OUVERT : N° PR641147/BA — LOCATION DE LONGUE DUREE DES VEHICULES DE CONDUITE INTERIEURE*
