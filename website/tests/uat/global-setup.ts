/**
 * Global setup — makes every run self-sufficient.
 *
 * 1. Probes whether the UAT personas exist (POST /info/userid for
 *    te-owner@agari.localhost — unauthenticated, verified).
 * 2. If they are missing → runs the seeder (default: kubectl copy of
 *    agari-stack/schemas into the web pod + `manage.py seed_uat_data`,
 *    the same pattern as agari-stack/scripts/seed.sh).
 * 3. If the personas had to be created → drops tests/uat/.auth, because
 *    the cached sessions then belong to users that no longer exist; the
 *    setup project re-provisions them through the real login flow.
 *
 * Overrides:
 *   AGARI_UAT_SEED_CMD          arbitrary seed shell command (':' = skip seeding)
 *   AGARI_UAT_K8S_NAMESPACE     default 'agari'
 *   AGARI_UAT_WEB_DEPLOYMENT    default 'agari-platform-web' (label lookup uses
 *                               app.kubernetes.io/component=web)
 *   AGARI_UAT_SCHEMAS_DIR       default ../../../../agari-stack/schemas
 *   AGARI_UAT_BASE_URL / AGARI_UAT_API_URL   target environment
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const baseURL = process.env.AGARI_UAT_BASE_URL || 'http://agari.localhost:8080'
// ESM: no __dirname (package.json is type=module).
const HERE = path.dirname(fileURLToPath(import.meta.url))
const AUTH_DIR = path.join(HERE, '.auth')

/** SPA origin → API origin (same rule as fixtures.apiOrigin). */
function apiOrigin(spa: string): string {
  const override = process.env.AGARI_UAT_API_URL
  if (override) return override.replace(/\/$/, '')
  const url = new URL(spa)
  if (url.hostname.startsWith('agari.')) url.hostname = `api.${url.hostname}`
  return url.origin
}

async function personasExist(api: string): Promise<boolean> {
  const res = await fetch(`${api}/info/userid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'te-owner@agari.localhost' }),
  })
  const body = (await res.json().catch(() => ({}))) as { user_id?: string }
  return !!body.user_id
}

function run(cmd: string, label: string): void {
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8' })
  if (r.status !== 0) {
    throw new Error(
      `${label} failed (exit ${r.status}):\n${r.stdout ?? ''}\n${r.stderr ?? ''}\nCommand: ${cmd}`
    )
  }
  const tail = (r.stdout ?? '').trim().split('\n').slice(-3).join('\n')
  if (tail) console.log(`[global-setup] ${tail}`)
}

/** kubectl copy + seed — mirrors agari-stack/scripts/seed.sh. */
function defaultSeedCommand(): string {
  const ns = process.env.AGARI_UAT_K8S_NAMESPACE || 'agari'
  const schemas =
    process.env.AGARI_UAT_SCHEMAS_DIR ||
    path.resolve(HERE, '../../../../agari-stack/schemas')
  if (!fs.existsSync(schemas)) {
    throw new Error(
      `schemas dir not found: ${schemas} — set AGARI_UAT_SCHEMAS_DIR to agari-stack/schemas`
    )
  }
  return [
    `POD=$(kubectl -n ${ns} get pod -l app.kubernetes.io/component=web -o jsonpath='{.items[0].metadata.name}')`,
    `kubectl -n ${ns} exec "$POD" -c web -- mkdir -p /tmp/seed-schemas`,
    `kubectl -n ${ns} cp "${schemas}/." "$POD":/tmp/seed-schemas -c web`,
    `kubectl -n ${ns} exec "$POD" -c web -- python manage.py seed_uat_data --schemas-dir /tmp/seed-schemas`,
  ].join(' && ')
}

export default async function globalSetup(): Promise<void> {
  const api = apiOrigin(baseURL)

  let seeded: boolean
  try {
    seeded = await personasExist(api)
  } catch (e) {
    throw new Error(
      `API unreachable at ${api} (${e}). Is the stack up? ` +
        `Local: agari-stack/scripts/cluster-up.sh — or point AGARI_UAT_BASE_URL / ` +
        `AGARI_UAT_API_URL at the right environment.`
    )
  }

  const seedCmd = process.env.AGARI_UAT_SEED_CMD
  if (seedCmd === ':') {
    console.log('[global-setup] AGARI_UAT_SEED_CMD=":" — seeding skipped')
    return
  }
  if (!seeded || seedCmd) {
    const cmd = seedCmd || defaultSeedCommand()
    console.log(
      `[global-setup] ${seeded ? 're-seeding (AGARI_UAT_SEED_CMD set)' : 'personas missing — seeding UAT fixtures'}…`
    )
    run(cmd, 'seed_uat_data')
    if (!seeded && fs.existsSync(AUTH_DIR)) {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true })
      console.log('[global-setup] cleared stale tests/uat/.auth sessions')
    }
  } else {
    console.log('[global-setup] UAT personas present — reusing tests/uat/.auth sessions')
  }
}
