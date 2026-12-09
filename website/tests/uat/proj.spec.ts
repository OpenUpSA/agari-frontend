/**
 * PROJ — Create and manage projects (guide suite 3 of 8): PROJ-01…04.
 *
 * The file runs SERIAL: one lifecycle on a single disposable project —
 * PROJ-01 creates it through the UI, PROJ-02 searches/pins it, PROJ-03
 * edits details + sharing, PROJ-04 deletes it. PROJ-01 starts by API-
 * deleting leftovers whose name starts with the prefix (backstop after an
 * aborted run).
 *
 * Guide expectations checked here that earlier builds missed: project
 * create/delete entries in the organisation activity log (PROJ-01, -04),
 * pins that survive a refresh (PROJ-02) and failed saves that keep the
 * entered values (PROJ-03). A miss is recorded as a `finding`.
 *
 * Terminology deviations (annotated, not findings): the guide's "Continue"
 * button is actually "Next".
 */

import type { Page } from '@playwright/test'
import { apiHeaders, expect, step, test, whoami } from './fixtures'

test.describe.configure({ mode: 'serial' })

/** Attach an observation to the current test's report row. */
function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
}

function asList(body: unknown, ...keys: string[]): any[] {
  if (Array.isArray(body)) return body
  const obj = body as Record<string, unknown>
  for (const key of keys) {
    if (Array.isArray(obj?.[key])) return obj[key] as any[]
  }
  return []
}

/** Project id by name, as seen by the given page's session. */
async function projectIdByName(page: Page, name: string): Promise<string> {
  const { base, headers } = await apiHeaders(page)
  const res = await fetch(`${base}/projects/`, { headers })
  expect(res.ok, `GET /projects/ ${res.status}`).toBe(true)
  const project = asList(await res.json(), 'results', 'projects').find(
    (p: any) => p.name === name
  )
  expect(project, `project "${name}" visible to this account`).toBeTruthy()
  return String(project.id ?? project.project_id)
}

async function showAllProjects(page: Page): Promise<void> {
  await page.goto('/projects')
  await page.getByRole('tab', { name: 'All Projects' }).click()
}

/** The card link containing a project title (cards are `a.group`). */
function cardWith(page: Page, name: string) {
  return page.locator('a.group').filter({ hasText: name })
}

const DISPOSABLE_PREFIX = 'UAT PROJ disposable'
/** Renamed by PROJ-03; consumed by PROJ-04. */
let disposableName = DISPOSABLE_PREFIX
let disposableId = ''

// ---------------------------------------------------------------------------

/**
 * Requirement: an organisation owner can create a project through the
 * two-step dialog, which will not continue without a name and a pathogen;
 * the new card shows the pathogen, sharing policy and the creator's Admin
 * role, the creator becomes Project Admin, and the organisation activity
 * log records the creation.
 */
test('PROJ-01 create a project', { annotation: { type: 'uat-id', description: 'PROJ-01' } }, async ({ teOwner }) => {
  test.info().annotations.push({ type: 'priority', description: 'High' })
  const { base, headers } = await apiHeaders(teOwner.page)

  // Backstop: clear leftovers from an aborted previous run.
  const existing = asList(await (await fetch(`${base}/projects/`, { headers })).json(), 'results', 'projects')
  for (const p of existing.filter((p: any) => String(p.name).startsWith(DISPOSABLE_PREFIX))) {
    await fetch(`${base}/projects/${p.id}`, { method: 'DELETE', headers })
  }

  await step('Open the New Project dialog as the organisation owner')
  await showAllProjects(teOwner.page)
  await teOwner.page.getByRole('button', { name: 'New Project' }).click()
  const dialog = teOwner.page.getByRole('dialog')
  await expect(dialog.getByText('Create a New Project')).toBeVisible()

  await step('Next stays disabled until both a name and a pathogen are given')
  // Step 1 gate: the guide's "Continue with no name or pathogen" — the
  // button is labelled "Next" and needs BOTH name and pathogen.
  const next = dialog.getByRole('button', { name: 'Next' })
  await expect(next, 'Next must start disabled').toBeDisabled()
  await dialog.getByPlaceholder('e.g., West African Cholera Surveillance').fill(disposableName)
  await expect(next, 'name alone must not pass the pathogen gate').toBeDisabled()
  await dialog.getByRole('combobox').click()
  await teOwner.page.getByRole('option', { name: 'Cholera' }).click() // Radix options portal to body
  await expect(next, 'name + pathogen must enable Next').toBeEnabled()
  await dialog.getByPlaceholder('Provide a brief description of your project.').fill(
    'Disposable project for the automated PROJ-01…04 UAT lifecycle.'
  )
  await next.click()

  await step('Choose the Private sharing policy and create the project')
  // Step 2: sharing policy — pick Private (default is Semi-private).
  await expect(dialog.getByRole('heading', { name: 'Sharing Policy' })).toBeVisible()
  await dialog.getByRole('heading', { name: 'Private', exact: true }).click()
  await dialog.getByRole('button', { name: 'Create Project' }).click()
  await expect(dialog, 'create dialog must close on success').toBeHidden({ timeout: 20_000 })

  // Post-create the app navigates to the new project's Settings page —
  // return to the grid for the card assertions the guide asks for.
  await showAllProjects(teOwner.page)

  await step('The new card shows Cholera, Private and the Admin role')
  // The card shows the chosen pathogen + policy, and the creator's role.
  const card = cardWith(teOwner.page, disposableName)
  await expect(card, 'created project card renders').toBeVisible({ timeout: 15_000 })
  await expect(card.getByText('Cholera')).toBeVisible()
  await expect(card.getByText('Private', { exact: true })).toBeVisible()
  await expect(card.getByText('Admin', { exact: true })).toBeVisible()

  await step('The creator is Project Admin of the new project')
  // The creator becomes Project Admin (whoami attributes — fetched AFTER
  // the create so the attributes are current).
  const me: any = await whoami(teOwner.page)
  const orgId = Array.isArray(me?.organisation_id) ? me.organisation_id[0] : me?.organisation_id
  disposableId = await projectIdByName(teOwner.page, disposableName)
  const adminProjects: string[] = me?.attributes?.['project-admin'] ?? []
  expect(adminProjects, 'creator granted project-admin on the new project').toContain(disposableId)

  await step('The organisation activity log records the creation')
  // Guide: "Project Created appears in the organisation activity log".
  const logRes = await fetch(`${base}/activity-log/${orgId}?page=1&limit=100`, { headers })
  const logBody = await logRes.json().catch(() => null)
  const projectLogs = asList(logBody, 'logs').filter((l: any) => String(l.log_type ?? '').includes('project'))
  if (projectLogs.length === 0) {
    note(
      'finding',
      'F-03: no project-created entry in the organisation activity log after a successful create — apps/projects never calls log_event (guide PROJ-01 expects "Project Created")'
    )
  } else {
    expect(JSON.stringify(projectLogs), 'org log project entry must name the new project').toContain(disposableName)
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: users can find projects by title search, the pathogen filter
 * and the My Organisation tab; cards show the user's role and the policy;
 * a pinned project sorts first and stays pinned across a page refresh.
 */
test('PROJ-02 find and organise projects', { annotation: { type: 'uat-id', description: 'PROJ-02' } }, async ({ teOwner }) => {
  test.info().annotations.push({ type: 'priority', description: 'Medium' })
  expect(disposableId, 'PROJ-01 must have created the disposable project').toBeTruthy()

  await showAllProjects(teOwner.page)
  // The middle org tab only renders once the user-and-org query lands
  // (orgData) — and without it the All-tab filter drops every private
  // project, so condition the search on orgData being ready first.
  await expect(
    teOwner.page.getByRole('tab', { name: 'My Organisation', exact: true }),
    'org tab renders only after orgData loads (gates the All-tab filter)'
  ).toBeVisible({ timeout: 20_000 })
  // Placeholder varies by tab: "Search projects assigned to me…" /
  // "Search all projects…" / "Search my organisation's projects…" —
  // match the shared "Search" prefix only.
  const search = teOwner.page.getByPlaceholder(/Search/)

  await step('Search by title narrows the grid; an unknown title shows the empty state')
  // Search by title: match narrows, nonsense yields the empty state.
  await search.fill(disposableName)
  await expect(teOwner.page.getByRole('heading', { name: disposableName })).toBeVisible()
  await expect(teOwner.page.getByRole('heading', { name: 'Project A' })).toHaveCount(0)
  await search.fill('zzz-no-such-project-zzz')
  await expect(teOwner.page.getByText('No projects found')).toBeVisible()
  await search.fill('')

  await step('The pathogen filter keeps cholera projects and hides others')
  // Pathogen filter: Cholera keeps cholera projects, hides the mpox one.
  await teOwner.page.getByRole('button', { name: 'All Pathogens' }).click()
  await teOwner.page.getByRole('menuitem', { name: 'Cholera' }).click()
  await expect(teOwner.page.getByRole('heading', { name: disposableName })).toBeVisible()
  await expect(teOwner.page.getByRole('heading', { name: 'Project B' })).toHaveCount(0)
  // The trigger now reads "Cholera" (it mirrors the selection) — reopen it
  // and pick the first entry ("All Pathogens" reset).
  await teOwner.page.getByRole('button', { name: 'Cholera', exact: true }).click()
  await teOwner.page.getByRole('menuitem').first().click()

  await step('The My Organisation tab lists the organisation\'s projects')
  // Filter tabs: guide says "My Organisation".
  const orgTab = teOwner.page.getByRole('tab', { name: 'My Organisation', exact: true })
  await expect(orgTab, 'guide "My Organisation" tab').toBeVisible()
  await orgTab.click()
  await expect(teOwner.page.getByRole('heading', { name: disposableName })).toBeVisible()

  await step('Cards show the user\'s role and the sharing policy')
  // Cards show the user's role and policy (guide: "compare displayed role").
  await teOwner.page.getByRole('tab', { name: 'All Projects' }).click()
  const cardA = cardWith(teOwner.page, 'Project A')
  await expect(cardA.getByText('Admin', { exact: true })).toBeVisible()
  await expect(cardA.getByText('Private', { exact: true })).toBeVisible()

  await step('Pinning moves a project first; unpinning restores the order')
  // Pin → first → unpin → order restored (in-session mechanics work).
  const pubCard = cardWith(teOwner.page, 'Public Project')
  await pubCard.getByTitle('Pin project').click()
  await expect(pubCard.getByTitle('Unpin project')).toBeVisible()
  await expect(
    teOwner.page.locator('a.group h3').first(),
    'pinned project must sort first'
  ).toHaveText('Public Project')
  await pubCard.getByTitle('Unpin project').click()
  await expect(pubCard.getByTitle('Pin project')).toBeVisible()

  await step('A pin survives a page refresh')
  // Guide: "Pinned projects stay first across refresh" — pin, reload, check.
  await pubCard.getByTitle('Pin project').click()
  await expect(pubCard.getByTitle('Unpin project')).toBeVisible()
  await teOwner.page.reload()
  await teOwner.page.getByRole('tab', { name: 'All Projects' }).click()
  const afterReload = cardWith(teOwner.page, 'Public Project')
  await expect(afterReload, 'grid renders after reload').toBeVisible({ timeout: 15_000 })
  await expect(afterReload.getByTitle('Unpin project'), 'pin survives the refresh').toBeVisible()
  await expect(teOwner.page.locator('a.group h3').first(), 'pinned project still first').toHaveText('Public Project')
  // Leave no pin behind (pins persist per user in this browser).
  await afterReload.getByTitle('Unpin project').click()
  await expect(afterReload.getByTitle('Pin project')).toBeVisible()
})

// ---------------------------------------------------------------------------

/**
 * Requirement: only a Project Admin can edit a project; a new name and
 * description show on the settings page, the card, and for other users;
 * each sharing policy can be chosen in turn; a failed save says so and keeps
 * the entered values without saving them.
 */
test('PROJ-03 edit project details and sharing', { annotation: { type: 'uat-id', description: 'PROJ-03' } }, async ({ teOwner, teOrga, teC1 }) => {
  // 180s: four personas + a 3-iteration policy loop of full page loads; the
  // dev box also runs a game server + editor, so budgets need real headroom.
  test.setTimeout(180_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  expect(disposableId, 'PROJ-01 must have created the disposable project').toBeTruthy()

  await step('A contributor is not offered the Settings tab')
  // Non-admin roles cannot see Settings (guide) — contributor on Project A.
  const pidA = await projectIdByName(teC1.page, 'Project A')
  await teC1.page.goto(`/projects/${pidA}/isolates`)
  await expect(
    teC1.page.getByRole('link', { name: 'Settings' }),
    'contributor must not be offered a Settings entry'
  ).toHaveCount(0)

  await step('The Project Admin edits the name and description')
  // Edit name + description as the Project Admin (owner).
  await teOwner.page.goto(`/projects/${disposableId}/settings`)
  await teOwner.page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  const editedName = `${disposableName} edited`
  await teOwner.page.locator('#project-title').fill(editedName)
  await teOwner.page.locator('#project-description').fill('Updated by PROJ-03 [UAT-PROJ-03]')
  await teOwner.page.getByRole('dialog').getByRole('button', { name: 'Save Changes' }).click()
  // The marker renders in BOTH the page header and the #details card —
  // assert on the first occurrence (strict mode would trip on two).
  await expect(teOwner.page.getByText('[UAT-PROJ-03]').first(), 'settings reflects new description').toBeVisible()
  // The name renders in the breadcrumb, the page heading and the #details
  // card; the heading is the one that says the rename took.
  await expect(
    teOwner.page.getByRole('heading', { name: editedName, exact: true }),
    'settings reflects new name'
  ).toBeVisible()
  disposableName = editedName

  await step('The card shows the new name, for the admin and for an organisation admin')
  // The project card reflects the update…
  await showAllProjects(teOwner.page)
  await expect(teOwner.page.getByRole('heading', { name: editedName })).toBeVisible()

  // …and a second account (org admin) sees the updated card + policy.
  await showAllProjects(teOrga.page)
  const orgaCard = cardWith(teOrga.page, editedName)
  await expect(orgaCard, 'second account sees the edited project').toBeVisible({ timeout: 15_000 })
  await expect(orgaCard.getByText('Private', { exact: true })).toBeVisible()

  await step('Change the sharing policy to Semi-private, Public, then Private')
  // Each sharing policy in turn: change → card display follows.
  for (const policy of ['Semi-private', 'Public', 'Private'] as const) {
    await teOwner.page.goto(`/projects/${disposableId}/settings`)
    await teOwner.page.getByRole('button', { name: 'Change policy' }).click()
    const dlg = teOwner.page.getByRole('dialog')
    await dlg.getByRole('heading', { name: policy, exact: true }).click()
    await dlg.getByRole('button', { name: 'Save Changes' }).click()
    await expect(
      teOwner.page.getByRole('heading', { name: policy, exact: true }),
      `settings shows ${policy} after save`
    ).toBeVisible()
  }

  await step('A failed save shows an error and keeps the entered values unsaved')
  // Failed save: abort the PUT — guide expects the failure notification
  // AND the entered values preserved (F-06 records what actually happens).
  await teOwner.page.goto(`/projects/${disposableId}/settings`)
  await teOwner.page.route(`**/projects/${disposableId}`, async (route) => {
    if (route.request().method() === 'PUT') await route.abort()
    else await route.continue()
  })
  await teOwner.page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await teOwner.page.locator('#project-description').fill('MUST NOT SAVE [UAT-PROJ-03-FAIL]')
  await teOwner.page.getByRole('dialog').getByRole('button', { name: 'Save Changes' }).click()
  const toast = teOwner.page.locator('[data-sonner-toast]').first()
  await expect(toast, 'failed save must notify').toBeVisible({ timeout: 10_000 })
  const toastText = (await toast.innerText()).replace(/\s+/g, ' ')
  expect(toastText, `failure notification expected, got: ${toastText}`).toMatch(/fail|error/i)
  note('observed-failed-save-toast', toastText)
  // Guide: "Failed saves preserve the entered values" — the dialog stays
  // open with them.
  const editDialog = teOwner.page.getByRole('dialog')
  await expect(editDialog, 'edit dialog stays open after the failed save').toBeVisible()
  await expect(editDialog.locator('#project-description'), 'entered value preserved').toHaveValue('MUST NOT SAVE [UAT-PROJ-03-FAIL]')
  await teOwner.page.unroute(`**/projects/${disposableId}`)
  await editDialog.getByRole('button', { name: 'Cancel' }).click()
  // Nothing was saved: the page keeps the last-saved text.
  await expect(teOwner.page.getByText('[UAT-PROJ-03]').first()).toBeVisible()
  await expect(teOwner.page.getByText('[UAT-PROJ-03-FAIL]')).toHaveCount(0)
  await teOwner.page.keyboard.press('Escape')
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a Project Admin can delete a project only after confirming;
 * Cancel changes nothing; once deleted the project disappears for everyone,
 * the API no longer serves it, and the organisation activity log records the
 * deletion.
 */
test('PROJ-04 delete a project', { annotation: { type: 'uat-id', description: 'PROJ-04' } }, async ({ teOwner, teOrga }) => {
  test.setTimeout(90_000) // three persona boots + watcher + API checks
  test.info().annotations.push({ type: 'priority', description: 'High' })
  expect(disposableId, 'PROJ-01 must have created the disposable project').toBeTruthy()

  const { base, headers } = await apiHeaders(teOwner.page)
  const me: any = await whoami(teOwner.page)
  const orgId = Array.isArray(me?.organisation_id) ? me.organisation_id[0] : me?.organisation_id

  await step('A second account sees the project on its Projects page')
  // Second account watching the Projects page (guide step 1).
  await showAllProjects(teOrga.page)
  await expect(
    cardWith(teOrga.page, disposableName),
    'watcher sees the project before deletion'
  ).toBeVisible({ timeout: 15_000 })

  await step('The admin opens Delete Project and is asked to confirm')
  await teOwner.page.goto(`/projects/${disposableId}/settings`)
  // "Delete Project" lives in the Edit dialog's footer (gated by
  // canDeleteProject) — it is not on the card itself.
  await teOwner.page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await teOwner.page.getByRole('dialog').getByRole('button', { name: 'Delete Project' }).click()
  let dlg = teOwner.page.getByRole('dialog')
  await expect(dlg.getByText(`Delete "${disposableName}"?`)).toBeVisible()

  await step('Cancel leaves the project in place')
  // Cancel once: changes nothing (platform returns to the edit view with
  // the dialog still open — project untouched).
  await dlg.getByRole('button', { name: 'Cancel' }).click()
  await expect(dlg.getByRole('button', { name: 'Save Changes' }), 'cancel returns to the edit view').toBeVisible()
  const stillThere = await fetch(`${base}/projects/${disposableId}`, { headers })
  expect(stillThere.ok, `project must survive cancel (GET ${stillThere.status})`).toBe(true)

  await step('Confirm the deletion: the admin returns to Projects and the card is gone')
  // Confirm with the second account watching.
  await teOwner.page.getByRole('button', { name: 'Delete Project' }).click()
  dlg = teOwner.page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Confirm Delete' }).click()
  await expect(teOwner.page, 'delete returns to the Projects page').toHaveURL(/\/projects$/, { timeout: 20_000 })
  await expect(
    cardWith(teOwner.page, disposableName),
    'deleted project gone for the deleter'
  ).toHaveCount(0)

  await step('The second account no longer sees the project after a reload')
  // Watcher: reload → gone.
  await teOrga.page.reload()
  await teOrga.page.getByRole('tab', { name: 'All Projects' }).click()
  await expect(
    cardWith(teOrga.page, disposableName),
    'deleted project gone for the second account'
  ).toHaveCount(0)

  await step('The API no longer serves the project')
  // API: the project is really gone (submissions/member access ride along
  // — the disposable project has none of its own).
  const gone = await fetch(`${base}/projects/${disposableId}`, { headers })
  expect(gone.ok, `GET after delete must fail, got ${gone.status}`).toBe(false)

  await step('The organisation activity log records the deletion')
  // Guide: "The organisation activity log records Project Deleted".
  const logRes = await fetch(`${base}/activity-log/${orgId}?page=1&limit=100`, { headers })
  const logBody = await logRes.json().catch(() => null)
  const deleteLogs = asList(logBody, 'logs').filter(
    (l: any) => String(l.log_type ?? '').includes('project') && String(l.log_type ?? '').includes('delet')
  )
  if (deleteLogs.length === 0) {
    note(
      'finding',
      'F-04: no project-deleted entry in the organisation activity log after a confirmed delete — apps/projects never calls log_event (guide PROJ-04 expects "Project Deleted")'
    )
  } else {
    expect(JSON.stringify(deleteLogs)).toContain(disposableName)
  }
})
