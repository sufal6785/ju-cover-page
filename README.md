# JU Cover Page Generator

A free, offline-capable, privacy-first Progressive Web App (PWA) for generating print-ready A4 academic cover pages (**PDF** and editable **`.docx`**) for Jahangirnagar University students.

> **Disclaimer:** Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar University.

## Features
- **8 JU launch units** (7 departments in the Faculty of Mathematical and Physical Sciences + Institute of Information Technology) with verified official English names.
- **4 cover types:** Assignment, Lab Report, Report, Thesis/Project.
- **Department-filtered faculty dropdown** seeded from `juniv.edu` (`data/teachers.json`), with manual entry always available.
- **Deterministic 1-page A4 PDF export** (`@react-pdf/renderer` + `pdf-lib` auto-fit `T0..T4`) and **editable `.docx` export** (`docx`).
- **Privacy-first:** Zero backend, zero analytics, zero ads, zero third-party CDNs, strict Content Security Policy.
- **Local-only storage:** Profiles, course history, recent covers, and optional uploaded custom logo stay in IndexedDB.
- **CR share links (`#hash`):** Prefill course/title/teacher/date fields for classmates with zero student PII in the link.
- **Offline PWA:** Works offline after first visit.

## Development

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test:unit
npm run test:visual
npm run build
```

## Contributing
1. Create a feature branch from `main` (`feat/<name>`, `fix/<name>`, `docs/<name>`).
2. Use Conventional Commits and include tests in the same commit.
3. Ensure `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:visual`, and `npm run build` all pass before merging to `main`.

## Research Credit
Inspired by findings from studying the open-source RUET cover-page generator repositories (`ruet-cover-page/ruet-cover-page.github.io` and `rayyan2006bd-coder/ruet-cover-page-generator-2`), documented in `review.md`. Clean-room implementation: no code, templates, logos, or assets were copied.

## License
MIT
