# Groupe Al Omrane (`al_omrane`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `full_overlap` (centralized table rows link directly via `data-href` to `www.marchespublics.gov.ma` `ref=` / `refConsultation=`)
- **Connector Recommendation:** `skip_pmmp_covered` (already covered by PMMP; no standalone DCE or fields outside PMMP)

## Entry & Endpoints
- **Listing URL:** `https://www.alomrane.gov.ma/Eservices/Appels-d-offres` (Arabic: `/ar/الخدمات/طلبات-العروض`; regional subsidiary pages link back here)
- **Livrable Filter URL:** `https://www.alomrane.gov.ma/Eservices/Appels-d-offres?activity=*&city=*&affiliate=&st%5B%5D=1&offset=0&search=`
- **Results / PV URL:** None (only `Livrable` status filter for past consultations).

## Tech Stack & Pagination
- **Stack:** Symfony + eZ Publish / eZ Platform (`bundles/omranesocle`, `/content/download/`)
- **Counts Observed:** 6 `En cours` rows (all `Al Omrane Beni Mellal Khenifra`, incl. 1 `Programme prévisionnel`); 20 `Livrable` rows on `offset=0`.
- **Pagination:** `?offset=N` query parameter.

## Field Map
- **Listing Table:** `Organisme`, `Intitulé`, `Type De Marché`, `Date limite`, `Informations`, `Etat`. Filters: `Activités`, `Ville`, `Filiale`, `Etat`. No tender reference column in HTML (`ref` is inside row `data-href`).
- **Detail Page:** None on `alomrane.gov.ma` (row clicks open `marchespublics.gov.ma`).

## DCE & Gates
- **DCE Flow:** Hosted on PMMP. Three governance PDFs (`Règlement des marchés`, `Charte du bon payeur`, `Liste des entreprises exclues`) are direct downloads on `/Eservices/Appels-d-offres`.
- **Gates / Errors:** `En cours` row `data-href` values use `agent.TableauDeBord&ref=<id>` on PMMP, which redirects to `AUTHENTIFICATION ACHETEUR` login (`agent.AgentHome`); public enterprise search on PMMP holds the same tenders without auth.

## Verified Samples
- `ref=1070948` (`Al Omrane Beni Mellal Khenifra`, `04/01/2027 À 10:00`): *TRAVAUX D’EQUIPEMENT DE L’OPERATION AL FILLINE CENTRE ZAOUIT ECHEIKH - PROVINCE BENI MELLAL-*
- `ref=1070832` (`Al Omrane Beni Mellal Khenifra`, `30/12/2026 À 14:00`): *TRAVAUX DE CONSTRUCTION D’UNE NOUVELLE CITE UNIVERSITAIRE A BENI MELLAL*
