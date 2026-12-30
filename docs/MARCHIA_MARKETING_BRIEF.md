# MARCH | IA — Marketing, Branding, Acquisition & Community Brief

> **How to use this file:** Drop this entire document into your dedicated Marketing, Social Media Branding & Client Acquisition chat. Everything in **Verified Product Baseline** reflects real code and database state in production (`marchia-web.aiberg-startup.workers.dev`); future/in-progress growth channels (WhatsApp Channel publishing, Telegram Bot 1-to-1 delivery, Email digests) are explicitly marked as **Growth Funnel / To Launch**.

---

## 1. Brand Identity & Positioning

- **Brand Name:** `MARCH | IA` *(pronunciation: Marchia)*
- **Logo System:**
  - **Light backgrounds:** `MARCH` (`#111111`) + crisp vertical bar `|` (`#111111`) + gold-amber `I` (`#FACC15`) + `A` (`#111111`). Clean transparent wordmark, zero box pill around it.
  - **Dark backgrounds:** `MARCH` (`#FFFFFF`) + vertical bar `|` (`#FFFFFF`) + gold-amber `I` (`#FACC15`) + `A` (`#FFFFFF`) on matte obsidian (`#16171A`).
- **Core Hero Tagline:** **« CHATGPT pour les PME. »**
- **Sub-headline:** *Tous les marchés publics du Maroc — PMMP, grands établissements publics et bailleurs — en français naturel.*
- **Language:** **100 % French** (business French tailored to Moroccan SMEs, *gérants*, *conducteurs de travaux*, *bureaux d'études*, and *responsables marchés*).
- **Visual Style & Mood for Social Media / Creatives:**
  - **Palette:**
    - Warm Studio Cream / Limestone: `#FAF9F7` / `#EFECE4` (clean editorial canvas)
    - Matte Obsidian Charcoal: `#16171A` / `#111111` (authority, high contrast typography & sidebars)
    - Gold-Amber Accent: `#FACC15` (the `I` in `MARCH|IA`, energy, highlights, precision markers)
    - Institutional Navy Blue: `#1A4B84` (trust, analytics, Moroccan public sector credibility)
    - Emerald Green: `#059669` (active *En cours* status, landscaping/jardinage, retained offers)
  - **Visual Identity Themes:** Clean architectural dioramas & minimalist industrial photography — **BTP & Construction** (excavators, cranes, roadworks), **Jardinage & Espaces Verts**, **Ports & Maritime**, **Énergie Solaire & Éolienne**, **Rail & Télécoms**. Crisp, mature, modern B2B — never cartoonish or cluttered.
  - **Tone of Voice:** Direct, practical, time-saving, ROI-driven, respectful of Moroccan SME realities (cautions, cash flow, deadlines, zero missed tenders outside PMMP).

---

## 2. Verified Product Baseline (What Is Live Today)

- **Live Staging URL:** `https://marchia-web.aiberg-startup.workers.dev` *(Planned production domain: `marchia.ma`)*
- **Live Data Footprint (Neon PostgreSQL, verified Dec 30, 2026):**
  - **`3,590+` total tenders indexed** (`3,322+` currently open/modified), with hourly automated sync via GitHub Actions.
  - **Central State Portal (`PMMP` — `marchespublics.gov.ma`):** Appels d'offres (`1,360+`) + Bons de commande (`1,457+`, covering ~340 *natures de prestation*).
  - **Exclusive & Hybrid Public Entities (EEPs / Utilities) often missed on PMMP:** `Bank Al-Maghrib (BKAM)`, `ONEE`, `Tanger Med (TMSA)`, `Marsa Maroc`, `Royal Air Maroc (RAM)`, `Maroc Telecom (IAM)`, `Autoroutes du Maroc (ADM)`, `SRM Souss-Massa`.
  - **Multilateral Donors Active in Morocco:** `World Bank`, `EBRD (ECEPP)`, `UNGM`, `AfDB`.
  - **Cross-Portal Deduplication:** Notices published on both an entity's site and PMMP are merged cleanly into one card showing all official source links.
- **Core Live Product Features:**
  1. **Assistant IA Marchia (`/assistant`):** Natural-language French chat backed directly by real-time SQL queries on Neon PostgreSQL (never invents amounts or tenders). Shows real reference, entity, deadline, `Estimation TTC`, and `Caution provisoire`.
  2. **Scan Normal (`/normal`):** One-click monthly AI ranking of all open AO & BDC matching the user's company profile, budget range, and custom keywords.
  3. **Calculateur Décret n° 2-22-431 (`P = (s + m) / 2`):** Built right into every AO tender detail page — calculates outlier bounds (`-20% / +20%` Travaux, `-25%` Fournitures & Services), valid average `m`, reference price `P`, and highlights the winning/closest bid `<= P`.
  4. **3-Step Sign-Up + Interactive Onboarding (`/register`):** Fast Google or 3-step E-mail signup followed immediately by a fluid onboarding flow: **Industry Hierarchy Dropdown (with sub-sectors + "Autre") → Phone (`+212`) → Animated Welcome Screen**.
  5. **Pipeline & Watchlist (`/saved`, `/alerts`, `/results`):** Track tenders across stages (*À étudier → En préparation → Déposé → Attribué*), view award PVs / winners, and manage alert rules.
  6. **Legal & Compliance:** Explicit Morocco **Law n° 09-08** compliance (`/confidentialite`, self-service `/suppression-compte`), and clear non-official aggregation disclaimer linking directly to official source portals.

---

## 3. Target Audience & Ideal Customer Personas (Morocco)

| Persona | Typical Sectors | Core Pain Point | How `MARCH \| IA` Wins Them |
|---|---|---|---|
| **Gérant de PME BTP / Génie Civil / VRD** | Terrassement, routes, assainissement, bâtiment, **jardinage & espaces verts** | Misses ADM, ONEE, Marsa Maroc, SRM tenders outside PMMP; wastes hours reading lists; risks submitting abnormally low bids | Unified alerts across PMMP + EEPs + **Calculateur Décret 2-22-431 (`P = (s+m)/2`)** |
| **ESN / Intégrateur IT & Télécoms** | Cybersécurité, réseaux, fibre, développement logiciel, maintenance | Hard to spot specialized BKAM, RAM, IAM, World Bank tenders quickly | **Assistant IA** + **Scan Normal** prioritizing IT AO + BDC |
| **Fournisseur / Distributeur B2B (TPE/PME)** | Fournitures de bureau, matériel médical, mobilier, véhicules, nettoyage/gardiennage | Needs fast daily BDC (*Bons de commande*) with no heavy administrative filtering | Instant filtering on **~340 natures BDC** + direct attachment access |
| **Bureau d'Études (BET) & Conseil** | Ingénierie, audit, maîtrise d'œuvre, assistance technique | Needs historical award benchmarks & donor notices (`World Bank`, `AfDB`, `EBRD`) | **Repères P25–P75**, **Résultats & PV**, and multilateral donor coverage |

---

## 4. Growth Funnel Strategy: Social → WhatsApp Channel → App → Personalized Telegram

```
[LinkedIn / Instagram Reels / TikTok B2B / Facebook BTP]
                        │  (Value posts: top markets of the week, caution traps, P25-P75 tips)
                        ▼
        [Chaîne WhatsApp MARCH | IA]  (Free Public Broadcast Showcase)
        - Daily/weekly curated highlights ("Top 5 AO BTP & Jardinage de la semaine")
        - Clear hook: "Vous voulez UNIQUEMENT les marchés de votre métier + budget ?"
                        │
                        ▼
      [marchia.ma /register — 30s Onboarding]
      - Pick Industry (+ "Autre") -> Enter +212 Phone
                        │
                        ▼
   [Personalized 1-to-1 Telegram Bot + E-mail + Assistant IA]
   - Instant push on Telegram matched strictly to each client's industry, budget & keywords
   - Zero noise: a landscaping SME only receives landscaping/VRD tenders; IT only receives IT.
```

### Channel Roles (Keep Crisp & Complementary)
1. **Chaîne WhatsApp (Acquisition & Daily Proof):**
   - Public broadcast channel managed by founder/marketing (1–2 posts/day max: crisp visual + 3–5 real open tenders with Caution & Deadline + link to get tailored alerts on `MARCH | IA`).
   - Acts as daily **proof of value** and builds viral sharing among Moroccan entrepreneurs who forward tender posts in WhatsApp groups.
2. **Bot Telegram Personnalisé *(Automated 1-to-1 Retention)*:**
   - Why Telegram? **100 % free, instant delivery, zero Meta Business template delays**, ideal for automated real-time triggers matching each client's exact `sector_ids`, `include_keywords` (*Autre*), `region_ids`, and `budget`.
   - Deep-link onboarding (`t.me/<MarchiaBot>?start=<token>`) connects a client in 1 tap.
3. **E-mail Digest *(Resend — Formal B2B Summary)*:**
   - Clean morning summary for BETs and directors who forward opportunities internally to their *chiffrage* teams.
4. **WhatsApp Cloud API *(Phase V2)*:**
   - Optional paid/pro tier once Meta Business verification and template approvals are complete.

---

## 5. Social Media & Content Strategy Ask (What We Need the Marketing Chat to Build)

Use this brief in your Marketing Chat to generate:

1. **Social Media Visual & Carousel Branding System (Canva / Figma / HTML templates):**
   - Consistent post templates using `#FAF9F7`, `#16171A`, `#FACC15`, and `MARCH | IA` light/dark logos:
     - *Template A — "Opportunités de la semaine"* (3 cards by sector: BTP, Jardinage, IT, Énergie with Estimation + Caution + Échéance).
     - *Template B — "Hors PMMP : ne ratez plus ces portails"* (educating SMEs about `ONEE`, `Marsa Maroc`, `BKAM`, `RAM`, `IAM`, `ADM`, `World Bank`).
     - *Template C — "Astuce Décret n° 2-22-431"* (explaining `P = (s + m) / 2` and avoiding *offre anormalement basse* exclusions).
     - *Template D — Short Demo Reels / Screen Captures* ("Comment trouver tous les AO de jardinage / BTP en 5 secondes avec l'Assistant IA").
2. **Chaîne WhatsApp Playbook:**
   - Exact daily post copy format (punchy French, clean emojis/line spacing for phone readability, CTA link to `/register`).
   - Welcome pinned post + growth tactics to reach the first **500–1,000 Moroccan SME subscribers**.
3. **Telegram Bot Notification Copy & Onboarding Hook:**
   - Crisp alert message format when a tender drops (Reference, Buyer, Est. TTC, Caution, Deadline countdown `J-X`, Direct button).
   - Pitch to convert Moroccan SME owners from "WhatsApp-only" to enabling the 1-tap personalized **Bot Telegram** (framing it as *"Alertes VIP sans spam, 100 % filtrées sur votre métier"*).
4. **30-Day Launch Content Calendar & B2B Cold Outreach Scripts:**
   - LinkedIn + Facebook BTP/Entrepreneurs groups + Instagram Reels scripts + Direct WhatsApp DM pitch for construction/jardinage/IT/BET companies.

---

## 6. Guardrails for All Marketing Copy (Never Violate)

- **Always accurate:** Cite real verified portals (`PMMP`, `ONEE`, `Marsa Maroc`, `ADM`, `BKAM`, `Tanger Med`, `RAM`, `IAM`, `SRM Souss-Massa`, `Banque Mondiale`, `BERD`, `UNGM`, `BAD`) — do **not** claim portals that aren't live yet (e.g., `Redal` is currently CAPTCHA-gated).
- **Never guarantee contract wins:** Position `MARCH | IA` as speed, coverage, and pricing intelligence (*Décret 2-22-431*), never "guaranteed awards".
- **Compliance mention where relevant:** Remind prospects that Marchia aggregates public notices for convenience and always links back to the official source portal for tender submission (`Loi n° 09-08` compliant).
