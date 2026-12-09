/**
 * PROF — Profile, activity and system feedback (guide suite 7 of 8):
 * PROF-01…05.
 *
 * Serial. Guide conventions: findings as annotations; observations carry
 * the evidence.
 *
 *   PROF-02 uses a DISPOSABLE account per run (magic-link login
 *   auto-creates unknown addresses — verified in
 *   invites/services.create_login_link), so no persona's email is ever
 *   touched. Best-effort hard-delete in finally; unique addresses are
 *   harmless if cleanup is skipped.
 *   Known deviations expected to be re-confirmed here:
 *   - profile save has NO client-side validation and the dialog closes
 *     BEFORE the request (entered values lost on failure — F-06 family)
 *   - project member add/remove and project create/delete do not write
 *     activity-log entries (F-03/F-04 family)
 */

import type { Page } from '@playwright/test'
import { API_ORIGIN, apiHeaders, expect, loginViaMagicLink, MAILPIT_URL, showEmail, step, test } from './fixtures'

test.describe.configure({ mode: 'serial' })

function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
}

const MAILPIT = MAILPIT_URL

/** Poll Mailpit for the newest message addressed to `to`. */
/**
 * Poll Mailpit for the newest message addressed to `to` (optionally
 * matching a subject). Uses GET /api/v1/messages (list) +
 * GET /api/v1/message/{id} (body) — the `search?to=` endpoint does not
 * accept this shape and fails silently.
 */
async function waitForMail(
  to: string,
  timeoutMs = 20_000,
  subjectRe?: RegExp
): Promise<{ ID: string; Subject: string; Body: string } | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const listRes = await fetch(`${MAILPIT}/api/v1/messages?limit=30`)
      const list = await listRes.json()
      const hit = (list.messages ?? []).find((m: any) => {
        const addrs: string[] = Array.isArray(m.To)
          ? m.To.map((t: any) => String(t.Address ?? t).toLowerCase())
          : [String(m.To ?? '').toLowerCase()]
        if (!addrs.includes(to.toLowerCase())) return false
        return subjectRe ? subjectRe.test(String(m.Subject ?? '')) : true
      })
      if (hit) {
        const full = await fetch(`${MAILPIT}/api/v1/message/${hit.ID}`)
        const msg = await full.json()
        return {
          ID: String(hit.ID),
          Subject: String(msg.Subject ?? hit.Subject ?? ''),
          Body: String(msg.Text ?? msg.Body ?? msg.HTML ?? ''),
        }
      }
    } catch {
      /* mailpit briefly unavailable — keep polling */
    }
    await new Promise((r) => setTimeout(r, 1_000))
  }
  return null
}

/** Extract the first confirm-email-change link from a mail body (&amp; decoded). */
function extractConfirmLink(body: string): string | null {
  const decoded = body.replace(/&amp;/g, '&')
  const m = decoded.match(/https?:\/\/[^\s"'<>]+confirm-email-change[^\s"'<>]*/i)
  return m ? m[0] : null
}

/**
 * Pick "Dr" in the create-account title picker. The component renders a
 * hidden native <option> list AND a visible portal — querying by role can
 * resolve the hidden one (not clickable) or trip strict mode on both, so:
 * click the trigger, wait for the VISIBLE option, re-trigger if needed,
 * and fall back to native selectOption.
 */
async function pickTitle(page: Page): Promise<void> {
  const visibleDr = page.getByRole('option', { name: 'Dr', exact: true }).filter({ visible: true })
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByText('Select a title').click()
    if (await visibleDr.first().isVisible().catch(() => false)) {
      await visibleDr.first().click()
      return
    }
    await page.waitForTimeout(500)
  }
  const native = page.locator('select').first()
  if ((await native.count()) > 0) {
    await native.selectOption('Dr')
    return
  }
  throw new Error('title picker: neither the visible portal nor a native select accepted Dr')
}

/**
 * Complete the create-account gate (title + names + terms) if the fresh
 * signup landed on it — mirrors the AUTH-02 invite acceptance selectors.
 */
async function completeOnboardingIfPresent(page: Page): Promise<boolean> {
  const firstName = page.getByPlaceholder('Enter your first name')
  const present = await firstName
    .waitFor({ timeout: 8_000 })
    .then(() => true)
    .catch(() => false)
  if (!present) return false
  await pickTitle(page)
  await firstName.fill('UAT')
  await page.getByPlaceholder('Enter your surname').fill('Prof02')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.locator('#dataConsent').click()
  await page.locator('#privacyPolicy').click()
  await page.locator('#termsOfUse').click()
  await page.getByRole('button', { name: 'Complete Sign Up' }).click()
  await page.waitForTimeout(1_500)
  return true
}

/** Open the profile edit dialog. */
async function openEdit(page: Page) {
  // Post-login the SPA may still be auto-routing (e.g. → /projects); a goto
  // issued mid-redirect is aborted by that navigation — retry once.
  for (let attempt = 0; ; attempt++) {
    try {
      await page.goto('/profile')
      break
    } catch (e) {
      if (attempt >= 2) throw e
      await page.waitForTimeout(500)
    }
  }
  await expect(page.getByRole('heading', { name: 'User Profile' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Edit Profile' }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Edit Profile' })).toBeVisible()
  return page.getByRole('dialog')
}

// ---------------------------------------------------------------------------

/**
 * Requirement: a user can edit their name, email and bio but not their role or
 * organisation; an empty name or an invalid email is refused with a clear
 * message, and a valid change is saved with a success message.
 */
test('PROF-01 profile details and validation', { annotation: { type: 'uat-id', description: 'PROF-01' } }, async ({ teView }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Medium' })

  const dlg = await openEdit(teView.page)

  await step('The viewer opens Edit Profile; only name, email and bio can be changed')
  // Role and organisation are NOT editable: the dialog exposes exactly the
  // three personal fields and no role/org inputs.
  await expect(dlg.locator('#full-name')).toBeVisible()
  await expect(dlg.locator('#email-address')).toBeVisible()
  await expect(dlg.locator('#about')).toBeVisible()
  const inputCount = await dlg.locator('input, textarea, select').count()
  expect(inputCount, 'only name/email/about inputs — role and organisation have no editor').toBe(3)
  await expect(teView.page.getByText(/Organisation|Owner|Viewer/).first(), 'roles render as read-only badges').toBeVisible()

  const originalName = await dlg.locator('#full-name').inputValue()
  // Strip markers an aborted earlier run may have left behind, so the bio is
  // restored to what it was before any PROF-01 run.
  const originalAbout = (await dlg.locator('#about').inputValue())
    .replace(/\s*\[UAT-PROF-01\]/g, '')
    .trim()

  await step('An empty name is refused with a message')
  // --- Empty Full Name blocks the save with inline guidance (guide) -----
  await dlg.locator('#full-name').fill('')
  await dlg.getByRole('button', { name: 'Save Changes' }).click()
  await expect(dlg.getByText('Enter your full name.'), 'inline guidance for an empty name').toBeVisible()
  await expect(dlg, 'save blocked — dialog stays open').toBeVisible()
  await dlg.locator('#full-name').fill(originalName)
  await expect(dlg.getByText('Enter your full name.'), 'guidance clears on edit').toHaveCount(0)

  await step('An invalid email is refused with a message and the address stays the same')
  // --- Invalid email blocks the save with inline guidance (guide) -------
  await dlg.locator('#email-address').fill('not-an-email-at-all')
  await dlg.getByRole('button', { name: 'Save Changes' }).click()
  await expect(dlg.getByText(/Enter a valid email address/), 'inline guidance for an invalid email').toBeVisible()
  await expect(dlg, 'save blocked — dialog stays open').toBeVisible()
  await expect(
    teView.page.locator('[data-sonner-toast]').filter({ hasText: /confirm|sent/i }),
    'no change request was sent'
  ).toHaveCount(0)
  await dlg.getByRole('button', { name: 'Cancel' }).click()
  // The address itself is unchanged.
  await expect(teView.page.getByText(await currentEmail(teView.page)).first(), 'address unchanged').toBeVisible()

  await step('A valid bio change is saved with a success message (then restored)')
  // --- Valid change persists with a success toast (guide) ---------------
  const okDlg = await openEdit(teView.page)
  await okDlg.locator('#about').fill(`${originalAbout} [UAT-PROF-01]`.trim())
  await okDlg.getByRole('button', { name: 'Save Changes' }).click()
  await expect(
    teView.page.locator('[data-sonner-toast]').filter({ hasText: /Success/i }).first(),
    'success toast on a valid save'
  ).toBeVisible({ timeout: 10_000 })
  // The toast can appear while the dialog is still animating closed; its
  // textarea holds the same text, so wait for it to go before reading the page.
  await expect(teView.page.getByRole('dialog'), 'edit dialog closes on save').toHaveCount(0)
  await expect(teView.page.getByText('[UAT-PROF-01]'), 'bio persists on the page').toBeVisible()

  // --- Restore the original bio ----------------------------------------
  const finalDlg = await openEdit(teView.page)
  await finalDlg.locator('#about').fill(originalAbout)
  await finalDlg.getByRole('button', { name: 'Save Changes' }).click()
  await expect(teView.page.locator('[data-sonner-toast]').last()).toBeVisible({ timeout: 10_000 })
})

/** Current email shown on the profile page. */
async function currentEmail(page: Page): Promise<string> {
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'User Profile' })).toBeVisible({ timeout: 15_000 })
  const text = await page.locator('h1 + p, p').allInnerTexts()
  return text.find((t) => t.includes('@')) ?? ''
}

// ---------------------------------------------------------------------------

/**
 * Requirement: changing your email sends a verification email; the old address
 * keeps working until the link is followed; afterwards the new address signs
 * in and the old one no longer reaches the account.
 */
test('PROF-02 email change verification', { annotation: { type: 'uat-id', description: 'PROF-02' } }, async ({ browser }) => {
  test.setTimeout(180_000) // pre-create + mail waits + 3 contexts + cleanup
  test.info().annotations.push({ type: 'priority', description: 'High' })

  const stamp = Date.now()
  const oldEmail = `te-prof02-${stamp}@agari.localhost`
  const newEmail = `te-prof02-new-${stamp}@agari.localhost`

  await step('A new test account signs in')
  // --- Disposable signup ------------------------------------------------
  // The UI login REFUSES unknown addresses (createUserMagicLink throws
  // NO_ACCOUNT_FOUND after /info/userid — the backend's auto-create only
  // serves the admin magic-link endpoint), so pre-create the account the
  // same way the invite flow does (POST /users/, no email sent), then
  // sign in through the real login page.
  const ownerCtx = await browser.newContext({ storageState: 'tests/uat/.auth/TE-OWNER.json' })
  const ownerPage = await ownerCtx.newPage()
  // A fresh page sits on about:blank where localStorage access throws
  // SecurityError — land on the app origin first (same guard as openPersona).
  await ownerPage.goto('/')
  const ownerApi = await apiHeaders(ownerPage)
  const createdAcc = await fetch(`${ownerApi.base}/users/`, {
    method: 'POST',
    headers: ownerApi.headers,
    body: JSON.stringify({ email: oldEmail, redirect_uri: ownerApi.origin, send_email: false }),
  })
  note('disposable-created', `POST /users/ ${oldEmail} → ${createdAcc.status}`)
  expect(createdAcc.ok, `disposable account created (${createdAcc.status}: ${await createdAcc.text()})`).toBe(true)
  await ownerCtx.close()

  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  try {
    await loginViaMagicLink(page, oldEmail)
    await completeOnboardingIfPresent(page)

    await step('The user asks to change their email')
    // --- Request the change --------------------------------------------
    const dlg = await openEdit(page)
    await dlg.locator('#email-address').fill(newEmail)
    await dlg.getByRole('button', { name: 'Save Changes' }).click()
    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: /confirmation sent/i }).first(),
      'confirmation-sent toast'
    ).toBeVisible({ timeout: 15_000 })

    await step('The old address is still active')
    // --- Old address remains ACTIVE until confirmation (guide) ----------
    const oldAlive = await page.evaluate(() => localStorage.getItem('agari_access_token'))
    expect(oldAlive, 'old session still holds a token before confirmation').toBeTruthy()
    const who = await page.evaluate(async (api) => {
      const r = await fetch(`${api}/info/whoami`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('agari_access_token') ?? ''}` },
      })
      return { status: r.status, body: await r.json().catch(() => ({})) }
    }, API_ORIGIN)
    expect(who.status, 'old session still authenticates before confirmation').toBe(200)
    const originalUserId = String((who.body as any).user_id ?? '')

    await step('The verification email arrives')
    // --- Verification mail ----------------------------------------------
    // Guide: "The new address receives a verification email with expiry
    // and security wording." Observed: the platform delivers
    // "Confirm your new email for AGARI" to the CURRENT (old) address
    // only — no mail at the new address at all. Probe the guide's
    // expectation, then follow the real delivery and record the finding.
    let mail = await waitForMail(newEmail, 8_000)
    if (!mail) {
      note(
        'finding',
        `PROF-02: no verification mail at the NEW address (${newEmail}) within 8s — "Confirm your new email for AGARI" is delivered to the OLD address only; the new address never receives the ownership-proof email the guide requires`
      )
      mail = await waitForMail(oldEmail, 20_000, /Confirm your new email/i)
    }
    expect(mail, 'a verification mail exists (old or new inbox)').toBeTruthy()
    await showEmail(page, mail!.ID)
    note('observed-verification-mail', `subject: "${mail!.Subject}"`)
    const bodyText = mail!.Body.replace(/&amp;/g, '&')
    expect(bodyText, 'mail carries a confirmation link').toMatch(/confirm-email-change/i)
    expect(
      /expir|valid for|hours|minutes|security|do not share|if you did not/i.test(bodyText),
      'mail carries expiry and security wording'
    ).toBe(true)

    await step('The link in the email confirms the change')
    // --- Confirm through the link ---------------------------------------
    const link = extractConfirmLink(mail!.Body)
    expect(link, 'confirm link extracted').toBeTruthy()
    await page.goto(link!)
    // The handler may require an explicit confirm click.
    const confirmBtn = page.getByRole('button', { name: /confirm/i })
    if (await confirmBtn.first().isVisible().catch(() => false)) {
      await confirmBtn.first().click()
    }
    await page.waitForTimeout(2_000)
    note('observed-confirm-page', `url after confirm: ${new URL(page.url()).pathname}`)

    await step('The new address signs in')
    // --- Sign in with the NEW address ------------------------------------
    await ctx.close()
    const ctxNew = await browser.newContext()
    const pageNew = await ctxNew.newPage()
    await loginViaMagicLink(pageNew, newEmail)
    await completeOnboardingIfPresent(pageNew)
    const newWho = await pageNew.evaluate(async (api) => {
      const r = await fetch(`${api}/info/whoami`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('agari_access_token') ?? ''}` },
      })
      return { status: r.status, body: await r.json().catch(() => ({})) }
    }, API_ORIGIN)
    expect(newWho.status, 'new address signs in').toBe(200)
    expect(String((newWho.body as any).user_id), 'same account after confirmation').toBe(originalUserId)
    await ctxNew.close()

    await step('The old address no longer reaches the account')
    // --- OLD address no longer signs into the ORIGINAL account -----------
    const ctxOld = await browser.newContext()
    const pageOld = await ctxOld.newPage()
    const oldLoginErr = await loginViaMagicLink(pageOld, oldEmail)
      .then(() => null)
      .catch((e) => String(e).slice(0, 200))
    if (oldLoginErr) {
      // NO_ACCOUNT_FOUND-style refusal: the old address has no account.
      // (The finally block still runs the disposable cleanup.)
      const pageText = await pageOld.locator('body').innerText().catch(() => '')
      note('observed-old-address', `old address sign-in refused: ${oldLoginErr} | page: ${pageText.replace(/\s+/g, ' ').slice(0, 160)}`)
      await ctxOld.close()
      return
    }
    await completeOnboardingIfPresent(pageOld).catch(() => {})
    const oldWho = await pageOld
      .evaluate(async (api) => {
        const t = localStorage.getItem('agari_access_token')
        if (!t) return { status: 0, body: {} }
        const r = await fetch(`${api}/info/whoami`, { headers: { Authorization: `Bearer ${t}` } })
        return { status: r.status, body: await r.json().catch(() => ({})) }
      }, API_ORIGIN)
      .catch(() => ({ status: 0, body: {} }))
    const oldUserId = String((oldWho.body as any).user_id ?? '')
    if (oldUserId && oldUserId === originalUserId) {
      note('finding', 'PROF-02: the OLD address still signs into the original account after confirmation (guide: old address no longer signs in)')
    } else if (oldWho.status === 200 && oldUserId) {
      // create_login_link auto-created a FRESH empty account for the old
      // address — the original account is unreachable, but login is not
      // refused outright.
      note(
        'observed-old-address',
        `old address no longer reaches the original account (user_id ${originalUserId} → ${oldUserId}) — magic-link auto-created a fresh empty account instead of refusing the sign-in`
      )
    } else {
      note('observed-old-address', `old address sign-in blocked (status ${oldWho.status}) ✓`)
    }
    await ctxOld.close()
  } finally {
    await ctx.close().catch(() => {})
    await step('The test accounts are removed')
    // Best-effort cleanup: hard-delete the disposable accounts.
    for (const email of [oldEmail, newEmail]) {
      try {
        const ownerCtx = await browser.newContext({ storageState: 'tests/uat/.auth/TE-OWNER.json' })
        const ownerPage = await ownerCtx.newPage()
        // Same guard as the main body: apiHeaders reads localStorage, which
        // throws SecurityError on about:blank — without this goto the cleanup
        // silently failed and leaked both accounts every run.
        await ownerPage.goto('/')
        const { base, headers } = await apiHeaders(ownerPage)
        const idRes = await fetch(`${base}/info/userid`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ email }),
        })
        const idBody = await idRes.json().catch(() => ({}))
        if (idBody.user_id) {
          // DELETE, not POST — UserHardDeleteView only implements delete()
          // (POST returned 405 and leaked the account every run).
          const del = await fetch(`${base}/users/${idBody.user_id}/hard-delete`, { method: 'DELETE', headers })
          note('cleanup-disposable', `${email} → hard-delete ${del.status}`)
        }
        await ownerCtx.close()
      } catch (e) {
        note('cleanup-disposable', `${email} cleanup skipped: ${String(e).slice(0, 100)}`)
      }
    }
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a Project Admin sees the project's activity log with who did
 * what and when, limited to that project; contributors and viewers cannot open
 * it.
 */
test('PROF-03 project activity log', { annotation: { type: 'uat-id', description: 'PROF-03' } }, async ({ teC1, tePadm, teView }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })

  const pidA = await projectIdByNameLocal(teC1.page, 'Project A')

  await step('Contributor One downloads data from Project A')
  // --- Actions that should write project-scoped entries ------------------
  // (a) a download (data_download logs to the project WITH the actor).
  const { base, headers } = await apiHeaders(teC1.page)
  const isoRes = await fetch(`${base}/projects/${pidA}/submissions`, { headers })
  const subs = (await isoRes.json()).submissions ?? []
  const pubSub = subs.find((s: any) => s.status === 'published')
  expect(pubSub, 'a published submission exists for the download action').toBeTruthy()
  const isoList = await fetch(`${base}/projects/${pidA}/submissions/${pubSub.id}/isolates`, { headers })
  const isoBody = await isoList.json().catch(() => ({}))
  const isolates: any[] = Array.isArray(isoBody) ? isoBody : (isoBody.isolates ?? isoBody.results ?? [])
  expect(isolates.length, 'published isolates exist').toBeGreaterThan(0)
  const dl = await fetch(`${base}/download/isolates`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ isolates: [isolates[0].id ?? isolates[0].isolate_id] }),
  })
  expect(dl.ok, `download action ok (${dl.status})`).toBe(true)

  await step('The Project Admin adds and removes a member')
  // (b) a project-member add + remove (expected to be logged by the guide).
  const ownerApi = await apiHeaders(tePadm.page)
  const noneUser = await fetch(`${ownerApi.base}/info/userid`, {
    method: 'POST',
    headers: ownerApi.headers,
    body: JSON.stringify({ email: 'te-none@agari.localhost' }),
  })
  const noneId = (await noneUser.json()).user_id
  const added = await fetch(`${ownerApi.base}/projects/${pidA}/users`, {
    method: 'POST',
    headers: ownerApi.headers,
    body: JSON.stringify({ user_id: noneId, role: 'project-viewer', redirect_uri: ownerApi.origin, force_role: true }),
  })
  expect(added.ok, `member add (${added.status})`).toBe(true)
  try {
    await step('The Project Admin opens the activity log and sees user, action and time')
    // --- Authorised reader: Project Admin sees user/action/timestamp ----
    await tePadm.page.goto(`/projects/${pidA}/settings`)
    const logSection = tePadm.page.locator('#log')
    await expect(logSection, 'activity log section renders for the Project Admin').toBeVisible({ timeout: 15_000 })
    // NOTE: this build maps <th> to role=cell (not columnheader) — match
    // the header cell by text (same quirk as the SUBM suite).
    await expect(logSection.locator('th', { hasText: 'Action' }), 'log table headers').toBeVisible({ timeout: 10_000 })
    const logText = (await logSection.innerText()).replace(/\s+/g, ' ')
    expect(logText, 'log shows the download action').toMatch(/Download/i)
    expect(logText, 'log entry carries the acting user').toMatch(/UAT Contributor One/)
    expect(logText, 'log carries a timestamp').toMatch(/\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}/)
    if (/signed|logged in|sign-in/i.test(logText)) {
      note('finding', 'PROF-03: signed-in events appear in the project activity log (guide: they must not)')
    } else {
      note('observed-project-log', `entries include the download with actor+timestamp; no signed-in events ✓ — log excerpt: ${logText.slice(0, 260)}`)
    }
    await step('Only Project A\'s entries are listed')
    // Project-scoped entries must stay in THIS project (no cross-project
    // bleed). "UAT SUBM …" submissions live in Project A, so their entries
    // (e.g. a deleted FAIL-06 draft) belong here; the PROJ suite's
    // disposable project must never appear.
    expect(logText, 'log is scoped to Project A').not.toMatch(/PROJ disposable/)

    await step('The member changes are logged')
    // Member add/remove logged? (guide expects member actions in the log)
    const afterMember = (await logSection.innerText()).replace(/\s+/g, ' ')
    if (!/member|invite|role|viewer/i.test(afterMember)) {
      note('finding', 'PROF-03: project-member add/remove produced no activity-log entry (guide: member actions are recorded with user/action/timestamp)')
    }
  } finally {
    const removed = await fetch(`${ownerApi.base}/projects/${pidA}/users/${noneId}`, {
      method: 'DELETE',
      headers: ownerApi.headers,
    })
    expect(removed.ok, `member remove restore (${removed.status})`).toBe(true)
  }

  await step('The contributor and the viewer cannot open the log')
  // --- Unauthorised roles cannot open the log ---------------------------
  // Contributor and Viewer do not even get a Settings entry on the project.
  await teC1.page.goto(`/projects/${pidA}/isolates`)
  await expect(teC1.page.getByRole('link', { name: 'Settings' }), 'contributor sees no Settings entry').toHaveCount(0)
  await teView.page.goto(`/projects/${pidA}/isolates`)
  await expect(teView.page.getByRole('link', { name: 'Settings' }), 'viewer sees no Settings entry').toHaveCount(0)
  note('observed-log-access', 'Contributor/Viewer: no Settings entry → project activity log unreachable ✓')
})

async function projectIdByNameLocal(page: Page, name: string): Promise<string> {
  const { base, headers } = await apiHeaders(page)
  const res = await fetch(`${base}/projects/`, { headers })
  expect(res.ok, `GET /projects/ ${res.status}`).toBe(true)
  const body = await res.json()
  const list: any[] = Array.isArray(body) ? body : (body.results ?? body.projects ?? [])
  const project = list.find((p: any) => p.name === name)
  expect(project, `project "${name}" visible`).toBeTruthy()
  return String(project.id ?? project.project_id)
}

// ---------------------------------------------------------------------------

/**
 * Requirement: the organisation owner sees the organisation's activity log
 * (projects created and deleted, members invited) without project-level
 * detail; other roles cannot see it.
 */
test('PROF-04 organisation activity log', { annotation: { type: 'uat-id', description: 'PROF-04' } }, async ({ teOwner, teOrgc, teNone }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })

  const api = await apiHeaders(teOwner.page)
  const me: any = await (await fetch(`${api.base}/info/whoami`, { headers: api.headers })).json()
  const orgId = Array.isArray(me?.organisation_id) ? me.organisation_id[0] : me?.organisation_id
  expect(orgId, 'owner has an organisation').toBeTruthy()

  await step('The owner creates and deletes a test project and invites a member')
  // --- Actions: create+delete a disposable project, add+remove a member -
  // The create contract mirrors projectService.createProject: pathogen_id
  // is REQUIRED (the backend derives the organisation from the caller).
  const pathogensRes = await fetch(`${api.base}/pathogens/`, { headers: api.headers })
  const pathogensBody = await pathogensRes.json().catch(() => [])
  const pathogenList: any[] = Array.isArray(pathogensBody) ? pathogensBody : (pathogensBody.pathogens ?? [])
  const cholera = pathogenList.find((p: any) => p.name === 'Cholera')
  expect(cholera, 'Cholera pathogen available for the probe').toBeTruthy()

  const probeName = `UAT PROF-04 probe ${Date.now()}`
  const created = await fetch(`${api.base}/projects/`, {
    method: 'POST',
    headers: api.headers,
    body: JSON.stringify({
      name: probeName,
      description: 'org-log probe',
      pathogen_id: cholera.id,
      privacy: 'private',
    }),
  })
  const createdText = await created.text()
  expect(created.ok, `probe project create (${created.status}): ${createdText.slice(0, 250)}`).toBe(true)
  const createdBody = createdText ? JSON.parse(createdText) : {}
  const probeId = String(createdBody.id ?? createdBody.project?.id ?? createdBody.project_id ?? '')

  const noneUser = await fetch(`${api.base}/info/userid`, {
    method: 'POST',
    headers: api.headers,
    body: JSON.stringify({ email: 'te-none@agari.localhost' }),
  })
  const noneId = (await noneUser.json()).user_id
  const memberAdd = await fetch(`${api.base}/organisations/${orgId}/members`, {
    method: 'POST',
    headers: api.headers,
    // OrgRole choices are `org-*` prefixed (bare "viewer" is a 400). NO
    // force_role: the invite path is what the log records ("Invited user
    // to organization") and what the platform's own UI flow uses.
    body: JSON.stringify({ user_id: noneId, role: 'org-viewer', redirect_uri: api.origin, send_email: false }),
  })
  const memberText = await memberAdd.text()
  expect(memberAdd.ok, `org member add (${memberAdd.status}): ${memberText.slice(0, 250)}`).toBe(true)

  try {
    await step('The owner opens the organisation activity log and sees user, action and time')
    // --- Owner sees high-level org events with user/action/timestamp ----
    await teOwner.page.goto('/settings/organization')
    const logSection = teOwner.page.locator('#activity, #log').first()
    await expect(logSection, 'organisation activity log renders for the Owner').toBeVisible({ timeout: 15_000 })
    // The section shows "Loading…" while the query runs — read too early
    // and every content check fires on placeholder text.
    await expect(logSection.getByText(/Loading/), 'org log finishes loading').toHaveCount(0, { timeout: 20_000 })
    const logText = (await logSection.innerText()).replace(/\s+/g, ' ')
    note('observed-org-log', `owner view excerpt: ${logText.slice(0, 300)}`)
    if (/UAT Owner|te-owner/i.test(logText)) {
      // actor attribution present
    } else {
      note('observed-org-log-actor', 'org log entries do not name the acting owner in the visible text')
    }
    await step('Project-level actions are not repeated in it')
    // Project-scoped actions must not be duplicated into the org context.
    if (/data_download|Downloaded/i.test(logText)) {
      note('finding', 'PROF-04: a project-scoped download entry appears in the ORGANISATION log (guide: project actions are not duplicated into the wrong context)')
    }
    await step('The test project\'s creation and deletion are logged')
    // The probe project's create/delete events (guide expects them).
    if (!/project/i.test(logText) || !/creat|delet/i.test(logText)) {
      note(
        'finding',
        'PROF-04: organisation log contains no project create/delete entry for the probe project (guide: create and delete a disposable project are recorded; matches F-03/F-04 — apps/projects never calls log_event)'
      )
    }
    await step('The member invitation is logged')
    // Member add event: the guide expects it recorded with user/action/
    // timestamp. The force-add API path (used here) and the dead UI invite
    // dialog (T8) both leave the org log without a member entry.
    if (!/te-none|UAT No Project|invited|member added/i.test(logText)) {
      note(
        'finding',
        'PROF-04: the organisation-member add produced no activity-log entry (guide: add/remove a test member is recorded with user/action/timestamp; the UI invite dialog is dead per T8 and the direct force-add path does not log)'
      )
    }
  } finally {
    await step('The invitation is withdrawn and the test project removed')
    // Restore: revoke the pending invite + delete the probe project. The
    // revoke is a HARD assert — a lingering pending invite would taint the
    // next run's member check. Removal is DELETE /invites/organisation/
    // <org_id>/<user_id> (the org members path has no DELETE).
    const memberDel = await fetch(`${api.base}/invites/organisation/${orgId}/${noneId}`, {
      method: 'DELETE',
      headers: api.headers,
    })
    const memberDelText = await memberDel.text()
    expect(
      memberDel.ok || memberDel.status === 404,
      `org invite revoke restore (${memberDel.status}): ${memberDelText.slice(0, 200)}`
    ).toBe(true)
    if (probeId) {
      const del = await fetch(`${api.base}/projects/${probeId}`, { method: 'DELETE', headers: api.headers })
      expect(del.ok, `probe project delete (${del.status})`).toBe(true)
    }
  }

  await step('An organisation contributor cannot see the log')
  // --- Other roles cannot see the organisation log ----------------------
  for (const [persona, label] of [
    [teOrgc, 'Org Contributor'],
  ] as const) {
    await persona.page.goto('/settings/organization')
    const seesLog = await persona.page.locator('#activity').count()
    if (seesLog > 0) {
      const text = await persona.page.locator('#activity').innerText()
      note('finding', `PROF-04: ${label} can open the organisation activity log (guide: only Owner and Organisation Admin) — section text: ${text.slice(0, 120)}`)
    } else {
      // Section absent — check whether the page itself was blocked.
      const blocked = await persona.page.getByText(/permission|not have access|denied/i).count()
      note('observed-org-log-access', `${label}: activity section absent (page-level signals: ${blocked}) ✓`)
    }
  }
  await step('A user with no organisation cannot reach it either')
  // teNone (no org at all) must never reach another org's log.
  await teNone.page.goto('/settings/organization')
  await expect(
    teNone.page.locator('#activity'),
    'a user with no organisation sees no org activity log'
  ).toHaveCount(0)
})

// ---------------------------------------------------------------------------

/**
 * Requirement: success messages appear at the top centre, stack below one
 * another, can be dismissed and disappear after about five seconds, and never
 * get in the way of an open window.
 */
test('PROF-05 toast behaviour and modal safety', { annotation: { type: 'uat-id', description: 'PROF-05' } }, async ({ teView }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Medium' })

  await teView.page.goto('/profile')
  await expect(teView.page.getByRole('heading', { name: 'User Profile' })).toBeVisible({ timeout: 15_000 })
  // Strip markers a previously failed run left behind (it never reached
  // the restore step), so they do not pile up.
  const originalAbout = (await (await openEdit(teView.page)).locator('#about').inputValue())
    .replace(/\s*\[UAT-PROF-05-[^\]]*\]/g, '')
    .trim()

  await step('Several changes are saved quickly, each with a success message')
  // --- Several success notifications quickly -----------------------------
  for (const marker of ['[UAT-PROF-05-a]', '[UAT-PROF-05-b]']) {
    const dlg = await openEdit(teView.page)
    await dlg.locator('#about').fill(`${originalAbout} ${marker}`.trim())
    await dlg.getByRole('button', { name: 'Save Changes' }).click()
    await expect(teView.page.locator('[data-sonner-toast]').last()).toBeVisible({ timeout: 10_000 })
  }
  const toasts = teView.page.locator('[data-sonner-toast]')
  const count = await toasts.count()
  expect(count, 'success toasts stack').toBeGreaterThanOrEqual(1)

  await step('The messages appear at the top centre')
  // --- Position: top-centre (guide) -------------------------------------
  const box = await toasts.first().boundingBox()
  const vp = teView.page.viewportSize()!
  expect(box, 'toast has a box').toBeTruthy()
  expect(box!.y, 'toast sits at the top').toBeLessThan(200)
  const centreDelta = Math.abs(box!.x + box!.width / 2 - vp.width / 2)
  expect(centreDelta, 'toast is horizontally centred').toBeLessThan(60)

  await step('They stack below one another')
  // --- Stacking below one another ---------------------------------------
  if (count >= 2) {
    const b0 = await toasts.nth(0).boundingBox()
    const b1 = await toasts.nth(1).boundingBox()
    expect(b1!.y, 'second toast stacks below the first').toBeGreaterThan(b0!.y)
  }

  await step('A message can be dismissed by hand')
  // --- Manual dismissal affordance --------------------------------------
  const hasClose = await toasts.first().getByRole('button').count()
  if (hasClose === 0) {
    note(
      'observed-toast-dismiss',
      'no per-toast close button rendered (Toaster has no closeButton prop) — manual dismissal affordance absent; guide expects a dismiss control'
    )
  }

  await step('Messages disappear after about five seconds')
  // --- Expiry (~5s) -----------------------------------------------------
  await expect(toasts.first(), 'toast expires on its own').toBeHidden({ timeout: 9_000 })
  note('observed-toast-expiry', 'toast disappeared within 9s of appearing ✓')

  await step('A message appears after saving in the profile window')
  // --- Toast interaction must not disturb an open modal -----------------
  const dlg2 = await openEdit(teView.page)
  await dlg2.locator('#about').fill(`${originalAbout} [UAT-PROF-05-modal]`.trim())
  await dlg2.getByRole('button', { name: 'Save Changes' }).click()
  // The dialog stays open ("Saving…") until the save succeeds, then closes
  // and shows the toast. Wait for that close, or the reopen below races it.
  await expect(teView.page.getByRole('dialog'), 'dialog closes after a successful save').toBeHidden({ timeout: 10_000 })
  await expect(teView.page.locator('[data-sonner-toast]').first(), 'success toast shows').toBeVisible({ timeout: 10_000 })
  await step('The window reopens and works normally while the message is showing (then the bio is restored)')
  // Re-open the modal while the toast is still on screen.
  await teView.page.getByRole('button', { name: 'Edit Profile' }).click()
  await expect(teView.page.getByRole('dialog'), 'modal reopens while toast is visible').toBeVisible({ timeout: 5_000 })
  const liveToast = teView.page.locator('[data-sonner-toast]').first()
  if ((await liveToast.count()) > 0) {
    await liveToast.click({ force: true }).catch(() => {})
    await teView.page.waitForTimeout(400)
    expect(await teView.page.getByRole('dialog').isVisible(), 'toast interaction leaves the modal open').toBe(true)
    const fieldIntact = await teView.page.locator('#about').inputValue()
    expect(fieldIntact, 'toast click does not clobber the form field').toContain('[UAT-PROF-05-modal]')
    note('observed-toast-modal-safety', 'toast clicked while modal open — modal stayed open, field intact ✓')
  }

  // --- Restore the original bio ----------------------------------------
  const restore = await openEdit(teView.page)
  await restore.locator('#about').fill(originalAbout)
  await restore.getByRole('button', { name: 'Save Changes' }).click()
  await expect(teView.page.locator('[data-sonner-toast]').last()).toBeVisible({ timeout: 10_000 })
})
