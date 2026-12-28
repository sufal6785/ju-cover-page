# JU Cover Page Generator

A free, open-source, offline-capable Progressive Web App (PWA) for generating print-ready single-page A4 academic cover pages in both **PDF** and editable **`.docx` (Microsoft Word)** formats — built specifically for **Jahangirnagar University (JU)** students.

**Live App:** [https://sufal6785.github.io/ju-cover-page/](https://sufal6785.github.io/ju-cover-page/)

> **Unofficial Tool Disclaimer:** This is an unofficial student-built project. It is **not** affiliated with, endorsed by, or officially maintained by Jahangirnagar University.

---

## Features

- **All 38 JU Departments & Institutes:** Every department across all 6 faculties plus all 4 standalone institutes (`IBA`, `ICLC`, `IIT`, `IRS`), grouped cleanly by faculty.
- **736 Official Faculty Members (from `juniv.edu` & `development.juniv.edu`):** Selecting your department automatically filters the faculty dropdown to your department only (includes **115 verified Bangla spellings** and Bangla names for all 38 units).
- **English & বাংলা Cover Modes:** Switch cover language to **বাংলা** using self-hosted **Noto Serif Bengali** (zero external CDN), HarfBuzz-shaped browser Print/Save as PDF, and editable `.docx` export.
- **Print & Visual Customization:** Color / **B&W Print** toggle (saves print-shop cost!), 5 accent color swatches + custom color picker, **Serif / Modern Sans** font toggle, and **Day / Night UI** mode.
- **Non-Departmental Course & External Faculty Support:** Toggle **Non-Departmental Course / External Faculty** to pick a teacher from any other JU department/institute, or choose **External / Other University** to type manually.
- **4 Cover Types:** Lab Report, Assignment, Report, and Thesis / Project (`Lab Report #01`, `Assignment #01`, etc.).
- **3 Templates (Default: JU Accepted Style):**
  - **JU Accepted Style** — Matches the widely accepted JU CSE layout (centered heading & course block, italic year/semester, JU emblem, vertically stacked teachers with `&`, teal student table, bottom footer rule).
  - **Classic JU** — Clean academic serif two-column layout.
  - **Bordered Academic** — Formal framed page with boxed tables & optional CO/PO assessment grid.
- **Guaranteed 1-Page A4 PDF + Editable `.docx`:** Deterministic `T0 → T4` auto-fit scaling verifies `pageCount === 1` on every PDF export (never silently creates a blank Page 2!).
- **Individual & Group Modes:** Clean 5-field student form (Name, Roll, Registration No., Session, plus separate Year & optional Semester dropdowns with `Other` custom input), or multi-line Group submission mode.
- **CR Share Links (`#hash`):** Click **Copy Class Link** to share course, title, teacher, and dates with classmates via Messenger/WhatsApp without exposing any student PII.
- **Local-Only Profiles & Course History:** Profiles, recently typed courses, recent covers, and optional uploaded custom logos are saved strictly inside your browser's IndexedDB.
- **100% Privacy-First:** Zero backend, zero login, zero analytics, zero ads, zero third-party CDNs, and a strict Content Security Policy.

---

## How to Use Offline (Install as an App / PWA)

Open [https://sufal6785.github.io/ju-cover-page/](https://sufal6785.github.io/ju-cover-page/) **once** while connected to the internet. The Service Worker automatically caches the app shell, emblem, fonts, all 38 departments, and all 736 faculty members. After that, the entire app (including PDF & `.docx` generation) works **100% offline** — even in airplane mode.

- **Android (Chrome):**
  1. Open the live URL in **Chrome** (not Messenger/Facebook's in-app browser).
  2. Tap the menu icon (`⋮`) → **Add to Home screen** / **Install app**.
  3. Launch **JU Cover** anytime from your home screen — no internet needed.
- **iPhone / iPad (Safari):**
  1. Open the live URL in **Safari**.
  2. Tap the **Share** button (`□↑`).
  3. Select **Add to Home Screen**.
- **Desktop (Chrome / Edge):**
  1. Click the **Install** icon on the right side of the address bar (or open **About** in the app and click **Install App**).
  2. Use it like a standalone desktop app offline.

> **Opened from Messenger / Facebook / Instagram?** In-app browsers often block file downloads and offline installs. Tap `⋮` and choose **Open in Chrome / Safari**.

---

## Supported Faculties & Units (38 Total)

- **Faculty of Arts and Humanities (9):** Archaeology, Bangla, Drama and Dramatics, English, Fine Art, History, International Relations, Journalism and Media Studies, Philosophy
- **Faculty of Mathematical and Physical Sciences (7):** Chemistry, Computer Science and Engineering, Environmental Sciences, Geological Sciences, Mathematics, Physics, Statistics and Data Science
- **Faculty of Social Sciences (6):** Anthropology, Economics, Geography & Environment, Government & Politics, Public Administration, Urban & Regional Planning
- **Faculty of Biological Sciences (7):** Biochemistry & Molecular Biology, Biotechnology & Genetic Engineering, Botany, Microbiology, Pharmacy, Public Health and Informatics, Zoology
- **Faculty of Business Studies (4):** Accounting and Information Systems, Finance & Banking, Management Studies, Marketing
- **Faculty of Law (1):** Law & Justice
- **Institutes (4):** Institute of Business Administration (IBA), Institute of Comparative Literature and Culture (ICLC), Institute of Information Technology (IIT), Institute of Remote Sensing and GIS (IRS)

---

## Privacy & Data Safety

- All PDF/DOCX rendering happens **inside your browser**.
- Zero student data is sent to any server, analytics service, or third-party CDN.
- Shared class links store **only non-personal fields** (department, cover type, course, title, teacher, dates) in the URL `#d=...` fragment, which browsers never send over HTTP.
- Backup/restore uses a local JSON file (`Export Backup JSON` / `Import Backup JSON`).

---

## Local Development

**Requirements:** Node.js 22+ and `npm`.

```bash
git clone https://github.com/sufal6785/ju-cover-page.git
cd ju-cover-page
npm ci
npm run dev
```

### Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite local dev server |
| `npm run lint` | Run Biome lint & format checks |
| `npm run format` | Auto-format with Biome |
| `npm run typecheck` | Run strict TypeScript typechecking (`tsc --noEmit`) |
| `npm run test:unit` | Run Vitest unit & catalog schema tests |
| `npm run test:visual` | Run golden PDF (1-page invariant) & DOCX export tests |
| `npm run build` | Build production static bundle + offline PWA service worker |
| `npm run test:e2e` | Verify CSP, zero trackers/CDNs, offline SW, and bundle budget |

---

## Contributing

Contributions (especially faculty updates, template improvements, and bug fixes) are welcome!

1. Fork or branch from `main` using a dedicated feature branch (`feat/<name>`, `fix/<name>`, `docs/<name>`).
2. Keep commits atomic using Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
3. Include tests in the same commit for every feature or bug fix.
4. Make sure all checks pass before opening a PR / merging to `main`:
   ```bash
   npm run lint && npm run typecheck && npm run test:unit && npm run test:visual && npm run build && npm run test:e2e
   ```
5. To report an outdated teacher or suggest a layout tweak, use the GitHub Issue templates in `.github/ISSUE_TEMPLATE/`.

---

## Research Credit

Inspired by architectural findings and bug-prevention research from studying two open-source RUET cover-page generator repositories (`ruet-cover-page/ruet-cover-page.github.io` and `rayyan2006bd-coder/ruet-cover-page-generator-2`), documented in `review.md`. This is a clean-room implementation: no code, templates, logos, or assets were copied.

## License

Source code is licensed under the [MIT License](LICENSE). The Jahangirnagar University emblem (`src/assets/ju-logo.png`) is an institutional mark and is not covered by the MIT license (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
