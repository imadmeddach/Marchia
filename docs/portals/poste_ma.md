# Barid Al Maghrib — Poste Maroc (`poste_ma`)

- **Tier:** T3 Utilities / Gov (Discovered)
- **Audit Date:** 2026-12-28
- **Status:** `active_hybrid`
- **PMMP Overlap:** `full_overlap` (both sampled tenders `01/2027` and `68/2026` appear verbatim on PMMP under `Acheteur public : POSTE MAROC`)
- **Connector Recommendation:** `httpx_lxml` (optional/low-priority mirror — useful for direct no-form `.zip` DCE downloads if hitting HTTPS deep path directly; deduplicate strictly against PMMP `POSTE MAROC`)

## Entry & Endpoints
- **Listing URL (HTTPS deep path required):** `https://www.poste.ma/wps/portal/GPM/EFourniss/AO` (HTTP 200)
- **Espace Fournisseurs:** `https://www.poste.ma/wps/portal/GPM/EFourniss/RegleMarches`
- **Broken Entry Paths:** `https://www.poste.ma/` and `/wps/portal/EF-appels-offres` redirect to `http://www.poste.ma/...` (port 80) which times out (`ERR_CONNECTION_TIMED_OUT`).

## Tech Stack & Pagination
- **Stack:** IBM WebSphere Portal & WCM (`/wps/portal/...`)
- **Counts Observed:** `Page 1 sur 169` at 10 items/page (~1,690 historical + active entries).
- **Pagination:** `10`, `20`, `30`, `40`, `50` per page. Filters: `N° AO`, `Type` (`Ouvert`, `Restreint`), `Organisme` (`Al Barid Bank`, `Corrier`, `Colis et Logistique`, `Groupe BAM`), `Date d'ouverture`, `Mots Clés`.

## Field Map
- **Listing Table:** `N° AO`, `Type`, `Organisme`, `Objet`, `Date et heure prévues d'ouverture`, `CPS` (direct `.zip` DCE / `.pdf` avis), `Statut` (`En cours`).

## DCE & Gates
- **DCE Flow:** Direct `.zip` and `.pdf` file downloads without login, anonymous form, or CAPTCHA when using `https://www.poste.ma/wps/portal/GPM/EFourniss/AO`.
- **Gates / Errors:** Root URL and port-80 redirects time out; always connect directly via HTTPS to `/wps/portal/GPM/EFourniss/AO`.

## Verified Samples
- `01/2027` (`Ouvert`, `Groupe BAM`, opening `06/01/2027 à 10h00`, also on PMMP): *L’exécution de la prestation de transport du personnel de Barid Al Maghrib* (`DCE_01_2027_15122026085921.zip`)
- `68/2026` (`Ouvert`, `Groupe BAM`, opening `30/12/2026 à 09h00`, also on PMMP): *Fourniture et installation d’un nouvel ascenseur au niveau du site de Barid Al Maghrib à Meknès CD.* (`DCE_AO_68_2026_09122026164033.zip`)
