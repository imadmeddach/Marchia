# Tanger Med — TMSA & Subsidiaries (`tangermed`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_hybrid`
- **PMMP Overlap:** `partial_overlap` (`TMSA` tenders e.g. `TMSA_AOO_22_26` appear on PMMP [23 matches]; subsidiary tenders like `MEDHUB_AO_09_26` were not found on PMMP)
- **Connector Recommendation:** `httpx_lxml` (clean WordPress server-rendered HTML table; scrape first few pages since newest notices are at the top; dedup `TMSA_*` against PMMP)

## Entry & Endpoints
- **Listing URL:** `https://www.tangermed.ma/fr/appels-doffres/` (`?paged=N` redirects to `/fr/appels-doffres/page/N/`)
- **Detail URL Pattern:** None (row links go straight to DCE form `/fr/formulaire-de-soumission/?idAppelOffre=<id>`)
- **Supplier Portal (Login-Gated):** `https://portailachats.tangermed.ma/OA_HTML/AppsLocalLogin.jsp?langCode=F` (Oracle EBS)
- **Results / PV URL:** None dedicated (only occasional `adjugé` status tags in main table without winner/amount)

## Tech Stack & Pagination
- **Stack:** WordPress (`wp-content/themes/tmsa`) for public listings/form; Oracle E-Business Suite for supplier portal.
- **Counts Observed:** 1,870 total notices across 312 pages (back to 2019; many historical rows retain `Statut: ouvert`).
- **Pagination:** WordPress `/fr/appels-doffres/page/N/`, **6** rows per page.

## Field Map
- **Listing Table (4 columns):** `Référence` (prefix encodes subsidiary: `MEDHUB_`, `TMSA_`, `TMU-`, `TMPA_`, `FTM_`), `Objet`, `Date limite de remise des plis`, `Statut` (`ouvert` / `adjugé`). No category, estimation, caution, or publication date.
- **Detail Page:** None.

## DCE & Gates
- **DCE Flow:** Anonymous form at `/fr/formulaire-de-soumission/?idAppelOffre=<id>` requiring `Raison sociale *`, `ICE *`, `Nom *`, `Prénom *`, `Adresse e-mail *`, and CGU checkbox. No CAPTCHA or login on the form; `portailachats.tangermed.ma` requires login.
- **Gates / Errors:** Cookie banner; no detail page.

## Verified Samples
- `MEDHUB_AO_09_26` (`idAppelOffre=44640`, not on PMMP): *ÉTUDES D’EXÉCUTION ET TRAVAUX DE RÉAMÉNAGEMENT DES BUREAUX MEDHUB – SECTEURS 4-3 DU TMPC AU PORT TANGER MED*
- `MEDHUB_AO_08_26`: *MAINTENANCE PRÉVENTIVE ET CORRECTIVE DES QUAIS NIVELEURS, PORTES INDUSTRIELLES ET PORTAILS COULISSANTS AU NIVEAU DES ZONES ZFL ET ZAEF.*
