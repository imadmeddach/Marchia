# EBRD — ECEPP (`ebrd`)

- **Tier:** T4 Multilateral Donors
- **Audit Date:** 2026-12-28
- **Status:** `active_independent` (public notices; `auth_required` for document download)
- **PMMP Overlap:** `exclusive_outside_pmmp` (EBRD-financed notices published on ECEPP)
- **Connector Recommendation:** `httpx_lxml` (single HTML response at `noticeSearchResults.html?locale=en` embeds all rows; filter client-side for `Morocco` or `"Morocco:"` prefix)

## Entry & Endpoints
- **Listing URL:** `https://ecepp.ebrd.com/delta/noticeSearchResults.html?locale=en` *(root `https://ecepp.ebrd.com/` auto-redirects by browser locale)*
- **Detail URL Pattern:** `https://ecepp.ebrd.com/delta/viewNotice.html?displayNoticeId=<id>`
- **Respond / Docs URL:** `https://ecepp.ebrd.com/respond/<code>`

## Tech Stack & Pagination
- **Stack:** WordPress + Elementor landing site; `/delta/` portal is a Java/JSP app (Delta eSourcing / BiP Solutions) using jQuery DataTables over the full HTML table. No JSON or RSS API observed.
- **Counts Observed:** 85 Morocco entries (filtered from 4,219 total rows via `#keyword`); 0 open Morocco opportunities on `2026-12-28` (`Information Only` or `Closed`).
- **Pagination:** Client-side jQuery DataTables, 10 rows/page default; all rows present in initial HTML response.

## Field Map
- **Listing:** `Title` (country-prefixed), `Notice Type`, `Procurement Exercise Title`, `Published` (UK Time), `Closing Date`, `Current State`.
- **Detail (`viewNotice.html`):** `Title`, `Project Name`, `EBRD Project ID`, `Country`, `Client Name`, `ECEPP ID`, `Procurement Exercise Name`, `Procurement Exercise Description`, `Type of Procurement`, `Procurement Method`, `Business Sector`, `Notice Type`, `Publication Date`, `Issue Date`, `Closing Date`, `Opportunity Status`, `Funding Details`, `Client Address` (contact name, agency, address, phone, email).

## DCE & Gates
- **DCE Flow:** Listing and full detail pages require no login. Downloading tender documents / responding requires free ECEPP supplier registration & login (`auth_required`).
- **Gates / Errors:** No CAPTCHA; `noticeSearchResults.html` hit a 10s subresource timeout in browser while DOM/DataTables loaded completely.

## Verified Samples
- `48440456` (`Ebrd Contract Notice Addendum`, `Information Only`): *Morocco: PP3 Works*
- `47452674` (`ECEPP ID 47452551`, Project `51223`, `Agence du Bassin Hydraulique du Sebou`): *Morocco: PP3 Works* (`Saiss and Garet water conservation project`)
