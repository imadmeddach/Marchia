# MARCHIA · Multi-Source Moroccan Public Procurement OS (`AGENTS.md`)

> Built for **new agent harness** + **Ardia / Playwright browser** + **Stitch (`Marchia`: `https://stitch.google.com/projects/13717119089452177290`)** + **Neon PostgreSQL + Cloudflare Pages/R2 + GitHub Actions cron**.
> Keep this file lean: architecture, portal registry, commands, routing, and hard guardrails. Deep portal adapters live in `src/connectors/`. **UI will be built in Stitch project `Marchia` (`13717119089452177290`) once the user provides UI/UX & brand guidelines (`DESIGN.md`).**

## Goal & Verified Source Baseline
Single platform aggregating **all Moroccan public procurement portals** (central state, EEPs/SOEs, SRMs/utilities, and multilateral donors active in Morocco) into one normalized, searchable, multi-source catalog with cross-portal deduplication, *rectificatif* diffing, PV/award analytics, alerts, and on-demand DCE access.

- **PMMP REA already complete (zero re-discovery needed):**
  - `marchespublics.gov.ma` has **no API/RSS/XML/JSON/CSV** — it is 2 PHP apps:
    - **PRADO PHP (`pmmp_ao`)** (`/index.php?page=entreprise.EntrepriseAdvancedSearch&AllCons&EnCours&searchAnnCons`): stateful `PRADO_PAGESTATE` POST (`ctl0$CONTENU_PAGE$AdvancedSearch$lancerRecherche`, `pageSize=50`). **Pure `httpx` + `BeautifulSoup` works — no Playwright needed.** `div.contentColumn[onclick]` cards already contain **`Estimation TTC (DH)`**, **`Caution provisoire`**, buyer, city, deadline, procedure (**no ZIP download needed!**). Detail URL hides buyer/est/city → merge card + detail (`EntrepriseDetailsConsultation&refConsultation=&orgAcronyme=`) + `AVIS` PDF. Awards: `&AvisExtraitPV` / `&AvisAttribution` (`statutEnveloppe1`, `statutTechnique`, `statutFinancier`, `offreAvant`, `prix`, `rang`, `exAequo`). DCE ZIP: `EntrepriseDemandeTelechargementDce` (**no login/CAPTCHA**, anonymous withdrawal form).
    - **Symfony PHP (`pmmp_bdc`)** (`/bdc/entreprise/consultation/?page=N&search_consultation_entreprise[pageSize]=50`): clean `GET` `.bdc-card`. Detail `/show/{bdcId}` gives exact category, **`~340 natures de prestation`**, `articles[]`, and **direct attachment links `/download/{bdcId}/{fileId}`** (passthrough, zero R2 mirroring). No estimation pre-award; `Montant TTC` + `Nombre de devis` + winner live at `/resultat`.
  - **Snapshot (Dec 27, 2026):** ~`1,943` open AO · ~`1,367` BDC (incl. cancelled) · ~`2,618` AO awards · ~`20,436` BDC results.
- **Competitor benchmark (`monmarchers.com/home/`):** Expo/RN Web + Express/Caddy. Gaps we beat: scoped **P25–P75** prediction (not cross-category `base: "toutes"` mean), AI/structured CPS/BPU extraction (`.xlsx`), real-time Email/WhatsApp/Telegram alerts, server-synced favorites/pipeline, **12 Regions / 75 Provinces**, hierarchical sectors, SEO SSR pages, *rectificatif* diffs, and strict API auth boundary.

## Architecture & Separation of Concerns
- `src/connectors/` — One adapter per portal implementing `BaseSourceConnector` (`discover()`, `fetchDetail()`, `fetchResults()`, `fetchDocuments()`). Adding a new portal = **1 file**, zero DB/API/UI edits.
- `src/core/` — Normalizer, Morocco geography (`12 Regions → 75 Provinces` FR/AR + aliases), sector taxonomy (`sectors` tree: AO *domaines d'activité*, *qualifications/classes*, BDC *natures de prestation*), cross-source fuzzy deduplicator (`fingerprint`), Decree n° 2-22-431 calculator (`P = (s + m) / 2`), and scoped **P25–P75** predictor.
- `src/workers/` — Idempotent hourly sync runner (GitHub Actions cron first; €4–5/mo VPS later for LibreOffice `docx/xlsx/pptx/odt/ods/odp/rtf → PDF`, `pdf.js` page counting, and AI CPS/BPU parsing). Lazy DCE caching to **Cloudflare R2** ($0 egress).
- `src/db/` — **Neon PostgreSQL** (`pg_trgm`, `unaccent`, `JSONB`): `sources`, `tenders` (`UNIQUE(source_id, external_id)` + `extra_json`), `tender_sources` (cross-portal merges), `tender_versions`, `tender_documents`, `tender_offers`, `sectors`, `tender_sectors`, `regions`, `provinces`, `saved_items`, `alert_rules`.
- `src/api/` — Edge/REST API (public preview vs authenticated JWT quotas, rate-limited). Public `/confidentialite` & self-service `/suppression-compte` (Morocco **Law n° 09-08**).
- `src/ui/` — **Cloudflare Pages** responsive web app (FR + العربية RTL, `dir="auto"` on mixed titles, `dir="ltr"` on refs/pagers, `tabular-nums`, ≥12px). **UI design lives in Stitch project `Marchia` (`13717119089452177290`) — wait for user's `DESIGN.md` / references before generating or styling.**

## Portal Registry & Browser-Audit Queue (Task 1 for New Harness)
Audit each portal with Ardia / Playwright: verify pagination, HTML/API/JSON structure, auth/CAPTCHA gates, DCE download flow, and whether notices overlap PMMP.

| Tier | Portal | Verified URL / Entry | Current Status |
|---|---|---|---|
| **T1 Live** | PMMP — AO & PV | `https://www.marchespublics.gov.ma/index.php?page=entreprise.EntrepriseAdvancedSearch&AllCons&EnCours&searchAnnCons` | **REA Done** (PRADO `httpx`) |
| **T1 Live** | PMMP — BDC & Results | `https://www.marchespublics.gov.ma/bdc/entreprise/consultation/` | **REA Done** (Symfony `GET`) |
| **T2 Major EEP** | ONEE (Électricité) | `https://www.one.org.ma/FR/pages/aoouvert.asp?esp=2&id1=7&id2=64&id3=55&t1=&t2=1&t3=1&page=18` | **Audit** (also verify Branche Eau) |
| **T2 Major EEP** | Marsa Maroc | `https://achats.marsamaroc.co.ma/` | **Audit** (Atexo/PRADO-like portal) |
| **T2 Major EEP** | ADM (Autoroutes) | `https://achats.adm.co.ma/` | **Audit** (e-procurement portal) |
| **T2 Major EEP** | Tanger Med (TMSA) | `https://www.tangermed.ma/fr/appels-doffres/` | **Audit** |
| **T2 Major EEP** | ANP (Ports) | `https://www.anp.org.ma/fr/services/appels-offres` | **Audit** |
| **T2 Major EEP** | ONDA (Aéroports) | `https://www.onda.ma/mobile/Je-suis-Professionnel/Appels-d'offres/Appels-d'offres-Achats` | **Audit** (check desktop path too) |
| **T2 Major EEP** | Royal Air Maroc | `https://ram-esourcing.royalairmaroc.com/` | **Audit** (eSourcing auth check) |
| **T2 Major EEP** | Bank Al-Maghrib | `https://www.bkam.ma/Achats/Appels-d-offres/Avis-d-appels-d-offres` & `.../Proces-verbaux/Resultat-des-appels-d-offres` | **Audit** |
| **T2 Major EEP** | MASEN | `https://www.masen.ma/` (*Appels d'offres* section) | **Audit** exact listing URL |
| **T2 Major EEP** | OCP Group | `ocpgroup.ma` / `supplier.ocpgroup.ma` *(referenced in docs — verify live)* | **Discover & Audit** |
| **T2 Major EEP** | ONCF | `oncf.ma` *(publishes on PMMP + own site — verify listing URL)* | **Discover & Audit** |
| **T2 Major EEP** | Groupe Al Omrane | `alomrane.gov.ma` *(regional subsidiaries — verify active AO path)* | **Discover & Audit** |
| **T2 Major EEP** | CDG | `cdg.ma` *(verify active AO & results URL)* | **Discover & Audit** |
| **T3 Utilities / Gov** | Redal · Amendis | `https://www.redal.ma/fr/media/appels-doffres/avis-appels-doffres-cours` · `https://www.amendis.ma/fr` | **Audit** (also discover SRMs & Lydec) |
| **T3 Utilities / Gov** | MEF / AMMPS | `https://www.finances.gov.ma/fr/vous-orientez/Pages/appels-offres.aspx` · `https://www.ammps.gov.ma/pages/appels_offres` | **Audit** (check PMMP overlap) |
| **T3 To Discover** | SRMs (Casablanca-Settat, Marrakech-Safi, Souss-Massa, Oriental, etc.) · Barid Al Maghrib · SNTL · IAM · OFPPT · CHU · Universities · ONSSA | Verify which publish exclusively outside PMMP | **Discover via browser** |
| **T4 Donors (MA)** | World Bank | `https://projects.worldbank.org/en/projects-operations/procurement` | **Audit** (filter country=Morocco) |
| **T4 Donors (MA)** | EBRD (ECEPP) | `https://ecepp.ebrd.com/` | **Audit** (filter Morocco notices) |
| **T4 Donors (MA)** | AfDB · UNGM | `https://www.afdb.org/en/projects-and-operations/procurement` · `https://www.ungm.org/public/notice` | **Audit** (filter Morocco) |

## Verification Commands
- `python scripts/audit_portal.py --code <source>` — Captures live HTTP/DOM snapshot, pagination, field map, and PMMP overlap check; writes `docs/portals/<code>.md`.
- `python scripts/sync.py --source <code|all> --pages <N>` — Idempotent upsert test verifying `UNIQUE(source_id, external_id)`, zero duplicate rows on re-run, and `tender_versions` diffing.
- `python -m pytest` — Normalizer, Decree `P = (s+m)/2`, scoped P25–P75, and fingerprint dedup tests.
- `ardia browse screenshot` *(or Playwright desktop 1280px + mobile 375px)* — Mandatory visual verification (zero console errors, FR + AR RTL, zero clipping) before shipping UI changes.

## Model & Skill Routing
| Task | Tool / Approach | Effort |
|---|---|---|
| Live portal discovery, DOM audit, auth/CAPTCHA check | **Ardia browser** (or Playwright/browser subagent) | 1 pass per portal |
| Connector implementation (`src/connectors/*.py`) | Primary coding model (`httpx` + `lxml` first; Playwright only if JS-required) | Medium |
| Multi-source schema, dedup, R2/Neon wiring | Primary coding model | High |
| UI/UX & `DESIGN.md` implementation | **Stitch MCP (`Marchia` / `13717119089452177290`)** → code — *wait for user references & brand tokens* | High |
| Visual QA (desktop + 375px + RTL) | Browser screenshot pass | Mandatory |

## Non-Negotiable Rules
1. **Zero guessed URLs, fields, or counts:** Every portal entry and parser selector must come verbatim from a captured live page/HAR; mark unverified portals as `Discover & Audit`.
2. **Source-agnostic schema:** Never hardcode PMMP keys (`refConsultation`, `orgAcronyme`, `bdcId`) in core tables or API contracts — store portal-specific data in `extra_json`.
3. **Deduplicate across portals:** Many EEPs publish on *both* their own site and PMMP; link duplicates via `tender_sources` + `fingerprint` instead of showing duplicate cards.
4. **Never leak internals or break compliance:** No `PRADO`/`Symfony` labels in UI copy; show unofficial disclaimer + official source link; respect portal rate limits; follow Morocco Law n° 09-08.
5. **Zero credentials in chat/prompts:** Never ask for or paste passwords; use DevTools (`Copy as cURL`/`.har` stripped of tokens) or env vars.
6. **Do not bypass CAPTCHAs or login walls:** Record gated portals accurately in `docs/portals/<code>.md` as `auth_required` / `captcha_gated`.
7. **Token discipline:** One concise `docs/portals/<code>.md` spec per audited portal; keep `AGENTS.md` lean.
