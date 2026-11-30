// One-off recon: dump the pathogen dashboard's aria snapshot + screenshot
// so every DASH-01…03 control label can be read without source guessing.
// Usage: node scripts/debug-dashboard.mjs [slug]
import { chromium } from '@playwright/test'
import fs from 'node:fs'

const slug = process.argv[2] ?? 'cholera'
const browser = await chromium.launch()
const ctx = await browser.newContext({
  storageState: 'tests/uat/.auth/TE-C1.json',
  viewport: { width: 1600, height: 1000 },
})
const page = await ctx.newPage()
const events = []
page.on('response', (r) => {
  const u = r.url()
  if (u.includes('/search/') || u.includes('dashboard') || u.includes('/pathogens')) {
    events.push(`${r.status()} ${r.request().method()} ${u.replace(/^https?:\/\/[^/]+/, '')}`)
  }
})
page.on('console', (m) => {
  if (m.type() === 'error') events.push(`CONSOLE: ${m.text().slice(0, 200)}`)
})

await page.goto(`http://agari.localhost:8080/pathogen/${slug}`, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(9_000)

// Optional: dump a specific tab (e.g. "isolates" → the Isolates Table tab)
const tab = process.argv[3]
if (tab) {
  const label = tab === 'isolates' ? 'Isolates Table' : tab
  await page.getByRole('tab', { name: label }).click()
  await page.waitForTimeout(4_000)
}

const snap = await page.locator('body').ariaSnapshot()
const suffix = tab ? `-${tab}` : ''
fs.writeFileSync(`/tmp/dash-${slug}${suffix}-aria.md`, snap)
await page.screenshot({ path: `/tmp/dash-${slug}${suffix}.png`, fullPage: false })

console.log('=== URL:', page.url())
console.log('=== snapshot lines:', snap.split('\n').length, '→ /tmp/dash-' + slug + suffix + '-aria.md')
console.log('=== network/errors ===')
console.log(events.slice(0, 20).join('\n'))
await browser.close()
