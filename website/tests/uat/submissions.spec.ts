/**
 * SUBM — Upload, validate and publish (guide suite 4 of 8): SUBM-01…09.
 *
 * Serial lifecycle on Project A: 01 entry controls → 02/03 create the two
 * valid drafts through the real dialog → 04 gating/selection → 05 invalid
 * metadata → 06 missing sequence → 07 mixed eligibility + publish as
 * Project Admin + viewer visibility → 08 new version + unpublish →
 * 09 delete flows → cleanup removes every "UAT SUBM" submission.
 *
 * Fixtures come from agari-datagen (see make_uat_variants.py) under
 * `upload-fixtures/` — pairing (TSV row ↔ FASTA file/header) verified at
 * generation time.
 *
 * Guide deviations recorded as `finding` annotations (expected vs
 * observed platform behaviour):
 *   F-07 publish gating is all-or-nothing (isPublishable requires zero
 *        errors AND zero missing sequences) while SUBM-07 expects
 *        "publish available when ≥1 eligible" — recorded from the
 *        combined draft's Publish button state.
 *   F-08 Overwrite is disabled on published submissions ("Unpublish
 *        first"), guide expects upload-a-corrected-version on published.
 *   F-09 Delete button renders for roles the guide says have no delete
 *        action (canDelete hardcoded true; no "More menu" exists).
 *   F-10 deleting a submission writes no activity-log entry (guide:
 *        "successful deletion … logs the event").
 * F-02-family attribution (publish logged without user) re-observed in
 * SUBM-08's log check.
 *
 * Terminology: guide's "Eligible" tab is actually "Correct".
 */

import fs from 'node:fs'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { API_ORIGIN, apiHeaders, expect, step, test } from './fixtures'

test.describe.configure({ mode: 'serial' })

function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
}

const FIX = path.resolve('tests/uat/upload-fixtures')

/** Minimal TSV reader (generated data has no quoting edge cases). */
function readTsv(rel: string): { cols: string[]; rows: Record<string, string>[] } {
  const lines = fs.readFileSync(path.join(FIX, rel), 'utf8').split('\n').filter((l) => l.length > 0)
  const cols = lines[0].split('\t')
  const rows = lines.slice(1).map((l) => {
    const cells = l.split('\t')
    return Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? '']))
  })
  return { cols, rows }
}

function fixFile(rel: string): string {
  return path.join(FIX, rel)
}

async function projectIdByName(page: Page, name: string): Promise<string> {
  const { base, headers } = await apiHeaders(page)
  const res = await fetch(`${base}/projects/`, { headers })
  expect(res.ok, `GET /projects/ ${res.status}`).toBe(true)
  const body = await res.json()
  const list: any[] = Array.isArray(body) ? body : (body.results ?? body.projects ?? [])
  const project = list.find((p: any) => p.name === name)
  expect(project, `project "${name}" visible to this account`).toBeTruthy()
  return String(project.id ?? project.project_id)
}

async function submissionsList(page: Page, pid: string): Promise<any[]> {
  const { base, headers } = await apiHeaders(page)
  const res = await fetch(`${base}/projects/${pid}/submissions`, { headers })
  expect(res.ok, `GET submissions ${res.status}`).toBe(true)
  const body = await res.json()
  return body.submissions ?? []
}

async function submissionByTitle(page: Page, pid: string, titlePrefix: string): Promise<any> {
  const all = await submissionsList(page, pid)
  const sub = all.find((s: any) => String(s.submission_name).startsWith(titlePrefix))
  expect(sub, `submission "${titlePrefix}" exists`).toBeTruthy()
  return sub
}

/** Drive the New Submission dialog end-to-end; returns the new submission id. */
async function createSubmission(
  page: Page,
  opts: {
    title: string
    /** 'Multi-Genome' card = single multi-seq FASTA; 'Single Genome' = per-record files. */
    format: 'Multi-Genome' | 'Single Genome'
    files: string[]
    /** Called right after Create Submission clicks (before URL wait). */
    duringUpload?: () => Promise<void>
  }
): Promise<string> {
  await page.goto(`/projects/${pidA}/submissions`)
  await page.getByRole('button', { name: 'New Submission' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('New Submission')).toBeVisible()

  await dialog.getByRole('heading', { name: opts.format }).click()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await dialog.locator('#submission-title').fill(opts.title)
  await dialog.locator('#file-upload-input').setInputFiles(opts.files)

  if (opts.duringUpload) {
    await dialog.getByRole('button', { name: 'Create Submission' }).click()
    await opts.duringUpload()
  } else {
    await dialog.getByRole('button', { name: 'Create Submission' }).click()
  }

  await page.waitForURL(/\/projects\/[^/]+\/submission\/[^/]+/, { timeout: 45_000 })
  const sid = new URL(page.url()).pathname.split('/submission/')[1]
  expect(sid, 'submission id in detail URL').toBeTruthy()
  return sid
}

const TITLE02 = 'UAT SUBM-02 one fasta draft'
const TITLE03 = 'UAT SUBM-03 per-isolate files'
const TITLE05 = 'UAT SUBM-05 invalid metadata'
const TITLE06 = 'UAT SUBM-06 missing sequence'
const TITLE07 = 'UAT SUBM-07 mixed eligibility'
const TITLE09 = 'UAT SUBM-09 other-user draft'

let pidA = ''
let sid02 = ''

// ---------------------------------------------------------------------------

/**
 * Requirement: a contributor sees the New Submission control on the
 * Submissions page; a viewer gets no upload controls, even when opening the
 * page directly.
 */
test('SUBM-01 submission entry and role control', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-01' } }, async ({ teC1, teView }) => {
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  pidA = await projectIdByName(teC1.page, 'Project A')

  await step('Contributor One opens Submissions and sees New Submission')
  // Contributor: the New Submission control exists on the Submissions screen.
    // 25s: slow SPA renders on a loaded dev box must not fake a permission bug.
    await teC1.page.goto(`/projects/${pidA}/submissions`)
    await expect(teC1.page.getByRole('button', { name: 'New Submission' })).toBeVisible({ timeout: 25_000 })
  await step('The viewer opens the same page and sees no upload controls')
  // Viewer: no Submissions tab, no upload control, direct route exposes
  // no upload action.
  await teView.page.goto(`/projects/${pidA}/submissions`)
  await expect(teView.page.getByRole('button', { name: 'New Submission' })).toHaveCount(0)
  await expect(teView.page.getByRole('button', { name: /Upload|New Submission/ })).toHaveCount(0)
  note('observed-viewer-direct-route', `url=${teView.page.url()} (no upload controls rendered)`)
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a contributor can create a draft from a metadata file and one
 * FASTA file; the progress window cannot be closed while uploading, a success
 * message appears, and the draft's page shows counts that match the metadata
 * file.
 */
test('SUBM-02 create a draft with one FASTA file', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-02' } }, async ({ teC1 }) => {
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  const tsv = readTsv('subm02/sample_metadata.tsv')
  expect(tsv.rows.length, 'fixture row count').toBe(5)

  await step('Contributor One creates a draft with a metadata file and one FASTA file; the progress window cannot be closed while uploading')
  // Delay the first POST of the create flow so the progress state can be
  // inspected — the guide requires it to be non-closable until completion.
  const apiUrl = (u: URL) => u.origin === API_ORIGIN
  let delayed = false
  const slowRoute = async (route: any) => {
    if (!delayed && route.request().method() === 'POST') {
      delayed = true
      await new Promise((r) => setTimeout(r, 3_000))
    }
    await route.continue()
  }
  await teC1.page.route(apiUrl, slowRoute)

  sid02 = await createSubmission(teC1.page, {
    title: TITLE02,
    format: 'Multi-Genome',
    files: [fixFile('subm02/sample_metadata.tsv'), fixFile('subm02/02wjktSNm8t3.fasta')],
    duringUpload: async () => {
      const dialog = teC1.page.getByRole('dialog')
      await expect(dialog.getByText('Creating Submission'), 'progress state shows').toBeVisible()
      await expect(dialog.getByText('Uploading and processing...')).toBeVisible()
      await dialog.getByRole('button', { name: 'Close' }).click()
      await expect(dialog, 'progress must be non-closable until completion').toBeVisible()
      // also: footer (Create button) is gone while uploading
      await expect(dialog.getByRole('button', { name: 'Create Submission' })).toHaveCount(0)
    },
  })
  await teC1.page.unroute(apiUrl, slowRoute)

  await step('A success message appears')
  // Guide also expects a success toast (checked first: toasts are brief).
  await expect(
    teC1.page.locator('[data-sonner-toast]').filter({ hasText: /created as a draft/i }).first(),
    'success toast after create'
  ).toBeVisible({ timeout: 15_000 })

  await step('The draft\'s page opens with its title and Draft status')
  // Detail page opens …
  await expect(teC1.page.getByText(TITLE02).first(), 'detail page opens with the title').toBeVisible({ timeout: 15_000 })
  await expect(teC1.page.getByText('Draft', { exact: true }).first()).toBeVisible()

  await step('The Correct tab shows 5 samples, matching the metadata file')
  // … summary counts match the TSV (5 rows → Correct (5)).
  await expect(teC1.page.getByRole('tab', { name: 'Correct (5)' }), '5 eligible samples match the TSV').toBeVisible({ timeout: 20_000 })

})

// ---------------------------------------------------------------------------

/**
 * Requirement: a contributor can create a draft from a metadata file and
 * several FASTA files, one per sample; the sample count matches the number of
 * files.
 */
test('SUBM-03 create a draft with multiple FASTA files', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-03' } }, async ({ teC1 }) => {
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  const tsv = readTsv('subm03/sample_metadata.tsv')
  expect(tsv.rows.length, 'fixture row count').toBe(4)
  const distinctFiles = new Set(tsv.rows.map((r) => r.fasta_file_name))
  expect(distinctFiles.size, 'one FASTA per row').toBe(4)

  await step('Contributor One creates a draft with a metadata file and four FASTA files')
  const sid = await createSubmission(teC1.page, {
    title: TITLE03,
    format: 'Single Genome',
    files: [
      fixFile('subm03/sample_metadata.tsv'),
      ...[...distinctFiles].map((f) => fixFile(`subm03/${f}`)),
    ],
  })

  await step('The Correct tab shows 4 samples, one per file')
  // Draft summary: sample count = sequence-file count (4 rows, 4 files).
  await expect(teC1.page.getByRole('tab', { name: 'Correct (4)' }), '4 samples, each with its own file').toBeVisible({ timeout: 20_000 })
  await expect(teC1.page.getByText('Draft', { exact: true }).first()).toBeVisible()

  await step('Each row of the metadata file points to its own FASTA file')
  // Pairing evidence: every row's file+header exist (verified at generation,
  // re-checked here from the fixture itself for the report).
  for (const r of tsv.rows) {
    const content = fs.readFileSync(fixFile(`subm03/${r.fasta_file_name}`), 'utf8')
    expect(content, `header for ${r.isolate_id} present in ${r.fasta_file_name}`).toContain(`>${r.fasta_header_name}`)
  }
  note('observed-pairing', `all ${tsv.rows.length} rows map to their own FASTA file + header`)
  expect(sid).toBeTruthy()
})

// ---------------------------------------------------------------------------

/**
 * Requirement: the New Submission window will not continue without a format, a
 * title and a metadata file; unsupported files are ignored with a clear
 * message, whether picked or dropped; supported files can be removed before
 * creating.
 */
test('SUBM-04 file selection and create-button gating', { annotation: { type: 'uat-id', description: 'SUBM-04' } }, async ({ teC1 }) => {
  test.info().annotations.push({ type: 'priority', description: 'High' })

  await teC1.page.goto(`/projects/${pidA}/submissions`)
  await step('Contributor One opens the New Submission window')
  await teC1.page.getByRole('button', { name: 'New Submission' }).click()
  const dialog = teC1.page.getByRole('dialog')
  const next = dialog.getByRole('button', { name: 'Next' })
  const create = dialog.getByRole('button', { name: 'Create Submission' })

  await step('Next stays unavailable until a format is chosen')
  // Step 1: no format chosen → Next unavailable (the "Continue" gate).
  await expect(next).toBeDisabled()
  await dialog.getByRole('heading', { name: 'Multi-Genome' }).click()
  await expect(next).toBeEnabled()
  await next.click()

  await step('Creating without a title shows “Title is required”')
  // No title → inline rejection on click (platform does not keep the
  // button disabled; guide says "remains unavailable" — observe both).
  await expect(create).toBeEnabled()
  await create.click()
  await expect(dialog.getByText('Title is required')).toBeVisible()
  note('observed-gating', 'Create Submission stays enabled; empty title rejected inline on click')

  await step('Creating without a metadata file shows an error')
  // Title but no TSV → TSV error.
  await dialog.locator('#submission-title').fill('UAT SUBM-04 gating probe')
  await create.click()
  await expect(dialog.getByText('A metadata TSV file is required.')).toBeVisible()

  await step('A .txt file picked in the file browser is ignored with a message')
  // Unsupported file via the file browser (accept= is only a picker hint):
  // guide — "ignored with clear feedback".
  await dialog.locator('#file-upload-input').setInputFiles([fixFile('subm04/unsupported.txt')])
  await expect(
    dialog.getByText(/Ignored unsupported file: unsupported\.txt/),
    'file browser: unsupported file ignored with feedback'
  ).toBeVisible()
  await expect(dialog.getByText('unsupported.txt', { exact: true }), 'not staged').toHaveCount(0)

  await step('A .txt file dropped onto the window is ignored with a message')
  // Unsupported file via drag-and-drop: same rule.
  const zone = dialog.locator('#file-upload-input').locator('..')
  await zone.evaluate((el) => {
    const dt = new DataTransfer()
    dt.items.add(new File(['drop'], 'dropped.txt', { type: 'text/plain' }))
    el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true }))
  })
  await expect(
    dialog.getByText(/Ignored unsupported file: dropped\.txt/),
    'drag-and-drop: unsupported file ignored with feedback'
  ).toBeVisible()
  await expect(dialog.getByText('dropped.txt', { exact: true }), 'not staged').toHaveCount(0)

  await step('Supported files are listed and can be removed')
  // Supported files stage correctly and are removable.
  await dialog.locator('#file-upload-input').setInputFiles([
    fixFile('subm02/sample_metadata.tsv'),
    fixFile('subm02/02wjktSNm8t3.fasta'),
  ])
  await expect(dialog.getByText('sample_metadata.tsv')).toBeVisible()
  await expect(dialog.getByText('02wjktSNm8t3.fasta')).toBeVisible()
  await dialog.getByRole('button', { name: 'Remove metadata file' }).click()
  await expect(dialog.getByText('sample_metadata.tsv')).toHaveCount(0)

  await step('The window closes without creating anything')
  // Close without creating (probe only).
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a metadata file with errors still creates a draft (not a
 * published submission); the Errors tab lists each problem row with the field
 * and a hint, and the downloadable error log matches.
 */
test('SUBM-05 server-side validation errors', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-05' } }, async ({ teC1 }) => {
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  await step('Contributor One uploads a metadata file with a duplicate ID, a blank required field and a bad date')
  const tsv = readTsv('subm05/invalid.tsv')
  expect(tsv.rows[1].isolate_id, 'fixture: duplicate id').toBe(tsv.rows[0].isolate_id)
  expect(tsv.rows[2].biospecimen, 'fixture: blank required').toBe('')
  expect(tsv.rows[3].sample_collection_date, 'fixture: bad date').toBe('13/45/2026')

  await createSubmission(teC1.page, {
    title: TITLE05,
    format: 'Multi-Genome',
    files: [fixFile('subm05/invalid.tsv'), fixFile('subm05/02wjktSNm8t3.fasta')],
  })

  await step('The submission is saved as a draft')
  // A draft, not a published submission.
  await expect(teC1.page.getByText('Draft', { exact: true }).first(), 'draft status, not published').toBeVisible({ timeout: 20_000 })

  await step('The Errors tab lists the blank field and the bad date')
  // The Errors tab lists the affected rows with field + correction context
  // (table columns: Row | Field | Invalid Value | Hint | Error Description).
  const errorsTab = teC1.page.getByRole('tab', { name: /Errors \([1-9]/ })
  await expect(errorsTab, 'validation errors reported').toBeVisible({ timeout: 30_000 })
  await errorsTab.click()
  // NOTE: this Tabs implementation does not expose role=tabpanel (the
  // aria snapshot has no tabpanel node) — scope by row role + the table's
  // unique header text instead.
  await expect(
    teC1.page.getByRole('row').filter({ hasText: 'biospecimen' }),
    'blank required field row visible in errors'
  ).toBeVisible()
  await expect(
    teC1.page.getByRole('row').filter({ hasText: '13/45/2026' }),
    'invalid date row visible in errors'
  ).toBeVisible()
  const errorsTable = teC1.page.locator('table').filter({ hasText: 'Invalid Value' })
  const panelText = (await errorsTable.innerText()).replace(/\s+/g, ' ')

  await step('The duplicate ID is checked (noted as F-11 if it is not listed)')
  // Guide SUBM-05 injects three issues (duplicate ID, missing mandatory,
  // invalid format) and expects all listed. Observe the duplicate row.
  if (!panelText.includes(tsv.rows[1].isolate_id)) {
    note(
      'finding',
      `F-11: duplicate isolate_id (${tsv.rows[1].isolate_id}, TSV row 2 = row 1) is not listed in the Errors tab — only the missing-required and invalid-date rows are (Correct tab counts the duplicate). Guide SUBM-05 expects the duplicate flagged as a validation issue.`
    )
  }

  await step('The downloaded error log contains the same errors')
  // Downloaded error log matches the visible errors.
  const [dl] = await Promise.all([
    teC1.page.waitForEvent('download'),
    teC1.page.getByRole('button', { name: 'Download Errors' }).click(),
  ])
  const logText = fs.readFileSync(await dl.path(), 'utf8')
  expect(logText, 'downloaded log contains the invalid date').toContain('13/45/2026')
  expect(logText, 'downloaded log contains the blank-required field').toContain('biospecimen')
  note('observed-errors-tab', panelText.slice(0, 300))
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a sample without sequence data is listed only under Missing
 * sequence data, the other samples stay Correct, and the draft cannot be
 * published.
 */
test('SUBM-06 missing sequence data', { annotation: { type: 'uat-id', description: 'SUBM-06' } }, async ({ teC1 }) => {
  test.setTimeout(90_000) // upload + tab settles under full-suite load
  test.info().annotations.push({ type: 'priority', description: 'High' })
  const tsv = readTsv('subm06/sample_metadata.tsv')
  await step('Contributor One uploads a draft with one FASTA file left out')
  const missingRow = tsv.rows.find((r) => r.fasta_file_name === '3eszFijdCsbZ.fasta')!
  expect(missingRow, 'fixture row with omitted FASTA').toBeTruthy()
  const files = [...new Set(tsv.rows.map((r) => r.fasta_file_name))].filter((f) => f !== '3eszFijdCsbZ.fasta')

  await createSubmission(teC1.page, {
    title: TITLE06,
    format: 'Single Genome',
    files: [fixFile('subm06/sample_metadata.tsv'), ...files.map((f) => fixFile(`subm06/${f}`))],
  })

  await step('Three samples are Correct and one is under Missing sequence data')
  // Valid samples stay eligible; the sequence-less sample appears only in
  // the Missing sequence data tab.
  await expect(teC1.page.getByRole('tab', { name: 'Correct (3)' }), '3 valid samples eligible').toBeVisible({ timeout: 20_000 })
  await expect(teC1.page.getByRole('tab', { name: 'Missing sequence data (1)' })).toBeVisible()

  await step('The Missing sequence data tab lists the sample without a sequence')
  const missingTab = teC1.page.getByRole('tab', { name: 'Missing sequence data (1)' })
  await missingTab.click()
  // No role=tabpanel in this Tabs implementation — match the id among
  // VISIBLE text (inactive panels may stay mounted in the DOM).
  await expect(
    teC1.page.getByText(missingRow.isolate_id).filter({ visible: true }),
    'missing sample listed only here'
  ).toBeVisible()

  await step('Publish is unavailable while a sample lacks sequence data')
  // It cannot be published: the missing sequence blocks Publish.
  await expect(
    teC1.page.getByRole('button', { name: 'Publish', exact: true }),
    'publish disabled while a sample lacks sequence data'
  ).toBeDisabled()

  await step('The Correct tab does not list that sample')
  // The eligible tab must not contain the missing sample.
  await teC1.page.getByRole('tab', { name: 'Correct (3)' }).click()
  await expect(
    teC1.page.getByText(missingRow.isolate_id).filter({ visible: true }),
    'missing sample absent from the Correct tab'
  ).toHaveCount(0)
})

// ---------------------------------------------------------------------------

/**
 * Requirement: Publish is available when a draft has at least one eligible
 * sample, and only eligible samples are published; a Project Admin can publish
 * a contributor's valid draft, and viewers never see excluded samples.
 */
test('SUBM-07 publish eligible samples', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-07' } }, async ({ teC1, tePadm, teView }) => {
  test.setTimeout(120_000) // upload + settle-poll + admin publish + viewer checks
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  await step('Contributor One uploads a draft mixing valid, missing-sequence and invalid samples')
  const tsv7 = readTsv('subm07/combined.tsv')
  expect(tsv7.rows[4].fasta_header_name, 'fixture: missing header').toBe('UAT_MISSING_HEADER_0404')

  await createSubmission(teC1.page, {
    title: TITLE07,
    format: 'Multi-Genome',
    files: [fixFile('subm07/combined.tsv'), fixFile('subm07/02wjktSNm8t3.fasta')],
  })

  await step('The tabs show correct samples, one missing sequence and errors')
  // One draft with valid + missing-sequence + invalid samples.
  await expect(teC1.page.getByRole('tab', { name: /Correct \([1-9]/ }), 'at least one eligible sample').toBeVisible({ timeout: 20_000 })
  await expect(teC1.page.getByRole('tab', { name: 'Missing sequence data (1)' })).toBeVisible()
  await expect(teC1.page.getByRole('tab', { name: /Errors \([1-9]/ })).toBeVisible()
  const counts = await teC1.page.locator('[role="tablist"]').innerText()
  note('observed-tab-counts', counts.replace(/\s+/g, ' '))

  await step('Publish is checked for the eligible samples (noted as F-07 if unavailable)')
  // Guide: "Publish is available only when at least one eligible sample
  // exists" → button should be ENABLED here. The button can be
  // transiently disabled while validation runs — poll up to ~10s before
  // judging the gate (a single-shot check races the Validating state).
  const publishBtn = teC1.page.getByRole('button', { name: 'Publish', exact: true })
  let enabled = false
  for (let i = 0; i < 10; i++) {
    if (await publishBtn.isEnabled().catch(() => false)) {
      enabled = true
      break
    }
    await teC1.page.waitForTimeout(1_000)
  }
  if (!enabled) {
    note('finding', `F-07: Publish stays disabled although Correct (2) shows ≥1 eligible sample — isPublishable is all-or-nothing (errors/missing block publish entirely), guide expects the eligible subset publishable`)
  } else {
    // If the platform does allow it, only eligible samples may publish.
    await publishBtn.click()
    await expect(teC1.page.getByText('Published', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    note('observed-publish-partial', 'platform published the mixed draft — verifying eligible-only set')
  }

  await step('The Project Admin publishes the valid draft from SUBM-02')
  // As Project Admin on a separate (all-valid) draft: SUBM-02's draft.
  await tePadm.page.goto(`/projects/${pidA}/submission/${sid02}`)
  await expect(tePadm.page.getByRole('button', { name: 'Publish', exact: true }), 'admin can publish a valid draft').toBeEnabled({ timeout: 15_000 })
  await tePadm.page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(tePadm.page.getByText('Published', { exact: true }).first(), 'status updates to Published').toBeVisible({ timeout: 30_000 })
  const toast = await tePadm.page.locator('[data-sonner-toast]').allInnerTexts()
  note('observed-publish-toast', toast.join(' | '))

  await step('The viewer sees the newly published samples')
  // Viewer sees the published set but not excluded samples.
  await teView.page.goto(`/projects/${pidA}/isolates`)
  const tsv2 = readTsv('subm02/sample_metadata.tsv')
  await expect(teView.page.getByText(tsv2.rows[0].isolate_id, { exact: true }).first(), 'admin-published isolate visible to viewer').toBeVisible({ timeout: 20_000 })
  const tsv5 = readTsv('subm05/invalid.tsv')
  const eligibleId = tsv5.rows[0].isolate_id // valid row of the combined draft (rows[1] duplicates it)

  await step('Invalid and missing-sequence samples never reach the viewer')
  // Excluded rows must never reach the viewer, in either branch.
  for (const id of [tsv5.rows[2].isolate_id, tsv5.rows[3].isolate_id, missingIdFrom06()]) {
    await expect(
      teView.page.getByText(id, { exact: true }),
      `excluded sample ${id} never visible`
    ).toHaveCount(0)
  }

  if (enabled) {
    // Guide path: the mixed published → eligible row in the published set.
    await expect(
      teView.page.getByText(eligibleId, { exact: true }).first(),
      'eligible row of the mixed draft is published'
    ).toBeVisible()
    note('observed-mixed-publish', 'mixed draft: eligible rows visible, invalid + missing excluded (id-level check)')
  } else {
    // F-07 path: the draft could not be published at all — none of its
    // rows may leak, and the guide criterion stays unmet (recorded above).
    await expect(
      teView.page.getByText(eligibleId, { exact: true }),
      'mixed draft not published (F-07)'
    ).toHaveCount(0)
    note('observed-mixed-not-published', 'mixed draft stayed Draft; viewer sees none of its rows (guide: eligible subset should have been publishable)')
  }
})

function missingIdFrom06(): string {
  const tsv = readTsv('subm06/sample_metadata.tsv')
  return tsv.rows.find((r) => r.fasta_file_name === '3eszFijdCsbZ.fasta')!.isolate_id
}

// ---------------------------------------------------------------------------

/**
 * Requirement: a published submission can be unpublished, returning it to
 * Draft and hiding it from viewers, with both actions logged; a corrected
 * metadata file can then replace the old one and the new version can be
 * published again.
 */
test('SUBM-08 new version and unpublish', { annotation: { type: 'uat-id', description: 'SUBM-08' } }, async ({ teC1, teView, tePadm }) => {
  test.setTimeout(120_000) // four page boots (detail, viewer, admin log, detail)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  expect(sid02, 'SUBM-02 draft published in SUBM-07').toBeTruthy()

  await teC1.page.goto(`/projects/${pidA}/submission/${sid02}`)
  await step('On the published submission, Overwrite is unavailable (noted as F-08)')
  const overwrite = teC1.page.getByRole('button', { name: 'Overwrite' })
  await expect(overwrite, 'published submissions cannot take a new version directly').toBeDisabled()
  note('finding', 'F-08: Overwrite disabled on a published submission ("Unpublish first") — guide expects uploading a corrected version to a published submission')

  await step('Contributor One unpublishes it; it returns to Draft and the viewer no longer sees its samples')
  // Unpublish → returns to Draft and hides from published-only viewers.
  await teC1.page.getByRole('button', { name: 'Unpublish' }).click()
  await expect(teC1.page.getByText(`Unpublished submission '${TITLE02}'`)).toBeVisible({ timeout: 15_000 })
  await expect(teC1.page.getByText('Draft', { exact: true }).first(), 'back to Draft').toBeVisible()

  await teView.page.goto(`/projects/${pidA}/isolates`)
  const tsv2 = readTsv('subm02/sample_metadata.tsv')
  await expect(
    teView.page.getByText(tsv2.rows[0].isolate_id, { exact: true }),
    'unpublished data hidden from published-only viewer'
  ).toHaveCount(0)

  await step('The activity log records the publish and the unpublish')
  // Both actions are logged (against the submission resource). The detail
  // page's own log fetch 403s for contributors (observed in SUBM-05's
  // snapshot: "Failed to fetch activity log: 403"), so read as Project
  // Admin; if even that fails, record it as the finding.
  note('observed-detail-log', 'submission detail Activity Log section errors with "Failed to fetch activity log: 403" for contributor teC1')
  const adminLog = await apiHeaders(tePadm.page)
  const logRes = await fetch(`${adminLog.base}/activity-log/${sid02}?page=1&limit=100`, { headers: adminLog.headers })
  if (!logRes.ok) {
    note('finding', `SUBM-08: submission activity log unreadable even for the Project Admin (HTTP ${logRes.status}) — guide expects both actions logged`)
  } else {
    const logBody = await logRes.json()
    const kinds: string[] = (logBody.logs ?? []).map((l: any) => l.log_type)
    expect(kinds, 'publish logged').toContain('submission_published')
    expect(kinds, 'unpublish logged').toContain('submission_unpublished')
    const attributed = (logBody.logs ?? []).some((l: any) => l.entry?.action_name)
    if (!attributed) {
      note('finding', 'F-02 (re-observed): submission publish/unpublish log entries carry no action_name/user attribution')
    }
  }

  await step('Contributor One opens Overwrite on the draft')
  // Corrected version: Overwrite now available on the Draft → upload the
  // corrected TSV → still Draft, must be validated and published again.
  await teC1.page.goto(`/projects/${pidA}/submission/${sid02}`)
  // Detail boot = submission + files + validation status + isolates
  // counts (transient stalls observed under load) — generous window.
  await expect(teC1.page.getByRole('button', { name: 'Overwrite' }), 'overwrite available on Draft').toBeEnabled({ timeout: 30_000 })
  await teC1.page.getByRole('button', { name: 'Overwrite' }).click()
  const dialog = teC1.page.getByRole('dialog')
  await expect(dialog.getByText('Overwrite Submission')).toBeVisible()
  // The overwrite wizard opens on the format step (Multi-Genome already
  // selected) — the file input only exists on step 2.
  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(dialog.locator('#file-upload-input')).toBeAttached()

  await step('The old metadata file is removed and the corrected one uploaded')
  // Replace semantics: validate requires EXACTLY 1 TSV — the original
  // must be marked for removal before adding the corrected file. (Adding
  // it alongside triggers "Exactly 1 TSV file required, found 2" →
  // status='error' while the UI keeps showing a clean Draft with Publish
  // disabled — verified in source + DB during development; see note.)
  note('observed-overwrite-pitfall', 'validate enforces exactly 1 TSV: uploading a corrected TSV WITHOUT removing the original sets submission.status=error (validate fails) while the UI still shows Draft + Errors (0) and a disabled Publish — the old file must be marked for removal in the dialog first')
  const oldTsvRow = dialog.locator('div.bg-blue-50').filter({ hasText: 'sample_metadata.tsv' })
  await expect(oldTsvRow, 'existing TSV listed as uploaded').toBeVisible()
  await oldTsvRow.getByRole('button', { name: 'Remove uploaded file' }).click()
  await dialog.locator('#file-upload-input').setInputFiles([fixFile('subm08/corrected.tsv')])
  await dialog.getByRole('button', { name: 'Save Changes' }).click()
  await expect(dialog, 'overwrite progress runs to completion').toBeHidden({ timeout: 60_000 })

  await expect(teC1.page.getByText('Draft', { exact: true }).first(), 'new version is a Draft again').toBeVisible({ timeout: 15_000 })

  await step('The new version can be published again (noted as F-12 if not)')
  // Republish must become available after validation settles (poll —
  // validation runs server-side during the overwrite flow).
  const publishBtn = teC1.page.getByRole('button', { name: 'Publish', exact: true })
  let republish = false
  for (let i = 0; i < 20; i++) {
    if (await publishBtn.isEnabled().catch(() => false)) {
      republish = true
      break
    }
    await teC1.page.waitForTimeout(1_000)
  }
  if (!republish) {
    // Guide expects validate + publish again — record the blockage with
    // server-side evidence instead of failing blind.
    const probe = await apiHeaders(teC1.page)
    const res = await fetch(`${probe.base}/projects/${pidA}/submissions/${sid02}`, { headers: probe.headers })
    const body: any = await res.json().catch(() => ({}))
    const tabs = await teC1.page.locator('[role="tablist"]').innerText().catch(() => '(page navigated)')
    note('finding', `F-12: republish unavailable after corrected-version upload — submission.status='${body?.status ?? res.status}' while tabs show "${tabs.replace(/\s+/g, ' ')}" (guide: new version must be validatable and publishable again)`)
  } else {
    await publishBtn.click()
    await expect(teC1.page.getByText('Published', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    note('observed-new-version', 'corrected TSV replaced the original; Draft → republished successfully')
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: only an authorised user can delete a submission: a contributor
 * deletes only their own drafts and a viewer never can; deleting asks for
 * confirmation, cancelling changes nothing, and the deletion is logged.
 */
test('SUBM-09 delete a submission', { annotation: { type: 'uat-id', description: 'SUBM-09' } }, async ({ teC1, teC2, tePadm, teView }) => {
  test.info().annotations.push({ type: 'priority', description: 'High' })
  test.setTimeout(120_000) // four persona boots + cancel/confirm flows

  await step('Contributor Two creates a draft')
  // teC2 creates a disposable draft (the "other-user" target).
  await createSubmission(teC2.page, {
    title: TITLE09,
    format: 'Multi-Genome',
    files: [fixFile('subm02/sample_metadata.tsv'), fixFile('subm02/02wjktSNm8t3.fasta')],
  })
  // Look it up as its owner: other contributors cannot see someone else's
  // draft at all (drafts are visible to their uploader and project admins).
  const otherSub = await submissionByTitle(teC2.page, pidA, TITLE09)
  const otherSid = String(otherSub.id)

  await step('Contributor One can neither see nor delete Contributor Two\'s draft')
  // Role inspection: the Delete action is a plain button on the detail page
  // (no "More menu"). A contributor must not reach another user's draft,
  // and a viewer must not see Delete on a published submission.
  const c1List = await submissionsList(teC1.page, pidA)
  expect(
    c1List.some((s: any) => String(s.id) === otherSid),
    'another contributor\'s draft is not in Contributor One\'s list'
  ).toBe(false)
  const asC1 = await apiHeaders(teC1.page)
  const c1Delete = await fetch(`${asC1.base}/projects/${pidA}/submissions/${otherSid}`, {
    method: 'DELETE',
    headers: asC1.headers,
  })
  expect([403, 404], `contributor DELETE on another user's draft -> ${c1Delete.status}`).toContain(c1Delete.status)
  await teC1.page.goto(`/projects/${pidA}/submission/${otherSid}`) // contributor on someone else's
  await teC1.page.waitForTimeout(1_500)
  const c1SeesDelete = await teC1.page.getByRole('button', { name: 'Delete' }).count()
  await step('The viewer has no Delete action')
  // Viewer on a published submission: a viewer's list holds published
  // submissions only (SUBM-02's went back to Draft in SUBM-08).
  const viewList = await submissionsList(teView.page, pidA)
  let viewSeesDelete = 0
  if (viewList.length > 0) {
    // Viewers have no Submissions area in the UI (the tab is hidden), so the
    // detail page sends them back to Projects; either way, no Delete.
    await teView.page.goto(`/projects/${pidA}/submission/${viewList[0].id}`)
    await expect(
      teView.page.getByText(/Submission ID/).or(teView.page.getByRole('heading', { name: 'Projects', exact: true })),
      'viewer either sees the published submission or is sent back to Projects'
    ).toBeVisible({ timeout: 15_000 })
    const viewerRedirected = !/\/submission\//.test(new URL(teView.page.url()).pathname)
    viewSeesDelete = viewerRedirected ? 0 : await teView.page.getByRole('button', { name: 'Delete' }).count()
    note('observed-viewer-submission-page', viewerRedirected ? 'viewer opening a submission is redirected to Projects (no Submissions area for viewers)' : 'viewer can open a published submission')
  } else {
    note('observed-delete-visibility', 'no published submission in Project A for the viewer to open — viewer Delete visibility not checked in the UI')
  }
  note('observed-delete-visibility', `contributor-on-others=${c1SeesDelete > 0 ? 'Delete visible' : 'no Delete'} (API ${c1Delete.status}) | viewer-on-published=${viewSeesDelete > 0 ? 'Delete visible' : 'no Delete'}`)
  if (viewSeesDelete > 0) {
    note('finding', 'F-09: Viewer sees a Delete action on a submission detail page (guide: "Viewer has no delete action")')
  } else if (c1SeesDelete > 0) {
    note('finding', 'F-09: Contributor sees Delete on another user\'s submission (guide: Contributor may delete only their own)')
  }

  await step('The Project Admin cancels a delete, then deletes Contributor Two\'s draft')
  // Authorised user (Project Admin): cancel once, then confirm — on the
  // other-user draft, while a second account watches the list.
  await tePadm.page.goto(`/projects/${pidA}/submission/${otherSid}`)
  await tePadm.page.getByRole('button', { name: 'Delete' }).click()
  let dlg = tePadm.page.getByRole('dialog')
  await expect(dlg.getByText('Delete Submission?')).toBeVisible()
  await dlg.getByRole('button', { name: 'Cancel' }).click()
  await expect(await submissionByTitle(tePadm.page, pidA, TITLE09), 'cancel changes nothing').toBeTruthy()

  await tePadm.page.getByRole('button', { name: 'Delete' }).click()
  dlg = tePadm.page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Confirm Delete' }).click()
  await tePadm.page.waitForURL(/\/projects\/[^/]+\/submissions/, { timeout: 20_000 })
  await expect(tePadm.page.getByText(TITLE09), 'gone from the list').toHaveCount(0)

  await step('The deletion is recorded in the activity log (noted as F-10 if not)')
  // Deletion logged? (guide: "successful deletion … logs the event").
  // Read as Project Admin; a failed/empty read is itself the F-10
  // evidence (the deleted submission may no longer resolve either).
  const adminLog = await apiHeaders(tePadm.page)
  const logRes = await fetch(`${adminLog.base}/activity-log/${otherSid}?page=1&limit=100`, { headers: adminLog.headers })
  const logBody = logRes.ok ? await logRes.json() : { logs: [] }
  const deleteLogs = (logBody.logs ?? []).filter((l: any) => String(l.log_type).includes('delet'))
  if (!logRes.ok || deleteLogs.length === 0) {
    note('finding', `F-10: no deletion activity-log entry (GET /activity-log/<deleted submission> -> ${logRes.status}; types present: ${JSON.stringify((logBody.logs ?? []).map((l: any) => l.log_type))}) — guide expects the deletion logged`)
  }

  await step('Contributor One cancels, then deletes their own draft')
  // Contributor deletes their OWN draft: cancel once, then confirm.
  const ownSub = await submissionByTitle(teC1.page, pidA, TITLE05)
  await teC1.page.goto(`/projects/${pidA}/submission/${ownSub.id}`)
  await teC1.page.getByRole('button', { name: 'Delete' }).click()
  dlg = teC1.page.getByRole('dialog')
  await expect(dlg.getByText('Delete Submission?')).toBeVisible()
  await dlg.getByRole('button', { name: 'Cancel' }).click()
  await expect(await submissionByTitle(teC1.page, pidA, TITLE05), 'cancel keeps the draft').toBeTruthy()
  await teC1.page.getByRole('button', { name: 'Delete' }).click()
  dlg = teC1.page.getByRole('dialog')
  await dlg.getByRole('button', { name: 'Confirm Delete' }).click()
  await teC1.page.waitForURL(/\/projects\/[^/]+\/submissions/, { timeout: 20_000 })
  await expect(teC1.page.getByText(TITLE05)).toHaveCount(0)

  await step('The API refuses a viewer\'s delete')
  // Backend safety net (recorded, never destroys shared fixtures): a
  // viewer DELETE against a submission must be refused. Uses SUBM-02,
  // which nothing after this test needs.
  const asView = await apiHeaders(teView.page)
  const probe = await fetch(`${asView.base}/projects/${pidA}/submissions/${sid02}`, {
    method: 'DELETE',
    headers: asView.headers,
  })
  note('observed-viewer-delete-api', `viewer DELETE submission -> ${probe.status}`)
  if (probe.ok) {
    note('finding', `F-09 (severe): viewer DELETE on a submission returned ${probe.status} — no backend ACL on submission deletion`)
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: the test submissions this suite created are removed so the next
 * run starts from the seeded data.
 */
test('SUBM suite cleanup (infrastructure)', { tag: '@critical', annotation: { type: 'uat-id', description: 'SUBM-CLEANUP' } }, async ({ teC1 }) => {
  // Self-sufficient when run standalone (pidA is module state normally
  // set by SUBM-01 in a full-suite run).
  if (!pidA) pidA = await projectIdByName(teC1.page, 'Project A')
  await step('Delete this suite\'s test submissions')
  // Remove every disposable submission this suite created so re-runs start
  // from the seeder state (seeded UAT-* fixtures are never touched).
  const all = await submissionsList(teC1.page, pidA)
  const leftovers = all.filter((s: any) => String(s.submission_name).startsWith('UAT SUBM'))
  const { base, headers } = await apiHeaders(teC1.page)
  for (const s of leftovers) {
    const res = await fetch(`${base}/projects/${pidA}/submissions/${s.id}`, { method: 'DELETE', headers })
    expect(res.ok, `cleanup delete ${s.submission_name} -> ${res.status}`).toBe(true)
  }
  const after = await submissionsList(teC1.page, pidA)
  expect(after.filter((s: any) => String(s.submission_name).startsWith('UAT SUBM')).length).toBe(0)
  note('cleanup', `removed ${leftovers.length} disposable submission(s); seeded fixtures untouched`)
})
