---
name: "Marchia — Moroccan Public Procurement OS"
description: "Eye-comfortable, spacious B2B intelligence workspace pairing Finora-inspired generous breathing room and whisper-quiet borders with Material Design 3 Adaptive Layout architecture."
---

# Design System: Marchia — Moroccan Public Procurement OS
**Stitch Project:** Marchia (`13717119089452177290`)

## 1. Visual Theme & Atmosphere
Marchia's interface is **simple, clear, direct, spacious, and eye-comfortable** — built for long daily procurement workflows without visual fatigue.

Drawing on the **Finora** spacing discipline and **Material Design 3 (M3) Adaptive Layout architecture**, the workspace replaces cramped boxes and loud visual noise with **generous breathing room (`32px` page padding, `24px` card padding, `16px–24px` section gaps)**, a **soft stone-alabaster Navigation Rail (`#F8F9FB`)** where the active item is a crisp **pure-white lifted card pill**, and **whisper-quiet hairline borders (`#ECEEF2`)** on a calm pure-white/soft-off-white canvas. **92% of the UI is calm charcoal, muted pewter, and soft alabaster**; color is used **surgically** (tiny 6px status dots, soft pastel status washes, and a single Atlas Cobalt `#1A4B84` primary CTA).

## 2. Color Palette & Roles
* **Calm Workspace Canvas (`#FCFCFD`):** Ultra-soft off-white main workspace background that prevents harsh pure-white glare while keeping content crisp.
* **Rail Stone Surface (`#F8F9FB`):** Subtle warm-cool alabaster background for the Navigation Rail, separating navigation gently without heavy borders.
* **Pure Surface White (`#FFFFFF`):** Primary container fill for tender cards, KPI tiles, active Navigation Rail pill, and the supporting detail pane.
* **Subtle Mist Tint (`#F4F5F7`):** Quiet inset surfaces, search bar fill, reference pills, and hover states.
* **Whisper Hairline Border (`#ECEEF2`):** Ultra-soft 1px structural divider for cards, panes, rails, and tables (zero heavy drop shadows, low eye strain).
* **Deep Charcoal Ink (`#18181B`):** Comfortable high-contrast primary text for tender titles, MAD currency amounts, KPI figures, and section headings (slightly softer than `#000000` for eye comfort).
* **Cool Slate Body (`#52525B`):** Readable secondary copy, buyer names, tender summaries, and form labels.
* **Muted Pewter (`#71717A`):** Supporting metadata (publication dates, section headers like `ESPACE DE TRAVAIL`, captions).
* **Atlas Cobalt (`#1A4B84`):** Primary brand anchor and primary action CTA (`Télécharger le DCE`, `Créer un compte`), plus subtle focus rings.
* **Atlas Cobalt Hover (`#143A66`):** Hover/pressed state for primary buttons.
* **Signal Emerald (`#059669` on `#ECFDF5`):** Active tender states (`En cours`) and positive 6px status dots.
* **Saffron Amber (`#B45309` on `#FEF3C7`):** Time-sensitive or modified states (`Clôture proche`, `Rectificatif`).
* **Crimson Rose (`#DC2626` on `#FEF2F2`):** Cancelled notices (`Annulé`) and urgent deadlines.
* **Soft Indigo Wash (`#4338CA` on `#EEF2FF`):** Quiet source attribution pills (`Marsa Maroc`, `BKAM`, `IAM`, `Multi-sources`).

```yaml
colors:
  canvas: "#FCFCFD"
  surface: "#FFFFFF"
  on-surface: "#18181B"
  on-surface-variant: "#52525B"
  surface-mist: "#F4F5F7"
  outline: "#ECEEF2"
  outline-hover: "#D4D8E0"
  muted: "#71717A"
  primary: "#1A4B84"
  on-primary: "#FFFFFF"
  primary-hover: "#143A66"
  primary-container: "#EFF4FA"
  on-primary-container: "#1A4B84"
  success: "#059669"
  on-success: "#18181B"
  success-container: "#ECFDF5"
  on-success-container: "#047857"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#92400E"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEF2F2"
  on-error-container: "#B91C1C"
  indigo: "#4338CA"
  on-indigo: "#FFFFFF"
  indigo-container: "#EEF2FF"
  on-indigo-container: "#3730A3"
```

## 3. Typography Rules
* **Primary Font Stack:** `Inter` (Latin/French) paired with `Noto Sans Arabic` (العربية).
* **Numeric Precision:** Enforce `font-variant-numeric: tabular-nums` on all MAD estimations, cautions, P25–P75 predictions, countdowns (`J-14`), dates, and pagination counters.
* **Minimum Legibility:** Strict minimum `12px` (`0.75rem`) across every badge, metadata caption, and table header.
* **Anti-All-Caps Rule:** Natural sentence-case titles (`15px`, SemiBold `600`, max 2 lines, generous `1.5` line-height) for effortless reading.
* **Bidirectionality:** `dir="auto"` on mixed FR/AR titles and buyer names; `dir="ltr"` on tender references (`81/DT/2026`), currency numbers, and paginators.

```yaml
typography:
  kpi-value:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 25px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  arabic-label:
    fontFamily: "Noto Sans Arabic"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## 4. Component Stylings
* **Buttons:** `8px` rounded corners with clear icon + text labels. Primary CTAs use solid Atlas Cobalt (`#1A4B84`); secondary actions use Pure White (`#FFFFFF`) with a 1px `#ECEEF2` hairline border.
* **Cards & Containers:** `14px`–`16px` rounded corners (`rounded-lg`), generous **`20px–24px` internal padding**, Pure White (`#FFFFFF`) surface, crisp `1px solid #ECEEF2` border, flat whisper-quiet elevation.
* **Quiet Status & Source Pills:** Soft `#F4F5F7` reference pills (`81/DT/2026`), calm `1px` outlined source pills, and tiny **6px status dots** (`• En cours`, `• Rectificatif`) inside whisper-soft containers—preventing loud rainbow badge fatigue.
* **Tender Card Anatomy (3 spacious lines, zero clipping):**
  1. *Top line:* Reference pill (`dir="ltr"`) + quiet Source tag(s) + dot Status pill + Deadline (`J-14 · 11 janv. 2027`).
  2. *Middle line:* Sentence-case Tender Title (`15px`, `leading-snug`, max 2 lines).
  3. *Bottom line:* Buyer entity & Province/Region on the left; **Estimation TTC** / **Caution** in `tabular-nums` MAD on the right.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 14px
  full: 9999px
```

## 5. Layout Principles (Finora Spacing + M3 Adaptive Scaffold)
* **Generous 8dp/4dp Spacing Rhythm:**
  * **Desktop outer workspace padding:** `32px` (`p-2xl`) around main content (`16px–20px` on Mobile `<600px`).
  * **Card internal padding:** `20px–24px` (`p-lg` / `p-xl`) with `16px–20px` (`gap-lg`) between cards and `24px–32px` between major page sections.
  * **Seamless Header Integration:** Page title (`Appels d'offres` + calm subtitle) sits seamlessly inside the workspace top row alongside search, `FR | العربية` toggle, and account controls—avoiding heavy horizontal divider clutter.
* **Layout Scaffold (M3 Adaptive):**
  * **Desktop (`Expanded/Large 1024px+`):** Soft stone `#F8F9FB` **Left Navigation Rail (`240px`)** grouped cleanly into `ESPACE DE TRAVAIL` and `GESTION` with a pure-white active item pill, paired with a **Co-planar Supporting Pane (`60%` feed + `40%` docked detail pane)**.
  * **Tablet (`Medium 768–1023px`):** Collapsed `72px` Navigation Rail + single flexible column.
  * **Mobile (`Compact <768px`):** Clean single pane (`375px` safe, zero horizontal overflow) + M3 **Bottom Navigation Bar**.
* **RTL / LTR Mirroring:** `العربية` mirrors the Navigation Rail, list/detail split, and logical margins cleanly.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  rail-expanded: 240px
  rail-collapsed: 72px
  topbar: 64px
```
