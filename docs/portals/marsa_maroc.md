# Marsa Maroc (`marsa_maroc`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_independent`
- **PMMP Overlap:** `exclusive_outside_pmmp` (0 matches on PMMP for ref `81/DT/2026`, `Marsa Maroc`, or `SODEP`)
- **Connector Recommendation:** `httpx_lxml` (Atexo/PRADO PHP; reuse PMMP `pmmp_ao` PRADO pattern with `orgAcronyme=t5y`)

## Entry & Endpoints
- **Home:** `https://achats.marsamaroc.co.ma/` (redirects HTTP 200 to `?page=entreprise.EntrepriseHome&goto=`)
- **Listing URL:** `https://achats.marsamaroc.co.ma/index.php?page=entreprise.EntrepriseAdvancedSearch&AllCons&searchAnnCons`
- **Detail URL Pattern:** `https://achats.marsamaroc.co.ma/index.php?page=entreprise.EntrepriseDetailsConsultation&refConsultation=<id>&orgAcronyme=t5y&retraits`
- **DCE URL Pattern:** `https://achats.marsamaroc.co.ma/index.php?page=entreprise.EntrepriseDemandeTelechargementDce&refConsultation=<id>&orgAcronyme=t5y`
- **Results / PV URLs:** `?page=entreprise.EntrepriseAdvancedSearch&AvisAttribution` and `&AvisExtraitPV` (plus `AvisRapportAchevement`, `AvisRapportPresentation`)

## Tech Stack & Pagination
- **Stack:** Atexo / PRADO PHP (`prado.js`, `atexoScript.fr.js`, `bootstrap5-compat.js`, `orgAcronyme=t5y`)
- **Counts Observed:** 26 active consultations; 31 `AvisAttribution` results; 0 `AvisExtraitPV` currently.
- **Pagination:** PRADO stateful pager at `10`, `20`, or `50` results/page.

## Field Map
- **Listing Cards:** Procedure (`AOO`), `Référence`, `Objet`, `Acheteur` (`Marsa Maroc`), `Date limite de remise des plis`, `Lieu d'exécution`.
- **Detail Page:** `Objet`, `Date de mise en ligne`, `Date et heure limite de remise des plis`, `Modalités de réponse`, `Caution provisoire`, `Avis de publicité`, `Dossier de consultation` size (no estimation or category shown on inspected detail).
- **Results:** Standard Atexo `AvisAttribution` / `AvisExtraitPV` views.

## DCE & Gates
- **DCE Flow:** Anonymous withdrawal form (`Nom`, `Prénom`, `Adresse électronique`, `Raison sociale`, `ICE` for Moroccan entities, `Adresse`, `Code postal`, `Ville`, `Téléphone`, `Fax`, CGU checkbox). No login or CAPTCHA.
- **Gates / Errors:** Dismissible startup modal; login required only for bid submission.

## Verified Samples
- `81/DT/2026` (`refConsultation=9868`, caution `4 000 000,00 MAD`): *ETUDES ET TRAVAUX D’AMENAGEMENT D’UN NOUVEAU POSTE PETROLIER P8BIS AU PORT DE JORF LASFAR*
- `14/DEPCTP/2026`: *Travaux d’aménagements extérieurs du bâtiment administratif de la Direction de l’Exploitation au Port de Casablanca Trafics Polyvalents*
