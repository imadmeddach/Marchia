# World Bank — Morocco Procurement (`worldbank`)

- **Tier:** T4 Multilateral Donors
- **Audit Date:** 2026-12-28
- **Status:** `active_independent` (multilateral donor notices; borrower IFBs often cross-reference PMMP)
- **PMMP Overlap:** `partial_overlap` (GPNs, REOIs, and Contract Awards are WB-native; Moroccan borrower IFBs e.g. `29/SI/26` instruct downloading DAO from `www.marchespublics.gov.ma`)
- **Connector Recommendation:** `httpx_json` (clean public JSON API at `search.worldbank.org/api/v2/procnotices`)

## Entry & Endpoints
- **Listing UI:** `https://projects.worldbank.org/en/projects-operations/procurement?srce=both`
- **Current Opportunities UI:** `https://projects.worldbank.org/en/projects-operations/opportunities?srce=both`
- **Public Search JSON API:** `POST https://search.worldbank.org/api/v2/procnotices?format=json&fct=procurement_group_desc_exact,notice_type_exact,procurement_method_code_exact,procurement_method_name_exact,project_ctry_code_exact,project_ctry_name_exact,regionname_exact,rregioncode,project_id,sector_exact,sectorcode_exact&fl=id,bid_description,project_ctry_name,project_name,notice_type,notice_status,notice_lang_name,submission_date,noticedate&srt=submission_date%20desc,id%20asc&apilang=en&rows=20&&os=0&project_ctry_name_exact=Morocco`
- **Opportunities Filter Params:** add `&notice_type_exact=Invitation%20for%20Bids^Invitation%20for%20Prequalification^Request%20for%20Expression%20of%20Interest&deadline_strdate=YYYY-MM-DD`
- **Detail JSON API:** `GET https://search.worldbank.org/api/v2/procnotices?format=json&apilang=en&fl=*&id=<notice_id>` (XML also supported via `format=xml`)
- **Detail UI:** `https://projects.worldbank.org/en/projects-operations/procurement-detail/<notice_id>`

## Tech Stack & Pagination
- **Stack:** Angular SPA in Adobe Experience Manager backed by `search.worldbank.org/api/v2/procnotices` JSON API.
- **Counts Observed:** 922 total Morocco procurement notices (historical + active); 0 active Morocco opportunities on `2026-12-28`.
- **Pagination:** `rows=20`, `os=0, 20, ...`

## Field Map
- **Listing:** `id`, `bid_description`, `project_ctry_name`, `project_name`, `notice_type`, `notice_status`, `notice_lang_name`, `submission_date`, `noticedate`.
- **Detail (`fl=*`):** `Project ID`, `Project Title`, `Country`, `Notice No`, `Notice Type`, `Notice Status`, `Borrower Bid Reference`, `Procurement Method`, `Language of Notice`, `Submission Deadline Date/Time`, `Published Date`, `Contact Information` (`Organization/Department`, `Name`, `Address`, `City`, `Phone`, `Email`), full notice text body.

## DCE & Gates
- **DCE Flow:** Completely public (no login or CAPTCHA). No PDF attachments hosted on WB; notice body directs bidders to borrower agency or `www.marchespublics.gov.ma`.
- **Gates / Errors:** None.

## Verified Samples
- `OP00486761`: *Fourniture et installation de matériel et mobilier de bureau au profit de l'ORMVA du Souss Massa*
- `OP00478103` (`P175747`, Borrower ref `29/SI/26`, `ORMVA Tadla`): *Resilient and Sustainable Water in Agriculture*
