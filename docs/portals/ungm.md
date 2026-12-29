# UNGM — United Nations Global Marketplace (`ungm`)

- **Tier:** T4 Multilateral Donors
- **Audit Date:** 2026-12-28
- **Status:** `active_independent`
- **PMMP Overlap:** `exclusive_outside_pmmp` (UN agencies publish outside Morocco's PMMP)
- **Connector Recommendation:** `httpx_lxml` (`POST https://www.ungm.org/Public/Notice/Search` returns clean HTML `<div role="row" data-noticeid="...">` fragments; fetch detail pages `/Public/Notice/<id>` + individual `/DownloadDocument` links)

## Entry & Endpoints
- **Listing UI:** `https://www.ungm.org/public/notice`
- **Search Fragment Endpoint:** `POST https://www.ungm.org/Public/Notice/Search` (returns HTML rows, 15 per batch)
- **Detail URL Pattern:** `https://www.ungm.org/Public/Notice/<noticeId>`
- **Individual Document Download:** `https://www.ungm.org/Public/Notice/DownloadDocument?noticeId=<id>&documentId=<docId>`

## Tech Stack & Pagination
- **Stack:** ASP.NET MVC + jQuery (`UNGM.js`), rendering `<div role="table">` rows via AJAX POST.
- **Counts Observed:** 15 active notices for `Beneficiary country or territory = Morocco` on `2026-12-28` (7 strictly `Morocco`, 8 `Multiple destinations` including Morocco).
- **Pagination:** Infinite scroll via `POST /Public/Notice/Search`, **15** rows per batch.

## Field Map
- **Listing Rows:** `Title`, `Deadline` (with GMT offset), `Published`, `Organization`, `Type of opportunity`, `Reference`, `Beneficiary country or territory`.
- **Detail Page:** `Title`, `Organization`, `Type of opportunity`, `Reference`, `Beneficiary countries or territories`, `Registration level`, `Published on`, `Deadline on`, `Description`, `Contacts` (name/email), `Links` (agency Quantum/Jaggaer/SharePoint URLs), `UNSPSC codes`, and `Documents` tab (on agencies like ILO).

## DCE & Gates
- **DCE Flow:** Individual files in the `Documents` tab download directly via `/Public/Notice/DownloadDocument?noticeId=...&documentId=...` without login or CAPTCHA. However, the bulk `Download all documents` button embeds **reCAPTCHA** (`www.recaptcha.net`), and some agencies (e.g. UNDP) route documents via external SharePoint/Quantum links or require `Express Interest` + UNGM `Basic` login.
- **Gates / Errors:** Dismissible language preference modal; reCAPTCHA on bulk download form only; login required for `Express Interest` and bidding.

## Verified Samples
- `326024` (`UNDP`, Ref `UNDP-HQ-02450`, deadline `28-Dec-2026 12:00 GMT -5.00`): *6.2.5 Consultant(e) en gestion financière et commerciale à Fès, Maroc*
- `326315` (`ILO`, Ref `rfx_15716_ROAF`, deadline `28-Dec-2026 23:00 GMT 1.00`): *Appel pour sélectionner une agence de billeterie pour achat de cinq(05) billets aller-retour Casablanca-Bruxelles*
