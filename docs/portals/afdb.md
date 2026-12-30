# AfDB — African Development Bank (`afdb`)

- **Tier:** T4 Multilateral Donors
- **Audit Date:** 2026-12-28
- **Status:** `active_independent` (donor notices + procurement plans; Moroccan IFBs often cross-reference PMMP)
- **PMMP Overlap:** `partial_overlap` (PPMs, AGPMs, and AfDB awards are AfDB-native; Moroccan APPM/IFB notices often route bid submission/DAO to `www.marchespublics.gov.ma`)
- **Connector Recommendation:** `httpx_lxml` (clean Drupal Views GET URL `?tid=332&page=N` + RSS feed `/procurement.xml` + direct `.pdf`/`.xlsx` downloads)

## Entry & Endpoints
- **Filtered Listing URL (Morocco `tid=332`):** `https://www.afdb.org/en/projects-and-operations/procurement?title=&tid=332&tid_1=All`
- **Detail URL Pattern:** `https://www.afdb.org/en/documents/<slug>`
- **Public RSS/XML Feed:** `https://www.afdb.org/en/projects-and-operations/procurement.xml`

## Tech Stack & Pagination
- **Stack:** Server-rendered Drupal CMS (Drupal Views exposed GET filters).
- **Counts Observed:** 154 total Morocco items (`Displaying 1 - 18 of 154`; combines `PPM`, `AGPM`, `APPM`, and `Attribution de marchés`).
- **Pagination:** `?page=0..8` (0-indexed), **18** items/page.

## Field Map
- **Listing Cards:** `Publication Date`, `Title` (prefix indicates notice type: `PPM`, `AGPM`, `APPM`, `Attribution de marchés`). No deadline, ID, or agency column on listing.
- **Detail Page:** `Title`, `Publication Date`, inline `Summary Text` (often includes borrower agency, ref, and PMMP URL), `Download PDF` / `.xlsx` direct attachment link under `/sites/default/files/documents/project-related-procurement/`, `Related Sections` tags (sector, country, procurement type), `Last updated`. Structured deadline & project ID live inside the PDF/XLSX.

## DCE & Gates
- **DCE Flow:** Notice PDFs and PPM `.xlsx` spreadsheets download directly without login or CAPTCHA. Borrower bid submission/DAO retrieval for Moroccan tenders is routed to `www.marchespublics.gov.ma`.
- **Gates / Errors:** None on initial browse; Cloudflare (`cf-mitigated: challenge`, HTTP 403) intermittently rate-limits automated `httpx` requests (connector handles 403 gracefully without bypassing).

## Verified Samples
- `ppm-maroc-programme-dextension-modernisation-99035` (`30-Nov-2026`, direct `.xlsx`): *PPM - Maroc - Programme d’extension et de modernisation des infrastructures aéroportuaires du Maroc (simplifié) - PEMIA*
- `appm-maroc-assistance-technique-liee-la-conduite-de-changement-dans-le-cadre-de-la-revision-du-systeme-dinformation-um40` (`21-Apr-2026`, ref `03/2026/CDC_PTD`, routes DAO to `marchespublics.gov.ma`): *APPM - Maroc - Assistance technique liée à la conduite de changement dans le cadre de la révision du système d’information...*
