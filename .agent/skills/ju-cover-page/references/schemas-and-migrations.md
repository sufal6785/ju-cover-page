# Schemas & Migration Rules (Reference)

Source of truth: `PROJECT_DETAILS.md` Section 11.

## 1. `data/units.json`
- Exactly 8 launch units: `cse`, `phy`, `chem`, `math`, `geosc` (**Geological Sciences**), `sds` (**Statistics and Data Science**), `env` (**Environmental Sciences**), `iit` (**Institute of Information Technology**, `unitType: "institute"`, `faculty: null`).
- Validate against Zod schema in CI on every PR.

## 2. `data/teachers.json`
- Optional English directory (`schemaVersion`, `updatedAt`, `teachers[]`).
- Required per teacher: `id`, `name` (clean English display name, strip degree suffixes), `designation` (`Lecturer | Assistant Professor | Associate Professor | Professor | Other`), `unitId` (must match `units.json`), `sourceUrl` (`juniv.edu`), `lastVerifiedAt` (`YYYY-MM-DD`), `active`.
- Never block manual teacher entry if a teacher or unit is missing (`FR-05`).

## 3. Share-Link Payload (`#d=v1.<base64url(deflate(json))>`)
- **Allowed keys ONLY:** `v`, `unitId`, `coverType`, `templateId`, `courseCode`, `courseTitle`, `itemNumber`, `title`, `subtitle`, `teachers`, `dateOfExperiment`, `dateOfSubmission`, `yearSemester`, `options`.
- **Forbidden keys (PII — NEVER include):** `studentName`, `classRoll`, `registrationNo`, `session`, `groupText`, `submissionMode`, `customLogoDataUrl`.
- Hard URL cap: `<= 1,800` characters. Always preserve recipient's local student profile on hydration.

## 4. IndexedDB Workspace Migrations (`src/storage/migrations.ts`)
- Every stored blob carries `schemaVersion`.
- Write pure, deterministic `v1 -> v2 -> ...` upgraders with unit tests on fixture snapshots.
- On corrupt/unparseable JSON, quarantine raw data under a backup key before resetting to defaults.
