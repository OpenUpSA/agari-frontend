/**
 * FAIL — Optional failure-state checks (guide suite 8 of 8): FAIL-01…06.
 *
 * Method (recorded per guide): Playwright `page.route()` fault injection
 * — abort or fulfil specific API calls; no real outage is caused and no
 * other tester is affected. Serial for deterministic route isolation.
 *
 * Known deviations expected to surface (guide wording vs build):
 *   FAIL-01  the build says "Unable to Load Projects … Please try
 *            refresh the page" (guide expects "Could not load projects.
 *            Please check your connection and refresh the page.")
 *   FAIL-04  the profile dialog closes BEFORE the request (F-06 family)
 *   FAIL-05  raw network error text instead of "Login failed. Please
 *            check your connection and try again."
 *   FAIL-06  upload failure surfaces as an "Upload Failed" toast with the
 *            raw status text rather than "Permission denied"
 */

import type { Page } from '@playwright/test'
import { apiHeaders, expect, test } from './fixtures'

test.describe.configure({ mode: 'serial' })

function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
}

async function userId(page: Page): Promise<string> {
  const { base, headers } = await apiHeaders(page)
  const who = await (await fetch(`${base}/info/whoami`, { headers })).json()
  return String(who.user_id ?? '')
}

// ---------------------------------------------------------------------------

test('FAIL-01 project list fails to load', { annotation: { type: 'uat-id', description: 'FAIL-01' } }, async ({ teC1 }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  note('injection-method', 'page.route abort on GET **/projects/ (list) while opening Projects')

  let blocked = true
  // Match the API COLLECTION url only (/projects, /projects/, /projects?…
  // never /projects/<uuid>) — and ONLY the api host, so the SPA document
  // load itself (agari.localhost/projects) is never aborted.
  await teC1.page.route(/\/projects\/?(\?|$)/, async (route) => {
    const url = new URL(route.request().url())
    if (blocked && route.request().method() === 'GET' && url.hostname.startsWith('api.')) {
      return route.abort('connectionfailed')
    }
    return route.continue()
  })

  await teC1.page.goto('/projects')
  // Platform behaviour (verified): listProjects swallows the network
  // failure (try/catch → empty result), so the query SUCCEEDS with zero
  // rows and the page settles on the EMPTY STATE — neither the guide's
  // "Could not load projects…" nor the build's own "Unable to Load
  // Projects" card is reachable for a fetch failure.
  const emptyState = teC1.page.getByText('No projects assigned to you')
  const errorCard = teC1.page.getByRole('heading', { name: 'Unable to Load Projects' })
  await expect(emptyState.or(errorCard), 'page settles into a terminal state').toBeVisible({ timeout: 40_000 })
  const sawErrorCard = (await errorCard.count()) > 0

  if (sawErrorCard) {
    await expect(teC1.page.getByText(/trouble loading your projects/i)).toBeVisible()
    note('known-deviation', 'FAIL-01: card copy differs from the guide\'s expected "Could not load projects. Please check your connection and refresh the page."')
    blocked = false
    await teC1.page.getByRole('button', { name: 'Try Again' }).click()
    await expect(teC1.page.getByRole('heading', { name: 'Projects' }), 'grid recovers after retry').toBeVisible({ timeout: 30_000 })
    note('observed-recovery', 'Try Again refetches and restores the grid ✓')
  } else {
    note(
      'finding',
      'FAIL-01: a failed projects fetch shows the misleading empty state ("No projects assigned to you") instead of any load-failure message — listProjects swallows the network error (try/catch → empty result), making the guide\'s "Could not load projects…" and even the build\'s own "Unable to Load Projects" card unreachable for this failure'
    )
    // Recovery only via reload once the network is back (the empty state
    // offers no retry affordance).
    blocked = false
    await teC1.page.reload()
    await expect(teC1.page.getByRole('heading', { name: 'Projects' }), 'grid recovers after reload').toBeVisible({ timeout: 30_000 })
    await expect(teC1.page.getByText('Project A'), 'member sees their projects again').toBeVisible({ timeout: 15_000 })
    note('observed-recovery', 'after unblocking, a reload restores the grid ✓ (no in-page retry affordance in the empty state)')
  }
})

// ---------------------------------------------------------------------------

test('FAIL-02 project creation save fails', { annotation: { type: 'uat-id', description: 'FAIL-02' } }, async ({ teOwner }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Medium' })
  note('injection-method', 'page.route abort on POST **/projects/ after the final create step')

  note('injection-method', 'page.route abort on POST /projects/ (create) after the final create step')
  await teOwner.page.route(/\/projects\/?$/, async (route) => {
    if (route.request().method() === 'POST') return route.abort('connectionfailed')
    return route.continue()
  })

  await teOwner.page.goto('/projects')
  await teOwner.page.getByRole('tab', { name: 'All Projects' }).click()
  await teOwner.page.getByRole('button', { name: 'New Project' }).click()
  const dialog = teOwner.page.getByRole('dialog')
  await expect(dialog.getByText('Create a New Project')).toBeVisible()
  await dialog.getByPlaceholder('e.g., West African Cholera Surveillance').fill('UAT FAIL-02 probe')
  await dialog.getByRole('combobox').click()
  await teOwner.page.getByRole('option', { name: 'Cholera' }).click()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await dialog.getByRole('button', { name: 'Create Project' }).click()

  // Guide: dialog stays open, entered values remain, failure message.
  // Filter by text — the projects screen also fires a "Welcome!" toast.
  const toast = teOwner.page.locator('[data-sonner-toast]').filter({ hasText: /Failed to create project/i }).first()
  await expect(toast, 'failure toast appears').toBeVisible({ timeout: 20_000 })
  const toastText = (await toast.innerText()).replace(/\s+/g, ' ')
  if (!/Please try again/i.test(toastText)) {
    note('known-deviation', `FAIL-02: toast reads "${toastText}" — guide expects "Failed to create project. Please try again."`)
  }
  await expect(dialog, 'dialog stays open after the failed save').toBeVisible()
  // The dialog rests on STEP 2 after the failed create — the name lives on
  // step 1; Back must reveal it preserved (state survives the failure).
  await dialog.getByRole('button', { name: 'Back' }).click()
  await expect(dialog.getByPlaceholder('e.g., West African Cholera Surveillance'), 'entered name remains').toHaveValue('UAT FAIL-02 probe')

  // Nothing was created.
  await teOwner.page.unroute('**/projects/')
  const { base, headers } = await apiHeaders(teOwner.page)
  const list = await (await fetch(`${base}/projects/`, { headers })).json()
  const projects: any[] = Array.isArray(list) ? list : (list.results ?? list.projects ?? [])
  expect(projects.some((p: any) => p.name === 'UAT FAIL-02 probe'), 'no project persisted').toBe(false)
  // Close the dialog without creating.
  await dialog.getByRole('button', { name: 'Cancel' }).click()
})

// ---------------------------------------------------------------------------

test('FAIL-03 project edit or deletion fails', { annotation: { type: 'uat-id', description: 'FAIL-03' } }, async ({ teOwner }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Medium' })

  const { base, headers } = await apiHeaders(teOwner.page)
  const list = await (await fetch(`${base}/projects/`, { headers })).json()
  const projects: any[] = Array.isArray(list) ? list : (list.results ?? list.projects ?? [])
  const projA = projects.find((p: any) => p.name === 'Project A')
  expect(projA, 'Project A exists').toBeTruthy()
  const pid = String(projA.id)

  // --- (a) failed settings save -----------------------------------------
  note('injection-method', 'page.route abort on PUT **/projects/<id> while saving settings')
  await teOwner.page.route(`**/projects/${pid}`, async (route) => {
    if (route.request().method() === 'PUT') return route.abort('connectionfailed')
    return route.continue()
  })
  await teOwner.page.goto(`/projects/${pid}/settings`)
  await teOwner.page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  const dlg = teOwner.page.getByRole('dialog')
  await dlg.locator('#project-description').fill('UAT FAIL-03 edit [must-not-save]')
  await dlg.getByRole('button', { name: 'Save Changes' }).click()
  const saveToast = teOwner.page.locator('[data-sonner-toast]').filter({ hasText: /fail|error/i }).first()
  await expect(saveToast, 'failure toast on the edit').toBeVisible({ timeout: 20_000 })
  const saveToastText = (await saveToast.innerText()).replace(/\s+/g, ' ')
  // Guide: "The edit dialog preserves changes" — the build closes the
  // dialog before the request (F-06): entered values are NOT preserved.
  const dialogStillOpen = await teOwner.page.getByRole('dialog').isVisible().catch(() => false)
  if (!dialogStillOpen) {
    note('finding', `FAIL-03: the edit dialog closed before the failed save completed — entered values are lost on reopen (guide: "The edit dialog preserves changes"; same root as F-06). Toast was: "${saveToastText}"`)
  }
  // The page keeps the last-saved description either way (it renders in
  // BOTH the page header and the #details card — .first() avoids the
  // strict-mode collision, same as PROJ-03).
  await expect(teOwner.page.getByText('UAT fixture P-PRIV — see the acceptance test guide.').first(), 'page keeps the saved description').toBeVisible()
  await teOwner.page.unroute(`**/projects/${pid}`)

  // --- (b) failed deletion ---------------------------------------------
  note('injection-method', 'page.route abort on DELETE **/projects/<id> while confirming deletion')
  await teOwner.page.route(`**/projects/${pid}`, async (route) => {
    if (route.request().method() === 'DELETE') return route.abort('connectionfailed')
    return route.continue()
  })
  await teOwner.page.goto(`/projects/${pid}/settings`)
  await teOwner.page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await teOwner.page.getByRole('dialog').getByRole('button', { name: 'Delete Project' }).click()
  let delDlg = teOwner.page.getByRole('dialog')
  await expect(delDlg.getByText(`Delete "Project A"?`)).toBeVisible()
  await delDlg.getByRole('button', { name: 'Confirm Delete' }).click()

  const delToast = teOwner.page.locator('[data-sonner-toast]').filter({ hasText: /Failed to delete project/i }).first()
  await expect(delToast, 'deletion failure toast').toBeVisible({ timeout: 20_000 })
  const delToastText = (await delToast.innerText()).replace(/\s+/g, ' ')
  if (/Please try again/i.test(delToastText)) {
    note('observed-delete-failure', 'guide wording matched: "Failed to delete project. Please try again."')
  } else {
    note('known-deviation', `FAIL-03: delete toast reads "${delToastText}"`)
  }
  // Guide: keeps the user on Settings, closes ONLY the confirmation dialog.
  await expect(teOwner.page, 'stays on Settings').toHaveURL(/\/settings$/, { timeout: 15_000 })
  await teOwner.page.unroute(`**/projects/${pid}`)
  const check = await fetch(`${base}/projects/${pid}`, { headers })
  expect(check.ok, 'project still exists after the failed delete').toBe(true)
})

// ---------------------------------------------------------------------------

test('FAIL-04 profile save or verification email fails', { annotation: { type: 'uat-id', description: 'FAIL-04' } }, async ({ teView }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Medium' })
  const uid = await userId(teView.page)

  // --- (a) profile save fails -------------------------------------------
  note('injection-method', `page.route abort on PUT **/users/${uid} while saving the profile`)
  await teView.page.route(`**/users/${uid}`, async (route) => {
    if (route.request().method() === 'PUT') return route.abort('connectionfailed')
    return route.continue()
  })
  await teView.page.goto('/profile')
  await teView.page.getByRole('button', { name: 'Edit Profile' }).click()
  const dlg = teView.page.getByRole('dialog')
  await expect(dlg.getByRole('heading', { name: 'Edit Profile' })).toBeVisible()
  const originalAbout = await dlg.locator('#about').inputValue()
  await dlg.locator('#about').fill(`${originalAbout} [UAT-FAIL-04]`)
  await dlg.getByRole('button', { name: 'Save Changes' }).click()
  const toast = teView.page.locator('[data-sonner-toast]').filter({ hasText: /Failed to update profile|fail/i }).first()
  await expect(toast, 'profile failure toast').toBeVisible({ timeout: 20_000 })
  const toastText = (await toast.innerText()).replace(/\s+/g, ' ')
  // Guide: "The profile dialog remains open with changes intact" — the
  // build closes it before the request (F-06 family).
  const dialogOpen = await teView.page.getByRole('dialog').isVisible().catch(() => false)
  if (!dialogOpen) {
    note('finding', `FAIL-04: the profile dialog closed before the failed save — entered changes are lost on reopen (guide: "remains open with changes intact"; same root as F-06). Toast: "${toastText}"`)
  }
  await teView.page.unroute(`**/users/${uid}`)

  // --- (b) verification email cannot be sent ----------------------------
  note('injection-method', 'page.route abort on POST/PUT **/users/email while requesting a change')
  await teView.page.route(`**/users/email`, async (route) => route.abort('connectionfailed'))
  const dlg2 = await (async () => {
    await teView.page.goto('/profile')
    await teView.page.getByRole('button', { name: 'Edit Profile' }).click()
    const d = teView.page.getByRole('dialog')
    await expect(d.getByRole('heading', { name: 'Edit Profile' })).toBeVisible()
    return d
  })()
  const currentEmailText = await dlg2.locator('#email-address').inputValue()
  await dlg2.locator('#email-address').fill(`fail04-${Date.now()}@agari.localhost`)
  await dlg2.getByRole('button', { name: 'Save Changes' }).click()
  const mailToast = teView.page.locator('[data-sonner-toast]').filter({ hasText: /Failed to send email confirmation/i }).first()
  await expect(mailToast, 'email-failure toast').toBeVisible({ timeout: 20_000 })
  const mailToastText = (await mailToast.innerText()).replace(/\s+/g, ' ')
  // Old address remains: profile still shows it (change only requests).
  await teView.page.unroute(`**/users/email`)
  await teView.page.goto('/profile')
  await expect(teView.page.getByText(currentEmailText, { exact: false }).first(), 'old address still shown').toBeVisible({ timeout: 15_000 })
  note('observed-email-failure', `verification-send failure surfaces as "${mailToastText}"; address unchanged ✓`)
})

// ---------------------------------------------------------------------------

test('FAIL-05 authentication verification fails', { annotation: { type: 'uat-id', description: 'FAIL-05' } }, async ({ browser }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  note('injection-method', 'page.route abort on **/protocol/openid-connect/token (client_credentials during the login-link request)')

  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  try {
    await page.route('**/protocol/openid-connect/token', (route) => route.abort('connectionfailed'))
    // domcontentloaded: a cold context waiting on the full `load` event can
    // eat the whole test budget if one subresource stalls.
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
    // Hydration race: filling the controlled input before React attaches lets
    // React reset it to '', leaving Continue disabled forever — retry
    // fill+enable together until the form accepts the value.
    const emailInput = page.getByPlaceholder('Email', { exact: true })
    const cont = page.getByRole('button', { name: 'Continue' })
    await expect(async () => {
      await emailInput.fill('te-view@agari.localhost')
      await expect(cont).toBeEnabled({ timeout: 2_000 })
    }).toPass({ timeout: 15_000 })
    await cont.click()

    // Guide: an error appears, Continue re-enters, the address is kept.
    // The form renders failures in a dedicated red div (absent until an
    // actual failure — no static-text false positives).
    const errorDiv = page.locator('div.text-red-600')
    await expect(errorDiv, 'login error surfaces').toBeVisible({ timeout: 20_000 })
    const errorText = (await errorDiv.innerText().catch(() => '')).trim()
    if (!/Login failed\. Please check your connection and try again\./i.test(errorText)) {
      note('known-deviation', `FAIL-05: error copy is "${errorText.slice(0, 120)}" — guide expects "Login failed. Please check your connection and try again."`)
    }
    await expect(page.getByRole('button', { name: 'Continue' }), 'Continue re-enabled after the failure').toBeEnabled()
    await expect(page.getByPlaceholder('Email', { exact: true }), 'entered address preserved').toHaveValue('te-view@agari.localhost')
    note('observed-login-failure', `error="${errorText.slice(0, 120)}", Continue enabled, address preserved ✓`)
  } finally {
    // Never let a teardown error mask the real failure location — on test
    // timeout Playwright force-closes the context first and close() would
    // otherwise become the reported error.
    await ctx.close().catch(() => {})
  }
})

// ---------------------------------------------------------------------------

test('FAIL-06 upload interruption and permission loss', { annotation: { type: 'uat-id', description: 'FAIL-06' } }, async ({ teC1 }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })

  const { base, headers } = await apiHeaders(teC1.page)
  const list = await (await fetch(`${base}/projects/`, { headers })).json()
  const projects: any[] = Array.isArray(list) ? list : (list.results ?? list.projects ?? [])
  const projA = projects.find((p: any) => p.name === 'Project A')
  const pid = String(projA.id)
  // Prefixed "UAT SUBM" so the submissions cleanup test also catches it.
  const title = `UAT SUBM FAIL-06 interruption ${Date.now()}`

  // Fresh baseline: earlier interrupted runs may have left drafts behind
  // (that is exactly what this test measures — purge first so the final
  // check reflects ONLY this run's leakage).
  const purgeLeftovers = async () => {
    const subs = await (await fetch(`${base}/projects/${pid}/submissions2`, { headers })).json()
    for (const s of (subs.submissions ?? []).filter((x: any) => String(x.submission_name).startsWith('UAT SUBM FAIL-06'))) {
      await fetch(`${base}/projects/${pid}/submissions2/${s.id}`, { method: 'DELETE', headers })
    }
  }
  await purgeLeftovers()

  const files = [
    'tests/uat/upload-fixtures/subm02/sample_metadata.tsv',
    'tests/uat/upload-fixtures/subm02/02wjktSNm8t3.fasta',
  ]

  const startCreate = async () => {
    await teC1.page.goto(`/projects/${pid}/submissions`)
    await teC1.page.getByRole('button', { name: 'New Submission' }).click()
    const dialog = teC1.page.getByRole('dialog')
    await dialog.getByRole('heading', { name: 'Multi-Genome' }).click()
    await dialog.getByRole('button', { name: 'Next' }).click()
    await dialog.locator('#submission-title').fill(title)
    await dialog.locator('#file-upload-input').setInputFiles(files)
    await dialog.getByRole('button', { name: 'Create Submission' }).click()
    return dialog
  }

  // --- (a) disconnect during upload -------------------------------------
  note('injection-method', 'page.route abort on **/upload2 (mid-upload disconnect)')
  let mode: 'abort' | 'forbid' = 'abort'
  await teC1.page.route('**/upload2', async (route) => {
    if (mode === 'abort') return route.abort('connectionfailed')
    return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ detail: 'Permission denied' }) })
  })

  const dialog = await startCreate()
  // Failure surfaces; the dialog returns to step 2 with a retry available
  // (build: toast "Upload Failed" + back to step 2 — guide expects a
  // clear interruption message + retry).
  const toast = teC1.page.locator('[data-sonner-toast]').filter({ hasText: /Upload Failed|error/i }).first()
  await expect(toast, 'upload failure surfaces').toBeVisible({ timeout: 45_000 })
  const toastText = (await toast.innerText()).replace(/\s+/g, ' ')
  await expect(dialog, 'dialog stays open for retry').toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Create Submission' }), 'retry is offered').toBeEnabled()
  if (!/Permission denied/i.test(toastText)) {
    note('known-deviation', `FAIL-06: interruption copy is "${toastText.slice(0, 140)}" — guide expects a clear interruption message with Retry`)
  }

  // No misleading success state and no complete-looking partial draft.
  // Step 2 has no Cancel (Back + Create only) — a name-based click would
  // auto-wait until the test timeout; Escape closes the dialog instead.
  await teC1.page.keyboard.press('Escape')
  const subs = await (await fetch(`${base}/projects/${pid}/submissions2`, { headers })).json()
  const created = (subs.submissions ?? []).filter((s: any) => s.submission_name === title)
  if (created.length > 0) {
    note('finding', `FAIL-06: an interrupted upload left a partial draft behind (id ${created[0].id}, status ${created[0].status}) — guide: no complete-looking partial draft`)
    for (const s of created) {
      await fetch(`${base}/projects/${pid}/submissions2/${s.id}`, { method: 'DELETE', headers })
    }
  } else {
    note('observed-no-partial-draft', 'interrupted upload left no draft ✓')
  }
  await teC1.page.unroute('**/upload2')

  // --- (b) permission loss during upload --------------------------------
  note('injection-method', 'page.route fulfil 403 Permission denied on **/upload2 (revoked mid-upload)')
  mode = 'forbid'
  const title2 = `${title} perm`
  await teC1.page.route('**/upload2', (route) =>
    route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ detail: 'Permission denied' }) })
  )
  await teC1.page.goto(`/projects/${pid}/submissions`)
  await teC1.page.getByRole('button', { name: 'New Submission' }).click()
  const dialog2 = teC1.page.getByRole('dialog')
  await dialog2.getByRole('heading', { name: 'Multi-Genome' }).click()
  await dialog2.getByRole('button', { name: 'Next' }).click()
  await dialog2.locator('#submission-title').fill(title2)
  await dialog2.locator('#file-upload-input').setInputFiles(files)
  await dialog2.getByRole('button', { name: 'Create Submission' }).click()
  const toast2 = teC1.page.locator('[data-sonner-toast]').filter({ hasText: /Permission denied|Upload Failed|403|error/i }).first()
  await expect(toast2, 'permission-loss surfaces').toBeVisible({ timeout: 45_000 })
  const toast2Text = (await toast2.innerText()).replace(/\s+/g, ' ')
  if (!/^Permission denied/i.test(toast2Text)) {
    note('known-deviation', `FAIL-06: permission-loss copy is "${toast2Text.slice(0, 140)}" — guide expects "Permission denied"`)
  }
  await expect(dialog2, 'no success state — dialog remains for retry').toBeVisible()
  await teC1.page.unroute('**/upload2')
  // Step 2 has no Cancel (Back + Create only) — Escape closes instead of
  // auto-waiting for a button that never exists.
  await teC1.page.keyboard.press('Escape')

  // The platform creates the draft BEFORE the uploads land, so an
  // interrupted/forbidden upload can leave one behind — the guide
  // requires none. Record the finding, clean up, then verify zero.
  const subs2 = await (await fetch(`${base}/projects/${pid}/submissions2`, { headers })).json()
  const leftovers = (subs2.submissions ?? []).filter((s: any) => String(s.submission_name).startsWith('UAT SUBM FAIL-06'))
  if (leftovers.length > 0) {
    note(
      'finding',
      `FAIL-06: ${leftovers.length} partial draft(s) persisted after interrupted/forbidden uploads (${leftovers.map((s: any) => `${s.submission_name}:${s.status}`).join(', ')}) — guide: no complete-looking partial draft`
    )
    for (const s of leftovers) {
      await fetch(`${base}/projects/${pid}/submissions2/${s.id}`, { method: 'DELETE', headers })
    }
  } else {
    note('observed-no-partial-draft', 'no drafts persisted after either failure ✓')
  }
  const after = await (await fetch(`${base}/projects/${pid}/submissions2`, { headers })).json()
  const remaining = (after.submissions ?? []).filter((s: any) => String(s.submission_name).startsWith('UAT SUBM FAIL-06'))
  expect(remaining.length, 'leftovers cleaned so runs stay deterministic').toBe(0)
  note('observed-permission-loss', `403 → "${toast2Text.slice(0, 140)}"`)
})
