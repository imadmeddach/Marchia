# ONSSA (`onssa`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `delegates_to_pmmp` (local WordPress table contains only a 2023 dummy test row; ONSSA publishes on PMMP)
- **Connector Recommendation:** `skip_pmmp_covered`

## Entry & Endpoints
- **Hidden Listing URL:** `https://www.onssa.gov.ma/appels-doffres/` (HTTP 200; not linked in main navigation, found via WordPress search)

## Tech Stack & Pagination
- **Stack:** WordPress + jQuery DataTables (`#appel_doffre`)
- **Counts Observed:** 1 dummy test row (`03/01/2023`, Désignation: `aaaaa`, empty `href=""` on dossier link).

## Field Map
- **Table Columns:** `Date d’ouverture`, `Désignation`, `Dossier d'appel d'offre`, `Lien vers le portail des Marchés Publics`.

## DCE & Gates
- **DCE Flow:** Unpopulated; ONSSA tenders are published on PMMP.
- **Gates / Errors:** None.

## Verified Samples
- None (only 2023 dummy row `aaaaa`).
