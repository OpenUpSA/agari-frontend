/**
 * Setup project: provision every persona's storageState before any UAT spec
 * runs (Playwright `dependencies: ['setup']`).
 *
 * One pass, serially — logging in through the real magic-link flow means
 * one Mailpit round-trip per persona, and the results are cached under
 * `tests/uat/.auth/<KEY>.json`. Spec fixtures (`teC1`, …) then just open a
 * context from the cache; they only re-login when `storageStateExpired()`
 * says the refresh token died (long runs / stale caches).
 *
 * Skipped entirely when the cache is fresh, so a normal run costs nothing.
 * TE-DIS is skipped by construction (SESSION_PERSONAS): a disabled account
 * can never obtain a session — its sign-in refusal is asserted with the
 * plain `page` fixture in RBAC-05.
 */

import fs from 'node:fs'
import { expect, loginViaMagicLink, SESSION_PERSONAS, storageStateExpired, storageStatePath, UAT_EMAILS } from './fixtures'
import { test as setup } from '@playwright/test'

setup('provision persona sessions', { tag: '@setup' }, async ({ browser }) => {
  const stale = SESSION_PERSONAS.filter(
    (key) => !fs.existsSync(storageStatePath(key)) || storageStateExpired(storageStatePath(key))
  )
  setup.skip(stale.length === 0, 'all persona sessions cached and fresh')
  setup.setTimeout(60_000 + stale.length * 45_000)

  for (const key of stale) {
    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      await loginViaMagicLink(page, UAT_EMAILS[key])
      await context.storageState({ path: storageStatePath(key) })
      console.log(`[setup] cached session for ${key} (${UAT_EMAILS[key]})`)
    } finally {
      await context.close()
    }
  }

  // Every session persona must now exist on disk — fail loudly here rather
  // than with a confusing missing-fixture error inside a spec.
  for (const key of SESSION_PERSONAS) {
    expect(fs.existsSync(storageStatePath(key)), `missing session file for ${key}`).toBe(true)
  }
})
