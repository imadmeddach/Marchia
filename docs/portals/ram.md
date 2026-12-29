# Royal Air Maroc (`ram`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_independent`
- **PMMP Overlap:** `exclusive_outside_pmmp` (operational tenders `DOSSIER_4136` / `AO_3056` absent from PMMP; only 1 architectural contest `M3/RAM` found under `ROYAL AIR MAROC` on PMMP)
- **Connector Recommendation:** `httpx_lxml` (public JAGGAER `.si` / `publicRfqSummaryReport.do` endpoints require no login for metadata & attachment manifests; DCE files require supplier login)

## Entry & Endpoints
- **Login / Home:** `https://ram-esourcing.royalairmaroc.com/` (redirects to `/web/login.html`)
- **Active Listing URL:** `https://ram-esourcing.royalairmaroc.com/esop/toolkit/opportunity/current/list.si?reset=true&resetstored=true`
- **Past Listing URL:** `https://ram-esourcing.royalairmaroc.com/esop/toolkit/opportunity/past/list.si?reset=true&resetstored=true`
- **Detail URL Pattern:** `https://ram-esourcing.royalairmaroc.com/esop/toolkit/opportunity/current/<id>/detail.si`
- **Public RFQ Summary Popup:** `https://ram-esourcing.royalairmaroc.com/esop/toolkit/negotiation/rfq/publicRfqSummaryReport.do?rfqId=<rfqId>`
- **Results / PV URL:** None publicly available (`Anciennes opportunités` lists past headers without winners/amounts).

## Tech Stack & Pagination
- **Stack:** JAGGAER eSourcing (`Powered by JAGGAER`, `/esop/guest/...` and `/esop/toolkit/...` `.si`/`.do`)
- **Counts Observed:** 11 active notices (`Opportunités en cours`); 784 past notices (`Anciennes opportunités`).
- **Pagination:** Active: single page. Past: **100** items/page (8 pages).

## Field Map
- **Listing:** Row `#`, `Type de procédure`, `Organisation Acheteur` (`Royal Air Maroc`, `RAM Handling`), `Titre du dossier`, `Catégorie de travaux` (`Services`, `Fournitures`, `Travaux`), `Date limite d'affichage`.
- **Detail (`detail.si`):** `Code du dossier`, `Titre du dossier`, `Description`, `Notes`, `Catégorie de travaux`, `Type de procédure`, `Date limite d'affichage`, `Montant estimé du contrat` (blank on sampled tenders), `Lots publiés`, `Données de la structure achat` (`Organisation Acheteur`, `Contact`, `E-mail`).
- **RFQ Summary (`publicRfqSummaryReport.do`):** `Organisation Acheteur`, RFQ `Code`, `Description courte`, `Statut de la RFQ`, `Devise événement` (`MAD`), `Publication`, `Limite remise des offres`, `Stratégie d'attribution`, `Pièce jointe` manifest (filenames + KB sizes), `Structure de la RFQ`.

## DCE & Gates
- **DCE Flow:** `publicRfqSummaryReport.do` summary PDF is publicly downloadable without login, but `Pièce jointe` files (CPS/CCAP/RC) are non-clickable text until registered/authenticated (`auth_required` for actual DCE download/bidding). Free registration at `/esop/guest/go/public/registration?country=MA&locale=fr_FR`.
- **Gates / Errors:** Minor non-blocking JS console errors in `remote.js` / `esop.jsp`; no CAPTCHA on public listing/detail views.

## Verified Samples
- `DOSSIER_4136` / `RFQ AO_3056` (`/current/9698/detail.si`, deadline `28/12/2026 15:00`): *AO- Hébergement et infogérance cloud de RAM handling* (`RAM Handling`)
- `DOSSIER_4056` / `RFQ AO_3007` (`/current/9692/detail.si`, deadline `30/12/2026 12:00`): *AO Catering Crew CAI* (`Royal Air Maroc`)
