# Tier 2–4 Portal Audit Index (`2026-12-28`)

Browser-verified audit of Moroccan Tier 2–4 procurement portals (skipping Tier 1 PMMP `pmmp_ao` and `pmmp_bdc`).

## Summary Matrix

| Code | Portal | Tier | Status | PMMP Overlap | Connector Priority |
|---|---|---|---|---|---|
| `marsa_maroc` | [Marsa Maroc](marsa_maroc.md) | T2 | `active_independent` | `exclusive_outside_pmmp` | **P1** `httpx_lxml` (Atexo `t5y`) |
| `bkam` | [Bank Al-Maghrib](bkam.md) | T2 | `active_independent` | `exclusive_outside_pmmp` | **P1** `httpx_lxml` (Avis + PV PDFs) |
| `iam` | [Maroc Telecom](iam.md) | T3 | `active_independent` | `exclusive_outside_pmmp` | **P1** `httpx_lxml` (Liferay) |
| `ram` | [Royal Air Maroc](ram.md) | T2 | `active_independent` | `exclusive_outside_pmmp` | **P1** `httpx_lxml` (JAGGAER `.si`) |
| `tangermed` | [Tanger Med](tangermed.md) | T2 | `active_hybrid` | `partial_overlap` (`MEDHUB` exclusive) | **P1** `httpx_lxml` (WordPress + dedup) |
| `onee` | [ONEE](onee.md) | T2 | `active_hybrid` | `full_overlap` (+ 11.5k `Jugés`) | **P2** `httpx_lxml` (awards + dedup) |
| `adm` | [ADM](adm.md) | T2 | `active_hybrid` | `partial_overlap` | **P2** `httpx_lxml` (Atexo `e3r` + dedup) |
| `redal` | [Redal](redal.md) | T3 | `active_hybrid` | `partial_overlap` (+ result PDFs) | **P2** `httpx_lxml` (Drupal + dedup) |
| `srm_sm` | [SRM Souss-Massa](srm_sm.md) | T3 | `active_hybrid` | `partial_overlap` | **P2** `httpx_lxml` + PDF parse |
| `fst_usmba` | [CHUs & Universities](chu_universities.md) | T3 | `active_independent` | `exclusive_outside_pmmp` | **P3** `httpx_lxml` (FST-USMBA only) |
| `poste_ma` | [Barid Al Maghrib](poste_ma.md) | T3 | `active_hybrid` | `full_overlap` | **P3** `httpx_lxml` (direct `.zip` DCE mirror) |
| `worldbank` | [World Bank](worldbank.md) | T4 | `active_independent` | `partial_overlap` | **P1** `httpx_json` (WB v2 API) |
| `ungm` | [UNGM](ungm.md) | T4 | `active_independent` | `exclusive_outside_pmmp` | **P1** `httpx_lxml` (`POST /Search`) |
| `afdb` | [AfDB](afdb.md) | T4 | `active_independent` | `partial_overlap` | **P2** `httpx_lxml` (Views + RSS) |
| `ebrd` | [EBRD ECEPP](ebrd.md) | T4 | `active_independent` | `exclusive_outside_pmmp` | **P2** `httpx_lxml` (DataTables HTML) |
| `anp` | [ANP](anp.md) | T2 | `pmmp_delegated` | `full_overlap` | **Skip** (PMMP-covered; optional Avis enricher) |
| `oncf` | [ONCF](oncf.md) | T2 | `pmmp_delegated` | `delegates_to_pmmp` | **Skip** |
| `al_omrane` | [Groupe Al Omrane](al_omrane.md) | T2 | `pmmp_delegated` | `full_overlap` | **Skip** |
| `amendis` | [Amendis](amendis.md) | T3 | `pmmp_delegated` | `delegates_to_pmmp` | **Skip** |
| `ammps` | [AMMPS](ammps.md) | T3 | `pmmp_delegated` | `delegates_to_pmmp` | **Skip** |
| `srm_cs` | [SRM CS / Lydec](srm_cs.md) | T3 | `pmmp_delegated` | `delegates_to_pmmp` | **Skip** |
| `onssa` | [ONSSA](onssa.md) | T3 | `pmmp_delegated` | `delegates_to_pmmp` | **Skip** |
| `onda` | [ONDA](onda.md) | T2 | `captcha_gated` | `unknown_gated` | **Blocked** (Cloudflare 403) |
| `ocp` | [OCP Group](ocp.md) | T2 | `captcha_gated` / `unreachable` | `unknown_gated` | **Blocked** (Cloudflare 403 / ConnRefused) |
| `masen` | [MASEN](masen.md) | T2 | `unreachable` | `unknown_gated` | **Retry** (`masen.local-trust.com` timeout) |
| `cdg` | [CDG](cdg.md) | T2 | `unreachable` | `unknown_gated` | **Retry** (`safakat.cdg.ma` timeout) |
| `mef` | [MEF](mef.md) | T3 | `unreachable` | `unknown_gated` | **Skip/Retry** (`finances.gov.ma` DNS/timeout) |
| `sntl` | [SNTL](sntl.md) | T3 | `unreachable` | `unknown_gated` | **Retry** (`digiflow.sntl.ma` DNS fail) |
| `srm_other` | [SRM Oriental / MS](srm_other.md) | T3 | `unreachable` / `pmmp_delegated` | `full_overlap` | **Skip/Retry** (`srm-ori.ma` timeout) |
| `ofppt` | [OFPPT](ofppt.md) | T3 | `unreachable` | `full_overlap` | **Skip** (PMMP-covered) |
