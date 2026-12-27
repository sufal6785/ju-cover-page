# RUET Cover Page Generator — Evidence-Based Repository Teardown

**Audit Date:** 28 December 2026  
**Repositories Reviewed:**
- **Repo 1 (`ruet-cover-page`):** `https://github.com/ruet-cover-page/ruet-cover-page.github.io` — Live: `https://ruet-cover-page.github.io/`
- **Repo 2 (`ruet-cover-page-generator-2`):** `https://github.com/rayyan2006bd-coder/ruet-cover-page-generator-2` — Live: `https://rayyan2006bd-coder.github.io/ruet-cover-page-generator-2/`

---

## TL;DR (Executive Summary)

**Relationship:** Repo 2 is an un-forked copy/derivative of Repo 1 (`fork: false` on GitHub; squashed into 1 initial commit on `2026-08-11`, preserving Repo 1's MIT copyright notice, assets, and core editor). Repo 1 is a lean, zero-backend static PWA; Repo 2 layers an ambitious local-first workspace, batch PDF/ZIP export, PDF roundtrip/OCR import, and an optional Hono + PostgreSQL admin backend on top of Repo 1's exact PDF renderer.

**What Worked:**
- **Instant RUET-specific UX:** Typing a 7-digit RUET roll number auto-selects the student's department (`studentID.substring(2, 4)`), and IndexedDB remembers `Roll -> Name` and `Course No -> Course Title` across visits (`src/store/editor.ts`).
- **Print-accurate vector A4 PDFs offline:** Both use `@react-pdf/renderer@4.3.0` with embedded `TeX Gyre Termes` (Times-equivalent serif) and Workbox PWA caching—no login, no install, fast client-side output (`test_01_standard_lab_report-1.png`).
- **Live teacher autocomplete:** Repo 1's author runs an actively scraped teacher API (`https://api.nabilsnigdho.dev/teachers`, 488 entries across 18 departments, updated `2026-12-27`). Repo 2 bundles an offline snapshot (`486` entries) plus a 73-course IPE curriculum.
- **Stronger privacy & validation in Repo 2:** Repo 2 strips Repo 1's Google AdSense and Umami analytics (which leaked student roll numbers), adds preflight validation, and embeds checksummed JSON inside exported PDFs for lossless re-import.

**Biggest Gaps (Both Repos):**
- **Critical — Complete Bangla failure:** Only `TeX Gyre Termes` (Latin/Greek) is registered. Any Bangla text renders as overlapping Latin-1 mojibake garbage (`screenshots/test_03_bangla_text_failure-1.png`).
- **Critical — Privacy leak (Repo 1):** `PDFDownloadLink.tsx:55-61` sends `studentId` (personally identifiable RUET roll number), course, and teacher to Umami Cloud on every download without disclosure.
- **Critical — Single hardcoded layout & page-2 overflow:** Both have only **one** cover layout (`cover-template.tsx`). Long inputs overflow onto Page 2 (`screenshots/test_04_overflow_stress_test-2.png`); Repo 1 hides Page 2 in preview (`PDFViewer.tsx:68`) and silently downloads a broken 2-page PDF, while Repo 2 throws a generic `"Could not download!"` error instead of auto-fitting.
- **Major — Broken/incomplete Repo 2 deployment & OCR contradiction:** Repo 2's live GitHub Pages bundle hardcodes `http://localhost:8787` (`PUBLIC_API` unset), breaks `post-build.ts` prerendering (empty `<div id="root"></div>`), only bundles courses for **1 of 14** departments (IPE), and calls `tesseract.js` default CDN despite docs claiming offline/no external transmission.
- **Major — Shared inherited code bugs:** Both repos have a no-op `if (roll < 60) 'A';` bug (Section A never autofills), print a literal `.` when `studentName` is empty, and output `Session: 20AB-NaN` on non-numeric rolls (`screenshots/test_05_edge_cases_bugs-1.png`). Repo 1 also prints the first teacher's department under the second teacher.

**Recommended Approach for Your Build:**
Build a **100% static, privacy-first client-side web app (Option B: Static HTML/CSS + Client PDF + Optional Client DOCX)** hosted free on Cloudflare Pages or GitHub Pages. Use **browser-native print-to-PDF (`@page { size: A4; }` + HarfBuzz shaping)** or **Typst WASM** for pixel-perfect English + Bangla rendering, plus `docx` (JS) for editable `.docx` export. Store departments, courses, and teachers as versioned static JSON files in the repo updated via GitHub Actions scrapers and community PRs—skipping a hosted PostgreSQL server entirely.

## Phase 0 — Setup

Both repositories were cloned with full git history (`git clone`) on `2026-12-28`, inspected via GitHub REST API, verified against their live GitHub Pages URLs (`HTTP/2 200`), and tested via an isolated Node.js `@react-pdf/renderer@4.3.0` harness reproducing `cover-template.tsx` with both repos' exact bundled fonts and images.

| Item | Repo 1 (`ruet-cover-page`) | Repo 2 (`ruet-cover-page-generator-2`) |
| :--- | :--- | :--- |
| GitHub URL | `https://github.com/ruet-cover-page/ruet-cover-page.github.io` | `https://github.com/rayyan2006bd-coder/ruet-cover-page-generator-2` |
| Live URL | `https://ruet-cover-page.github.io/` (`HTTP/2 200`, last-modified `2026-06-01`) | `https://rayyan2006bd-coder.github.io/ruet-cover-page-generator-2/` (`HTTP/2 200`, last-modified `2026-08-20`) |
| Live Teacher API | `https://api.nabilsnigdho.dev/teachers` (`HTTP/2 200`, 488 teachers, updated `2026-12-27T18:00:38Z`) | `PUBLIC_API` defaults to `http://localhost:8787` in live JS (`index.082df283.js`); falls back to bundled JSON + `api.nabilsnigdho.dev` |
| Live Browser / Lighthouse | Unverified (headless Chromium CLI restricted in sandbox; live HTML/JS audited directly and PDF output rendered via `@react-pdf/renderer@4.3.0` + `pdftoppm`) | Unverified (same sandbox constraint) |

## Phase 1 — Inventory

### Side-by-Side Repository Inventory

| Metric | Repo 1 (`ruet-cover-page.github.io`) | Repo 2 (`ruet-cover-page-generator-2`) |
| :--- | :--- | :--- |
| Primary Languages (GitHub API) | TypeScript (`113.5 KB`), CSS (`6.9 KB`), HTML (`1.5 KB`), JS (`0.3 KB`) | TypeScript (`516.3 KB`), PLpgSQL (`13.1 KB`), CSS (`7.6 KB`), HTML (`1.4 KB`), JS (`1.0 KB`), Dockerfile (`0.8 KB`) |
| Frontend Stack | React `18.3.1`, Rsbuild `1.7.5`, Tailwind CSS `4.3.0`, Radix UI / shadcn, Jotai `2.20.0`, TanStack Query `5.100.14`, `@react-pdf/renderer` `4.3.0`, `react-pdf` `10.4.1`, Workbox `7.4.1`, Bun | Same frontend core + `pdf-lib` `1.17.1`, `fflate` `0.8.3`, `tesseract.js` `7.0.0`, `zod` `4.3.6`, `fake-indexeddb` `6.2.5` |
| Backend Stack | None in repo (calls external `PUBLIC_API` at `api.nabilsnigdho.dev`) | Optional Bun workspace `server/`: Hono `4.13.1`, Drizzle ORM `0.44.7`, `postgres` `3.4.9`, `@hono/zod-validator` `0.7.6`, Docker Compose PostgreSQL |
| Build & Deploy | `bun run build` (`rsbuild build && bun run post-build.ts` w/ Puppeteer prerender + Workbox SW) -> GitHub Actions -> GitHub Pages | Same frontend build (with `PUBLIC_BASE_PATH=/ruet-cover-page-generator-2/`) + `bun run build:api` -> GitHub Actions -> GitHub Pages (frontend only) |
| Repo Size | GitHub API: `6,475 KB`; Local clone: `9,320 KB` (`2,676 KB` working tree) | GitHub API: `1,127 KB`; Local clone: `4,332 KB` (`3,080 KB` working tree) |
| License | **MIT License** (`Copyright (c) 2024 S. Mahmud Nabil`, `LICENSE:1-21`) | **MIT License** (`Copyright (c) 2024 S. Mahmud Nabil`, `LICENSE:1-21`, identical to Repo 1) |
| README Quality | Minimal (29 lines): only `bun install/dev/build/preview` commands; no screenshots, features, env vars, or architecture | Thorough (127 lines) + 6 files in `docs/` (`api.md`, `deployment.md`, `local-workspace.md`, etc.) + `IMPLEMENTATION_PLAN.md` |
| Contributors | 1 (`NabilSnigdho`: 82 commits; `about.tsx` credits `@mdasadur5027`) | 1 (`rayyan2006bd-coder`: 5 commits) |
| Commit Timeline | First: `cb07872` (`2024-09-16`); Last: `4cdfcdb` (`2026-06-01`); 82 commits (heavy burst Sep–Oct 2024: 44 commits, sporadic maintenance through Jun 2026) | First: `19a3107` (`2026-08-11`); Last: `a59d460` (`2026-08-20`); 5 commits total over 9 days |
| Issues & PRs | 1 closed Issue (`#2`: Export/Import configs, `2026-03-28`), 0 open; 1 closed PR (`#1`: `feat: teachers`, `2024-10-12`), 0 open | 0 Issues, 0 PRs |
| Stars / Forks | 7 stars, 3 forks | 5 stars, 0 forks |
| CI & Tests | CI builds/deploys only (`.github/workflows/gh-pages.yaml`); **No automated tests** | CI runs Biome lint, `tsc` frontend+API, `bun test` unit/integration tests, and builds both (`gh-pages.yaml:24-44`); includes `server/tests/` (4 files), `src/**/*.test.ts(x)` (9 files), and `tests/e2e/` (2 Puppeteer suites) |

### License & Reuse Implications
Both repos are licensed under the **MIT License** (`Copyright (c) 2024 S. Mahmud Nabil`). Legally, MIT permits studying, modifying, and redistributing code if the copyright notice and license text are retained. Per your project rules, you will write clean-room code and original templates—so do **not** copy code, `src/components/cover-template.tsx`, `motto.png`, or `RUET-Logo.png` from either repo. Note that **the MIT license covers the software only, not RUET's university seal/logo** (see Phase 8).

### Forensic Evidence of Copying / Lineage
Repo 2 is marked `fork: false` on GitHub (`meta/repo2_repo.json`), but is a direct codebase copy of Repo 1 with squashed git history:
- Identical `LICENSE` (`Copyright (c) 2024 S. Mahmud Nabil`), `package.json` `"name": "ruet-cover-page"`, `.husky/pre-commit`, `knip.json`, and `public/google47b7343430ed42fc.html` (Repo 1 author's Google Search Console verification file!).
- Byte-for-byte SHA-256 identical assets: `public/screenshot1.webp` (`8ede9f75aa1c`), `screenshot2.webp` (`bd2176a8855e`), `screenshot3.webp` (`6ab3e556fac4`), `og.jpg` (`af998c9442fd`), `RUET-Logo.png` (`1ec621c74af7`), `motto.png` (`4922760ec366`), and both `TeXGyreTermes-*.ttf` fonts.
- Verbatim inherited bugs and typos: `if (roll < 60) 'A';` (`src/store/editor.ts:153`), `courseInfoBellowTitle` / `datesBellowTitle` (`src/store/editor.ts`), and `{studentName || '.'}` (`cover-template.tsx`).
- Repo 1 itself credits two upstream inspirations in comments: `shadcn-autocomplete-demo` (`src/components/editor/teacher-name.tsx:2`) and `next-themes` (`src/lib/theme.ts:2`).

## Phase 2 — Product Walkthrough (Student User Perspective)

### Input Fields & Cover Types
Both apps organize editing into a 4-tab sidebar (`Student`, `Subject`, `Teacher`, `Settings`) paired with a live PDF preview pane (`screenshots/app_ui_screenshot_1.png`, `app_ui_screenshot_2.png`).

| Area | Repo 1 Behavior | Repo 2 Behavior |
| :--- | :--- | :--- |
| Cover Page Types | 4 types (`src/store/editor.ts:95`): `Lab Report`, `Assignment`, `Report`, `Thesis`. `Lab Report` adds `Date of Experiment` and labels item as `Experiment No./Title`; `Thesis` swaps `Submitted to` -> `Supervised by`, flips column order, and prints `"A project & thesis report on"`. | Same 4 types (`src/store/editor.ts`). Adds an "Approved cover template" dropdown (`template-directory.tsx`), which only toggles the 8 boolean settings when connected to a published backend dataset. |
| Student Inputs | `Manual Input` toggle (free-text textarea with auto-shrinking font for group submissions), `Student ID` (7-digit roll auto-maps digits 3–4 to 14 student departments), `Section`, `Full Name`, `Department`, `Group`. | Same fields + `PdfAutofillDialog` button in Student header + optional `studentSessionValue` / `studentSeriesValue` overrides + Local Profiles with "identity locks" (`workspace-dialog.tsx`). |
| Subject Inputs | `Course No.` (or `Course Code`), `Course Title`, `Type`, `Cover No.`, `Title` (textarea), `Date of Experiment` (Lab Report only), `Date of Submission`, optional `CO`/`PO` (when Assessment Table is enabled). | Same fields + searchable `CourseDirectory` combobox (bundled 73-course IPE catalog with year/semester/credit metadata) + course presets. |
| Teacher Inputs | Primary teacher (`Name` combobox via API, `Designation`, `Department`) + optional Second Teacher (revealed after Primary Teacher is filled). | Same fields, backed by bundled 486-teacher offline snapshot + optional backend suggested-teacher autofill per course. |
| Semester / Session | No semester field. `Session` is derived purely from first 2 digits of `Student ID`: `20{id[0:2]}-{+id[0:2]+1}` when `Show student session` is toggled on (`cover-template.tsx:212-215`). `Series` is `{id[0:2]} Series`. | Same derived logic in `cover-template.tsx:262`, plus year/semester metadata on bundled IPE courses (`ipe-course-directory.json`). |
| Logo & Branding | Fixed raster `RUET-Logo.png` (90×104 pt) + calligraphic `motto.png` ("Heaven's Light is Our Guide") + optional 25%-opacity centered logo watermark (`cover-template.tsx:310-316`). | Identical logo, motto, and watermark assets. |
| Bangla & English | **English only.** UI and PDF have zero Bangla font or i18n support. Bangla input breaks PDF rendering (`screenshots/test_03_bangla_text_failure-1.png`). | **English only.** Identical font limitation. |
| Preview | Live split-pane PDF canvas rendered via `react-pdf` (`pdfjs-dist`), debounced on change. Hardcodes `pageNumber={1}` (`PDFViewer.tsx:68`). | Same `react-pdf` preview wrapped in `preview-panel.tsx`, plus workspace/batch/history dialogs. |
| Export Formats | **PDF only** (via `browser-fs-access` `fileSave`, plus a `ReactNativeWebView.postMessage` bridge for a wrapper app when `UA === 'ruet-cover-page-gen'`). No DOCX, PNG, or browser print button. | **PDF only** (single PDF with embedded `ruet-cover.json`, or Batch merged PDF / ZIP of PDFs via `fflate`). No DOCX or PNG export. |
| Saved Data & Autofill | `localStorage` for all fields/toggles + IndexedDB (`idb-keyval`) caching `Roll -> Name`, `Course No -> Title`, and teachers (1-hour TTL) + JSON settings import/export. | Adds structured IndexedDB local workspace (`database.ts`): Profiles, Course Presets, Undo/Redo snapshots, Generated History, Batch rows, and JSON backup/restore. |
| Mobile Behavior | Switches from split-pane to full-screen editor (`max-lg:`) with `"Let's go"` button on Teacher tab to flip to preview (`App.tsx:15,37,47`; `app_ui_screenshot_3.png`). Includes `InApp` dialog warning Facebook/Messenger in-app browser users. | Commit `b7f7fcc` improved mobile layout (`overscroll-contain`, responsive tabs) and removed the `InApp` popup (`tests/e2e/responsive-smoke.test.ts`). |
| Offline & Speed | Workbox Service Worker caches all static assets + fonts (up to 3 MB/file, `workbox-config.cjs`). Works fully offline after first load (teachers require prior visit to cache). Live HTML is prerendered (`44.8 KB`). | Same Workbox SW + bundled offline teachers & IPE courses. However, live HTML is **not** prerendered (`2.7 KB` empty root) and `tesseract.js` OCR requires network on first run. |

### Student User Flow

```mermaid
flowchart TD
    A["Open Web App (PWA)"] --> B["Tab 1: Student Info"]
    B -->|"Enter 7-digit RUET Roll"| C["Auto-detect Dept & Recall Name (IDB)"]
    B -->|"Repo 2 Only"| B2["Optional: PDF/Image Autofill or Load Profile"]
    C --> D["Tab 2: Subject & Dates"]
    B2 --> D
    D -->|"Repo 2 Only"| D2["Optional: Pick from 73 IPE Courses"]
    D --> E["Tab 3: Teacher Info"]
    D2 --> E
    E --> F["Search Teacher Autocomplete (API / Bundled)"]
    F --> G["Tab 4: Settings (Border, Watermark, CO/PO, etc.)"]
    G --> H{"Device Viewport"}
    H -->|"Desktop >= 1024px"| I["Live Side-by-Side PDF Preview"]
    H -->|"Mobile < 1024px"| J["Tap Preview / Let's Go"] --> I
    I --> K["Click Download PDF"]
    K -->|"Repo 1"| L["Render Blob & Save PDF + Umami Track"]
    K -->|"Repo 2"| M["Preflight Validation + 1-Page Check + Embed JSON"] --> N["Save PDF / Batch ZIP + Save History"]
```

## Phase 3 — Technical Flow

### Per-Repo Technical Breakdown

| Layer | Repo 1 (`ruet-cover-page.github.io`) | Repo 2 (`ruet-cover-page-generator-2`) |
| :--- | :--- | :--- |
| Data Model | Flat Jotai atoms in `src/store/editor.ts` (`Department` enum of 18 depts, 14 `studentDepartments`, `departmentMap` `00`–`13`, 4 `types`, 4 `designations`, 9 boolean settings). | Same Jotai atoms + strict Zod schemas in `shared/domain-contracts.ts` & `shared/api-contracts.ts` (`CoverFormData`, `EmbeddedPdfCoverData`, `DatasetExport`, `BatchCoverRow`). |
| Where Data Lives | Departments/designations hardcoded in `src/store/editor.ts:7-102`. Teachers fetched from `${PUBLIC_API}/teachers` (`api.nabilsnigdho.dev/teachers`) and cached in IndexedDB for 1 hour (`teacher-name.tsx:65-89`). No course database. | Bundled JSONs (`shared/data/ipe-course-directory.json` [73 courses], `legacy-teacher-directory.json` [486 teachers]) + optional Hono/PostgreSQL versioned releases (`server/src/db/schema.ts`, immutable published snapshots, `If-None-Match` ETag sync + SHA-256 verification). |
| Template Engine | React JSX components compiled by `@react-pdf/renderer@4.3.0` (`src/components/cover-template.tsx`, 406 lines). Flexbox layout (`View`, `Text`, `Image`). | Same `@react-pdf/renderer@4.3.0` `CoverTemplate` (`456 lines`), refactored to accept `values` prop for headless/batch rendering (`generate.tsx:42-44`). |
| PDF Production | Client-side only: `usePDF()` for live preview + `pdf(<CoverTemplate />).toBlob()` on download (`PDFDownloadLink.tsx:24`). Rendered to `<canvas>` in preview via `react-pdf` (`pdfjs-dist` worker). | Client-side only: `@react-pdf/renderer` generates base PDF -> `pdf-lib` loads bytes, enforces `pageCount === 1`, attaches SHA-256 checksummed `ruet-cover.json`, sets PDF metadata, and saves (`generate.tsx:41-94`). Batch mode merges via `pdf-lib` or zips via `fflate`. |
| Fonts & Bangla | Registers **only** `TeXGyreTermes-Regular.ttf` & `TeXGyreTermes-Bold.ttf` (`cover-template.tsx:19-22`). No Bangla font, no OpenType complex shaping fallback. | Identical font registration (`cover-template.tsx:21-24`). |
| Layout Fidelity (A4 / Margins / Overflow) | `<Page size="A4">` with `padding: '2.54cm'`, `paddingLeft: '3cm'` (binding margin), `gap: 16`, `fontSize: 16`. Only `manualSubmittedByText` uses canvas-measured binary search (`getBestFitFontSize`, `best-fit-font-size.ts:33-75`). No overflow guard on titles/teachers/assessment table. | Same A4 margins and font sizes. Adds hard `document.getPageCount() !== 1` throw in `generate.tsx:46-50` and character-length warnings in `preflight.ts:63-84`, but does **not** auto-scale layout to prevent overflow. |
| State & Validation | Jotai + `atomWithStorage` (`localStorage` via `SimpleStorage`) + `idb-keyval`. **Zero form validation** before export. | Jotai + custom IndexedDB database (`services/local/database.ts`) + Zod validation + `preflightCover()` blocking errors & confirmable warnings (`preflight.ts`). |
| Backend, Analytics & 3rd-Party Scripts | External teacher API (`api.nabilsnigdho.dev`), **Umami Cloud** (`cloud.umami.is/script.js`), **Google AdSense** (`googlesyndication.com`, `ca-pub-1220593650780710`). | Zero analytics/ads. Optional self-hosted Hono + PostgreSQL API (`server/src/app.ts`) with Argon2id admin auth, HttpOnly `SameSite=Strict` sessions, CSRF, rate limiting, and OpenAPI. `tesseract.js` v7 dynamically loads CDN WASM/traineddata on OCR. |

### Architecture Diagram (Repo 1 vs Repo 2)

```mermaid
flowchart LR
    subgraph Client["Browser Client (React 18 + Rsbuild + Jotai + Workbox PWA)"]
        UI["4-Tab Editor & Settings"]
        Store["Jotai Store + localStorage + IndexedDB"]
        Preflight["Repo 2: Preflight & Local Workspace"]
        ReactPDF["@react-pdf/renderer (TeX Gyre Termes)"]
        Preview["react-pdf (pdfjs-dist Canvas Preview)"]
        PdfLib["Repo 2: pdf-lib (1-Page Check + JSON Attach + Merge/ZIP)"]
        OCR["Repo 2: pdfjs-dist + tesseract.js Import"]
    end

    subgraph External["External / Optional Services"]
        LegacyAPI["api.nabilsnigdho.dev/teachers (488 teachers)"]
        Trackers["Repo 1 Only: Umami Analytics + Google AdSense"]
        Backend["Repo 2 Optional: Hono + Drizzle + PostgreSQL API"]
        TessCDN["Repo 2 OCR Runtime: tesseract.js Default CDN"]
    end

    UI <--> Store
    Store --> Preflight
    Store --> ReactPDF
    Preflight --> ReactPDF
    ReactPDF --> Preview
    ReactPDF -->|"Repo 1 Direct Blob"| Out1["Download .pdf"]
    ReactPDF -->|"Repo 2 Post-process"| PdfLib --> Out2["Download .pdf / .zip"]
    OCR --> Store
    Store <--> LegacyAPI
    Store -.->|"Repo 2 Sync (ETag + SHA-256)"| Backend
    UI -.->|"Repo 1 Only"| Trackers
    OCR -.->|"On Image/Scanned PDF"| TessCDN
```

### Sequence Diagram: Fill Form -> Preview -> Export

```mermaid
sequenceDiagram
    actor Student
    participant Editor as "Editor Tabs (Jotai)"
    participant Storage as "localStorage / IndexedDB"
    participant ReactPDF as "@react-pdf/renderer"
    participant Viewer as "PDFViewer (react-pdf)"
    participant Export as "Export Pipeline"

    Student->>Editor: "Type 7-digit Roll & Course Details"
    Editor->>Storage: "Persist atoms & lookup Roll->Name / Course->Title"
    Storage-->>Editor: "Auto-fill Dept & cached Name/Title"
    Editor->>ReactPDF: "Re-render <CoverTemplate /> (usePDF)"
    ReactPDF-->>Viewer: "Return PDF Blob"
    Viewer-->>Student: "Paint Page 1 on <canvas> (debounced)"
    Student->>Export: "Click Download PDF"
    alt "Repo 1"
        Export->>ReactPDF: "pdf(<CoverTemplate />).toBlob()"
        Export->>Student: "fileSave(blob) + window.umami.track(studentId...)"
    else "Repo 2"
        Export->>Export: "preflightCover() (errors block, warnings confirm)"
        Export->>ReactPDF: "pdf(<CoverTemplate values />).toBlob()"
        Export->>Export: "pdf-lib: assert pageCount === 1 & attach ruet-cover.json"
        Export->>Storage: "saveCoverHistoryRecord() in IndexedDB"
        Export->>Student: "fileSave(blob)"
    end
```

## Phase 4 — What Worked (Success Analysis)

### Observed Facts vs. Inference

| Signal / Feature | Observed Fact (Evidence) | Inference (Why It Drives Adoption) |
| :--- | :--- | :--- |
| RUET Roll Auto-Detection | `src/store/editor.ts:71-86,145-160` maps digits 3–4 (`00`–`13`) to all 14 RUET engineering/planning departments and caches `Roll -> Name` and `Course No -> Title` in IndexedDB. | Cuts repeat cover-page creation from ~3 minutes in Word to ~15 seconds once a student uses it once. |
| Official-Looking A4 Output | `cover-template.tsx:26-34` sets A4 with `2.54cm` margins, `3cm` left binding margin, `TeX Gyre Termes` serif, RUET crest, calligraphic motto, and optional CO/PO Assessment Table (`bdb4d99`). | Matches the standard RUET lab/assignment cover layout closely enough that teachers accept it without formatting complaints. |
| Live Teacher Directory | `api.nabilsnigdho.dev/teachers` is actively maintained (`id: 91`, `488` teachers across 18 departments, updated `2026-12-27`). | Eliminates spelling/designation lookup friction—students rarely remember whether a teacher was recently promoted to Associate Professor. |
| Zero-Install Offline PWA | Both ship Workbox SW + `manifest.webmanifest` (`workbox-config.cjs`) and run 100% in the browser on GitHub Pages. | Critical in Bangladesh university hostels/print shops where mobile data drops right before a lab deadline. |
| Community Traction | Repo 1 has 7 stars, 3 forks, 82 commits over ~21 months, PR `#1` (`feat: teachers`), and Issue `#2` (Import/Export, implemented in 3 days in `07c0ece`). Repo 2 reached 5 stars within days of launch (`2026-08`). | Small but genuine organic campus demand; Repo 2's rapid creation proves students want richer course/batch/autofill workflows beyond Repo 1. |
| Repo 2's Embedded JSON Roundtrip | `generate.tsx:57-67` attaches SHA-256-verified `ruet-cover.json` inside every PDF; `cover-import.ts` reads it back losslessly. | Lets a student drop last week's lab PDF into the app, bump `Experiment No.` from `03` to `04`, and download in 5 seconds. |

### Must-Have Features for Your Version
1. **Zero-install static PWA** with full offline support (assets, fonts, departments, courses, and teacher snapshots cached locally).
2. **RUET Roll smart autofill** (digits 3–4 -> department, digits 1–2 -> series & session, roll -> section A/B/C with working bounds) + persistent student profile(s).
3. **Searchable teacher & course directories** with manual override always allowed.
4. **Accurate A4 print layout** (`3cm` left binding margin, crisp vector RUET seal, motto, optional watermark, borders, CO/PO assessment table, 2nd teacher, and Manual/Group "Submitted by").
5. **Lossless re-import** (embedded JSON in PDF or shareable URL hash) so students can clone last week's cover in one click.
6. **True mobile-first UX** (fast thumb navigation, instant preview toggle, no broken in-app browser downloads).
7. **Zero PII telemetry** (never send roll numbers, names, or courses to analytics).

## Phase 5 — Gaps and Defects

### Deliberate Stress-Test Matrix (Verified via `@react-pdf/renderer@4.3.0` + Source Audit)

| Test Case | Repo 1 Result | Repo 2 Result | Evidence |
| :--- | :--- | :--- | :--- |
| Standard Lab Report (English) | Pass: 1 clean A4 page (`224.7 KB`) | Pass: 1 clean A4 page | `screenshots/test_01_standard_lab_report-1.png` |
| Thesis + Watermark + Borders + Series + Session | Pass: 1 clean A4 page (`223.7 KB`), column swap works | Pass: 1 clean A4 page | `screenshots/test_02_thesis_watermark_borders-1.png` |
| **Bangla Unicode Text** (`মোঃ রফিকুল ইসলাম`, Bangla course/title/teacher) | **FAIL:** Renders overlapping Latin-1 mojibake (`¬¾/é¿Ãí...`) | **FAIL:** Identical mojibake (same `TeX Gyre Termes` font) | `screenshots/test_03_bangla_text_failure-1.png`; `cover-template.tsx:19-22` |
| **Long Names + Long Titles + 2 Teachers + Assessment Table** | **FAIL:** Overflows to **2 pages**; preview hides page 2 (`pageNumber={1}`), silently downloads 2-page PDF | **FAIL:** Throws `expected one page, generated 2` and alerts `"Could not download!"` (no auto-fit) | `screenshots/test_04_overflow_stress_test-2.png`; `PDFViewer.tsx:68`; `generate.tsx:46-50` |
| **Empty Student Name** | **FAIL:** Prints a literal dot `.` under `Submitted by:` | **FAIL:** Same `{studentName || '.'}` in preview; preflight blocks download | `screenshots/test_05_edge_cases_bugs-1.png`; `cover-template.tsx:204` (R1) / `252` (R2) |
| **Non-Numeric Roll (`AB12345`) + Session** | **FAIL:** Prints `Session: 20AB-NaN` | Preflight blocks download (`/^\d{7}$/`), but live preview still renders `20AB-NaN` | `screenshots/test_05_edge_cases_bugs-1.png`; `cover-template.tsx:214` (R1) / `262` (R2) |
| **Special Characters** (`<RLC> "Alpha" & 'Beta' — α β Ω`) | Pass: Renders cleanly, no injection | Pass: Renders cleanly | `screenshots/test_05_edge_cases_bugs-1.png` |
| **Roll 1–59 Section Autofill** | **FAIL:** `if (roll < 60) 'A';` is a no-op; Section A never sets, roll 60 sets `B` | **FAIL:** Inherited verbatim | `src/store/editor.ts:153-155` (both repos) |
| **2nd Teacher Different Dept** | **FAIL:** Prints 1st teacher's department under 2nd teacher | **FIXED:** Uses `secondTeacherDept` | `screenshots/test_05_edge_cases_bugs-1.png`; R1 `cover-template.tsx:247-248`; R2 `cover-template.tsx:295-298` |
| **Manual Input Mode + Export** | Pass (auto-fits font via `getBestFitFontSize`) | **FAIL (Logic Bug):** `preflight.ts:12-28` still requires `student.name` & `student.roll` even when `manualSubmittedBy` is true | `repo2/src/services/pdf/preflight.ts:11-29` |
| Cross-Browser (Firefox / Safari) & Lighthouse | **Unverified** (not executed in sandbox) | **Unverified** (not executed in sandbox) | — |

### Prioritized Defect Register

| Severity | Defect | Applies To | Evidence |
| :--- | :--- | :--- | :--- |
| **Critical** | **Bangla text renders as corrupted mojibake** because only Latin/Greek `TeX Gyre Termes` is registered. | Both | `screenshots/test_03_bangla_text_failure-1.png`; `cover-template.tsx:19-22` |
| **Critical** | **PII leak to third-party analytics:** `studentId` (unique RUET roll), course, and teacher sent to `cloud.umami.is` on every download without notice, plus Google AdSense loaded globally. | Repo 1 | `src/components/PDFDownloadLink.tsx:55-61`; `src/index.html:24-33` |
| **Critical** | **Uncontrolled Page-2 overflow:** Long inputs split the Submitted-By/To box and dump dates + Assessment Table onto Page 2. Repo 1 hides Page 2; Repo 2 hard-fails export with no auto-scaling. | Both | `screenshots/test_04_overflow_stress_test-2.png`; R1 `PDFViewer.tsx:68`; R2 `generate.tsx:46-50` |
| **Major** | **Broken live API & prerender on GitHub Pages:** Repo 2's deployed JS calls `http://localhost:8787`; `post-build.ts` hits `/` while `PUBLIC_BASE_PATH` is `/ruet-cover-page-generator-2/`, deploying an empty `<div id="root"></div>` (`2.7 KB` vs Repo 1's `44.8 KB`). | Repo 2 | Live `index.082df283.js` (`localhost:8787`); `repo2/post-build.ts:42`; `gh-pages.yaml:43` |
| **Major** | **OCR privacy/offline contradiction:** Docs claim OCR is unavailable/offline without transmission, yet `cover-import.ts:711-726` runs `tesseract.js` `createWorker('eng')` fetching unpinned WASM/traineddata from default third-party CDNs. | Repo 2 | `README.md:85`; `docs/local-workspace.md:21`; `src/services/import/cover-import.ts:711-726` |
| **Major** | **Manual Input blocked by Preflight:** Enabling `manualSubmittedBy` hides Name/Roll inputs, yet `preflightCover()` still throws blocking errors if `student.name` or `student.roll` is empty. | Repo 2 | `src/services/pdf/preflight.ts:11-29`; `src/components/editor/editor.tsx:84-90` |
| **Major** | **Course coverage skew (1/14 departments):** Bundled curriculum covers only IPE (73 courses); all other 13 RUET student departments have zero bundled courses, and `server/seeds/teachers.json` has only 8 sample teachers. | Repo 2 | `shared/data/ipe-course-directory.json`; `server/seeds/teachers.json` |
| **Major** | **Zero tests & single-point-of-failure teacher API:** No unit/visual tests; if `api.nabilsnigdho.dev` goes down, new users get zero teacher autocomplete. | Repo 1 | `.github/workflows/gh-pages.yaml`; `src/components/editor/teacher-name.tsx:73` |
| **Major** | **Second Teacher prints wrong department:** `secondTeacherDepartment` atom is never read in `cover-template.tsx`. | Repo 1 | `src/components/cover-template.tsx:247-248`; `screenshots/test_05_edge_cases_bugs-1.png` |
| **Major** | **Unofficial RUET logo usage without documented permission:** Both bundle `RUET-Logo.png` / `.svg` under an MIT repo without trademark/insignia disclaimer. | Both | `src/assets/RUET-Logo.png`; `LICENSE` |
| **Minor** | **Section A autofill no-op bug:** `if (roll < 60) 'A';` missing `set(studentSection, 'A')`; roll `60` maps to `B`. | Both | `src/store/editor.ts:153-155` |
| **Minor** | **Misleading PDF export modes:** `high-quality` only disables PDF object streams (`useObjectStreams: false`, inflating file size); `compressed` only tweaks `objectsPerTick`. | Repo 2 | `src/services/pdf/generate.tsx:85-90` |
| **Minor** | **Import/Export drops `assessmentTable` & lacks validation/try-catch:** Added after import/export was written. | Repo 1 | `src/components/editor/import-export.tsx:12-21,38-54` |
| **Minor** | **Filename sanitizer & OG HTTP URLs:** Repo 1 only replaces the *first* space (`fileName.replace(' ', '_')`) and uses `http://` for `og:url` / `og:image`. | Repo 1 | `PDFDownloadLink.tsx:16`; `rsbuild.config.ts:38,42` |
| **Minor** | **Security hygiene (`npm audit`):** Static scan found zero `dangerouslySetInnerHTML`, `eval`, or `new Function` in runtime code (good). `npm audit` could not run directly on `bun.lock` (`Unverified` for transitive CVEs). | Both | Security regex scan; `bun.lock` |
| **Minor** | **Accessibility gaps:** Icon-only tabs rely on `aria-label` (good), but `window.alert`/`window.confirm` interrupt screen readers (R2), and `PDFViewer` canvas has no accessible text alternative (`PDFViewer.tsx:60-74`). | Both | `PDFDownloadLink.tsx:30-45` (R2); `PDFViewer.tsx:60-74` |

## Phase 6 — Comparison Matrix

| Dimension | Repo 1 (`ruet-cover-page.github.io`) | Repo 2 (`ruet-cover-page-generator-2`) |
| :--- | :--- | :--- |
| **Core Features** | 4 cover types, 9 layout toggles, 2nd teacher, Manual input, JSON settings import/export, live teacher search. | Everything in Repo 1 + 73 IPE courses, local profiles/presets/history/undo, batch PDF/ZIP export, PDF JSON re-import, OCR import, optional Admin UI. |
| **Tech Stack** | Static React 18 + Rsbuild + Tailwind 4 + Jotai + `@react-pdf/renderer` + Workbox. | Same frontend + `pdf-lib` + `fflate` + `tesseract.js` + `zod` + optional Hono/Drizzle/PostgreSQL API. |
| **PDF Output Quality** | Crisp English A4 vector PDF, but silent 2-page overflow, 2nd-teacher dept bug, and broken Bangla. | Crisp English A4 vector PDF, fixes 2nd-teacher dept, embeds JSON metadata, blocks 2-page PDFs (but no auto-fit), same broken Bangla. |
| **Code Quality & Tests** | Clean, small (~113 KB TS), Biome + Knip, but **0 tests** and zero runtime schema validation. | Much larger (~516 KB TS), Zod contracts, Biome + `tsc` + 15 test files in CI, but over-engineered backend and subtle bugs (Manual Input preflight, broken live prerender). |
| **Data Handling & Privacy** | Live auto-updated teacher API (488 teachers), zero courses. **Poor privacy:** sends `studentId` to Umami + loads AdSense. | Bundled offline teachers (486) + IPE courses (73). **Strong privacy** (no ads/analytics), except unpinned `tesseract.js` CDN on OCR. |
| **Maintenance & Deploy** | Battle-tested live site (`44.8 KB` prerendered), 82 commits over 21 months, easy to keep alive for \$0. | 5 commits in Aug 2026; live Pages build has broken prerender & `localhost:8787` API calls; backend requires self-hosting PostgreSQL. |

**One-Line Verdicts:**
- **Repo 1:** Fast, proven, zero-cost RUET cover generator that nailed student ergonomics, held back by PII tracking, no Bangla support, no tests, and silent overflow bugs.
- **Repo 2:** Ambitious local-first feature upgrade that fixes Repo 1's privacy and adds profiles/batch/PDF-roundtrip, but over-builds an undeployed PostgreSQL backend while leaving core PDF layout, Bangla, and multi-department course gaps unsolved.

## Phase 7 — Improvements & Differentiation (Prioritized Backlog)

| Priority | Item | Origin | Impact | Effort | Why It Matters |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P0** | **True Bangla + English typography** (HarfBuzz-shaped Noto Serif Bengali + Times/TeX Gyre Termes) | My suggestion | High | Medium | Fixes the #1 Critical defect in both repos; unlocks Humanities/Bangla courses & bilingual student names. |
| **P0** | **Guaranteed 1-page auto-fit engine** (progressive spacing & font-size scaling before ever spilling to Page 2) | My suggestion | High | Medium | Eliminates both Repo 1's silent 2-page PDF and Repo 2's dead-end `"Could not download!"` error. |
| **P0** | **Config-driven multi-template engine** (Classic RUET, Bordered Box, Minimal Modern, Dept-Specific Lab/Thesis variants) | My suggestion | High | Medium | Both repos hardcode 1 layout; departments (CSE, EEE, ME, Arch, IPE) have distinct visual preferences. |
| **P0** | **Privacy-first architecture** (zero analytics/ads, zero PII network calls, self-hosted assets/fonts only) | Found in Repo 2 (improved) | High | Low | Direct trust advantage over Repo 1's Umami roll-number tracking and Repo 2's CDN OCR leak. |
| **P1** | **All-14-department course & teacher JSON database** with GitHub PR templates + scheduled scraper PRs | My suggestion (extends Repo 2) | High | Medium | Beats Repo 2's IPE-only catalog without paying for or maintaining a PostgreSQL server. |
| **P1** | **Editable `.docx` export** alongside PDF (using client-side `docx` JS library) | My suggestion | High | Medium | Many RUET students/teachers ask for minor last-minute tweaks in Word or merging with a Word report. |
| **P1** | **Saved student profiles + lossless PDF JSON re-import** | Found in Repo 2 | High | Low | Huge repeat-use retention; fix Repo 2's Manual-Input preflight conflict. |
| **P1** | **Shareable prefilled URLs** (`#data=<compressed-base64>` hash, never sent to server) | My suggestion | High | Low | One CR (Class Representative) configures course + teacher + experiment title and drops 1 link in the batch Messenger/WhatsApp group! |
| **P2** | **Batch generation from CSV / student list** (e.g., lab group or full section -> merged PDF or ZIP) | Found in Repo 2 (extended to CSV) | Medium | Medium | High value for lab groups and CRs printing covers together. |
| **P2** | **PWA offline-first + install prompt + mobile print/share sheet (`navigator.share`)** | Found in Repo 1/2 (improved) | Medium | Low | Lets students share the generated PDF straight to WhatsApp/print shop on Android/iOS. |
| **P2** | **Bangla/English UI language toggle + WCAG AA accessibility** (keyboard-first, no `window.alert`, accessible preview) | My suggestion | Medium | Low | Broadens accessibility and polishes UX beyond both repos. |

## Phase 8 — What You Must Know Before Building

1. **Official RUET Cover Page Requirements Vary by Department:** There is no single university-wide digital standard enforced identically across all 14 undergraduate departments. Common variations include `Course No.` vs `Course Code`, inclusion of `Series` / `Session`, bordered vs borderless `Submitted by / Submitted to` blocks, CO/PO/Mark OBE (Outcome-Based Education) assessment tables, and 2-teacher lab signatures. **Action:** Collect 1–2 recent accepted cover pages (PDF/DOCX) from CRs in at least 5 departments (CSE, EEE, ME, CE, IPE/Arch) before locking your template specs.
2. **RUET Logo Legal & Branding Risk:** University crests and seals are institutional marks, even when widely circulated on student templates. **Action:** Include a clear, prominent footer/about disclaimer (*"Unofficial student-built tool; not affiliated with or endorsed by RUET"*), use a clean redrawn vector or let users upload/toggle an institution logo, and never claim "official" endorsement or put ads on top of the university brand.
3. **Data Freshness Without a Database:** Teacher designations change every promotion cycle and course codes change when curricula update. Repo 1 solved teachers with a separate scraper (`api.nabilsnigdho.dev/teachers`); Repo 2 built a full Postgres admin panel nobody deployed. **Best middle ground:** Keep `data/teachers.json` and `data/courses/<dept>.json` right in your GitHub repo, run a weekly GitHub Action to check `ruet.ac.bd` faculty pages and open an automated diff PR, and provide a 1-click "Report outdated teacher/course" GitHub Issue template.
4. **Hardest Technical Risks:**
   - **Bangla shaping in PDF:** `@react-pdf/renderer` (and `pdf-lib` / `jsPDF`) use fontkit/custom layout engines that frequently **break Bangla conjuncts (যুক্তবর্ণ) and vowel signs (কার)** even when a Bangla `.ttf` is loaded! Only **HarfBuzz-backed engines** (browser native print-to-PDF, headless Chromium, or **Typst WASM**) shape Bangla reliably.
   - **Cross-browser/mobile PDF consistency:** Mobile browsers (especially Android in-app browsers like Facebook Messenger) often hijack `<a download>` or render `@media print` differently. Test `navigator.share({ files: [pdfFile] })` + `Blob` URL fallback + an explicit Messenger/WhatsApp in-app browser banner.
5. **Hosting & Cost:** **\$0/month** on Cloudflare Pages or GitHub Pages (unlimited static bandwidth on Cloudflare Pages, custom domain optional ~\$10/yr). Avoid self-hosted Postgres/Node unless you have a verified multi-admin workflow.
6. **Student Discovery & Adoption:** The single highest-leverage viral loop on a Bangladeshi engineering campus is **CR-shared prefilled links** (one student fills Course + Teacher + Experiment + Date and drops the link in the batch Messenger/WhatsApp group; 60 classmates click it, enter only their own Roll/Name, and download). Add clean Open Graph previews and a QR code / "Copy Link for Classmates" button.
7. **Ongoing Maintenance:** ~1–2 hours per semester to merge teacher/course PRs and verify new batch roll prefixes (e.g., `25`/`26` series).

## Phase 9 — Recommended Design for Your Version

### Architecture Options

| Option | How It Works | Pros | Cons | Monthly Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Option A: Pure Static + `@react-pdf/renderer`** (Repo 1/2 pattern) | Client-side React -> `@react-pdf/renderer` PDF Blob | Offline, zero server, exact A4 coords | **Broken Bangla shaping** (no HarfBuzz), heavy JS bundle (~1.5 MB), no DOCX | \$0 |
| **Option B: Static PWA + Typst WASM (or Browser Print) + Client `docx` (RECOMMENDED)** | Client-side React/Vite + static JSON catalogs + **Typst WASM** (native HarfBuzz Bangla+English vector PDF) or `@page` print + `docx` library for `.docx` export | **100% offline, pixel-perfect Bangla & English**, guaranteed 1-page auto-fit, editable `.docx` export, zero PII leaves device, shareable `#hash` links | Typst WASM initial load (~2–4 MB, cached once by SW); needs small `.typ` template authoring | **\$0** (Cloudflare Pages / GitHub Pages) |
| **Option C: Server-Rendered Headless Chromium (Playwright/Puppeteer API)** | Frontend posts form JSON -> Node/Cloud Run renders HTML+CSS -> `page.pdf()` | Easy HTML/CSS templates, native browser HarfBuzz Bangla | Breaks offline mode, sends student PII to server, cold starts, scaling/hosting cost during lab-deadline spikes | \$5–\$25+/mo |

**Recommendation: Option B (Static PWA + Typst WASM PDF + `docx` JS export).**  
It solves the single hardest technical risk (HarfBuzz Bangla + English vector PDF fidelity) while staying 100% offline, 100% private (zero student data leaves the browser), \$0/month to host, and adding editable `.docx` export that neither existing repo offers. *(Pragmatic fallback if Typst WASM proves heavy on low-end Android phones: HTML/CSS `@page { size: A4; }` print-to-PDF for Bangla + `@react-pdf/renderer` with a preflight Bangla warning, or lazy-loading Typst WASM only on export.)*

### Proposed JSON Schema (Departments, Courses, Teachers)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "RUETDirectoryCatalog",
  "type": "object",
  "required": ["version", "updatedAt", "departments", "teachers", "courses"],
  "properties": {
    "version": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}(\\.\\d+)?$" },
    "updatedAt": { "type": "string", "format": "date-time" },
    "departments": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "rollCode", "shortName", "name", "isStudentDept"],
        "properties": {
          "id": { "type": "string" },
          "rollCode": { "type": ["string", "null"], "pattern": "^\\d{2}$" },
          "shortName": { "type": "string" },
          "name": { "type": "string" },
          "nameBn": { "type": "string" },
          "isStudentDept": { "type": "boolean" }
        }
      }
    },
    "teachers": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "name", "designation", "departmentId", "active"],
        "properties": {
          "id": { "type": "string" },
          "name": { "type": "string" },
          "nameBn": { "type": "string" },
          "designation": { "enum": ["Lecturer", "Assistant Professor", "Associate Professor", "Professor"] },
          "departmentId": { "type": "string" },
          "aliases": { "type": "array", "items": { "type": "string" } },
          "active": { "type": "boolean" },
          "lastVerifiedAt": { "type": "string", "format": "date" }
        }
      }
    },
    "courses": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["code", "title", "departmentId", "type"],
        "properties": {
          "code": { "type": "string" },
          "title": { "type": "string" },
          "departmentId": { "type": "string" },
          "year": { "type": "integer", "minimum": 1, "maximum": 5 },
          "semester": { "type": "string", "enum": ["Odd", "Even"] },
          "type": { "enum": ["Theory", "Sessional", "Project/Thesis"] },
          "credits": { "type": "number" },
          "defaultCoverType": { "enum": ["Lab Report", "Assignment", "Report", "Thesis"] }
        }
      }
    }
  }
}
```

### Config-Driven Template System Design
Separate **content data** (`CoverDocument`), **layout template** (`TemplateId`: `classic-ruet`, `bordered-obe`, `minimal-clean`, `thesis-formal`), and **theme/options** (`TemplateOptions`: watermark, borders, CO/PO table, label style, language `en`/`bn`). Each template is a declarative config + renderer adapter (`renderPreviewHtml`, `compileTypstPdf`, `buildDocx`) that runs a **layout-fit pass**: if vertical content exceeds A4 printable height (`246mm`), it steps down `gap` (`16pt -> 10pt`) and title `fontSize` (`16pt -> 13pt`) automatically so a cover page never spills onto Page 2.

### Proposed Repository Structure

```text
ruet-cover-studio/
├── .github/workflows/
│   ├── ci.yml                  # Lint, typecheck, unit tests, visual regression
│   ├── deploy.yml              # Build & deploy to Cloudflare Pages / GH Pages
│   └── sync-teachers.yml       # Weekly scraper -> opens PR on diff
├── data/
│   ├── schema.json             # JSON Schema validated in CI
│   ├── departments.json        # All 18 RUET depts + rollCode mapping
│   ├── teachers.json           # Versioned teacher snapshot
│   └── courses/                # Split by dept: cse.json, eee.json, ipe.json...
├── public/
│   ├── fonts/                  # TeXGyreTermes + NotoSerifBengali (self-hosted)
│   └── manifest.webmanifest
├── src/
│   ├── core/
│   │   ├── schema.ts           # Zod form & URL-hash codecs
│   │   ├── roll-parser.ts      # RUET 7-digit roll -> dept, series, session, section
│   │   └── auto-fit.ts         # Deterministic 1-page fitting rules
│   ├── templates/              # Config-driven templates (classic, obe, thesis)
│   ├── exporters/
│   │   ├── pdf-typst.ts        # Typst WASM compiler + embedded JSON metadata
│   │   └── docx-builder.ts     # Editable .docx export via `docx`
│   ├── storage/                # IndexedDB profiles, presets, history
│   └── ui/                     # Accessible React + Tailwind 4 mobile-first UI
└── tests/
    ├── unit/                   # Roll parser, schema, URL-hash, auto-fit
    └── visual/                 # Playwright + pixelmatch golden A4 PDF snapshots
```

### Testing Plan (Including Visual Regression)
- **Unit tests (Vitest):** 7-digit roll parser (all 14 depts, Section A `1–60`, B `61–120`, C `121–180`, invalid/non-numeric rolls), session formatting (`08 -> 2008-09`), URL hash encode/decode, Manual-Input validation bypass, and JSON catalog schema validation in CI.
- **Visual regression tests (CI):** Render 6 canonical fixtures (Standard Lab, Thesis + Watermark, Bangla + English Bilingual, Overflow Stress Test, 2-Teacher Different Depts, Group Manual Input) -> rasterize PDF to PNG via `pdftoppm` -> assert `pageCount === 1` on **every** fixture and compare against golden PNGs via `pixelmatch` (`< 0.5%` diff threshold).
- **Mobile & Offline E2E (Playwright):** Test `390×844` viewport, offline mode (`context.setOffline(true)`), and download/share triggers.

### 1–2 Week Solo MVP Scope vs. Phase 2

| Sprint | Scope |
| :--- | :--- |
| **MVP (Week 1–2, ~10–14 days)** | 1. Clean React + Vite + Tailwind PWA with mobile-first form & live preview.<br>2. Fixed RUET roll parser (dept, series, session, Section A/B/C) + 1 saved student profile.<br>3. 2 config-driven templates (`Classic RUET` + `OBE Bordered w/ CO/PO`), 4 cover types.<br>4. **English + Bangla** vector PDF export with 1-page auto-fit + embedded JSON re-import.<br>5. **Shareable prefilled URL** (`Copy Link for Classmates`) for CR viral adoption.<br>6. Bundled JSON for all 18 depts + initial teacher snapshot + 2–3 starter dept course lists.<br>7. Zero analytics/ads + CI unit & 1-page visual regression tests. |
| **Phase 2 (Post-Launch)** | 1. Editable `.docx` export.<br>2. Batch CSV generation (merged PDF / ZIP) for lab groups & full sections.<br>3. Full 14-department course catalogs via community PR templates + weekly teacher-sync Action.<br>4. Multi-profile switcher, course presets, history timeline, and Bangla UI toggle.<br>5. Native `navigator.share` sheet for direct WhatsApp/print-shop sharing. |

## Evidence Table

| Claim | Repo | Evidence (File / Line / Commit / URL / Screenshot) |
| :--- | :--- | :--- |
| Repo 1 metadata (7 stars, 3 forks, 82 commits, MIT, created `2024-09-15`) | Repo 1 | GitHub API `repos/ruet-cover-page/ruet-cover-page.github.io`; `LICENSE:1-21`; commits `cb07872`..`4cdfcdb` |
| Repo 2 metadata (5 stars, 0 forks, 5 commits, `fork: false`, MIT, created `2026-08-11`) | Repo 2 | GitHub API `repos/rayyan2006bd-coder/ruet-cover-page-generator-2`; `LICENSE:1-21`; commits `19a3107`..`a59d460` |
| Repo 2 copied Repo 1 assets verbatim (incl. Search Console file) | Both | SHA-256 match on `RUET-Logo.png`, `motto.png`, `TeXGyreTermes-*.ttf`, `screenshot1-3.webp`, `public/google47b7343430ed42fc.html` |
| Repo 1 leaks `studentId`, course, teacher to Umami + loads AdSense | Repo 1 | `src/components/PDFDownloadLink.tsx:55-61`; `src/index.html:24-33`; live `https://ruet-cover-page.github.io/` |
| Repo 2 removed Umami & AdSense | Repo 2 | `src/index.html:1-55`; `src/components/PDFDownloadLink.tsx:1-123` |
| Live teacher API works (`488` teachers, 18 depts, updated `2026-12-27`) | Repo 1/2 | `GET https://api.nabilsnigdho.dev/teachers` (`id: 91`, `updatedAt: 2026-12-27T18:00:38.618Z`) |
| Bangla text renders as overlapping Latin-1 mojibake | Both | `screenshots/test_03_bangla_text_failure-1.png`; `src/components/cover-template.tsx:19-22` (R1) / `21-24` (R2) |
| Long inputs overflow onto Page 2; R1 hides Page 2, R2 throws error | Both | `screenshots/test_04_overflow_stress_test-2.png`; R1 `PDFViewer.tsx:68`; R2 `src/services/pdf/generate.tsx:46-50` |
| Section A autofill is a no-op (`if (roll < 60) 'A';`) | Both | `src/store/editor.ts:153-155` (both repos) |
| Empty name prints `.`; non-numeric roll prints `20AB-NaN` | Both | `screenshots/test_05_edge_cases_bugs-1.png`; R1 `cover-template.tsx:204,214`; R2 `cover-template.tsx:252,262` |
| Repo 1 prints 1st teacher's dept for 2nd teacher; Repo 2 fixed it | Both | `screenshots/test_05_edge_cases_bugs-1.png`; R1 `cover-template.tsx:247-248`; R2 `cover-template.tsx:295-298` |
| Repo 2 live Pages bundle calls `localhost:8787` & skips prerender | Repo 2 | Live `https://rayyan2006bd-coder.github.io/ruet-cover-page-generator-2/` (`2,740 B` empty `#root`); `index.082df283.js` (`localhost:8787`); `post-build.ts:42` |
| Repo 2 OCR contradicts offline/no-transmission docs | Repo 2 | `README.md:85`; `docs/local-workspace.md:21`; `src/services/import/cover-import.ts:711-726` |
| Repo 2 Manual Input blocked by preflight required checks | Repo 2 | `src/services/pdf/preflight.ts:11-29`; `src/components/editor/editor.tsx:84-90` |
| Repo 2 bundled courses cover only IPE (73 courses) | Repo 2 | `shared/data/ipe-course-directory.json` (`courses: 73`) |
| Repo 2 export modes don't change visual quality/DPI | Repo 2 | `src/services/pdf/generate.tsx:85-90` |

## Open Questions for You

1. **Target departments at launch:** Do you want to launch first for your own department (e.g., CSE) with a complete 1st–4th year course list and expand via CR PRs, or crowdsource 3–4 departments before launch?
2. **Bangla priority:** Do you need full Bangla cover pages (Bangla labels + Bangla student/teacher/title text) in the MVP, or English layout with proper Bangla text support for names/Humanities courses?
3. **DOCX export timing:** Is editable `.docx` export a must-have in your 2-week MVP, or comfortable in Phase 2 after PDF + CR share links ship?
4. **Hosting & domain:** Are you happy with a free `*.pages.dev` / `*.github.io` URL for MVP, or do you plan to attach a custom domain?
