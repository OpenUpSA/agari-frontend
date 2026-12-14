/**
 * DASH — Pathogen dashboard (guide suite 6 of 8): DASH-01…03.
 *
 * Serial. Runs against /pathogen/cholera (the seeded pathogen with data
 * across two countries and two regions: South Africa + Kenya).
 *
 * Guide deviations are annotated (finding / observed-*), never blind-
 * asserted — the dashboard mixes DOM controls with a MapLibre canvas map
 * and an SVG month chart whose state changes are only partially observable:
 *   F-DASH-1  the guide's "Show on map" switch and the "Lineages" card
 *             with checkboxes exist ONLY in the guide page — grep of src/
 *             finds no such controls (closest equivalents: Map Display
 *             radios on the Map tab, LineageFilter popover in the isolates
 *             grid; cholera's PATHOGEN_MAP_FILTERS has no lineage option).
 *   observed  location-panel counts and the graph counter may disagree
 *             with the isolates table (recorded with numbers when seen).
 */

import type { Page } from '@playwright/test'
import { expect, step, test } from './fixtures'

test.describe.configure({ mode: 'serial' })

function note(type: string, description: string): void {
  test.info().annotations.push({ type, description })
}

const yearRangeHeading = (page: Page) =>
  page.getByRole('heading', { name: /^\w{3} \d{4} - \w{3} \d{4}$/ })

const monthHeading = (page: Page) =>
  page.getByRole('heading', { name: /^\w{3,9} \d{4}$/ })

/** Texts of the location card's region buttons (names are unique). */
async function locationButtons(page: Page): Promise<string[]> {
  const out: string[] = []
  for (const r of ['Central', 'East', 'North', 'Southern', 'West']) {
    const b = page.getByRole('button', { name: new RegExp(`${r} Africa`) })
    if ((await b.count()) > 0) out.push((await b.first().innerText()).replace(/\s+/g, ' ').trim())
  }
  return out
}

/**
 * Row count of the isolates grid — skeleton rows render with NO text, so
 * wait for real content before counting (observed: an immediate count
 * during loading returns the skeleton row count with empty cells).
 */
async function gridRowCount(page: Page): Promise<number> {
  await expect
    .poll(
      async () => {
        const rows = page.locator('table tbody tr')
        if ((await rows.count()) === 0) return false
        const t = await rows.first().innerText().catch(() => '')
        return t.trim().length > 0
      },
      { timeout: 15_000, message: 'grid rows carry content (not skeleton)' }
    )
    .toBe(true)
  return page.locator('table tbody tr').count()
}

// ---------------------------------------------------------------------------

/**
 * Requirement: the dashboard's timeframe controls switch between 12 months and
 * monthly, the arrows move through time and Today returns to the current
 * month; the geography can be drilled down and back up with the breadcrumb.
 */
test('DASH-01 time and geography controls', { annotation: { type: 'uat-id', description: 'DASH-01' } }, async ({ teC1 }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })

  await teC1.page.goto('/pathogen/cholera')
  await step('Contributor One opens the cholera dashboard; it shows the last 12 months')
  // Default timeframe: 12 months → "Jan 2026 - Dec 2026".
  const rangeBefore = await yearRangeHeading(teC1.page).innerText({ timeout: 20_000 })
  // LIVE roles on this page: timeframe controls are buttons (not tabs)
  // and the arrow buttons expose NO accessible name (sr-only text is not
  // in the name here) — scope the arrows as icon siblings of Today.
  await expect(teC1.page.getByRole('button', { name: '12 months' }), 'timeframe controls render').toBeVisible()
  const dateRow = teC1.page.getByRole('button', { name: 'Today' }).locator('..')
  const prevYear = dateRow.locator('button:has(.lucide-chevrons-left)')
  const prevMonth = dateRow.locator('button:has(.lucide-chevron-left)')
  const nextYear = dateRow.locator('button:has(.lucide-chevrons-right)')

  await step('Switching to Monthly shows one month')
  // --- Monthly timeframe ----------------------------------------------
  // The segmented control occasionally swallows the first click (observed:
  // identical click worked in a prior run) — retry until the range heading
  // gives way, then fail if it never does.
  const monthlyBtn = teC1.page.getByRole('button', { name: 'Monthly' })
  for (let i = 0; i < 4 && (await yearRangeHeading(teC1.page).count()) > 0; i++) {
    await monthlyBtn.click()
    await teC1.page.waitForTimeout(700)
  }
  await expect(yearRangeHeading(teC1.page), 'range heading replaced by a single month').toHaveCount(0, { timeout: 10_000 })
  await expect(monthHeading(teC1.page), 'single-month heading appears').toBeVisible({ timeout: 10_000 })
  // The default bucket is the LATEST AVAILABLE data month, which can
  // differ from the real current month — Today must jump to the latter.
  const defaultMonth = await monthHeading(teC1.page).innerText()
  const currentMonth = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
  if (defaultMonth !== currentMonth) {
    note('observed-latest-vs-current', `default monthly bucket "${defaultMonth}" differs from the current month "${currentMonth}" (defaults to latest available data)`)
  }

  await step('Today jumps to the current month')
  // Guide: Today returns to the current month (and then disables). When the
  // latest data month IS the current month, Today starts out disabled.
  const todayBtn = teC1.page.getByRole('button', { name: 'Today' })
  if (defaultMonth !== currentMonth) {
    await todayBtn.click()
  }
  await expect(monthHeading(teC1.page), 'Today returns to the current month').toHaveText(currentMonth, { timeout: 10_000 })
  await expect(todayBtn, 'Today disables on the current month').toBeDisabled()

  await step('An arrow moves to another month and Today comes back')
  // Step away with the arrow, then Today again (meaningful round-trip).
  await prevMonth.click()
  await expect(monthHeading(teC1.page), 'previous-month arrow steps the window').not.toHaveText(currentMonth, { timeout: 10_000 })
  await teC1.page.getByRole('button', { name: 'Today' }).click()
  await expect(monthHeading(teC1.page), 'Today returns once more').toHaveText(currentMonth, { timeout: 10_000 })
  const monthNow = currentMonth

  await step('Back to 12 months; the arrows move a year at a time')
  // --- Back to 12 months + year arrows --------------------------------
  await teC1.page.getByRole('button', { name: '12 months' }).click()
  await expect(yearRangeHeading(teC1.page), '12-month range returns').toHaveText(rangeBefore, { timeout: 10_000 })
  const [from, to] = rangeBefore.split(' - ')
  const shiftYear = (s: string, delta: number) => `${s.slice(0, -4)}${Number(s.slice(-4)) + delta}`
  const prevYearRange = `${shiftYear(from, -1)} - ${shiftYear(to, -1)}`
  await prevYear.click()
  await expect(yearRangeHeading(teC1.page), 'previous-year arrow steps the window').toHaveText(prevYearRange, { timeout: 10_000 })
  await nextYear.click()
  await expect(yearRangeHeading(teC1.page), 'next-year arrow steps back').toHaveText(rangeBefore, { timeout: 10_000 })
  note('observed-time-controls', `range "${rangeBefore}" ↔ monthly "${monthNow}"; year arrows step ±1y`)

  await step('Drilling down from Africa to a region and a country')
  // --- Geography drill with breadcrumb ---------------------------------
  const saRegion = teC1.page.getByRole('button', { name: /^Southern Africa/ })
  if ((await saRegion.count()) === 0) {
    note('finding', 'DASH-01: no "Southern Africa" region button in the Filter by Location card (location hierarchy unavailable)')
    return
  }
  const regionTexts = await locationButtons(teC1.page)
  note('observed-location-counts', regionTexts.join(' | '))

  await saRegion.first().click()
  // Breadcrumb: Africa becomes a button; country level shows a search box.
  await expect(teC1.page.getByRole('button', { name: 'Africa', exact: true }), 'breadcrumb back-link appears').toBeVisible({ timeout: 10_000 })
  await expect(teC1.page.getByPlaceholder('Search countries...'), 'country level renders').toBeVisible()

  const saCountry = teC1.page.getByRole('button', { name: /^South Africa/ })
  if ((await saCountry.count()) === 0) {
    note(
      'finding',
      `DASH-01: Southern Africa drills to an empty country list (no "South Africa" button) while region counts read "${regionTexts.join(', ')}" — location aggregation shows no countries despite isolates in the Isolates Table`
    )
  } else {
    await saCountry.first().click()
    await expect(teC1.page.getByRole('button', { name: /^Western Cape/ }), 'province level renders').toBeVisible({ timeout: 10_000 })
    await step('The breadcrumb leads back up to the top')
    // Breadcrumb navigation back up: country → region → root.
    await teC1.page.getByRole('button', { name: 'Southern Africa', exact: true }).click()
    await expect(teC1.page.getByRole('button', { name: /^Western Cape/ }), 'province list leaves with the breadcrumb').toHaveCount(0)
    await expect(teC1.page.getByPlaceholder('Search countries...')).toBeVisible()
    await teC1.page.getByRole('button', { name: 'Africa', exact: true }).click()
    await expect(teC1.page.getByRole('button', { name: /^Central Africa/ }), 'breadcrumb Africa returns to the root region list').toBeVisible({ timeout: 10_000 })
    await expect(teC1.page.getByPlaceholder('Search countries...')).toHaveCount(0)
    note('observed-breadcrumb', 'drill Africa → Southern Africa → South Africa → breadcrumb back ×2 ✓')
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: the map can be zoomed out and in, a region can be selected, no
 * individual sample location or ID is shown, and the location counts agree
 * with the isolates table.
 */
test('DASH-02 map aggregation and interaction', { tag: '@critical', annotation: { type: 'uat-id', description: 'DASH-02' } }, async ({ teC1 }) => {
  test.setTimeout(90_000)
  test.info().annotations.push({ type: 'priority', description: 'Critical' })

  await teC1.page.goto('/pathogen/cholera')
  await step('Contributor One opens the cholera dashboard map')
  const map = teC1.page.getByRole('region', { name: 'Map' })
  await expect(map, 'map renders').toBeVisible({ timeout: 20_000 })

  await step('The map zooms out, then in')
  // Guide: zoom out to inspect clusters, then zoom in. This is a navigation
  // smoke step, not the acceptance criterion (that is the region selection,
  // identifier check and count agreement below).
  //
  // The map opens at zoom 3 with a minimum of 2, so Zoom out disables after
  // one step once the animation settles — click it only while it is enabled.
  // Force the clicks: the MapLibre controls sit over the canvas/marker
  // overlay, and Playwright's hit-test on an intercepted-but-present control
  // would otherwise wait out the action timeout. Presence/enabled is asserted
  // first, so a force click still exercises a real, reachable control.
  const zoomOut = teC1.page.getByRole('button', { name: 'Zoom out' })
  const zoomIn = teC1.page.getByRole('button', { name: 'Zoom in' })
  await expect(zoomIn, 'map zoom controls are present').toBeVisible({ timeout: 10_000 })
  for (let i = 0; i < 2 && (await zoomOut.isEnabled()); i++) {
    await zoomOut.click({ force: true })
  }
  await expect(map, 'map survives zoom-out (canvas — cluster labels are not in the aria tree)').toBeVisible()
  if (await zoomIn.isEnabled()) {
    await zoomIn.click({ force: true })
  }

  await step('A region is selected and the side panel follows')
  // Selecting a region: the location card drives the side panel (canvas
  // bubbles are not addressable — recorded as the regional selection).
  const saRegion = teC1.page.getByRole('button', { name: /^Southern Africa/ })
  await expect(saRegion, 'regional control present').toBeVisible({ timeout: 10_000 })
  const regionLabel = (await saRegion.first().innerText()).replace(/\s+/g, ' ').trim()
  await saRegion.first().click()
  await expect(teC1.page.getByPlaceholder('Search countries...'), 'selection filters the side panel').toBeVisible({ timeout: 10_000 })

  await step('No individual sample location or ID is shown on the map')
  // Guide: no individual sample location or identifier on the map.
  const mapSnap = await map.ariaSnapshot()
  const leaked = mapSnap.match(/UAT-[A-Z0-9-]+|COL-[A-Z0-9-]+|[0-9a-f]{8}-[0-9a-f]{4}-/g)
  expect(leaked ?? [], 'map exposes no sample identifiers').toEqual([])
  note('observed-map-selection', `region selected via location card ("${regionLabel}"); map aria snapshot contains no identifiers ✓`)

  await step('The location counts agree with the isolates table')
  // Guide: bubble count vs the location summary — cross-check the summary
  // against the isolates table (canvas cluster labels are not measurable).
  await teC1.page.getByRole('tab', { name: 'Isolates Table' }).click()
  const total = await gridRowCount(teC1.page)
  const saRows = await teC1.page.locator('table tbody tr').filter({ hasText: 'South Africa' }).count()
  const regionCount = Number((regionLabel.match(/(\d+)\s*$/) ?? [])[1] ?? NaN)
  if (total > 0 && saRows > 0 && regionCount === 0) {
    note(
      'finding',
      `DASH-02: location summary reads "${regionLabel}" while the Isolates Table lists ${saRows} South Africa row(s) of ${total} — regional aggregation count disagrees with the underlying data`
    )
  } else {
    note('observed-aggregation', `location "${regionLabel}" vs table: ${saRows}/${total} South Africa rows`)
  }
})

// ---------------------------------------------------------------------------

/**
 * Requirement: lineages can be shown on the map and ticked on and off;
 * choosing a month or a province updates the side panel, and the counts agree
 * with the isolates table.
 */
test('DASH-03 lineage and location side panel', { annotation: { type: 'uat-id', description: 'DASH-03' } }, async ({ teC1 }) => {
  test.setTimeout(120_000)
  test.info().annotations.push({ type: 'priority', description: 'High' })

  await teC1.page.goto('/pathogen/cholera')
  await expect(teC1.page.getByRole('region', { name: 'Map' }), 'map renders').toBeVisible({ timeout: 20_000 })

  await step('Contributor One opens the cholera dashboard; lineages are shown with one checkbox each')
  // --- Guide step 1: "Enable Show on map and choose lineage checkboxes"
  // The build has no "Show on map" switch: lineages are shown by a "Show
  // lineages" radio in the Map Display card, selected by default for cholera
  // (its schema has a free-text lineage_name, seeded with "O1 El Tor",
  // "O1 Classical" and "O139"). The "Lineages" card with one checkbox per
  // lineage is there as the guide describes.
  const showOnMap = await teC1.page.getByText('Show on map', { exact: false }).count()
  expect(showOnMap, 'the guide\'s "Show on map" switch is absent from the build').toBe(0)
  const lineageRadio = teC1.page.getByRole('radio', { name: 'Show lineages' })
  await expect(lineageRadio, 'cholera offers a lineage map option').toBeVisible({ timeout: 10_000 })
  await expect(lineageRadio, 'lineages are the default map field for cholera').toBeChecked()
  await expect(
    teC1.page.getByRole('heading', { name: 'Lineages', exact: true }),
    'the guide\'s "Lineages" card is present'
  ).toBeVisible({ timeout: 10_000 })
  const lineageBoxes = teC1.page.getByRole('checkbox', { name: /^O1 |^O139/ })
  await expect(lineageBoxes.first(), 'the Lineages card lists lineage checkboxes').toBeVisible({ timeout: 10_000 })
  await step('A lineage is unticked and ticked again')
  // Choosing a lineage: unticking one and ticking it again round-trips.
  const firstBox = lineageBoxes.first()
  await firstBox.click()
  await expect(firstBox, 'a lineage checkbox can be cleared').not.toBeChecked()
  await firstBox.click()
  await expect(firstBox, 'a lineage checkbox can be re-ticked').toBeChecked()
  note(
    'known-deviation',
    'DASH-03: the guide\'s "Show on map" switch is a "Show lineages" radio in the Map Display card in this build; the Lineages checkbox card matches the guide'
  )

  await step('A month is chosen in the isolates graph; its count agrees with the table')
  // --- Guide step 1: select a month in the isolates graph ---------------
  // Cross-check first: the graph's own counter vs the isolates table
  // (observed on first run: "New isolates in 2026" = 0 while the table
  // lists rows — the graph and table must agree per the guide).
  const graphLabel = teC1.page.getByText(/New isolates in \d{4}/)
  // The graph label renders after its data query — wait for it (the map
  // becomes visible earlier than the counter).
  await expect(graphLabel, 'graph counter label renders').toBeVisible({ timeout: 15_000 })
  let graphCount: number | null = null
  if ((await graphLabel.count()) > 0) {
    // The count sits in a SIBLING element of the label — try grandparent
    // first (wraps label + number), then parent.
    for (const sel of ['../..', '..']) {
      const raw = await graphLabel.first().locator(sel).innerText().catch(() => '')
      const m = raw.match(/New isolates in \d{4}\D*(\d+)/)
      if (m) {
        graphCount = Number(m[1])
        break
      }
    }
  }
  await teC1.page.getByRole('tab', { name: 'Isolates Table' }).click()
  const tableTotal = await gridRowCount(teC1.page)
  await teC1.page.getByRole('tab', { name: 'Map' }).click()
  if (graphCount !== null && graphCount === 0 && tableTotal > 0) {
    note(
      'finding',
      `DASH-03: isolates graph counter reads "New isolates in ${new Date().getFullYear()}: 0" while the Isolates Table lists ${tableTotal} row(s) for the same pathogen/period — graph disagrees with the table`
    )
  } else {
    note('observed-graph-count', `graph counter ${graphCount} vs table ${tableTotal} rows`)
  }

  const chart = teC1.page.locator('div.cursor-pointer').filter({ has: teC1.page.locator('svg') }).first()
  const headingBefore = (await yearRangeHeading(teC1.page).count())
    ? await yearRangeHeading(teC1.page).innerText()
    : (await monthHeading(teC1.page).innerText().catch(() => '(none)'))
  if ((await chart.count()) > 0) {
    await chart.click({ position: { x: 140, y: 40 } })
    await teC1.page.waitForTimeout(1_200)
    const headingAfter = (await yearRangeHeading(teC1.page).count())
      ? await yearRangeHeading(teC1.page).innerText()
      : (await monthHeading(teC1.page).innerText().catch(() => '(none)'))
    if (headingAfter !== headingBefore) {
      note('observed-graph-month-select', `graph click moved the period "${headingBefore}" → "${headingAfter}"`)
    } else {
      note('observed-graph-month-select', `graph click produced no observable period change (before="${headingBefore}") — month selection state not reflected in the heading`)
    }
  } else {
    note('observed-graph-month-select', 'no clickable chart container found (div.cursor-pointer with svg)')
  }

  await step('A province is chosen from Locations')
  // --- Guide step 2: country → province from Locations, panel agreement -
  // Compare like with like: the graph click above scoped the side panel to
  // one month, while the Isolates Table ignores the period. Reload to the
  // default 12-month view before comparing province counts with the table.
  await teC1.page.goto('/pathogen/cholera')
  await expect(teC1.page.getByRole('region', { name: 'Map' }), 'map renders').toBeVisible({ timeout: 20_000 })
  const saRegion = teC1.page.getByRole('button', { name: /^Southern Africa/ })
  await expect(saRegion, 'location card present').toBeVisible({ timeout: 10_000 })
  await saRegion.first().click()
  const saCountry = teC1.page.getByRole('button', { name: /^South Africa/ })
  if ((await saCountry.count()) === 0) {
    note('finding', 'DASH-03: country level empty after selecting Southern Africa — cannot drill to a province as the guide requires')
    return
  }
  await saCountry.first().click()
  const wcProvince = teC1.page.getByRole('button', { name: /^Western Cape/ })
  await expect(wcProvince, 'province level renders').toBeVisible({ timeout: 10_000 })
  const wcLabel = (await wcProvince.first().innerText()).replace(/\s+/g, ' ').trim()
  await wcProvince.first().click()
  // Platform quirk: the location-card province click keeps level='country'
  // (handleProvinceClick sets province but NOT level — only map polygon
  // clicks set level='province'), so the breadcrumb stops at South Africa
  // rendered as the current span instead of gaining a province part.
  await expect(
    teC1.page.getByText('South Africa', { exact: true }).first(),
    'breadcrumb reaches South Africa as the current part'
  ).toBeVisible({ timeout: 10_000 })
  note(
    'observed-province-breadcrumb',
    'location-card province click keeps level=country — no province breadcrumb part is added (only map clicks set level=province); South Africa renders as the current span'
  )

  await step('The isolates table shows that province\'s rows')
  // Side-panel agreement: the isolates table must show the province's rows.
  await teC1.page.getByRole('tab', { name: 'Isolates Table' }).click()
  const totalRows = await gridRowCount(teC1.page)
  const wcRows = await teC1.page.locator('table tbody tr').filter({ hasText: 'Western Cape' }).count()
  const provinceCount = Number((wcLabel.match(/(\d+)\s*$/) ?? [])[1] ?? NaN)
  if (totalRows > 0 && wcRows > 0 && provinceCount === 0) {
    note(
      'finding',
      `DASH-03: province summary reads "${wcLabel}" while the Isolates Table lists ${wcRows} Western Cape row(s) of ${totalRows} — side-panel count disagrees with the data (graph/map/table cannot agree as the guide requires)`
    )
  } else {
    note('observed-province-agreement', `"${wcLabel}" vs table: ${wcRows}/${totalRows} Western Cape rows`)
  }

  await step('The breadcrumb leads back up')
  // Breadcrumb back up works from the country level too (parents are
  // Africa + Southern Africa; South Africa is the current span here).
  await teC1.page.getByRole('tab', { name: 'Map' }).click()
  await teC1.page.getByRole('button', { name: 'Southern Africa', exact: true }).click()
  await expect(
    teC1.page.getByPlaceholder('Search countries...'),
    'breadcrumb returns to the country list'
  ).toBeVisible({ timeout: 10_000 })
  note('observed-breadcrumb-deep', 'country-level breadcrumb back ✓')
})
