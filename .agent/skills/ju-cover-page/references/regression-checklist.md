# Regression & Quality Checklist (Reference)

Source of truth: `PROJECT_DETAILS.md` Section 14.

## Mandatory RUET-Teardown Regression Cases (`TC-BUG-01`..`TC-BUG-07`)

| Test ID | Scenario | Expected Pass Condition |
| :--- | :--- | :--- |
| `TC-BUG-01` | Overflow stress fixture (300-char title + 150-char course + 2 teachers + assessment table) | Auto-fit steps `T0 -> T4`; exported PDF has `pageCount === 1`; no thrown error. |
| `TC-BUG-02` | Empty `studentName` | No literal `"."` placeholder rendered in preview or PDF text. |
| `TC-BUG-03` | Non-numeric `classRoll: "AB12345"` + `session: ""` or `"2021-22"` | No `"NaN"` anywhere in preview or PDF; session never computed from roll. |
| `TC-BUG-04` | Roll inputs `001`, `060`, `120`, `2103042` | Zero mutation of `unitId`, `session`, `registrationNo`, or `yearSemester` (`C-01`). |
| `TC-BUG-05` | Teacher 1 in `CSE`, Teacher 2 in `Institute of Information Technology` | Each teacher prints its own `unitName`; never prefixes Institute with `"Department of"`. |
| `TC-BUG-06` | Full form fill + PDF export in Playwright E2E | `0` network requests to non-self origins; `0` requests containing student roll/name (`C-04`). |
| `TC-BUG-07` | `submissionMode: "group"` with empty `studentName`/`classRoll` and non-empty `groupText` | Validation passes (0 errors) and PDF exports cleanly. |

## Golden Visual Regression Fixtures (`tests/visual/`)
1. `standard-assignment` (CSE, 1 teacher, individual)
2. `lab-report-two-teachers` (IIT + Physics 2nd teacher, experiment + submission dates)
3. `thesis-watermark` (Geological Sciences, Supervisor swap, watermark enabled)
4. `overflow-stress` (Max-length fields + 2 teachers + assessment table -> `pageCount === 1`)
5. `empty-and-special-chars` (`<>&"'—αβΩ`, optional fields blank -> no `.` or `NaN`)
6. `group-submission` (`submissionMode: "group"`, multi-line student list auto-fitted)
