# JU Cover Page Generator — Project Specification (`PROJECT_DETAILS.md`)

**Version:** 1.1 (Updated Build-Ready Spec)  
**Date:** 28 December 2026  
**Repository:** `https://github.com/sufal6785/ju-cover-page`  
**Target Institution:** Jahangirnagar University (JU), Savar, Dhaka-1342, Bangladesh  
**Research Input:** `review.md` (RUET cover-page generator teardown; treated as research only, overridden by JU constraints below)

## 1. Summary, Goals, and Non-Goals

**Summary:** JU Cover Page Generator is a free, static, privacy-first Progressive Web App (PWA) that generates print-ready A4 academic cover pages (Assignment, Lab Report, Report, Thesis/Project) in both **PDF and editable `.docx`** formats for Jahangirnagar University students—with zero backend, \$0 GitHub Pages hosting, local-only storage, and shareable prefilled class links.

| Category | Items |
| :--- | :--- |
| **Goals** | 1. Generate clean, single-page A4 PDF and editable `.docx` cover pages in < 30 seconds on desktop and low-end Android phones.<br>2. Support 8 launch JU academic units (7 departments + 1 institute) with verified official English names and department-filtered seeded faculty dropdowns.<br>3. Eliminate repetitive typing via local profiles/history/presets and privacy-safe CR share links (`#hash`).<br>4. Guarantee 100% client-side execution (offline-capable PWA, zero PII network traffic, zero third-party CDNs).<br>5. Provide a clean config-driven template layer shared between PDF and `.docx` exporters. |
| **Non-Goals** | 1. **No Bangla UI, data, or PDFs:** `juniv.edu` does not provide consistent Bangla spellings of faculty names; English-only UI/data/PDFs (text handling remains Unicode-safe so stray non-ASCII characters never crash or corrupt ASCII text).<br>2. **No roll-number parser:** Roll formats vary by year/unit; never derive department, batch, session, or section from a roll.<br>3. **No hardcoded course catalog:** Syllabi change yearly; users type course code/title and reuse local presets or share links.<br>4. **No backend, database, or user accounts:** No PostgreSQL, Hono API, auth, or server-side PDF rendering.<br>5. **No analytics, ads, OCR, or third-party CDNs:** Zero telemetry and zero runtime external fetches.<br>6. **No reuse of RUET code, templates, or marks:** Clean-room implementation inspired by `review.md` findings only. |

## 2. Users and Key Scenarios

| Persona | Core Goal | Primary Scenario |
| :--- | :--- | :--- |
| **JU Student** (undergrad/MS across 8 units) | Produce an accepted A4 cover page on phone or laptop right before a deadline, often on flaky hostel/campus data. | Opens PWA -> personal info loads from local profile -> types or picks recent course -> picks teacher from unit list (or types manually) -> previews exact A4 page -> downloads 1-page PDF (or shares via OS share sheet to print shop/WhatsApp). |
| **Class Representative (CR) / Lab Lead** | Standardize course, teacher, title, and dates for 40–60 classmates without everyone asking in Messenger/WhatsApp. | Fills unit, cover type, course code/title, experiment/assignment title, teacher(s), and dates -> clicks **"Copy Link for Classmates"** (encodes non-PII fields in `#hash`) -> posts link in batch chat -> classmates open link, their own local student profile auto-fills, and they download in 1 tap. |

## 3. Non-Negotiable Constraints and Design Implications

| # | Constraint | Design Implication |
| :--- | :--- | :--- |
| **C-01** | **No roll-number parser** | Name, Roll, Registration No., Session, and Year/Semester are plain text inputs with loose validation only (non-empty where required, length cap, control-char stripping). Zero regex/substring inference. |
| **C-02** | **No hardcoded course catalog** | Remove `data/courses/` entirely. Provide local IndexedDB course presets (auto-saved from user's own history) + CR share links to prevent retyping. |
| **C-03** | **English-only (No Bangla)** | No Bangla font bundle or i18n required. Re-evaluate PDF renderer (see ADR-01: Typst WASM is no longer mandatory for HarfBuzz Bangla). Keep UTF-8/Unicode-safe input handling with a gentle non-blocking warning if non-Latin scripts are entered. |
| **C-04** | **Privacy-first (Zero telemetry / CDNs)** | Strict CSP (`default-src 'self'`; `connect-src 'self'`). All fonts, JS, and JSON catalogs are self-hosted in the static build. Zero analytics, zero ads, zero external font/WASM CDNs. |
| **C-05** | **Clean-room build** | Author all code, CSS, templates, and schemas from scratch. Do not copy any file, asset, or SVG from either RUET repo; credit both only as research inspiration in `README.md`. |
| **C-06** | **Unofficial tool & JU logo handling** | Show a permanent, visible disclaimer in footer/About (*"Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar University."*). Support both (a) a default site JU logo slot (prefer self-hosted image saved locally rather than external runtime hotlinking to preserve `C-04`/offline PWA; see Section 13) and (b) user-uploaded custom logo stored locally in IndexedDB. |

## 4. Delta Table (`review.md` -> JU Project)

| `review.md` Recommendation / Finding | Decision | JU Adaptation & Reason |
| :--- | :--- | :--- |
| 7-digit RUET roll parser (`00`–`13` -> dept, series, session, section) (`review.md` Ph. 4, Ph. 9) | **DROP** | Violates C-01. JU roll/registration formats vary by unit and year; all student IDs are plain user-entered fields. |
| 18 RUET departments / 14 student depts + `rollCode` (`review.md` Ph. 9) | **CHANGE** | Replace with 8 verified JU launch units (`units.json`), distinguishing `department` vs `institute` and dropping `rollCode`. |
| Bundled course database (IPE 73 courses / 14-dept `data/courses/`) (`review.md` Ph. 7, Ph. 9) | **DROP** | Violates C-02. Syllabi change annually; replaced by local user course history/presets and CR share links. |
| RUET logo (`RUET-Logo.png`) & calligraphic `motto.png` (`review.md` Ph. 2, Ph. 8) | **CHANGE** | Violates C-05/C-06. Replace with JU header wording (`Jahangirnagar University, Savar, Dhaka-1342`), dual logo options (default site logo + user upload), and unofficial disclaimer. |
| RUET live teacher API (`api.nabilsnigdho.dev/teachers`) (`review.md` Ph. 3) | **CHANGE** | Replace with seeded static `data/teachers.json` built from official `juniv.edu` English faculty pages, strictly filtered by selected department/institute, plus optional manual entry. |
| Bangla P0 typography (`Noto Serif Bengali` + HarfBuzz) (`review.md` Ph. 5, Ph. 7) | **DROP** | Violates C-03. English-only scope; Bangla listed as explicit non-goal while keeping inputs Unicode-safe. |
| Typst WASM as default renderer (chosen mainly for Bangla) (`review.md` Ph. 9) | **CHANGE** | Re-open as **ADR-01** comparing Typst WASM vs `@react-pdf/renderer` vs HTML/CSS `@page` print via a Sprint 0 spike. |
| Static PWA, \$0 hosting, zero backend (no Hono/Postgres) (`review.md` Ph. 9) | **KEEP** | Adopted verbatim; hosted on GitHub Pages (`https://sufal6785.github.io/ju-cover-page/`). |
| Shareable prefilled `#hash` URLs for CRs (`review.md` Ph. 7, Ph. 8) | **KEEP** | Core viral workflow; strictly excludes student PII fields. |
| Deterministic 1-page auto-fit + visual regression CI (`review.md` Ph. 7, Ph. 9) | **KEEP** | Prevents Repo 1's silent 2-page PDF and Repo 2's hard-fail export alert. |
| Zero analytics/ads/CDN OCR (`review.md` Ph. 5) | **KEEP** | Enforced via CSP and CI network-request assertions (C-04). |
| Editable `.docx` export (`review.md` Ph. 7, Ph. 9) | **KEEP (Promoted to MVP)** | Shipped alongside PDF export in MVP from the same `CoverDocument` model. |
| Local profiles, presets, lossless PDF JSON re-import (`review.md` Ph. 4, Ph. 7) | **KEEP** | Profiles/presets in MVP; lossless PDF metadata re-import in Phase 2 (or MVP if engine supports `pdf-lib` cleanly). |

## 5. Units in Scope (Official JU Verification)

*Note: The official Jahangirnagar University domain is **`juniv.edu`** (not `juniv.edu.bd`). All 7 departments below belong to the **Faculty of Mathematical and Physical Sciences** (`https://development.juniv.edu/academics/faculties/mathematical-physical-sciences`); IIT is a standalone Institute.*

| # | Slug | Official English Name | Unit Type | Verification Status | Proposed Cover Header Wording | Source URL & Faculty-List Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `cse` | Department of Computer Science and Engineering | Department | **Verified** (name); Cover format: **To verify** | `Department of Computer Science and Engineering` | `https://juniv.edu/department/cse` — English faculty list; appends degree strings inline (e.g., `B.Sc(BUET), PhD(JU)`), needs cleanup when importing. |
| 2 | `phy` | Department of Physics | Department | **Verified** (name); Cover format: **To verify** | `Department of Physics` | `https://juniv.edu/department/phy` — English faculty list (`Name` + `Designation, Department of Physics`). |
| 3 | `chem` | Department of Chemistry | Department | **Verified** (name); Cover format: **To verify** | `Department of Chemistry` | `https://juniv.edu/department/chem` — English faculty list; some entries append degrees/VC roles inline, needs cleanup. |
| 4 | `math` | Department of Mathematics | Department | **Verified** (name); Cover format: **To verify** | `Department of Mathematics` | `https://juniv.edu/department/math` — English faculty list (`Name` + `Designation, Department of Mathematics`). |
| 5 | `geosc` | Department of Geological Sciences *(plural)* | Department | **Verified** (name); Cover format: **To verify** | `Department of Geological Sciences` | `https://juniv.edu/department/geosc` — Official name is **plural** (`Sciences`). English faculty list verified. |
| 6 | `sds` | Department of Statistics and Data Science | Department | **Verified** (name); Cover format: **To verify** | `Department of Statistics and Data Science` | `https://juniv.edu/department/sds` — Updated official name includes `and Data Science`. English faculty list verified. |
| 7 | `env` | Department of Environmental Sciences *(plural)* | Department | **Verified** (name); Cover format: **To verify** | `Department of Environmental Sciences` | `https://juniv.edu/department/env` — Official name is **plural** (`Sciences`). English faculty list verified. |
| 8 | `iit` | Institute of Information Technology | Institute | **Verified** (name); Cover format: **To verify** | `Institute of Information Technology` *(never "Department of...")* | `https://www.juniv.edu/institute/iit` — Standalone institute (often abbreviated `IIT-JU` / `IIT`). English faculty list verified. |

**Cover Format Verification Status (`To verify`):** Project owner has accepted JU cover page sample(s) to be provided later to finalize exact per-unit defaults and styling.

## 6. Cover Types and Field Model

**Cover Types (MVP):** `assignment`, `lab-report`, `report`, `thesis-project`.

*Student details are finalized to 5 fields per university convention: **Name, Roll, Registration No., Session, and Year/Semester** (plus `groupText` in Group submission mode). Exam Roll, Batch, Section, and Hall are intentionally excluded.*

| Field Group | Field Key | Type / Loose Validation | Status | Visibility by Cover Type | Required Rule (Default) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Institution** | `unitId` | Enum (8 units) | Verified | All | Required |
| **Document** | `coverType` | `assignment \| lab-report \| report \| thesis-project` | To verify | All | Required |
| | `itemNumber` | Text (max 20, safe chars) | To verify | `assignment`, `lab-report`, `report` | Optional (`0` allowed or hidden when blank) |
| | `title` | Multiline text (max 300) | To verify | All | Required |
| | `subtitle` | Text (max 200) | To verify | `report`, `thesis-project` | Optional |
| **Course** | `courseCode` | Plain text (max 30; user-typed) | C-02 | All (`thesis-project` optional) | Required (except `thesis-project`) |
| | `courseTitle` | Plain text (max 150; user-typed) | C-02 | All (`thesis-project` optional) | Required (except `thesis-project`) |
| **Student** | `submissionMode` | `individual \| group` | Confirmed | All | Required (`individual` default) |
| | `studentName` | Plain text (max 100) | Confirmed | `individual` | Required in `individual`; **ignored in `group`** |
| | `classRoll` | Plain text (max 30; NO parsing) | C-01 / Confirmed | `individual` | Required in `individual`; **ignored in `group`** |
| | `registrationNo` | Plain text (max 30; NO parsing) | C-01 / Confirmed | `individual` | Optional (shown when provided) |
| | `session` | Plain text (max 20; NO parsing) | C-01 / Confirmed | `individual` | Optional (shown when provided) |
| | `yearSemester` | Plain text (max 40, e.g., `3rd Year, 1st Sem`) | Confirmed | All | Optional (shown when provided) |
| | `groupText` | Multiline text (max 1000) | Confirmed | `group` | Required in `group`; auto-fitted |
| **Teacher(s)** | `teachers[0]` | `{ name, designation, unitName }` | Confirmed | All | `name` required; selected from selected unit's dropdown (or manual entry) |
| | `teachers[1]` | `{ name, designation, unitName }` | Confirmed | Optional 2nd teacher | All optional; **must render its own `unitName`** |
| **Dates** | `dateOfExperiment` | Date (`YYYY-MM-DD`, optional) | To verify | `lab-report` only | Optional |
| | `dateOfSubmission` | Date (`YYYY-MM-DD`, optional) | To verify | All | Required (defaults to today) |
| **Options** | `showBorder`, `showWatermark`, `logoMode`, `customLogoDataUrl`, `showAssessmentTable`, `courseLabelMode` | Booleans / enum (`none \| site \| upload`) / (`Course Code \| Course No.`) | Confirmed | Per template config | Safe defaults |

## 7. Functional Requirements

| ID | Priority | Requirement | Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| **FR-01** | Must | Unit selection for 8 JU units | Dropdown lists all 8 verified JU units (`units.json`); `Institute of Information Technology` never renders `"Department of"`. |
| **FR-02** | Must | 4 cover page types | Switching between `assignment`, `lab-report`, `report`, `thesis-project` updates labels (`Experiment No.` vs `Assignment No.`, `Submitted to` vs `Supervised by`) and date fields without losing entered text. |
| **FR-03** | Must | Plain-text student & course entry | Only the 5 student fields (Name, Roll, Registration No., Session, Year/Semester) exist in individual mode. Entering any roll/registration/session never mutates unit or session (C-01). No bundled course list exists (C-02). |
| **FR-04** | Must | Individual & Group submission modes | Switching to `group` hides individual fields and validates only `groupText`—never blocking export for empty `studentName` or `classRoll` (`TC-BUG-07`). |
| **FR-05** | Must | Department-filtered teacher dropdown + manual entry | Selecting a unit filters the primary faculty dropdown to **only that unit's teachers** from seeded `data/teachers.json`. Users can toggle/switch to manual entry anytime. Optional 2nd teacher allows selecting from any unit (defaulting to the selected unit) and displays its own `unitName` (`TC-BUG-05`). |
| **FR-06** | Must | Live A4 preview & deterministic 1-page auto-fit | Preview updates within 300ms (debounced). Auto-fit scales spacing/fonts deterministically so exported PDF is **always 1 page** (`TC-BUG-01`). |
| **FR-07** | Must | Client-side PDF export + smart filename | Exports vector A4 PDF offline with sanitized filename (`<Unit>_<CourseCode>_<Type>_<No>.pdf`, replacing all whitespace/unsafe chars). Supports `navigator.share` on mobile when available. |
| **FR-08** | Must | Shareable prefilled CR link (`#hash`) | "Copy Link for Classmates" encodes unit, coverType, course, title, teacher(s), dates, template, and non-PII options into compressed base64url `#d=...` (excluding all student PII and uploaded custom logo bytes). Opening link populates shared fields while keeping the recipient's local student profile intact. |
| **FR-09** | Must | Local profiles & course history/presets | IndexedDB stores 1+ student profiles (5 student fields + unit) and auto-remembers user's own typed `courseCode -> courseTitle` pairs plus recent covers. Full JSON backup/restore validates schema before importing. |
| **FR-10** | Must | Config-driven templates (2+ in MVP) | At least 2 distinct templates (`classic-ju`, `bordered-academic`) driven by declarative config without duplicating form logic. |
| **FR-11** | Must | Inline non-blocking validation | Replaces `window.alert`/`window.confirm` with inline accessible field errors and a preflight warning banner (e.g., non-Latin script warning, submission date before experiment date). |
| **FR-12** | Should | In-app browser detection banner | Detects Messenger/Facebook/Instagram WebViews and shows a dismissible banner with "Open in Chrome/Safari" instructions so downloads succeed. |
| **FR-13** | Could | Lossless PDF JSON re-import | Embeds versioned JSON in exported PDF metadata/attachment for 1-click re-import (Phase 2 or MVP if zero-cost with chosen renderer). |
| **FR-14** | Must | Editable `.docx` export (MVP) | Generates editable A4 `.docx` from the same `CoverDocument` model via client-side `docx` library alongside PDF export. |

## 8. Non-Functional Requirements

| ID | Category | Target / Budget | Verification Method |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Performance (Load) | Initial JS + CSS < 250 KB gzipped (renderer WASM/chunk lazy-loaded); FCP < 1.8s on simulated Slow 4G / mid-tier Android. | Vite bundle analyzer + Lighthouse mobile CI |
| **NFR-02** | Performance (Export) | PDF generation < 1.5s on desktop, < 3.5s on mid-tier Android; preview update < 300ms. | Sprint 0 spike & E2E timing |
| **NFR-03** | Offline PWA | 100% functional offline after first load (Workbox precache of app shell, fonts, `units.json`, `teachers.json`). | Playwright `setOffline(true)` E2E test |
| **NFR-04** | Privacy | **Zero** runtime network requests to third-party origins; zero PII in URLs, logs, or network payloads. | Strict CSP + Playwright network-request assertion (`TC-BUG-06`) |
| **NFR-05** | Accessibility | WCAG 2.1 AA: full keyboard navigation, `aria-label` on icon buttons, `>= 4.5:1` contrast, no `window.alert`/`confirm`, accessible preview summary. | `axe-core` automated check + keyboard walkthrough |
| **NFR-06** | Browser / Device Matrix | Desktop: Chrome, Firefox, Edge, Safari (latest 2). Mobile: Android Chrome (360×800+), iOS Safari (375×812+), plus graceful fallback banner in Android Messenger/Facebook WebView. | Manual + Playwright mobile emulation |
| **NFR-07** | Maintainability | TypeScript strict mode, Biome lint/format, Zod runtime validation on all stored/imported/URL-hash data, automated CI tests. | GitHub Actions `ci.yml` |

## 9. UX Flows, Mobile-First Layout, and One-Page Auto-Fit Algorithm

### Mobile-First Screens
- **Desktop (`>= 1024px`):** Split pane—left scrollable 4-section editor (`Student`, `Course & Topic`, `Teacher`, `Template & Options`), right live A4 preview with top action bar (`Download PDF`, `Share Class Link`, `Profiles`).
- **Mobile (`< 1024px`):** Single-column editor with sticky bottom bar (`Preview A4` | `Download PDF`). Tapping `Preview A4` opens a full-screen pinch-zoomable preview sheet with `Download`, `Share PDF` (`navigator.share`), and `Copy Class Link`.

### Prefilled-Link Flow (CR -> Classmate)
1. CR fills non-PII fields and taps **Copy Class Link** -> app strips all student fields, validates payload via Zod, compresses with `fflate` (deflate + base64url), verifies URL length `<= 1,800` chars, and copies `https://<host>/#d=v1.<payload>`.
2. Classmate opens URL -> app parses `#d=...` strictly client-side (fragment is never sent to any HTTP server), merges shared fields into form state while **preserving** the classmate's active local student profile, shows a toast (*"Loaded shared cover for CSE 3102 — your student profile was kept"*), and clears or retains hash cleanly.

### Deterministic One-Page Auto-Fit Algorithm
To guarantee the **1-page invariant** (`FR-06`, `TC-BUG-01`) without Repo 1's silent page-2 overflow or Repo 2's hard-fail error:
1. Define 5 ordered **fit tiers** (`T0` default -> `T4` compact) in `src/core/auto-fit.ts`:
   - `T0`: base font `14pt`, title `16pt`, vertical gap `14pt`, margins `25.4mm` (left `30mm`), logo `96pt`.
   - `T1`: vertical gap `10pt`, logo `84pt`.
   - `T2`: base font `13pt`, title `15pt`, vertical gap `8pt`, logo `76pt`.
   - `T3`: base font `12pt`, title `14pt`, vertical gap `6pt`, margins `20mm` (left `25mm`), logo `68pt`.
   - `T4`: base font `11pt`, title `13pt`, vertical gap `4pt`, group-text scaled down to `min 9pt`.
2. Measure rendered height against A4 printable height (`297mm - topMargin - bottomMargin`)—or check PDF `pageCount === 1` after render.
3. Step deterministically `T0 -> T1 -> T2 -> T3 -> T4` until content fits on 1 page.
4. If `T4` still overflows (extreme adversarial input), clamp display with a visible inline warning banner (*"Text is unusually long—shorten title or group list to keep layout readable"*) and still prevent multi-page split on export.

## 10. Architecture and ADRs

### ADR-01: Client-Side PDF Renderer Decision (OPEN — Decided by Sprint 0 Spike)

**Context:** `review.md` recommended Typst WASM primarily for HarfBuzz Bangla shaping. Because **Bangla is now a non-goal (C-03)**, English-only rendering re-opens the choice among three client-side options.

| Criterion | Option 1: Typst WASM (`@myriaddreamin/typst.ts`) | Option 2: `@react-pdf/renderer` (v4.x) | Option 3: HTML/CSS `@page` Print-to-PDF |
| :--- | :--- | :--- | :--- |
| **Works offline (PWA)** | Yes (precached WASM + fonts) | Yes (precached JS + TTF fonts) | Yes (native browser) |
| **Guaranteed single page** | Excellent (native page count query + deterministic `.typ` fit loop) | Good (check `pageCount` via `pdf-lib` or pre-measure + tier loop) | Poor (browser print engines vary; user print dialog can add headers/footers or scale) |
| **Reliable download (Android Chrome, iOS Safari, Messenger WebView)** | High (produces real `Blob` PDF; Messenger WebView still needs "Open in Browser" banner) | High (produces real `Blob` PDF; proven in RUET repos) | **Fail on hard gate:** `window.print()` is broken/blocked in Messenger/FB WebViews and clunky on Android/iOS (no direct `.pdf` file download or `navigator.share` file) |
| **Preview == Output** | Exact (compile to SVG/PDF canvas from same `.typ` source) | Exact (render generated PDF Blob via `pdfjs-dist` or SVG) | Medium (screen CSS diverges from `@media print` across Safari/Firefox/Chrome) |
| **Bundle size & load on low-end phones** | Heavy: ~3–5 MB WASM + fonts (lazy-loaded) | Medium: ~1.2–1.6 MB JS + fonts (lazy-loaded) | Tiny: < 50 KB |
| **Editable DOCX parity** | Shared `CoverDocument` JSON -> separate `docx` builder | Shared `CoverDocument` JSON -> separate `docx` builder | Shared `CoverDocument` JSON -> separate `docx` builder |
| **License** | Apache-2.0 (Typst & `typst.ts`) | MIT | Web standard (N/A) |

**Sprint 0 Spike (1 Day — Hard Pass/Fail Gates):**
Build a throwaway single-page prototype for **Option 1 (Typst WASM)** and **Option 2 (`@react-pdf/renderer`)** (Option 3 is retained only as a fallback print button unless it somehow passes direct-file download, which browsers do not natively support):
- **Gate 1 (Offline):** Generates valid A4 PDF with network disabled in DevTools.
- **Gate 2 (1-Page Invariant):** Stress fixture (300-char title + 2 teachers + group list + assessment table) auto-fits to **exactly 1 A4 page**.
- **Gate 3 (Mobile Download):** Real `.pdf` file downloads cleanly on Android Chrome and iOS Safari (no blank file, no print-dialog trap) and opens in a PDF viewer with crisp vector text.
- **Gate 4 (Low-End Phone Budget):** Cold render on 4× CPU-throttled mobile completes in `< 3.5s` and memory stays `< 150 MB`.
- **Gate 5 (Preview == Output):** Exported PDF raster matches preview with `< 1%` pixel diff.

**Decision Rule:** Pick the engine that passes **every** hard gate at the lowest bundle/maintenance cost; if both pass and tie, prefer **exact `preview == output`** (preliminary hypothesis: **`@react-pdf/renderer`** will likely win for English-only due to smaller bundle, MIT license, and React JSX templates, with **Typst WASM** as the clean upgrade path if complex math/typesetting or future Bangla is ever added).  
**Fallback:** If a low-end device OOMs on PDF Blob generation, expose a secondary `"Print / Save as PDF"` (`@page { size: A4; }`) escape hatch.

### ADR-02..ADR-04
- **ADR-02 (Static PWA, Zero Backend, GitHub Pages):** Host static Vite output on **GitHub Pages** (`https://sufal6785.github.io/ju-cover-page/`, `base: '/ju-cover-page/'`, `<meta>` CSP, Workbox SW with subpath-safe precaching). Package manager: `npm`. All directory data ships as static JSON validated in CI.
- **ADR-03 (Hash-Only Share Links):** Encode CR prefilled state in `location.hash` (`#d=v1.<deflate-base64url>`). URL fragments are never transmitted in HTTP requests or server logs.
- **ADR-04 (Local-First Storage):** Use IndexedDB (via `idb-keyval` or lightweight wrapper) for profiles, custom uploaded logo, presets, and history, with explicit `schemaVersion` and deterministic migration functions.

## 11. Data Model and JSON Schemas

### `data/units.json` (Versioned Static Catalog)
```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-28",
  "institution": { "name": "Jahangirnagar University", "location": "Savar, Dhaka-1342, Bangladesh" },
  "units": [
    {
      "id": "cse",
      "shortName": "CSE",
      "officialName": "Department of Computer Science and Engineering",
      "unitType": "department",
      "faculty": "Faculty of Mathematical and Physical Sciences",
      "headerLine": "Department of Computer Science and Engineering",
      "officialUrl": "https://juniv.edu/department/cse",
      "active": true
    }
  ]
}
```
*(All 8 verified units from Section 5 follow this schema; `iit` sets `"unitType": "institute"` and `"faculty": null`.)*

### `data/teachers.json` (Optional English Directory — Manual Entry Always Allowed)
```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-28",
  "teachers": [
    {
      "id": "cse-jugal-krishna-das",
      "name": "Dr. Jugal Krishna Das",
      "designation": "Professor",
      "unitId": "cse",
      "aliases": ["Jugal Krishna Das"],
      "sourceUrl": "https://juniv.edu/department/cse",
      "lastVerifiedAt": "2026-12-28",
      "active": true
    }
  ]
}
```
*Rules:* `designation` is an enum (`Lecturer | Assistant Professor | Associate Professor | Professor | Other`). Strip degree suffixes (`B.Sc`, `PhD`) into clean display names during PR review. `teachers.json` is optional—if empty or missing a teacher, the user types any name/designation/unit freely.

### Share-Link Payload (`#d=v1.<base64url(deflate(json))>`)
- **Schema Version:** `v: 1` (required; unknown versions show a friendly upgrade notice).
- **Compression & Size Limit:** `fflate.deflateSync` + base64url; hard cap **`<= 1,800` characters** total URL length (safe across WhatsApp, Messenger, Android, iOS).
- **Included Fields (Non-PII Only):** `v`, `unitId`, `coverType`, `templateId`, `courseCode`, `courseTitle`, `itemNumber`, `title`, `subtitle`, `teachers` (`[{ name, designation, unitName }]`), `dateOfExperiment`, `dateOfSubmission`, `yearSemester`, `options` (`showBorder`, `showWatermark`, `logoMode` excluding `upload` data URL, `showAssessmentTable`, `courseLabelMode`).
- **Explicitly Excluded Fields (NEVER serialized into share links):** `studentName`, `classRoll`, `registrationNo`, `session`, `groupText`, `submissionMode`, `customLogoDataUrl`.

### Local Storage Schema (IndexedDB, Versioned)
```ts
type LocalWorkspaceV1 = {
  schemaVersion: 1;
  activeProfileId: string | null;
  profiles: Array<{
    id: string; label: string; unitId: string;
    studentName: string; classRoll: string;
    registrationNo: string; session: string;
    yearSemester: string;
  }>;
  customLogoDataUrl: string | null;
  courseHistory: Array<{ courseCode: string; courseTitle: string; unitId: string; lastUsedAt: string }>;
  recentCovers: Array<{ id: string; savedAt: string; document: CoverDocument }>; // capped at 20
};
```
**Migrations:** Pure function `migrateWorkspace(raw: unknown): LocalWorkspaceV1` runs on startup; upgrades `v1 -> v2` sequentially, backs up corrupt blobs before resetting, and never crashes the app.

## 12. Template System Design

Separate three concerns strictly so adding a template or DOCX exporter never duplicates form or validation code:
1. **Content (`CoverDocument`):** Pure user data (unit, course, topic, student/group, teachers, dates) validated by Zod.
2. **Layout (`TemplateDefinition`):** Declarative metadata (`id`, `name`, `supportedCoverTypes`, `defaultOptions`, `unitOverrides`, `fitTiers[T0..T4]`) + renderer adapter (`renderPdf(doc, opts, tier)`, future `renderDocx(doc, opts)`).
3. **Options (`TemplateOptions`):** User toggles (`showBorder`, `showWatermark`, `showLogo`, `showAssessmentTable`, `courseLabelMode`).

**MVP Templates:** `classic-ju` (clean academic serif, centered header, borderless 2-column Submitted By / Submitted To) and `bordered-academic` (boxed table + optional CO/PO/Marks assessment grid).

## 13. Privacy, Security, and Legal

| Area | Policy & Implementation |
| :--- | :--- |
| **Content Security Policy (CSP)** | Ship `<meta http-equiv="Content-Security-Policy">` in `index.html` (GitHub Pages does not support `_headers`): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' (only if Typst WASM); style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self';` (`frame-ancestors` ignored in meta tags). |
| **No CDNs / No Trackers** | Zero Google Fonts, zero Umami/GA, zero AdSense, zero `tesseract.js` CDN workers. All fonts (e.g., open-licensed `TeX Gyre Termes` or `Liberation Serif`) bundled locally. |
| **Input Safety** | Never use `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`. Strip ASCII control chars (`\x00-\x1F` except `\n`), enforce max lengths, and validate all URL-hash / JSON-import payloads with Zod. |
| **JU Logo / Emblem Policy** | Official university seals are institutional marks, not covered by open-source licenses. Support both (a) a **default site JU logo slot** (strongly prefer bundling a self-hosted asset once verified rather than external runtime hotlinking, which would violate `C-04` CSP and break offline PDF/DOCX export) and (b) a **user-uploaded custom logo** stored locally in IndexedDB. |
| **Visible Disclaimer** | Persistent footer & About modal text: *"Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar University."* |
| **Asset Provenance & Repo License** | Track every font/icon/asset source & license in `THIRD_PARTY_NOTICES.md`. License your own code under **MIT**; credit the two RUET repos in `README.md` as research inspiration only (zero copied code/assets). |

## 14. Quality Plan and Bug-Regression Matrix

### Explicit Test Cases for Every Bug Found in `review.md`

| Test ID | Origin Bug (`review.md`) | Automated Test Assertion |
| :--- | :--- | :--- |
| **TC-BUG-01** | Silent 2-page overflow (R1 `PDFViewer.tsx:68`) / hard-fail alert (R2 `generate.tsx:46-50`) | Render overflow stress fixture (300-char title + 150-char course + 2 teachers + assessment table) -> assert auto-fit selects compact tier and exported PDF has **`pageCount === 1`** with zero thrown errors. |
| **TC-BUG-02** | Literal `"."` printed for empty student name (`cover-template.tsx:204/252`) | Render with `studentName: ""` -> assert extracted PDF text does **not** contain standalone `"."` placeholder. |
| **TC-BUG-03** | `"NaN"` in session field (`cover-template.tsx:214/262`) | Render with `classRoll: "AB12345"` and `session: "2021-22"` (or empty `session`) -> assert extracted PDF text never contains `"NaN"` and never computes session from roll. |
| **TC-BUG-04** | No-op section logic (`editor.ts:153`) | Enter rolls `001`, `060`, `120`, `2103042` -> assert `unitId`, `session`, `batch`, and `section` remain completely unchanged (verifies C-01: zero roll parsing). |
| **TC-BUG-05** | 2nd teacher prints 1st teacher's department (R1 `cover-template.tsx:247-248`) | Set Teacher 1 unit `CSE` and Teacher 2 unit `Institute of Information Technology` -> assert PDF prints each teacher's own unit verbatim (and no `"Department of Institute..."`). |
| **TC-BUG-06** | Umami leaks `studentId` (R1) & `tesseract.js` hits CDN (R2) | Playwright E2E fills form + exports PDF -> intercept all network requests and assert **0 requests** to any non-`localhost`/non-self origin and **0 requests** containing student roll/name. |
| **TC-BUG-07** | Export blocked in manual/group mode (R2 `preflight.ts:11-29`) | Set `submissionMode: 'group'`, leave `studentName` and `classRoll` empty, fill `groupText` -> assert validation passes with 0 errors and PDF exports cleanly. |

### Test Layers
- **Unit (Vitest):** Zod schemas, share-link encode/decode + PII stripping + size cap, local-storage migrations, auto-fit tier selection, filename sanitizer (multi-space & special chars), `units.json` / `teachers.json` schema validation.
- **Visual Regression (CI):** 6 golden fixtures (Standard Assignment, Lab Report + 2 Teachers, Thesis + Watermark, Overflow Stress Test, Empty/Special Chars `<>&"'—αβΩ`, Group Submission) -> rasterize PDF to PNG (`pdftoppm`) -> assert `pageCount === 1` + `pixelmatch` `< 0.5%` diff.
- **E2E & Accessibility (Playwright + `axe-core`):** Offline export, mobile `360×800` & `375×812` viewports, CR share-link hydration preserving local profile, zero critical/serious `axe` violations.

## 15. Repository Structure, CI/CD, and Hosting

```text
ju-cover-page/
├── AGENTS.md                        # Agent entrypoint
├── PROJECT_DETAILS.md               # This specification
├── THIRD_PARTY_NOTICES.md           # Font & icon provenance
├── .agent/skills/ju-cover-page/     # Coding-agent skill + references/
├── .github/
│   ├── ISSUE_TEMPLATE/              # teacher-update.yml, template-feedback.yml
│   ├── pull_request_template.md
│   └── workflows/
│       ├── ci.yml                   # Lint, typecheck, unit, JSON schema, visual regression
│       └── deploy.yml               # Static build -> GitHub Pages
├── data/
│   ├── units.json                   # 8 verified JU units
│   └── teachers.json                # Seeded English teacher catalog (unit-filtered)
├── public/
│   ├── fonts/                       # Self-hosted serif TTF/WOFF2
│   └── manifest.webmanifest
├── src/
│   ├── core/                        # schema.ts, share-link.ts, auto-fit.ts, filename.ts
│   ├── templates/                   # registry.ts, classic-ju.ts, bordered-academic.ts
│   ├── exporters/                   # pdf-exporter.ts, docx-exporter.ts
│   ├── storage/                     # db.ts, migrations.ts
│   └── ui/                          # Mobile-first React + Tailwind components
└── tests/
    ├── unit/
    ├── visual/                      # Golden PDF/PNG 1-page regression suite
    └── e2e/                         # Offline, privacy, share-link, a11y tests
```

**Hosting:** **GitHub Pages** (`https://sufal6785.github.io/ju-cover-page/`) with `base: '/ju-cover-page/'`, `<meta http-equiv="Content-Security-Policy">` in `index.html`, and Workbox PWA precaching.

**Git Branching Workflow:** Frequent, atomic feature-by-feature commits using `npm` and Conventional Commits. Every feature is built on a dedicated subbranch (`feat/<name>`), tested (`lint`, `typecheck`, `test`), and merged into `main` only when all checks pass (contributor-ready workflow).

## 16. Data Maintenance Process

- **No Course Data to Maintain (C-02):** Never add course JSON files; close any course-catalog PRs politely citing C-02.
- **Units (`data/units.json`):** Rarely changes; any new JU department/institute requires official `juniv.edu` URL verification + CI schema check.
- **Teachers (`data/teachers.json`):** Updated via GitHub Issue template (`Update/Add JU Teacher` requiring official `juniv.edu` profile link) and community PRs validated automatically in CI (JSON schema, valid `unitId`, clean English name without degree suffixes, ISO `lastVerifiedAt`). Target effort: ~30–60 min per semester.

## 17. Roadmap

| Phase | Duration | Milestones & Exit Criteria |
| :--- | :--- | :--- |
| **Sprint 0** | 1 day | Run ADR-01 renderer spike (`Typst WASM` vs `@react-pdf/renderer`) on desktop + Android Chrome + iOS Safari; record benchmark results; lock renderer decision. |
| **MVP** | ~2 weeks (Days 2–14) | **Week 1:** Scaffold Vite/React/TS/Tailwind PWA, `units.json` (8 JU units), Zod schemas, local profile/course-history IndexedDB + migrations, mobile-first editor, 2 config-driven templates, deterministic 1-page auto-fit.<br>**Week 2:** Shareable `#hash` CR links, seeded `teachers.json` (department-filtered + manual entry), `.docx` export, in-app browser banner, CSP + Workbox offline SW, all 7 `TC-BUG-*` tests + visual regression CI, deploy to GitHub Pages. |
| **Phase 2** | Post-MVP | Editable `.docx` export (`docx` JS), lossless PDF JSON re-import, batch CSV generation (merged PDF/ZIP), additional unit-specific templates verified with CR samples, native Web Share API polish. |

## 18. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| Unit cover-page conventions differ significantly across the 8 JU units | High | High | Collect 2–3 accepted covers per unit from CRs before finalizing defaults; keep fields toggleable in config-driven templates. |
| Messenger / Facebook in-app WebView blocks PDF Blob download | High | High | Detect in-app WebView (`FR-12`), show clear "Open in Chrome/Safari" guide, and support `navigator.share` where available. |
| JU logo trademark / institutional-mark concern | Medium | Medium | Default to logo-off or user-uploaded emblem + prominent unofficial disclaimer (`C-06`) until policy is confirmed. |
| Teacher list becomes stale after promotions | Medium | Low | Manual typing always works (`FR-05`); show `lastVerifiedAt` subtly and accept 1-click GitHub Issue/PR updates. |
| Non-Latin / Bangla pasted into English-only fields | Medium | Low | Strip/warn gracefully without crashing or corrupting surrounding English text (`C-03`). |

## 19. Decisions Confirmed & Pending Items

### Confirmed Decisions (28 December 2026)
- **Project & Repo:** `JU Cover Page Generator` — `https://github.com/sufal6785/ju-cover-page`.
- **Package Manager & Hosting:** `npm` + **GitHub Pages** (`https://sufal6785.github.io/ju-cover-page/`).
- **Student Fields (5 only):** Name, Roll, Registration No., Session, Year/Semester (plus `groupText` in Group mode; no Roll parsing per `C-01`).
- **Faculty Dropdown:** Seeded `data/teachers.json` across the 8 launch units, strictly filtered to the selected department/institute, with manual entry always available as an option.
- **Exports in MVP:** Both **PDF** and editable **`.docx`**.
- **Logo Options:** Dual support — default site JU logo slot + user-uploaded custom logo stored locally in IndexedDB.
- **Git Workflow:** Feature subbranch (`feat/<name>`) -> build + tests -> merge to `main` only when green.

### Pending / To Confirm Later
1. **Accepted JU cover sample(s):** Owner will share real accepted cover page(s) later to fine-tune template spacing, labels, and defaults.
2. **Site JU logo asset source (`C-04` vs hotlink):** Confirm whether to bundle a self-hosted JU emblem file locally (keeps offline PWA + zero third-party network requests intact) and supply/approve the image file or source URL.
