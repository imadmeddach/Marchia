# ANP — Agence Nationale des Ports (`anp`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `pmmp_delegated`
- **PMMP Overlap:** `full_overlap` (ANP detail pages state only insertion notices are hosted locally and link DCEs directly to `marchespublics.gov.ma`)
- **Connector Recommendation:** `skip_pmmp_covered` (or optional low-priority `httpx_json` SharePoint REST enricher for AR/FR Avis PDFs & port-region tagging, deduped via `refConsultation`)

## Entry & Endpoints
- **Listing URL:** `https://www.anp.org.ma/fr/services/appels-offres`
- **Detail URL Pattern:** `https://www.anp.org.ma/fr/services/appels-offres/<id>` (e.g. `/4734`)
- **Public SharePoint REST API:**
  - Notices: `https://www.anp.org.ma//Fra/_api/web/lists/GetByTitle('AppelOffres')/items?$filter=Publier%20eq%201%20and%20Programme_region%20eq%200%20and%20Date_x0020_limite_x0020_de_x00200%20ge%20datetime%27...%27&$orderby=Date_x0020_limite_x0020_de_x00200%20desc&$top=600`
  - Regions: `https://www.anp.org.ma//_api/web/lists/GetByTitle('Region')/items`
- **Provisional Program:** `https://www.anp.org.ma/fr/services/programme-previsionel`
- **Results / PV URL:** None observed.

## Tech Stack & Pagination
- **Stack:** Angular SPA + Angular Material + DataTables backed by SharePoint REST API (`/_api/web/lists/...`).
- **Counts Observed:** 421 notices (`Date limite >= 12 months ago`, includes recent closed + duplicate rows).
- **Pagination:** Client-side DataTables, **10** rows/page (43 pages); SharePoint API accepts `$top=600`.

## Field Map
- **Listing:** `N° appel d'offres`, `Objet`, `Date limite de retrait de dossier` (plus filters: `Région` [11 ports/DG], `CATÉGORIE`, `DATE D'OUVERTURE DES PLIS`).
- **Detail:** `N° appel d'offre`, `Objet`, `Date limite de retrait de dossier et de remise des plis`, `Dossier de Consultation` (PMMP URL `refConsultation=...`), `Avis à télécharger` (AR & FR PDFs). No estimation, caution, or publication date.

## DCE & Gates
- **DCE Flow:** AR/FR Avis PDFs download directly via SharePoint `/fra/Lists/AppelOffres/Attachments/<id>/...` without login/CAPTCHA. Full DCE is **not on ANP** — links to `https://www.marchespublics.gov.ma/index.php?page=agent.DetailConsultation&refConsultation=<id>`.
- **Gates / Errors:** None (minor Angular console errors on detail/programme views).

## Verified Samples
- `68/AOOIM/DPSR/ANP/2026` (detail `/4734`, PMMP `refConsultation=1075668`): *Prestations de nettoyage au nouveau port de safi et d’évacuation des déchets a la décharge publique*
- `66/AOON/DPSR/ANP/2026`: *Prise en charge du transport de personnel du nouveau port de safi*
