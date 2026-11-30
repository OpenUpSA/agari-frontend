// One-off debug: does the project-settings Activity Log table render for
// tePadm, and what does /activity-log/ return?
import { chromium } from '@playwright/test'

const PID = '42e142ba-b235-426b-ac01-7b5a60d15a14' // Project A

const browser = await chromium.launch()
const ctx = await browser.newContext({ storageState: 'tests/uat/.auth/TE-PADM.json' })
const page = await ctx.newPage()
const events = []

page.on('response', async (r) => {
  if (r.url().includes('activity-log') || r.url().includes('whoami') || r.url().includes('token')) {
    let body = ''
    try {
      body = (await r.text()).slice(0, 500)
    } catch {
      /* ignore */
    }
    events.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}\n   ${body}`)
  }
})

await page.goto(`http://agari.localhost:8080/projects/${PID}/settings`)
await page.waitForTimeout(10000)

console.log('URL:', page.url())
console.log('#log section count:', await page.locator('#log').count())
console.log('tables in #log:', await page.locator('#log table').count())
console.log('rows in #log table:', await page.locator('#log table tbody tr').count())
console.log('columnheaders:', await page.locator('#log th').allInnerTexts())

// Locator-variant experiment — why does the spec's filter not match?
const specStyle = page
  .locator('#log')
  .locator('table')
  .filter({ has: page.getByRole('columnheader', { name: 'Action' }) })
console.log('spec-style filter count:', await specStyle.count())
console.log('getByRole(columnheader) count:', await page.getByRole('columnheader').count())
console.log('getByRole(columnheader, name=Action):', await page.getByRole('columnheader', { name: 'Action' }).count())
console.log('getByRole(table) in #log:', await page.locator('#log').getByRole('table').count())
console.log('getByRole(th) name Action (no table):', await page.getByRole('columnheader', { name: 'Action' }).first().isVisible().catch((e) => String(e).slice(0, 120)))
const th0 = page.locator('#log th').first()
console.log('th0 role attr:', await th0.evaluate((el) => el.outerHTML.slice(0, 160)).catch((e) => String(e)))
console.log(
  'display chain:',
  await th0.evaluate((el) => {
    const out = []
    let n = el
    while (n && n !== document.body) {
      out.push(`${n.tagName}{${getComputedStyle(n).display}}`)
      n = n.parentElement
    }
    return out.join(' > ')
  })
)
console.log(
  'a11y role of th:',
  await th0.evaluate((el) => {
    // Chromium exposes computed role via the accessibility tree — closest proxy:
    const roles = []
    for (const r of ['columnheader', 'cell', 'gridcell', 'rowheader']) {
      roles.push(`${r}=${el.matches(`[role=${r}]`)}`)
    }
    return roles.join(' ') + ` | ariaHidden=${el.closest('[aria-hidden]')?.getAttribute('aria-hidden') ?? 'none'}`
  })
)


const logText = await page.locator('#log').count()
  ? (await page.locator('#log').innerText()).slice(0, 1200)
  : '(no #log section)'
console.log('\n#log text:\n', logText)
console.log('\n=== network ===')
console.log(events.join('\n---\n') || '(no activity-log/token requests captured)')
await browser.close()
