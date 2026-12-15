import { defineConfig, devices } from '@playwright/test'

/**
 * UAT suite — runs against the deployed stack, not the dev server.
 *
 *   baseURL: http://agari.localhost:8080   (override: AGARI_UAT_BASE_URL
 *   for V2 staging, same suite)
 *
 * No `webServer` block: the target is the k3d cluster / staging, which must
 * already be up (`agari-stack/scripts/cluster-up.sh` + `deploy.sh`).
 * Fixtures seed themselves: global-setup probes for the personas and runs
 * `seed_uat_data` when missing; global-teardown purges every run leftover
 * (AGARI_UAT_CLEANUP=full also unseeds the baseline — see
 * tests/uat/global-teardown.ts). Starting a dev server here would
 * silently test the wrong thing.
 *
 * Projects:
 *   setup — logs every TE-* persona in through the real magic-link flow
 *           (Mailpit) once, caches storageState under tests/uat/.auth/
 *   uat    — the actual suite; depends on setup so sessions exist first.
 *
 * Run:  yarn test:uat            (all)
 *       yarn test:uat --grep AUTH-01
 *       yarn test:uat:demo       (headed and slowed down, emails shown in
 *                                 Mailpit: for watching or recording a run)
 *
 * Demo mode (AGARI_UAT_DEMO=1, set by test:uat:demo):
 *   AGARI_UAT_SLOWMO=ms          pause before every action (default 500)
 *   AGARI_UAT_DEMO_MAIL_MS=ms    how long each email stays on screen (3000)
 */

const baseURL = process.env.AGARI_UAT_BASE_URL || 'http://agari.localhost:8080'

const DEMO = process.env.AGARI_UAT_DEMO === '1'
// Keep in step with DEMO_TIMEOUT_FACTOR in tests/uat/fixtures.ts.
const DEMO_TIMEOUT_FACTOR = DEMO ? 3 : 1
const slowMo = DEMO ? Number(process.env.AGARI_UAT_SLOWMO || 500) : 0

export default defineConfig({
  testDir: './tests/uat',
  // Self-sufficient runs: seed missing personas before, sweep leftovers after.
  globalSetup: './tests/uat/global-setup.ts',
  globalTeardown: './tests/uat/global-teardown.ts',
  // Personas are per-test contexts; parallel spec files are safe, but the
  // setup project must finish before any of them start (see `dependencies`).
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Serial execution: cross-file parallelism (2 workers) caused
  // probabilistic hangs — auth-protected queries stuck on skeletons and
  // same-account refresh races (see plan run 10/11). Every file is green
  // solo; one worker makes the full gate deterministic (~12-15 min).
  workers: 1,
  timeout: 60_000 * DEMO_TIMEOUT_FACTOR,
  // Local cluster cold-start (token refresh ×N + project + pathogens +
  // submissions + ES search) routinely paints first rows in 5–8s.
  expect: { timeout: 15_000 * DEMO_TIMEOUT_FACTOR },
  reporter: [
    // Streams every test + step to the terminal as it runs (real-time view).
    // printSteps: each test's guide steps are listed under it as they run.
    ['list', { printSteps: true }],
    ['html', { outputFolder: 'playwright-uat-report', open: 'never' }],
    ['json', { outputFile: 'test-results/uat-summary.json' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    // Bound every action. Playwright defaults actionTimeout to 0 (no limit),
    // so a click that never becomes actionable — e.g. a map control a canvas
    // overlay intercepts — hangs until the whole test times out (minutes).
    // A bounded action fails fast with a legible "element not clickable"
    // instead, which also keeps a recorded run watchable.
    actionTimeout: 15_000 * DEMO_TIMEOUT_FACTOR,
    // Evidence capture for the guide: screenshots on failure land in the
    // report next to the UAT test ID annotation.
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: { slowMo },
  },
  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'uat',
      testMatch: /.*\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
