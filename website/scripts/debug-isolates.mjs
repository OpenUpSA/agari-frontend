// One-off debug: why does the isolates grid render no rows for TE-C1?
// Usage: node scripts/debug-isolates.mjs
import { chromium } from '@playwright/test'

const PID = '42e142ba-b235-426b-ac01-7b5a60d15a14' // Project A (UAT fixture)

const browser = await chromium.launch()
const ctx = await browser.newContext({ storageState: 'tests/uat/.auth/TE-C1.json' })
const page = await ctx.newPage()
const events = []

page.on('response', async (r) => {
  const u = r.url()
  if (
    u.includes('/search/') ||
    u.includes('/pathogens') ||
    u.includes('/projects/') ||
    u.includes('/token')
  ) {
    let body = ''
    try {
      body = (await r.text()).slice(0, 400)
    } catch {
      /* ignore */
    }
    events.push(
      `${r.status()} ${r.request().method()} ${u.replace('http://api.agari.localhost:8080', '')}\n   ${body}`
    )
  }
})
page.on('console', (m) => {
  if (m.type() === 'error') events.push(`CONSOLE ERR: ${m.text().slice(0, 400)}`)
})
page.on('pageerror', (e) => events.push(`PAGE ERR: ${String(e).slice(0, 400)}`))

await page.goto(`http://agari.localhost:8080/projects/${PID}/isolates`)
await page.waitForTimeout(8000)

console.log('=== network / errors ===')
console.log(events.join('\n---\n') || '(nothing captured)')
console.log('\n=== UAT-A-PUB-001 count:', await page.getByText('UAT-A-PUB-001').count())
console.log('\n=== visible body text ===')
console.log((await page.locator('body').innerText()).slice(0, 800))
await browser.close()
