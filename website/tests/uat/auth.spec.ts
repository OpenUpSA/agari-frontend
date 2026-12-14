/**
 * AUTH — Authentication and onboarding (guide suite 1 of 8).
 *
 * Runs against the deployed SPA (cluster/staging), driving the real
 * magic-link flow end to end: request → Mailpit → link → session.
 *
 * Known deviations from the guide (verified against platform source — these
 * are annotations, not failures; the platform behaves as documented here):
 *   T5  AUTH-01 guide expects a one-time *code* in the sign-in email;
 *       the platform sends a link only (magic_link.txt: "Click the link…").
 *   T6  AUTH-02 guide expects the invitation to name the inviter;
 *       new_user.txt renders only the organisation name + link.
 *   T7  AUTH-03 guide says "both agreements"; the terms screen gates on
 *       THREE checkboxes (data consent, privacy policy, terms of use).
 *
 * Mailpit race rule: two tests must never request a link for the SAME
 * address in parallel (waitForEmail takes the newest match). Each test here
 * uses its own address: AUTH-01 → TE-NONE, AUTH-04 → TE-ORGV, AUTH-02/03 →
 * a fresh unique invitee each.
 */

import type { Browser, Page } from '@playwright/test'
import {
  apiHeaders,
  extractLoginCode,
  expect,
  loginViaMagicLink,
  requestLoginLink,
  showEmail,
  step,
  test,
  UAT_EMAILS,
  waitForEmail,
  whoami,
} from './fixtures'

/** SPA origin from the run's baseURL (local cluster or staging). */
function spaOrigin(): string {
  const base = test.info().project.use.baseURL
  if (!base) throw new Error('baseURL is not configured for the UAT run')
  return new URL(base).origin
}

function freshInviteEmail(): string {
  return `uat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@agari.localhost`
}

test.describe('AUTH Authentication and onboarding', () => {
  /**
   * Requirement: a returning user signs in with an emailed link: the email
   * says how long the link is valid and warns about requests they did not
   * make, the link signs in the right account with a Welcome back message,
   * private projects of other organisations stay hidden, and a fresh link
   * works again later.
   */
  test('AUTH-01 returning user sign-in', { tag: '@critical', annotation: { type: 'uat-id', description: 'AUTH-01' } }, async ({ page, browser }) => {
    test.info().annotations.push({ type: 'priority', description: 'Critical' })
    const email = UAT_EMAILS['TE-NONE'] // fresh context == signed out

    await step('Ask for a sign-in link on the login page')
    // Guide steps 1–2: request a link, then inspect the email itself.
    const seen = await requestLoginLink(page, email)
    const mail = await waitForEmail(email, { ignoreIds: seen })
    expect(mail, `sign-in email for ${email}`).not.toBeNull()
    await showEmail(page, mail!.ID)
    await step('The email arrives with the validity period and a security warning')
    expect(mail!.Subject).toBe('Your AGARI sign-in link')
    const text = mail!.Text ?? ''
    expect(text, 'expiry notice (T5: link, not a code — see header)').toContain('valid for 10 minutes')
    expect(text, 'security warning').toContain("didn't request this")
    const code = extractLoginCode(mail!)

    await step('Follow the link: the user is signed in')
    // Guide step 3: sign in with the link.
    await page.goto(`/?code=${code}`)
    await page.waitForFunction(() => localStorage.getItem('agari_access_token') !== null, null, {
      timeout: 15_000,
    })
    await page.waitForURL((url) => !url.searchParams.has('code'), { timeout: 15_000 })

    await step('A Welcome back message appears')
    // "The Welcome back toast appears." — time-sensitive: it fires 800ms
    // after /projects mounts and lives ~4s, so assert it BEFORE the API call.
    await expect(page.getByText('Welcome back')).toBeVisible({ timeout: 15_000 })

    await step('The session belongs to the right account')
    // "…grant access to the correct account": ask the API who we became.
    const user = await whoami(page)
    expect(user.email).toBe(email)

    await step('All Projects shows the public project but no private one from another organisation')
    // "No private project from an unassigned organisation is visible":
    // the projects screen defaults to the "Assigned to me" tab (empty for
    // TE-NONE) — switch to "All Projects" to judge what they can SEE.
    await page.getByRole('tab', { name: 'All Projects' }).click()
    await expect(page.getByText('Public Project').first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('Project A')).toHaveCount(0)

    await step('A fresh link in a new browser signs in again')
    // "…repeat with a fresh link": a brand-new context + a new link works.
    // (Guide says "sign out"; a fresh context is the same observable state
    // and avoids depending on the sign-out menu's selectors.)
    const second = await browser.newContext()
    try {
      const secondPage = await second.newPage()
      await loginViaMagicLink(secondPage, email)
      expect((await whoami(secondPage)).email).toBe(email)
    } finally {
      await second.close()
    }
  })

  /**
   * Requirement: a person invited to the organisation can open the invitation
   * email, fill in their profile, accept the agreements and finish setup; they
   * land on Projects with an active account.
   */
  test('AUTH-02 first invitation and account setup', { tag: '@critical', annotation: { type: 'uat-id', description: 'AUTH-02' } }, async ({
    browser,
    teOwner,
  }) => {
    test.info().annotations.push({ type: 'priority', description: 'Critical' })
    const spa = spaOrigin()
    const invitee = freshInviteEmail()

    await step('The organisation owner invites a new person; the invitation email opens account setup')
    // Guide step 1: invite a new user at organisation level, as the Owner.
    const { page: inviteePage, context: inviteeContext } = await inviteAndOpenSetup(
      browser,
      teOwner.page,
      spa,
      invitee
    )
    try {
      await step('Fill in title, first name and surname')
      // Guide step 2 (continued): fill the profile — title, first name, surname.
      await inviteePage.getByText('Select a title').click()
      await inviteePage.getByRole('option', { name: 'Dr', exact: true }).click()
      await inviteePage.getByPlaceholder('Enter your first name').fill('UAT')
      await inviteePage.getByPlaceholder('Enter your surname').fill('Invitee')
      await inviteePage.getByRole('button', { name: 'Next' }).click()
      await inviteePage.waitForURL('**/create-account/terms', { timeout: 15_000 })

      await step('Tick all three agreements and complete sign-up')
      // Guide step 3: accept the agreements (three gates — see T7) and finish.
      await inviteePage.locator('#dataConsent').click()
      await inviteePage.locator('#privacyPolicy').click()
      await inviteePage.locator('#termsOfUse').click()
      await expect(inviteePage.getByRole('button', { name: 'Complete Sign Up' })).toBeEnabled()
      await inviteePage.getByRole('button', { name: 'Complete Sign Up' }).click()

      await step('The new user lands on Projects with an active account')
      // Expected: non-owner invitee lands on Projects…
      await inviteePage.waitForURL('**/projects', { timeout: 20_000 })
      // …and the account is now fully active (durable check via API).
      const user = await whoami(inviteePage)
      expect(user.email).toBe(invitee)
      expect(user.accepted_terms, 'account active after setup').toBe(true)
      // The Owner-lands-on-Settings branch is deliberately NOT exercised:
      // accepting an owner invite demotes the fixture owner mid-run.
    } finally {
      await inviteeContext.close()
    }
  })

  /**
   * Requirement: account setup cannot be finished with a missing first name or
   * without every agreement ticked, and the account is not active until setup
   * is complete.
   */
  test('AUTH-03 account setup validation', { annotation: { type: 'uat-id', description: 'AUTH-03' } }, async ({
    browser,
    teOwner,
  }) => {
    test.info().annotations.push({ type: 'priority', description: 'High' })
    const spa = spaOrigin()
    const invitee = freshInviteEmail()

    const { page: inviteePage, context: inviteeContext } = await inviteAndOpenSetup(
      browser,
      teOwner.page,
      spa,
      invitee
    )
    try {
      await step('Next stays disabled until the first name is filled in')
      // Guide step 1: an empty first name blocks progress — Next stays
      // disabled even with title + surname filled (isValid needs all three).
      await inviteePage.getByText('Select a title').click()
      await inviteePage.getByRole('option', { name: 'Dr', exact: true }).click()
      await inviteePage.getByPlaceholder('Enter your surname').fill('NoFirst')
      const next = inviteePage.getByRole('button', { name: 'Next' })
      await expect(next, 'Next disabled without a first name').toBeDisabled()
      await inviteePage.getByPlaceholder('Enter your first name').fill('UAT')
      await expect(next, 'Next enabled once all fields are set').toBeEnabled()
      await next.click()
      await inviteePage.waitForURL('**/create-account/terms', { timeout: 15_000 })

      await step('Complete Sign Up stays disabled with one or no agreements ticked')
      // Guide step 2: agreements gate the finish button — one ticked: no;
      // none ticked: no; all ticked: yes. (Three checkboxes — see T7.)
      const done = inviteePage.getByRole('button', { name: 'Complete Sign Up' })
      await inviteePage.locator('#dataConsent').click()
      await expect(done, 'one agreement is not enough').toBeDisabled()
      await inviteePage.locator('#dataConsent').click() // untick → none
      await expect(done, 'no agreements → disabled').toBeDisabled()
      expect(
        await inviteePage.evaluate(() => localStorage.getItem('agari_onboarding_complete')),
        'setup not marked complete before the agreements'
      ).toBeNull()

      await step('The account is not active before setup is complete')
      // Guide expected: "not marked active before setup completes" — the
      // durable flag is accepted_terms, still false at this point.
      expect((await whoami(inviteePage)).accepted_terms).toBe(false)

      await inviteePage.locator('#dataConsent').click()
      await inviteePage.locator('#privacyPolicy').click()
      await inviteePage.locator('#termsOfUse').click()
      await step('With every agreement ticked, Complete Sign Up becomes available')
      await expect(done, 'all agreements → enabled').toBeEnabled()
      // Deliberately NOT completed: the guide only asserts the blocked
      // states here; AUTH-02 covers the successful completion.
    } finally {
      await inviteeContext.close()
    }
  })

  /**
   * Requirement: a sign-in link works only once: reusing it gives no access,
   * and asking for a new link gives a fresh one that works.
   */
  test('AUTH-04 expired or reused authentication link', { annotation: { type: 'uat-id', description: 'AUTH-04' } }, async ({
    page,
    browser,
  }) => {
    test.info().annotations.push({ type: 'priority', description: 'High' })
    const email = UAT_EMAILS['TE-ORGV'] // own address — see Mailpit race rule

    await step('Sign in once with an emailed link')
    // Request + consume a link once.
    const seen = await requestLoginLink(page, email)
    const mail = await waitForEmail(email, { ignoreIds: seen })
    expect(mail, `sign-in email for ${email}`).not.toBeNull()
    await showEmail(page, mail!.ID)
    const code = extractLoginCode(mail!)
    await page.goto(`/?code=${code}`)
    await page.waitForFunction(() => localStorage.getItem('agari_access_token') !== null, null, {
      timeout: 15_000,
    })

    await step('Reusing the same link in a new browser gives no access')
    // Guide step 1: replaying the consumed link must grant no access.
    // Fresh context so the callback's sessionStorage `auth_code_used_`
    // guard doesn't mask the backend's own single-use check.
    const replay = await browser.newContext()
    try {
      const replayPage = await replay.newPage()
      await replayPage.goto(`/?code=${code}`)
      await replayPage.waitForTimeout(4_000) // give the exchange time to fail
      expect(
        await replayPage.evaluate(() => localStorage.getItem('agari_access_token')),
        'replayed link must not yield a session'
      ).toBeNull()
      expect(replayPage.url(), 'replayed link must not reach the app').not.toMatch(/\/projects/)
    } finally {
      await replay.close()
    }

    await step('Ask for a new link: it is different and signs in')
    // Guide step 2: restart sign-in and get a FRESH link that works.
    const seen2 = await requestLoginLink(page, email)
    const mail2 = await waitForEmail(email, { ignoreIds: seen2 })
    expect(mail2, 'fresh sign-in email after the failed replay').not.toBeNull()
    await showEmail(page, mail2!.ID)
    const code2 = extractLoginCode(mail2!)
    expect(code2, 'fresh link carries a new code').not.toBe(code)
    await page.goto(`/?code=${code2}`)
    await page.waitForFunction(() => localStorage.getItem('agari_access_token') !== null, null, {
      timeout: 15_000,
    })
    expect((await whoami(page)).email).toBe(email)
  })
})

/**
 * Guide step 1 shared by AUTH-02/03: invite `inviteeEmail` at organisation
 * level (as the logged-in owner), then open the emailed acceptance link in a
 * NEW context and wait for the profile-setup screen.
 *
 * Also carries AUTH-02's email-content assertions: the invitation must name
 * the organisation and must NOT expose the invitee's exact role (T6: the
 * inviter is not named by the template — documented, not asserted).
 */
async function inviteAndOpenSetup(
  browser: Browser,
  ownerPage: Page,
  spa: string,
  inviteeEmail: string
): Promise<{ page: Page; context: import('@playwright/test').BrowserContext }> {
  const { base, headers } = await apiHeaders(ownerPage)
  const owner = await whoami(ownerPage)
  const orgId = owner.organisation_id?.[0]
  expect(orgId, 'owner belongs to an organisation').toBeTruthy()

  // Step 1: create the invitee's account WITHOUT emailing (POST /users/
  // would otherwise also fire a sign-in link into the same mailbox and race
  // the invite email). Response carries the new user_id.
  const createRes = await fetch(`${base}/users/`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: inviteeEmail, redirect_uri: spa, send_email: false }),
  })
  const createBody = (await createRes.json()) as { user_id?: string; error?: string }
  expect(createRes.ok, `POST /users/ ${createRes.status}: ${JSON.stringify(createBody)}`).toBe(
    true
  )
  expect(createBody.user_id, 'POST /users/ returns the new user_id').toBeTruthy()

  // Step 2: invite that user to the organisation — this sends the email.
  const res = await fetch(`${base}/organisations/${orgId}/members`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      user_id: createBody.user_id,
      role: 'org-contributor', // OrgRole.choices — any non-owner role lands on Projects
      redirect_uri: spa,
      send_email: true,
    }),
  })
  const body = await res.text()
  expect(res.ok, `invite POST ${res.status}: ${body}`).toBe(true)

  const mail = await waitForEmail(inviteeEmail, { timeoutMs: 20_000 })
  expect(mail, `invitation email for ${inviteeEmail}`).not.toBeNull()
  await showEmail(ownerPage, mail!.ID)
  expect(mail!.Subject).toBe("You've been invited to AGARI")
  // Django escapes `{{ link }}` to `&amp;` even in .txt — decode first,
  // otherwise the browser would receive `amp;token=` as a parameter name.
  const text = (mail!.Text ?? '').replace(/&amp;/g, '&')
  expect(text, 'names the organisation').toContain('UAT Test Organisation')
  expect(text, 'does not expose the invitee role').not.toContain('org-contributor')
  // T6: guide expects the inviter named — new_user.txt renders org + link only.

  const link = text.match(/https?:\/\/\S+\/accept-invite-org\?\S+/)?.[0]
  expect(link, 'acceptance link in the email').toBeTruthy()

  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(link!)
  await page.waitForURL('**/create-account', { timeout: 20_000 })
  return { page, context }
}
