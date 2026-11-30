/**
 * Global teardown — leaves nothing behind.
 *
 * Default (`AGARI_UAT_CLEANUP` unset = 'leftovers'): purges only what a
 * run creates — UAT-prefixed projects, `UAT SUBM*` submissions, the
 * PROF-02 disposable accounts, their activity rows and the matching
 * Elasticsearch documents. The seeded baseline (te-* personas, fixture
 * projects) stays so the next run is fast.
 *
 * `AGARI_UAT_CLEANUP=full`: also runs `manage.py seed_uat_data --delete`
 * (complete unseed) and drops tests/uat/.auth — returns the environment
 * to pristine; the next run re-seeds and re-provisions sessions.
 * NOTE: --delete must be in the deployed image (rebuild via
 * agari-stack/scripts/images-build.sh + deploy.sh after pulling it).
 *
 * `AGARI_UAT_CLEANUP=off`: skip entirely (debugging leftovers).
 *
 * Same env overrides as global-setup: AGARI_UAT_K8S_NAMESPACE,
 * AGARI_UAT_WEB_DEPLOYMENT.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// ESM: no __dirname (package.json is type=module).
const HERE = path.dirname(fileURLToPath(import.meta.url))
const AUTH_DIR = path.join(HERE, '.auth')

const LEFTOVERS_PY = `
from django.conf import settings
from django.db.models import Q
from apps.projects.models import Project
from apps.submissions.models import Submission
from apps.activity.models import ActivityLog
from apps.accounts.models import User

ps = list(Project.all_objects.filter(name__startswith="UAT"))
subs = list(Submission.objects.filter(submission_name__startswith="UAT SUBM"))
users = list(User.all_objects.filter(email__startswith="te-prof02-"))
sub_ids = [str(s.pk) for s in subs]
ids = sub_ids + [str(p.pk) for p in ps] + [str(u.pk) for u in users]

if settings.ELASTICSEARCH_URL and sub_ids:
    from elasticsearch import Elasticsearch
    es = Elasticsearch(settings.ELASTICSEARCH_URL)
    es.delete_by_query(index=settings.ELASTICSEARCH_INDEX,
        body={"query": {"terms": {"submission_id": sub_ids}}}, refresh=True)

n_log = ActivityLog.objects.filter(resource_id__in=ids).delete()[0]
for s in subs:
    s.delete()
for p in ps:
    p.hard_delete()
for u in users:
    u.hard_delete()
print(f"teardown: {len(ps)} projects, {len(subs)} submissions, {len(users)} users, {n_log} activity rows purged")
`.trim()

function kubectl(args: string[], label: string): void {
  const r = spawnSync('kubectl', args, { encoding: 'utf8' })
  if (r.status !== 0) {
    throw new Error(
      `${label} failed (exit ${r.status}):\n${r.stdout ?? ''}\n${r.stderr ?? ''}`
    )
  }
  const out = (r.stdout ?? '').trim()
  if (out) console.log(`[global-teardown] ${out.split('\n').slice(-3).join('\n')}`)
}

export default async function globalTeardown(): Promise<void> {
  const mode = (process.env.AGARI_UAT_CLEANUP || 'leftovers').toLowerCase()
  if (mode === 'off') {
    console.log('[global-teardown] AGARI_UAT_CLEANUP=off — nothing purged')
    return
  }

  const ns = process.env.AGARI_UAT_K8S_NAMESPACE || 'agari'
  const deploy = process.env.AGARI_UAT_WEB_DEPLOYMENT || 'agari-platform-web'

  // Always: sweep run leftovers (also covers aborted/mid-suite crashes).
  kubectl(
    ['-n', ns, 'exec', `deploy/${deploy}`, '--', 'python', 'manage.py', 'shell', '-c', LEFTOVERS_PY],
    'leftovers purge'
  )

  if (mode === 'full') {
    kubectl(
      ['-n', ns, 'exec', `deploy/${deploy}`, '--', 'python', 'manage.py', 'shell', '-c',
        'from django.core.management import call_command; call_command("seed_uat_data", "--delete", "--force")'],
      'seed_uat_data --delete (rebuild the image if this reports an unrecognized argument)'
    )
    if (fs.existsSync(AUTH_DIR)) {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true })
      console.log('[global-teardown] full cleanup — tests/uat/.auth dropped')
    }
  }
  console.log(`[global-teardown] done (mode: ${mode})`)
}
