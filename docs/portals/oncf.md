# ONCF (`oncf`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `delegates_to_pmmp` (explicitly states all tenders are consulted/downloaded on `https://www.marchespublics.gov.ma/`)
- **Connector Recommendation:** `skip_pmmp_covered` (already ingested via `pmmp_ao` / `pmmp_bdc`; optionally cache static procurement governance PDFs from `Documents-achats`)

## Entry & Endpoints
- **Tenders Page:** `https://oncf.ma/fr/entreprise/fournisseurs/appels-d-offres` (`https://www.oncf.ma/` redirects to `https://oncf.ma/fr`)
- **Related Pages:** `https://oncf.ma/fr/Entreprise/Fournisseurs/Nos-achats`, `https://oncf.ma/fr/Entreprise/Fournisseurs/Documents-achats`, `https://oncf.ma/fr/entreprise/fournisseurs/charte-achats`

## Tech Stack & Pagination
- **Stack:** Next.js (`/_next/static/`, `/_next/image`)
- **Counts Observed:** 0 tender listings on `oncf.ma`.

## Field Map
- None (page only directs bidders to PMMP).

## DCE & Gates
- **DCE Flow:** Tender DCEs are hosted on `marchespublics.gov.ma`. General governance PDFs (Règlement Achat, CCG, Rectificatifs, Programme Prévisionnel) are directly downloadable on `Documents-achats` without login or CAPTCHA.
- **Gates / Errors:** None.

## Verified Samples
- None on `oncf.ma` (all ONCF tenders live on PMMP).
