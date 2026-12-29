# ADM — Autoroutes du Maroc (`adm`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_hybrid`
- **PMMP Overlap:** `partial_overlap` (standard AO like `76/26/S` dual-publish on PMMP under `AUTOROUTES DU MAROC` [25 matches]; special notices like `120/26/S` were not on PMMP)
- **Connector Recommendation:** `httpx_lxml` (Atexo/PRADO PHP with `orgAcronyme=e3r`; dedup against PMMP via `tender_sources`)

## Entry & Endpoints
- **Home:** `https://achats.adm.co.ma/` (redirects HTTP 200 to `?page=entreprise.EntrepriseHome&goto=`)
- **Listing URL:** `https://achats.adm.co.ma/index.php?page=entreprise.EntrepriseAdvancedSearch&AllCons&searchAnnCons`
- **Detail URL Pattern:** `https://achats.adm.co.ma/index.php?page=entreprise.EntrepriseDetailsConsultation&refConsultation=<id>&orgAcronyme=e3r&retraits`
- **DCE URL Pattern:** `https://achats.adm.co.ma/index.php?page=entreprise.EntrepriseDemandeTelechargementDce&refConsultation=<id>&orgAcronyme=e3r`
- **Results / PV URLs:** `?page=entreprise.EntrepriseAdvancedSearch&AvisAttribution`, `&AvisExtraitPV`, `&ListePPs`

## Tech Stack & Pagination
- **Stack:** Atexo / PRADO PHP (`orgAcronyme=e3r`)
- **Counts Observed:** 10 active consultations; 2 `AvisExtraitPV`; 2 `AvisAttribution`.
- **Pagination:** PRADO pager at `10`, `20`, or `50` results/page.

## Field Map
- **Listing Cards:** Procedure (`AOO`), `Référence`, `Objet`, `Entité` (`Société Nationale des Autoroutes du Maroc`), `Date limite de remise des plis`, `Lieu d'exécution`.
- **Detail Page:** `Objet`, `Date de mise en ligne`, `Date et heure limite de remise des plis`, `Modalités de réponse`, `Allotissement`, `Avis de publicité`, `Dossier de consultation` size (no estimation/caution shown on inspected sample).
- **Results:** Standard Atexo `AvisExtraitPV` / `AvisAttribution` (e.g. `69/26/S`).

## DCE & Gates
- **DCE Flow:** Anonymous withdrawal form (`Nom`, `Prénom`, `Adresse électronique`, `Raison sociale`, established in Morocco toggle, `Adresse`, `Code postal`, `Ville`, `Téléphone`, `Fax`, CGU checkbox; no `ICE` or CAPTCHA observed).
- **Gates / Errors:** Dismissible startup modal; no login wall or CAPTCHA for browsing/DCE form.

## Verified Samples
- `120/26/S` (`refConsultation=5006`, 8 lots — not on PMMP): *La sous-concession pour la valorisation des réserves foncières sur le réseau autoroutier / Réserves foncières ( Tranche n°1 )*
- `76/26/S` (also on PMMP): *La réalisation des travaux d’entretien de la chaussée des autoroutes de Contournement de Rabat et Casablanca – Had Soualem ainsi que les échangeurs d’El Jadida Sud et de Jorf Lasfar. « Programme 2026-2027 »*
