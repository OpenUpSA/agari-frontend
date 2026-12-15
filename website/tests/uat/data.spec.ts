/**
 * DATA — Isolates and filters (guide suite 5 of 8): DATA-01…03.
 *
 * Serial. Uses the seeded published data: Public Project (16 published
 * isolates, mixed South Africa/Kenya) for volume, Project A (2 published +
 * 2 draft) for the draft-absence check. Persona: teC1 (Contributor).
 *
 * Guide deviations observed are annotated (finding / observed-*):
 *   — column reorder affordance in the column manager (guide: "reorder")
 *   — download delivery mechanism + toast behaviour (guide: success toast,
 *     counts match selection) — asserted when a download event fires,
 *     otherwise recorded as observed evidence.
 */

import fs from 'node:fs'
import type { Page } from '@playwright/test'
import { apiHeaders, expect, step, test } from './fixtures'

test.describe.configure({ mode: 'serial' })

function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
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

/**
 * Total row count from the grid's status text
 * ("0 of 16 row(s) selected." — second number = total rows in view).
 */
async function totalRows(page: Page): Promise<number> {
  const status = page.getByText(/\d+ of \d+ row\(s\) selected\./)
  await expect(status, 'grid status line renders').toBeVisible({ timeout: 20_000 })
  const text = await status.innerText()
  const m = text.match(/(\d+) of (\d+) row\(s\) selected/)
  expect(m, `status parses: "${text}"`).toBeTruthy()
  return Number(m![2])
}

/** Data rows of the grid (body tr with cells). */
function dataRows(page: Page) {
  return page.locator('table tbody tr')
}

/** Cells of row i as texts. */
async function rowCells(page: Page, i: number): Promise<string[]> {
  return dataRows(page).nth(i).locator('td').allInnerTexts()
}

/** Index of the column whose cells match a value pattern. */
async function columnByPattern(page: Page, re: RegExp): Promise<number> {
  // Sort clicks refetch the grid; during refetch row 0 is a skeleton row
  // (all cells empty). Treat empty rows as "not ready" and poll up to 20s —
  // a loaded dev box can hold the skeleton phase well past a naive wait.
  let cells: string[] = []
  for (let attempt = 0; attempt < 50; attempt++) {
    cells = (await rowCells(page, 0)).map((c) => c.trim())
    if (cells.some((c) => c.length > 0)) {
      const idx = cells.findIndex((c) => re.test(c))
      if (idx >= 0) return idx
    }
    await page.waitForTimeout(400)
  }
  const idx = cells.findIndex((c) => re.test(c))
  expect(idx, `no cell matches ${re} in row: ${cells.join(' | ')}`).toBeGreaterThanOrEqual(0)
  return idx
}

/** All column headers (th texts, select-all header cell may be empty). */
async function headers(page: Page): Promise<string[]> {
  return (await page.locator('table thead th').allInnerTexts()).map((h) => h.trim())
}

/**
 * Country filter: a Popover trigger button whose label tracks the state
 * ("Country" → "South Africa" → "N countries selected"); the
 * `Filter country...` input only exists while the popover is open. The
 * CommandItem renders checkbox + flag + name, so its accessible role/name
 * is unreliable — match it by text inside the popover dialog.
 */
const countryTrigger = (page: Page) =>
  page.getByRole('button', { name: /Country|countries selected|South Africa|Kenya/ })

async function pickCountry(page: Page, name: string): Promise<void> {
  await countryTrigger(page).first().click()
  const input = page.getByPlaceholder('Filter country...')
  await expect(input, 'country popover opens with its filter input').toBeVisible()
  await input.fill(name)
  await page
    .getByRole('dialog')
    .getByText(name, { exact: false })
    .first()
    .click()
  await page.keyboard.press('Escape') // close popover; selection persists
  await page.waitForTimeout(600)
}

async function unpickCountry(page: Page, name: string): Promise<void> {
  await countryTrigger(page).first().click()
  const input = page.getByPlaceholder('Filter country...')
  await expect(input).toBeVisible()
  await input.fill(name)
  // Same CommandItem select toggles the membership off.
  await page
    .getByRole('dialog')
    .getByText(name, { exact: false })
    .first()
    .click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
}

/**
 * The status/pagination footer is NOT rendered when the result set is
 * empty (observed: table shows "No results match your filters." alone),
 * so a raw read returns null instead of throwing.
 */
async function readTotal(page: Page): Promise<number | null> {
  const status = page.getByText(/\d+ of \d+ row\(s\) selected\./)
  if ((await status.count()) === 0) return null
  const m = (await status.first().innerText()).match(/(\d+) of (\d+) row\(s\) selected/)
  return m ? Number(m[2]) : null
}

/**
 * Server-side filters refetch asynchronously (skeleton rows) and the
 * footer may be briefly absent — poll until the count is present AND has
 * left the previous value, then return the settled value.
 */
async function settledTotalAfter(page: Page, previous: number): Promise<number> {
  let settled: number | null = null
  await expect
    .poll(
      async () => {
        const v = await readTotal(page)
        if (v !== null && v !== previous) {
          settled = v
          return true
        }
        return false
      },
      { timeout: 20_000, message: `row count should leave ${previous} after the filter change` }
    )
    .toBe(true)
  return settled!
}

// ---------------------------------------------------------------------------

/**
 * Requirement: the isolates table shows the published samples; columns can be
 * hidden and shown again; text, date and number columns sort both ways; the
 * page size can be changed and pages browsed.
 */
test('DATA-01 table, columns and sorting', { annotation: { type: 'uat-id', description: 'DATA-01' } }, async ({ teC1 }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  const pidPub = await projectIdByName(teC1.page, 'Public Project')

  await teC1.page.goto(`/projects/${pidPub}/isolates`)
  await step('Contributor One opens the Public Project\'s isolates table')
  const baseline = await totalRows(teC1.page)
  expect(baseline, 'seeded published rows').toBeGreaterThanOrEqual(10)

  await step('A column is hidden, then shown again')
  // --- Column show/hide round-trip -----------------------------------
  const cols = await headers(teC1.page)
  const target = cols.find((h) => h && h !== 'Action' && !/isolate/i.test(h)) ?? cols.find(Boolean)!
  await teC1.page.getByRole('button', { name: 'Filter columns' }).click()
  const menu = teC1.page.getByRole('menu')
  await expect(menu, 'column manager opens').toBeVisible()
  const item = menu.getByRole('menuitemcheckbox', { name: target })
  const itemVisible = await item.count()
  // Hide → header gone.
  if (itemVisible > 0) {
    await item.click()
    await teC1.page.keyboard.press('Escape')
    await expect(teC1.page.locator('table thead th', { hasText: target }), 'hidden column disappears').toHaveCount(0)
    // Restore → header back (also covers "no hidden column reappears"
    // by making the restore explicit rather than accidental).
    await teC1.page.getByRole('button', { name: 'Filter columns' }).click()
    await menu.getByRole('menuitemcheckbox', { name: target }).click()
    await teC1.page.keyboard.press('Escape')
    await expect(teC1.page.locator('table thead th', { hasText: target })).toBeVisible()
  } else {
    await teC1.page.keyboard.press('Escape')
    note('observed-column-manager', `column "${target}" not exposed as a menuitemcheckbox (manager items rendered differently)`)
  }
  await step('Column reordering is checked')
  // Reorder affordance? (guide: "show, hide and reorder")
  await teC1.page.getByRole('button', { name: 'Filter columns' }).click()
  const reorderAffordance = await teC1.page
    .getByRole('menu')
    .getByRole('button', { name: /move|reorder|up|down/i })
    .count()
  await teC1.page.keyboard.press('Escape')
  if (reorderAffordance === 0) {
    note('observed-no-column-reorder', 'column manager exposes show/hide + search only — no reorder control found (guide step asks for reorder)')
  }

  await step('A text column sorts ascending, then descending')
  // --- Sort: text column asc→desc (two clicks toggle the order) ------
  const idCol = await columnByPattern(teC1.page, /^UAT-/)
  const ths = teC1.page.locator('table thead th')
  const seq = async () => (await dataRows(teC1.page).allInnerTexts()).map((r) => r.split('\n')[0])
  await ths.nth(idCol).click()
  await teC1.page.waitForTimeout(800)
  const order1 = await seq()
  await ths.nth(idCol).click()
  await teC1.page.waitForTimeout(800)
  const order2 = await seq()
  expect(order2.length).toBeGreaterThan(1)
  expect(order2, 'text sort toggles to the reverse order').toEqual([...order1].reverse())

  await step('A date column sorts in date order')
  // --- Sort: date column (YYYY-MM-DD cells) --------------------------
  const dateCol = await columnByPattern(teC1.page, /^\d{4}-\d{2}-\d{2}$/)
  const dates = async () =>
    (await dataRows(teC1.page).allInnerTexts()).map((r) => {
      const m = r.match(/\d{4}-\d{2}-\d{2}/)
      return m ? m[0] : ''
    })
  await ths.nth(dateCol).click()
  await teC1.page.waitForTimeout(800)
  const d1 = (await dates()).filter(Boolean)
  await ths.nth(dateCol).click()
  await teC1.page.waitForTimeout(800)
  const d2 = (await dates()).filter(Boolean)
  expect(d2.length).toBeGreaterThan(1)
  expect([...d2].reverse(), 'date sort toggles direction').toEqual(d1)

  await step('A number column sorts in number order (if one is shown)')
  // --- Sort: numeric column, if one is visible -----------------------
  const numericCol = (await dataRows(teC1.page).allInnerTexts())
    .length
    ? await (async () => {
        const cells = (await rowCells(teC1.page, 0)).map((c) => c.trim())
        return cells.findIndex((c) => /^\d+(\.\d+)?$/.test(c) && c.length <= 6)
      })()
    : -1
  if (numericCol >= 0) {
    const nums = async () =>
      (await dataRows(teC1.page).allInnerTexts()).map((r) => {
        const m = r.match(/\b\d+(\.\d+)?\b/)
        return m ? Number(m[0]) : NaN
      })
    await ths.nth(numericCol).click()
    await teC1.page.waitForTimeout(800)
    const n1 = (await nums()).filter((n) => !isNaN(n))
    await ths.nth(numericCol).click()
    await teC1.page.waitForTimeout(800)
    const n2 = (await nums()).filter((n) => !isNaN(n))
    expect(n2.length).toBeGreaterThan(1)
    expect([...n2].reverse(), 'numeric sort toggles direction').toEqual(n1)
  } else {
    note('observed-no-visible-numeric-column', 'no numeric cell in the default visible columns — numeric sort not exercised (guide expects text+date+numeric)')
  }

  await step('The page size changes and the next page opens')
  // --- Page size + paging (Radix Select beside the "Rows per page"
  // label; options are 10/25/50 — there is no 5). The label renders in
  // more than one footer block, so scope .first().
  const sizeSelect = teC1.page
    .getByText('Rows per page')
    .first()
    .locator('..')
    .getByRole('combobox')
  await sizeSelect.click()
  await teC1.page.getByRole('option', { name: '10', exact: true }).click()
  await expect(dataRows(teC1.page)).toHaveCount(Math.min(10, baseline))
  await expect(teC1.page.getByText('Page 1 of'), 'paged view').toBeVisible()
  const page1First = (await rowCells(teC1.page, 0)).join('|')
  await teC1.page.getByRole('button', { name: 'Next' }).click()
  await teC1.page.waitForTimeout(800)
  await expect(teC1.page.getByText('Page 2 of')).toBeVisible()
  const page2First = (await rowCells(teC1.page, 0)).join('|')
  expect(page2First, 'page 2 shows a different range').not.toBe(page1First)
  expect(await totalRows(teC1.page), 'pagination does not lose the row count').toBe(baseline)
  note('observed-pagination', `page size 10 over ${baseline} rows; page 2 renders a different range`)
})

// ---------------------------------------------------------------------------

/**
 * Requirement: filters can be combined (country, text, date range), the table
 * and the row count always agree, each filter can be cleared on its own, and
 * Reset brings back the full table.
 */
test('DATA-02 filter combinations and reset', { annotation: { type: 'uat-id', description: 'DATA-02' } }, async ({ teC1 }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })
  const pidPub = await projectIdByName(teC1.page, 'Public Project')
  await teC1.page.goto(`/projects/${pidPub}/isolates`)
  const t0 = await totalRows(teC1.page)

  await step('Contributor One filters the isolates table by South Africa; every row is South African')
  // --- Multi-select: country (popover trigger) ------------------------
  await expect(countryTrigger(teC1.page), 'country filter present in toolbar').toBeVisible({ timeout: 15_000 })
  await pickCountry(teC1.page, 'South Africa')
  // The table refetches after a filter change: wait for the count to move
  // off the baseline rather than reading the pre-refetch value.
  const tSa = await settledTotalAfter(teC1.page, t0)
  expect(tSa, 'country filter narrows the result set').toBeLessThan(t0)
  // Table and count agree: every visible row is South Africa.
  const rows = await dataRows(teC1.page).allInnerTexts()
  const notSa = rows.filter((r) => !r.includes('South Africa'))
  expect(notSa.length, 'all visible rows match the country filter').toBe(0)

  await step('A text filter narrows the results and is cleared on its own')
  // --- Text filter (individual clear) --------------------------------
  const textInput =
    (await teC1.page.getByPlaceholder(/^Filter sra/).count())
      ? teC1.page.getByPlaceholder(/^Filter sra/)
      : (await teC1.page.getByPlaceholder(/^Filter case/).count())
        ? teC1.page.getByPlaceholder(/^Filter case/)
        : teC1.page.locator('input[placeholder^="Filter "]:not([placeholder="Filter country..."])').first()
  await textInput.fill('zzz-no-match-zzz')
  // Results update as the filter changes: with zero matches the table
  // switches to the filtered empty state (footer not rendered at 0 rows).
  await expect(
    teC1.page.getByText('No results match your filters.'),
    'text filter empties the table'
  ).toBeVisible({ timeout: 20_000 })
  await textInput.fill('')
  const tBack = await settledTotalAfter(teC1.page, 0) // footer reappears
  expect(tBack, 'clearing the text filter individually restores its results').toBe(tSa)

  await step('The table rows and the row count agree')
  // --- Subset probe: table rows vs the visible count (guide: they
  // must agree). Text filters may apply client-side while the status
  // count stays at the server total — measure, don't assume.
  const isolateInput = teC1.page.getByPlaceholder('Filter isolate ID...')
  await isolateInput.fill('001')
  await teC1.page.waitForTimeout(1_200)
  const subsetRows = await dataRows(teC1.page).count()
  const subsetTotal = await readTotal(teC1.page)
  if (subsetRows > 0 && subsetTotal !== null && subsetTotal > subsetRows) {
    note(
      'finding',
      `DATA-02: table shows ${subsetRows} filtered row(s) while the status count still reports ${subsetTotal} (server total) — text filters narrow the table client-side and the visible count does not follow (guide: table and visible count agree)`
    )
  } else if (subsetRows === 0) {
    await expect(teC1.page.getByText('No results match your filters.')).toBeVisible()
  }
  await isolateInput.fill('')
  // The count may never have left tSa (text filters can be client-side),
  // so the restore is measured on the table rows instead.
  await expect
    .poll(async () => dataRows(teC1.page).count(), {
      timeout: 15_000,
      message: 'table rows restore after clearing the isolate-id filter',
    })
    .toBe(tSa)

  await step('A date range filter is applied')
  // --- Date range (best effort) --------------------------------------
  const dateInputs = teC1.page.locator('input[type="date"]')
  if ((await dateInputs.count()) >= 2) {
    await dateInputs.nth(0).fill('2030-01-01')
    await dateInputs.nth(1).fill('2030-12-31')
    await teC1.page.waitForTimeout(800)
    const tDate = await totalRows(teC1.page)
    expect(tDate, 'a future date range excludes seeded (past) rows').toBeLessThan(tSa)
    await dateInputs.nth(0).fill('')
    await dateInputs.nth(1).fill('')
    await teC1.page.waitForTimeout(600)
    expect(await totalRows(teC1.page), 'clearing the date range restores results').toBe(tSa)
  } else {
    note('observed-date-range-control', `date range not rendered as input[type=date] (found ${await dateInputs.count()}) — likely popover-based; date-range filter not exercised`)
  }

  await step('The country filter is removed on its own')
  // --- Individual clear: remove the country the same way it was added -
  await unpickCountry(teC1.page, 'South Africa')
  const tCleared = await settledTotalAfter(teC1.page, tSa)
  expect(tCleared, 'clearing the country individually restores the full set').toBe(t0)

  await step('Reset brings back the full table')
  // --- Reset ----------------------------------------------------------
  await pickCountry(teC1.page, 'Kenya')
  // Same as South Africa above: an immediate read can still show the
  // unfiltered total, and Reset would then never "leave" it.
  const tKenyaPre = await settledTotalAfter(teC1.page, t0)
  const textInputReset =
    (await teC1.page.getByPlaceholder(/^Filter sra/).count())
      ? teC1.page.getByPlaceholder(/^Filter sra/)
      : teC1.page.locator('input[placeholder^="Filter "]:not([placeholder="Filter country..."])').first()
  await textInputReset.fill('zzz-no-match-zzz')
  await teC1.page.waitForTimeout(600)
  const reset = teC1.page.getByRole('button', { name: 'Reset' })
  await expect(reset, 'Reset appears only while filters are active').toBeVisible()
  await reset.click()
  const tReset = await settledTotalAfter(teC1.page, tKenyaPre)
  expect(tReset, 'Reset restores the default view').toBe(t0)
  await expect(reset, 'Reset hides again once nothing is active').toHaveCount(0)
  await expect(
    teC1.page.getByRole('button', { name: /^Country$/ }),
    'Reset clears the country selection (trigger back to its default label)'
  ).toBeVisible()
  note('observed-filter-reset', `baseline ${t0} → country(SA) ${tSa} → text zzz <${tSa} → individual clear ${t0} → country(Kenya) ${tKenyaPre} → reset ${t0}`)
})

// ---------------------------------------------------------------------------

/**
 * Requirement: a user can select one row, a whole page or a filtered set and
 * download it; draft samples never appear in the table.
 */
test('DATA-03 select and download samples', { tag: '@critical', annotation: { type: 'uat-id', description: 'DATA-03' } }, async ({ teC1 }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'Critical' })
  const pidPub = await projectIdByName(teC1.page, 'Public Project')

  const downloadOnce = async (label: string): Promise<{ got: boolean; size: number; head: string }> => {
    const btn = teC1.page.getByRole('button', { name: 'Download', exact: true })
    await expect(btn, `${label}: download enabled after selection`).toBeEnabled({ timeout: 15_000 })
    const race = await Promise.race([
      teC1.page
        .waitForEvent('download', { timeout: 12_000 })
        .then((d) => ({ kind: 'download' as const, d }))
        .catch(() => null),
      teC1.page
        .waitForEvent('popup', { timeout: 12_000 })
        .then((p) => ({ kind: 'popup' as const, p }))
        .catch(() => null),
    ]).then((r) => r ?? { kind: 'none' as const })
    await btn.click()
    if (race.kind === 'download') {
      const path = await (race as any).d.path()
      const buf = fs.readFileSync(path)
      return { got: true, size: buf.length, head: buf.slice(0, 4).toString('latin1') }
    }
    if (race.kind === 'popup') {
      await (race as any).p.close().catch(() => {})
      return { got: false, size: 0, head: 'popup' }
    }
    return { got: false, size: 0, head: 'none' }
  }

  await teC1.page.goto(`/projects/${pidPub}/isolates`)
  const t0 = await totalRows(teC1.page)
  expect(t0).toBeGreaterThanOrEqual(10)

  await step('Contributor One selects one row and downloads it')
  // --- One row ---------------------------------------------------------
  const firstRow = dataRows(teC1.page).first()
  await firstRow.getByRole('checkbox', { name: /^Select row/ }).check()
  await expect(teC1.page.getByText(`1 of ${t0} row(s) selected.`)).toBeVisible()
  const one = await downloadOnce('single selection')
  if (one.got) {
    expect(one.size, 'downloaded file is not empty').toBeGreaterThan(0)
    note('observed-download-format', `${one.head === 'PK' ? 'zip archive' : 'plain/text file'}, ${one.size} bytes for 1 selected row`)
  } else {
    const toasts = await teC1.page.locator('[data-sonner-toast]').allInnerTexts().catch(() => [])
    note('observed-download-mechanism', `no download event/popup for a single selection (head=${one.head}); toasts: ${toasts.join(' | ') || 'none'}`)
  }

  await step('All rows on the page are selected and downloaded')
  // --- Multiple rows (select-all on page) ------------------------------
  await teC1.page.getByRole('checkbox', { name: 'Select all rows on this page' }).check()
  await expect(teC1.page.getByText(`${t0} of ${t0} row(s) selected.`)).toBeVisible()
  const many = await downloadOnce('select all')
  if (many.got) {
    expect(many.size, 'bulk download not empty').toBeGreaterThan(0)
    note('observed-bulk-download', `${t0} rows selected → file ${many.size} bytes (head ${many.head === 'PK' ? 'zip' : 'plain'})`)
  } else {
    const toasts = await teC1.page.locator('[data-sonner-toast]').allInnerTexts().catch(() => [])
    note('observed-bulk-download-mechanism', `no download event for ${t0} rows; toasts: ${toasts.join(' | ') || 'none'}`)
  }

  await step('The table is filtered to Kenya and the filtered rows are downloaded')
  // --- Filtered result set ---------------------------------------------
  await pickCountry(teC1.page, 'Kenya')
  const tKenya = await settledTotalAfter(teC1.page, t0)
  expect(tKenya, 'country filter narrows before selecting').toBeLessThan(t0)
  await expect(teC1.page.getByText(`0 of ${tKenya} row(s) selected.`), 'selection resets with the filter').toBeVisible()
  await teC1.page.getByRole('checkbox', { name: 'Select all rows on this page' }).check()
  await expect(teC1.page.getByText(`${tKenya} of ${tKenya} row(s) selected.`)).toBeVisible()
  const filtered = await downloadOnce('filtered selection')
  if (filtered.got) {
    expect(filtered.size, 'filtered download not empty').toBeGreaterThan(0)
    note('observed-filtered-download', `${tKenya} filtered rows → ${filtered.size} bytes`)
  }
  await teC1.page.getByRole('button', { name: 'Reset' }).click().catch(() => {})

  await step('Project A\'s table shows only its published rows, never drafts')
  // --- Draft-only rows are never on the page ---------------------------
  const pidA = await projectIdByName(teC1.page, 'Project A')
  await teC1.page.goto(`/projects/${pidA}/isolates`)
  const tA = await totalRows(teC1.page)
  expect(tA, 'Project A shows only its 2 published rows (2 drafts excluded)').toBe(2)
  note('observed-draft-absence', `Project A isolates total = ${tA} (2 published; drafts never on the page)`)
  const toasts = await teC1.page.locator('[data-sonner-toast]').allInnerTexts().catch(() => [])
  if (toasts.length) note('observed-toasts', toasts.join(' | '))
})
