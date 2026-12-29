# AMMPS — Agence Marocaine du Médicament et des Produits de Santé (`ammps`)

- **Tier:** T3 Utilities / Gov
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `delegates_to_pmmp` (0 local notices; explicitly routes all tenders and consultations to `https://www.marchespublics.gov.ma/`)
- **Connector Recommendation:** `skip_pmmp_covered`

## Entry & Endpoints
- **Listing Page:** `https://www.ammps.gov.ma/pages/appels_offres` (HTTP 200)

## Tech Stack & Pagination
- **Stack:** Server-rendered HTML (`meta[name="author"] = KSCORP`; Bootstrap 5 + DataTables CSS loaded, no table rendered)
- **Counts Observed:** 0 local notices.

## Field Map
- None (static regulatory & procurement info page citing Décret n° 2-22-431 with direct `<a href="https://www.marchespublics.gov.ma/">` link).

## DCE & Gates
- **DCE Flow:** Delegated to PMMP.
- **Gates / Errors:** Minor CSS MIME-type errors on `/css2-5` and `/css2-6`; no login or CAPTCHA.

## Verified Samples
- None on `ammps.gov.ma`.
