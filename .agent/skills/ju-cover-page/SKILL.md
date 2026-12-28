---
name: ju-cover-page
description: Build and maintain JU Cover Page Generator, a static privacy-first A4 cover-page PWA for Jahangirnagar University. Use when working on JU cover page features, cover template layouts, units.json, teachers.json, share link encoding/decoding, one-page fit auto-scaling, PDF/DOCX export, local storage migrations, or regression tests.
---

# JU Cover Page Generator — Coding Agent Skill

Build and maintain a clean-room, static, privacy-first PWA for Jahangirnagar University (JU) A4 academic cover pages (`https://github.com/sufal6785/ju-cover-page`). Treat `PROJECT_DETAILS.md` as the single source of truth for all requirements (`FR-*`, `NFR-*`, `ADR-*`, `TC-BUG-*`).

## Non-Negotiable Rules Checklist

Before writing or modifying any code, verify all six rules (`PROJECT_DETAILS.md` Section 3):

- [ ] **C-01 No roll-number parser:** Never derive unit, batch, session, or section from any roll or registration number. Plain text + loose validation only.
- [ ] **C-02 No hardcoded course catalog:** Never bundle course codes/titles. Course fields are user-typed and reused only via local history/presets or share links.
- [ ] **C-03 English UI (Bangla data preserved):** Active UI/export is English-only for now to keep covers clean; verified Bangla spellings remain stored in `data/units.json` (`headerLineBn`) and `data/teachers.json` (`nameBn`, `departmentNameBn`) for future templates. Never route Bangla conjuncts through `@react-pdf/renderer`.
- [ ] **C-04 Privacy-first:** Zero analytics, zero ads, zero third-party CDNs, zero runtime network calls carrying user data. All fonts/assets self-hosted; CSP enforced.
- [ ] **C-05 Clean-room:** Never copy code, templates, logos, or assets from the RUET reference repos.
- [ ] **C-06 Unofficial tool:** Preserve the visible *"Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar University."* disclaimer and follow Section 13 logo rules.

## Project Map

```text
PROJECT_DETAILS.md          # Authoritative spec (FR-*, NFR-*, ADR-*, TC-BUG-*)
data/units.json             # 8 verified JU units (department vs institute)
data/teachers.json          # Optional English teacher directory (manual entry always works)
src/core/                   # Zod schemas, share-link codec, auto-fit engine, filename sanitizer
src/templates/              # Config-driven templates (content vs layout vs options)
src/exporters/              # PDF exporter (ADR-01 winner) + Phase 2 DOCX exporter
src/storage/                # IndexedDB profiles, course history, migrations
src/ui/                     # Mobile-first accessible React + Tailwind UI
tests/                      # unit/, visual/ (1-page golden PNGs), e2e/ (offline & privacy)
```

For full regression assertions and schema checklists, read `references/regression-checklist.md` and `references/schemas-and-migrations.md` alongside this skill.

## Workflows

### 1. Add or Update a JU Unit (`data/units.json`)
1. Verify exact official English name, `unitType` (`department` vs `institute`), and URL on `juniv.edu` (`PROJECT_DETAILS.md` Section 5).
2. Add/update the entry in `data/units.json` ensuring `headerLine` never prefixes an institute with `"Department of"`.
3. Run schema validation and unit tests; add a fixture if the unit uses custom template overrides.

### 2. Add or Change a Cover Template (`src/templates/`)
1. Keep content (`CoverDocument`), layout (`TemplateDefinition`), and options (`TemplateOptions`) strictly separated (`PROJECT_DETAILS.md` Section 12).
2. Register the template in `src/templates/registry.ts` with explicit `fitTiers` (`T0..T4`) wired to `src/core/auto-fit.ts` (`FR-06`).
3. Verify all 4 cover types (`assignment`, `lab-report`, `report`, `thesis-project`), both `individual` and `group` modes (`TC-BUG-07`), and 2nd-teacher unit rendering (`TC-BUG-05`).
4. Add or update golden visual-regression fixtures in `tests/visual/` and confirm `pageCount === 1` (`TC-BUG-01`).

### 3. Update Teacher Data (`data/teachers.json`)
1. Verify English name, designation enum, and `unitId` against the official `juniv.edu` page; strip degree suffixes (`B.Sc`, `PhD`) from display names.
2. Set `lastVerifiedAt` (`YYYY-MM-DD`) and `sourceUrl`.
3. Never make `teachers.json` mandatory for form submission (`FR-05`). Run schema validation tests.

### 4. Change the Share-Link Schema (`src/core/share-link.ts`)
1. Bump payload version (`v: N -> N+1`) and keep a backward-compatible decoder for previous versions (`FR-08`).
2. Audit the serializer allowlist: **zero student PII fields** (`studentName`, `classRoll`, `registrationNo`, `session`, `groupText`, `submissionMode`, `customLogoDataUrl`) may ever enter `#d=...`.
3. Enforce compressed URL cap (`<= 1,800` chars) and add roundtrip + PII-exclusion unit tests.
4. If local storage changes too, add a sequential migration in `src/storage/migrations.ts` and test `vN -> vN+1`.

### 5. Change or Evaluate the PDF Renderer (`src/exporters/`)
1. Follow `ADR-01` in `PROJECT_DETAILS.md` Section 10 (all 5 hard gates must pass: offline, 1-page invariant, Android Chrome + iOS Safari download, `< 3.5s` throttled mobile budget, preview == output).
2. Keep renderer logic behind the exporter adapter interface so templates and UI stay decoupled.
3. Re-run the full `tests/visual/` 1-page regression suite and update CSP (`public/_headers`) only if WASM requires `'wasm-unsafe-eval'`.

## Commands (`npm`)

```bash
npm run dev
npm run lint && npm run typecheck
npm run test:unit
npm run test:visual
npm run test:e2e
npm run build
```

## Testing & Definition of Done

A change is **not done** until all checks pass:
- [ ] Lint, strict TypeScript typecheck, and all unit tests pass (`NFR-07`).
- [ ] **1-page invariant verified:** Overflow stress fixture renders to `pageCount === 1` (`FR-06`, `TC-BUG-01`).
- [ ] **Privacy verified:** E2E confirms 0 third-party network requests and 0 PII in URLs/network (`NFR-04`, `TC-BUG-06`).
- [ ] **Offline verified:** App renders and exports PDF with network disabled (`NFR-03`).
- [ ] **Bug regressions covered:** All 7 `TC-BUG-01`..`TC-BUG-07` assertions pass (see `references/regression-checklist.md`).
- [ ] **Accessibility checked:** No `window.alert`/`window.confirm`; keyboard navigable; zero critical `axe` issues (`FR-11`, `NFR-05`).

## Never Do

- Never parse roll/registration numbers to infer department, batch, session, or section (`C-01`, `TC-BUG-04`).
- Never bundle course codes/titles (`C-02`).
- Never break Bangla conjuncts by routing Bangla cover exports through `@react-pdf/renderer` (`C-03`).
- Never add analytics (Umami, GA), ads, Google Fonts, or CDN-loaded WASM/OCR (`C-04`, `TC-BUG-06`).
- Never copy code, templates, logos, or assets from the RUET repos (`C-05`).
- Never render a literal `"."` for empty fields (`TC-BUG-02`), `"NaN"` in dates/sessions (`TC-BUG-03`), wrong 2nd-teacher unit (`TC-BUG-05`), silent 2-page PDFs (`TC-BUG-01`), or block export in group mode (`TC-BUG-07`).
- Never use `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`.

## Git Rules (Contributor-Ready Branch Workflow)

1. **Feature subbranch per feature:** Create a subbranch (`feat/<name>`, `fix/<name>`, `docs/<name>`) from `main` for every feature/fix. Do not develop directly on `main`.
2. **Test before merge:** Run lint, typecheck, and relevant tests on the branch; merge into `main` **only when all checks pass**.
3. **One feature or fix per commit:** Keep commits frequent, atomic, and scoped.
4. **Conventional Commits:** `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:` (e.g., `feat(share): encode non-PII fields in hash v1`).
5. **Tests in the same commit:** Every feature or bug fix includes its unit/visual/E2E test in the same commit.
6. **Never commit a red state:** Lint, typecheck, and tests must pass before committing.
7. **Never run `git add .` blindly:** Stage explicit file paths after reviewing `git status` and `git diff`.
8. **Mandatory co-author trailer on EVERY commit:**
   `Co-authored-by: Ayesha2891 <ayeshaesha2005@gmail.com>`
