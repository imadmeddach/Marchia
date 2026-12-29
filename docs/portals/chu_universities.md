# CHUs & Universities (`chu_universities`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `active_independent` (FST-USMBA only) / `inactive_archive` (USMBA, CHU Tanger) / `pmmp_delegated` (UM5)
- **PMMP Overlap:**
  - **FST-USMBA (`fst-usmba.ac.ma`)**: `exclusive_outside_pmmp` (54 entries 2019–2026; 0 links to PMMP; active 2026 tenders hosted via Google Drive).
  - **USMBA (`usmba.ac.ma`)**: `inactive_archive` (2012–2021 only; links directly to PMMP `refConsultation=...`).
  - **CHU Tanger (`chutanger.ma`)**: `inactive_archive` (stale Feb–Mar 2023; both local `?jet_download=` and PMMP links).
  - **UM5 (`um5.ac.ma`)**: No tenders section found (all tested paths HTTP 404).
- **Connector Recommendation:** `httpx_lxml` for `fst_usmba` (low-volume WordPress + DataTables); `skip_pmmp_covered` for `um5`, `usmba`, `chutanger`.

## Entry & Endpoints
- **FST-USMBA (Active):** `https://fst-usmba.ac.ma/appel-doffres/` (HTTP 200)
- **USMBA (Stale):** `https://www.usmba.ac.ma/~usmba2/appel-doffres/` (HTTP 200, newest `08/2021`)
- **CHU Tanger (Stale):** `https://chutanger.ma/consultations-et-appels-doffres/` (HTTP 200, newest `24/02/2023`)
- **UM5:** `https://www.um5.ac.ma/` (no tenders page)

## Tech Stack & Pagination
- **FST-USMBA:** WordPress 7.2 (`fstf` theme) + jQuery DataTables; 54 entries (2019–2026).
- **USMBA:** WordPress 7.1.5 + Astra; links to PMMP.
- **CHU Tanger:** WordPress 6.4.15 + JetEngine; stale 2023 notices.
- **UM5:** Drupal 11.

## Field Map (FST-USMBA)
- Reference + Title/Object, Date, Dossier link (2022–2026 entries link to `drive.google.com`; 2019–2021 entries host `.zip` under `/framework/uploads/` or `sl.fst-usmba.ac.ma`).

## DCE & Gates
- **DCE Flow (FST-USMBA):** Public Google Drive or `.zip` links without login or CAPTCHA.
- **Gates / Errors:** None.

## Verified Samples (FST-USMBA)
- `AO n°01-VE-2026` (`22/07/2026`): *Vente aux enchères*
- `DAOS N°05-2026` (`15/06/2026`): *Achat de matériel informatique et logiciels pour l'équipement de divers départements, laboratoires de recherche et le renforcement des formations dans les domaines de digitalisation, au profit de la Faculté des Sciences et Techniques de Fès en 3 lots.*
