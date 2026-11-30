# AGARI UAT suite (Playwright)

Automates the **41-record "AGARI User Acceptance Testing Guide"** against a
live stack: 46 tests in 9 files, serial, ~15 min. Every test carries a
`uat-id` annotation (AUTH-01, SUBM-07, …) that maps 1:1 to the guide.

```bash
cd ~/Work/Openup/AGARI/agari-frontend/website
yarn test:uat
```

Fixtures seed and clean up **automatically**: `global-setup.ts` creates the
`te-*` personas/projects if missing (via `manage.py seed_uat_data`), and
`global-teardown.ts` purges everything the run created afterwards.

---

## 1. How do we test locally?

```bash
# only if the cluster is down (machine idle-downs kill k3d):
~/Work/Openup/AGARI/agari-stack/scripts/cluster-up.sh

cd ~/Work/Openup/AGARI/agari-frontend/website
yarn test:uat                      # full suite (~15 min, 1 worker)
yarn test:uat --grep "RBAC-03"     # one test
yarn test:uat --project=uat        # skip nothing (setup still runs)
```

- **Prerequisites**: cluster up (`kubectl -n agari get pods` all Running),
  Mailpit reachable (magic-link logins read it).
- **After an aborted run**: just run again — global-setup repairs drifted
  state, global-teardown sweeps leftovers (`UAT PROJ*`, `UAT SUBM*`, …).
  Backstop if something is really stuck:
  `kubectl -n agari exec deploy/agari-platform-web -- python manage.py seed_uat_data`
- **The report**: `node scripts/uat-report.mjs` → `uat-report.md`
  (41 guide rows + findings, regenerated from `test-results/uat-summary.json`).

## 2. How do we run tests on staging?

Same suite, three env vars point it somewhere else:

```bash
AGARI_UAT_BASE_URL=https://staging.agari.example \
AGARI_UAT_API_URL=https://api.staging.agari.example \
AGARI_MAILPIT_URL=https://mailpit.staging.example \
yarn test:uat
```

- **Mailpit-compatible API required** (`/api/v1/messages`) — that's how
  magic-link logins complete. The agari-stack chart ships one.
- Seeding/teardown work the same way (kubectl defaults:
  `AGARI_UAT_K8S_NAMESPACE`, `AGARI_UAT_WEB_DEPLOYMENT`; or override the
  whole command with `AGARI_UAT_SEED_CMD`, `':'` = skip seeding).
- `AGARI_UAT_CLEANUP=full` returns staging to pristine after the run
  (unseeds personas too; needs an image built with `seed_uat_data --delete`).
  `AGARI_UAT_CLEANUP=off` leaves everything for debugging.
- ⚠️ The suite **mutates data** (creates/deletes projects, publishes,
  revokes access mid-session). Run off-peak or against a dedicated
  namespace — everything self-restores, but shared testers will notice.

## 3. How do we watch tests in realtime?

```bash
yarn test:uat -- --ui      # Playwright UI mode: pick tests, watch them
                           # run, time-travel through steps afterwards
yarn test:uat -- --headed  # real browser window (serial — followable)
```

The default `list` reporter also streams every test + timing to the
terminal as it goes, so a plain `yarn test:uat` is already "live".

## 4. What other monitoring/reporting options are there?

| What | How |
|---|---|
| **HTML report** (screenshots, videos, diffs) | `yarn playwright show-report playwright-uat-report` |
| **Trace viewer** (time-travel: DOM, network, console per step) | traces are recorded on first retry; open from the HTML report or `npx playwright show-trace <zip>` |
| **Failure screenshots / videos** | auto-attached in `test-results/` (screenshots on failure, video retained on failure) |
| **Guide-mapped markdown report** | `node scripts/uat-report.mjs` → `uat-report.md` — pass/fail per guide ID + findings/deviations |
| **Machine-readable results** | `test-results/uat-summary.json` (what the report script reads; easy to pipe into CI/Slack) |
| **Verbose action logs** | `DEBUG=pw:api yarn test:uat` — every locator/await Playwright performs |
| **CI mode** | `CI=1` enables retries + `forbidOnly` (config already branches on it) |
| **Live backend while a run is going** | `kubectl -n agari logs -f deploy/agari-platform-web` · Mailpit UI shows every login email |

**Reading failures**: trust the *error-context* aria snapshot in the
report over the failure screenshot — screenshots can show teardown
phantom pages, the snapshot is the page at the moment of failure.

---

### Layout

```
tests/uat/
  fixtures.ts          personas, magic-link login, session self-heal
  global-setup.ts      auto-seed + reachability check (runs first)
  global-teardown.ts   leftover sweep / full unseed (runs last)
  auth.setup.ts        provisions the 10 persona sessions → .auth/ (gitignored)
  *.spec.ts            AUTH · RBAC · PROJ · SUBM · DATA · DASH · PROF · FAIL
  upload-fixtures/     TSV/FASTA files (generated via agari-datagen)
../../scripts/uat-report.mjs   summary JSON → uat-report.md
../../playwright.uat.config.ts config: baseURL override, workers=1, reporters
```
