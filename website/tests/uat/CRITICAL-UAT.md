# AGARI Critical UAT — frontend run

This maps the **15 Critical records** of the *AGARI Critical User Acceptance
Testing Guide* to the Playwright UAT tests that walk them through the UI, so a
client sign-off run can be executed and recorded on demand. It is the companion
to `agari-platform/CRITICAL-UAT.md`, which maps the same records to the backend
`pytest -m critical` run.

These are also the records the test lead works through **manually** (the Guide's
Record / Evidence rows); the IDs below line up one-to-one with that document,
and with the test annotations (`uat-id`) in the specs.

## Run just the Critical UI checks

```bash
yarn test:uat:critical
```

```bash
yarn test:uat:critical:demo
```

The second is headed and slowed, with emails shown in Mailpit — use it to
**record** the run for the client. Both resolve to:

```
playwright test --config=playwright.uat.config.ts --grep "@critical|@setup"
```

Point it at V2 staging (or any environment) with `AGARI_UAT_BASE_URL`:

```bash
AGARI_UAT_BASE_URL=https://staging.example.org yarn test:uat:critical
```

The 15 Critical records are tagged `@critical` in the specs (18 test blocks —
RBAC-04/05/06 each hold two). The run also includes two **infrastructure**
tests, which is why the selection is 20:

- `@setup` — `auth.setup.ts` logs every persona in once (magic-link → Mailpit)
  and caches `storageState`. It is a hard prerequisite; without it the persona
  fixtures (`teC1`, …) have no session. Playwright's `--grep` filters **all**
  projects, so the setup carries its own `@setup` tag to survive the filter.
- `SUBM-CLEANUP` — removes the drafts the SUBM records create, so re-runs start
  from the seeded state. Tagged `@critical` so the SUBM subset self-resets.

`global-setup` (seeds the personas/fixtures if missing) and `global-teardown`
(sweeps run leftovers) always run, regardless of `--grep`.

## Prerequisites and dependencies

- **A live stack.** No dev server is started; the target must already be up
  (`agari-stack/scripts/cluster-up.sh` + `deploy.sh`, or staging). Default base
  URL `http://agari.localhost:8080`.
- **Serial, single worker** (`workers: 1` in `playwright.uat.config.ts`), so
  record order is deterministic.
- **One cross-test dependency:** **SUBM-07 publishes the valid draft created by
  SUBM-02.** Both are Critical and both are selected, and `submissions.spec.ts`
  runs `mode: 'serial'`, so SUBM-02 always runs first. If you narrow the run
  further (e.g. `--grep SUBM-07` alone), seed SUBM-02's draft first or run the
  whole SUBM group.
- **Accounts to prepare** (seeded by `manage.py seed_uat_data`; see the Guide's
  "Accounts to prepare"): TE-OWNER, TE-ORGA, TE-ORGC, TE-ORGV, TE-PADM, TE-C1,
  TE-C2, TE-VIEW, TE-NONE, TE-XORG, plus the disabled TE-DIS (asserted via the
  plain `page` fixture, never given a session).

## Record → frontend test

Priority of all rows: **Critical**. Specs are under `tests/uat/`.

| Record | Frontend test (`uat-id`) | Accounts |
|---|---|---|
| **AUTH-01** Returning user sign-in | `auth.spec.ts` → AUTH-01 | signed-out browser |
| **AUTH-02** First invitation & account setup | `auth.spec.ts` → AUTH-02 | TE-OWNER |
| **RBAC-01** Contributor boundaries | `rbac.spec.ts` → RBAC-01 | TE-C1, TE-C2 |
| **RBAC-02** Viewer confidentiality | `rbac.spec.ts` → RBAC-02 | TE-VIEW, TE-OWNER |
| **RBAC-04** Organisation-level roles | `rbac.spec.ts` → RBAC-04 *project-creation matrix* **+** RBAC-04 *members and ownership* | TE-OWNER, TE-ORGA, TE-ORGC, TE-ORGV |
| **RBAC-05** No access & disabled account | `rbac.spec.ts` → RBAC-05 *no project access (active)* **+** RBAC-05 *disabled account (D-01)* | TE-NONE, TE-C1; TE-DIS |
| **RBAC-06** Private / semi-private / public | `rbac.spec.ts` → RBAC-06 *sharing visibility matrix* **+** RBAC-06 *download isolation* | TE-C1, TE-NONE, TE-XORG, TE-OWNER |
| **RBAC-07** Access revoked mid-session | `rbac.spec.ts` → RBAC-07 | TE-C1, TE-OWNER |
| **SUBM-01** Submission entry & role control | `submissions.spec.ts` → SUBM-01 | TE-C1, TE-VIEW |
| **SUBM-02** Draft with one FASTA | `submissions.spec.ts` → SUBM-02 | TE-C1 |
| **SUBM-03** Draft with multiple FASTA files | `submissions.spec.ts` → SUBM-03 | TE-C1 |
| **SUBM-05** Server-side validation errors | `submissions.spec.ts` → SUBM-05 | TE-C1 |
| **SUBM-07** Publish eligible samples | `submissions.spec.ts` → SUBM-07 *(uses SUBM-02's draft)* | TE-C1, TE-PADM, TE-VIEW |
| **DATA-03** Select & download samples | `data.spec.ts` → DATA-03 | TE-C1 |
| **DASH-02** Map aggregation & interaction | `dashboard.spec.ts` → DASH-02 | TE-C1 |

Per-test requirements and the step-by-step checklist (the same lines the runner
prints) are in `TESTS.md`; the records above are the ones marked **Priority:
Critical** there.

## Evidence

`playwright.uat.config.ts` captures a screenshot and video on failure into
`playwright-uat-report/`, next to each test's `uat-id` annotation, and writes
`test-results/uat-summary.json`. For the client record, run
`yarn test:uat:critical:demo` and keep the HTML report plus the Mailpit view.

If `playwright test --grep "@critical|@setup" --list` shows other than **20
tests in 6 files**, a `@critical` tag was added or lost — re-check against this
file and the Guide's 15 Critical records.
