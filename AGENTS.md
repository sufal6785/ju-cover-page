# JU Cover Page Generator — Agent Entrypoint

Read `PROJECT_DETAILS.md` (single source of truth for requirements, schemas, ADRs, and test cases) before making any change.
Load and follow `.agent/skills/ju-cover-page/SKILL.md` for workflows, non-negotiable constraints, Definition of Done, and git rules.
Respect all six non-negotiable rules (`C-01`..`C-06`): no roll parsing, no course catalog (`C-02` kept until full JU syllabi are published), English-only active UI for now (Bangla spelling data preserved in `data/units.json` & `data/teachers.json` for future Bangla templates; `C-03`), privacy-first, clean-room, unofficial disclaimer.
Use `npm`, build each feature on a dedicated subbranch (`feat/<name>`), run all tests until green, and only then merge into `main`.
Include this exact trailer on EVERY commit:
`Co-authored-by: Ayesha2891 <ayeshaesha2005@gmail.com>`
