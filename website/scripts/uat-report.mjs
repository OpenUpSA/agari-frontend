#!/usr/bin/env node
/**
 * UAT report generator — item 12 of the automation plan.
 *
 * Reads Playwright's JSON report and renders the acceptance guide's
 * result table: one row per `uat-id` annotation, keyed to the guide's
 * 41 test IDs (extra/infra rows appended), with every `finding` /
 * `known-deviation` annotation folded into the row so the guide's
 * "Record [ ] Pass [ ] Fail [ ]" cells can be filled directly.
 *
 * Usage:
 *   node scripts/uat-report.mjs [input.json] [output.md]
 *   defaults: test-results/uat-summary.json → uat-report.md
 */

import fs from 'node:fs'

const INPUT = process.argv[2] ?? 'test-results/uat-summary.json'
const OUTPUT = process.argv[3] ?? 'uat-report.md'

/** The guide's 41 test records, in document order. */
const GUIDE_ORDER = [
  'AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04',
  'RBAC-01', 'RBAC-02', 'RBAC-03', 'RBAC-04', 'RBAC-05', 'RBAC-06', 'RBAC-07',
  'PROJ-01', 'PROJ-02', 'PROJ-03', 'PROJ-04',
  'SUBM-01', 'SUBM-02', 'SUBM-03', 'SUBM-04', 'SUBM-05', 'SUBM-06', 'SUBM-07', 'SUBM-08', 'SUBM-09',
  'DATA-01', 'DATA-02', 'DATA-03',
  'DASH-01', 'DASH-02', 'DASH-03',
  'PROF-01', 'PROF-02', 'PROF-03', 'PROF-04', 'PROF-05',
  'FAIL-01', 'FAIL-02', 'FAIL-03', 'FAIL-04', 'FAIL-05', 'FAIL-06',
]

const data = JSON.parse(fs.readFileSync(INPUT, 'utf8'))

/** id → { title, status, findings[], deviations[], observed[] } (merged). */
const rows = new Map()

const worse = (a, b) => {
  const rank = { failed: 3, timedout: 3, error: 3, passed: 1, skipped: 0 }
  return (rank[a] ?? 0) >= (rank[b] ?? 0) ? a : b
}

// Recursive walk: auth.spec.ts wraps its tests in a describe (specs at
// depth 2) while every other file puts specs directly under the file
// suite — a flat two-level read silently dropped the AUTH records.
const walkSuites = (suites) => {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        for (const r of t.results ?? []) {
          const anns = r.annotations ?? []
          const ids = anns.filter((a) => a.type === 'uat-id').map((a) => String(a.description))
          if (ids.length === 0) continue // setup / infrastructure rows
          const findings = anns.filter((a) => a.type === 'finding').map((a) => String(a.description))
          const deviations = anns.filter((a) => a.type === 'known-deviation').map((a) => String(a.description))
          const observed = anns
            .filter((a) => String(a.type).startsWith('observed'))
            .map((a) => `${a.type.replace(/^observed-/, '')}: ${a.description}`)
          for (const id of ids) {
            const prev = rows.get(id)
            if (!prev) {
              rows.set(id, { title: spec.title, status: r.status, findings, deviations, observed })
            } else {
              // Same guide ID from two test entries — merge, keep the worst status.
              prev.status = worse(prev.status, r.status)
              prev.findings = [...new Set([...prev.findings, ...findings])]
              prev.deviations = [...new Set([...prev.deviations, ...deviations])]
              prev.observed = [...new Set([...prev.observed, ...observed])]
            }
          }
        }
      }
    }
    walkSuites(suite.suites)
  }
}
walkSuites(data.suites)

const resultLabel = (status) => {
  switch (status) {
    case 'passed': return '✅ Pass'
    case 'failed':
    case 'timedout':
    case 'error': return '❌ Fail'
    case 'skipped': return '⏭️ Skipped'
    default: return '⬜ Not run'
  }
}

const orderedIds = [
  ...GUIDE_ORDER.filter((id) => rows.has(id)),
  ...[...rows.keys()].filter((id) => !GUIDE_ORDER.includes(id)).sort(),
]
const missingIds = GUIDE_ORDER.filter((id) => !rows.has(id))

const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ')
const clip = (s, n = 260) => (s.length > n ? `${s.slice(0, n)}…` : s)

let pass = 0
let fail = 0
let notRun = 0
const lines = []
lines.push('# AGARI UAT automated run report')
lines.push('')
lines.push(`- Source: \`${INPUT}\` — generated ${new Date().toISOString()}`)
const executedGuide = GUIDE_ORDER.length - missingIds.length
lines.push(`- Scope: ${executedGuide}/${GUIDE_ORDER.length} guide test records executed by this run${rows.size > GUIDE_ORDER.length ? ` (+${rows.size - executedGuide} infrastructure rows)` : ''}`)
lines.push('')

lines.push('| UAT ID | Test record (guide) | Result | Findings / deviations | Key observations |')
lines.push('|---|---|---|---|---|')
for (const id of orderedIds) {
  const row = rows.get(id)
  if (!row) continue
  // A record whose test passed but which carries findings did NOT meet the
  // guide: report it as Fail so the Pass column means "meets the guide".
  const label =
    row.status === 'passed' && row.findings.length > 0 ? '❌ Fail (findings)' : resultLabel(row.status)
  // Infrastructure rows (e.g. SUBM-CLEANUP) render but don't count toward
  // the guide's 41 records.
  if (GUIDE_ORDER.includes(id)) {
    if (label.startsWith('✅')) pass++
    else if (label.startsWith('❌')) fail++
    else notRun++
  }
  const fds = [...row.findings.map((f) => `**F:** ${f}`), ...row.deviations.map((d) => `**D:** ${d}`)]
  const obs = row.observed.slice(0, 3).map((o) => clip(o, 220))
  lines.push(`| ${id} | ${esc(clip(row.title, 70))} | ${label} | ${esc(clip(fds.join('<br>') || '—', 700))} | ${esc(clip(obs.join('<br>') || '—', 500))} |`)
}
for (const id of missingIds) {
  notRun++
  lines.push(`| ${id} | (not executed in this run) | ⬜ Not run | — | — |`)
}
lines.push('')

const totalFindings = [...rows.values()].reduce((n, r) => n + r.findings.length, 0)
const totalDeviations = [...rows.values()].reduce((n, r) => n + r.deviations.length, 0)
lines.push('## Summary')
lines.push('')
lines.push(`- **${pass} Pass** · **${fail} Fail** · **${notRun} Not run** (of ${GUIDE_ORDER.length} guide records)`)
lines.push(`- **${totalFindings} findings** (platform vs guide) · **${totalDeviations} wording/UX deviations** recorded as annotations`)
lines.push('- Findings (`**F:**`) are guide expectations the platform does not meet — each carries observed evidence in its annotation. A record with any finding counts as Fail, even when its test ran to completion.')
lines.push('- Deviations (`**D:**`) are copy/wording differences with functionally equivalent behaviour.')
lines.push('')

fs.writeFileSync(OUTPUT, lines.join('\n'))
console.log(lines.join('\n'))
console.log(`\n→ written to ${OUTPUT}`)
