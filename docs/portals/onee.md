# ONEE — Électricité & Branche Eau (`onee`)

- **Tier:** T2 Major EEP
- **Audit Date:** 2026-12-28
- **Status:** `active_hybrid`
- **PMMP Overlap:** `full_overlap` (verified both Électricité `GN3131419` and Eau `98/DR6/2026` on PMMP; `Jugés` historical awards add value beyond active PMMP listings)
- **Connector Recommendation:** `httpx_lxml` (Next.js SSR HTML; priority for historical `Jugés` awards + Branche Électricité, dedup via `tender_sources`)

## Entry & Endpoints
- **Legacy Entry:** `https://www.one.org.ma/FR/pages/aoouvert.asp?...` (redirects HTTP 200 to `https://www.onee.ma/fr`)
- **Listing URL:** `https://www.onee.ma/fr/espace-achats/appels-offres` (query params: `?secteur=electricite|eau`, `?etat=en_cours|juge`, `?page=N`, `?parPage=20|50|100`)
- **Detail URL Pattern:** `https://www.onee.ma/fr/espace-achats/appels-offres/<slug>` (e.g. `/gn3131419`, `/98-dr6-2026`)
- **DCE URL Pattern (Électricité):** `https://www.onee.ma/fr/espace-achats/appels-offres/<slug>/cahier-des-charges?cps=<id>`
- **Results / Awards URL:** `https://www.onee.ma/fr/espace-achats/appels-offres?etat=juge`

## Tech Stack & Pagination
- **Stack:** Next.js SSR (`/_next/image`, server-rendered HTML; no public JSON XHR endpoint observed)
- **Counts Observed:** 222 non-judged notices (120 Électricité, 102 Eau: 84 `Lancés, non encore ouverts` + 138 `Ouverts, non encore jugés`) and 11,550 `Jugés` notices (11,533 Électricité, 17 Eau). PMMP showed 33 active Électricité matches under `OFFICE NATIONALE DE L'ELECTRICITE ET DE L'EAU POTABLE - BRANCHE ELECTRICITE`.
- **Pagination:** `?page=N&parPage=20|50|100`

## Field Map
- **Listing Cards:** Reference, Branche (`Électricité`/`Eau`), Status (`En cours`, `Modifié`, `Jugé`), Title/Objet, Buyer entity, Nature (`Travaux`/`Fournitures`), `Mode de passation`, Date limite + countdown, `Caution`, `Estimation`.
- **Detail Page:** Reference, Branche, Status, `Objet`, `Nature de l'achat`, `Domaine`, `Mode de passation`, `Date limite de remise des offres`, `Fin du délai de validité des offres`, `Caution`, `Estimation`, `Frais de retrait`, `Lieu de retrait`, `Acheteur` (`Tél`, `Fax`), `Mise à jour le ...` (no initial publication date).
- **Results (`?etat=juge`):** `Date de jugement`, `Attributaire` (or `Infructueux` + motif), `Montant attribué HT`.

## DCE & Gates
- **DCE Flow (Électricité):** Anonymous registration form (`Société`, `Adresse électronique`, `Téléphone`, `Fax`, `Pays`) gated by an **arithmetic math CAPTCHA** (`Combien font X + Y ?`) before PDF download.
- **DCE Flow (Branche Eau):** Direct redirect link to PMMP (`https://www.marchespublics.gov.ma/index.php?page=entreprise.EntrepriseAdvancedSearch&AllCons&refConsultation=...&orgAcronyme=d4q`).
- **Gates / Errors:** Dismissible startup popup on `/fr`; math CAPTCHA on Électricité DCE downloads; no login wall for listings/results.

## Verified Samples
- `GN3131419` (Électricité, also on PMMP as `GN3131419/2026/DXG`): *Travaux d’installation d’un système de détection et d’extinction incendie de la Centrale Turbines à Gaz Kenitra 3x105 MW*
- `98/DR6/2026` (Eau, links to PMMP `refConsultation=1064090&orgAcronyme=d4q`): *Réhabilitation des équipements de commande automatique de régulation des filtres de neutralisation du chlore et purge des boues de la station de traitement Machraa Hammadi.*
