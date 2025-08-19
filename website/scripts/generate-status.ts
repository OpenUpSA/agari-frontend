//!/usr/bin/env bun
/**
 * Generate a pretty MDX page for "Current Status" and persist minimal CI outputs.
 * - Counts components, screens, routes, stories
 * - Reads Playwright JSON summary (test-results/summary.json)
 * - Writes MDX to src/stories/00-documentation/04-current-status.mdx
 * - Copies summary to src/stories/00-documentation/_ci/test-summary.json
 *
 * Run from website/ with Bun:
 *   bun ./scripts/generate-status.ts
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type DirentLike = {
  name: string;
  isDirectory(): boolean;
  isFile(): boolean;
};

type PlaywrightJSON = {
  config?: Record<string, unknown>;
  suites?: PWSuite[];
};

type PWSuite = {
  title?: string;
  file?: string | null;
  suites?: PWSuite[];
  specs?: PWSpec[];
};

type PWSpec = {
  title: string;
  ok?: boolean;
  file?: string;
  line?: number;
  column?: number;
  tests?: PWTest[];
};

type PWTest = {
  timeout?: number;
  projectName?: string;
  results?: Array<{
    status?: string; // 'passed' | 'failed' | 'skipped' | ...
    error?: { message?: string; stack?: string };
  }>;
  status?: string; // some versions expose top-level status
  outcome?: string; // 'expected' | 'unexpected' | 'flaky' | 'skipped'
};

const ROOT = process.cwd(); // expected to be website/
const SRC_DIR = path.join(ROOT, 'src');
const STORIES_DIR = path.join(SRC_DIR, 'stories');
const DOCS_DIR = path.join(STORIES_DIR, '00-documentation');
const CI_DIR = path.join(DOCS_DIR, '_ci');
const MDX_TARGET = path.join(DOCS_DIR, '04-current-status.mdx');

const PLAYWRIGHT_SUMMARY = path.join(ROOT, 'test-results', 'summary.json');
const PLAYWRIGHT_SUMMARY_DEST = path.join(CI_DIR, 'test-summary.json');

// ---------- FS helpers ----------
async function ensureDir(p: string) {
  await fs.mkdir(p, { recursive: true });
}

async function exists(p: string) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir: string, acc: string[] = []): Promise<string[]> {
  const entries = (await fs.readdir(dir, { withFileTypes: true })) as unknown as DirentLike[];
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      await walk(full, acc);
    } else if (ent.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function withExt(files: string[], ext: string | string[]) {
  const set = new Set(Array.isArray(ext) ? ext : [ext]);
  return files.filter((f) => set.has(path.extname(f)));
}

function endsWith(files: string[], suffix: string) {
  return files.filter((f) => f.endsWith(suffix));
}

function not(predicate: (s: string) => boolean) {
  return (s: string) => !predicate(s);
}

// ---------- Counting ----------
async function safeCount(dir: string, filter?: (p: string) => boolean): Promise<number> {
  if (!(await exists(dir))) return 0;
  const files = await walk(dir);
  const picked = filter ? files.filter(filter) : files;
  return picked.length;
}

async function computeCounts() {
  // Components
  const customDir = path.join(SRC_DIR, 'components', 'custom');
  const uiDir = path.join(SRC_DIR, 'components', 'ui');
  const screensDir = path.join(SRC_DIR, 'components', 'screens');
  const routesDir = path.join(SRC_DIR, 'routes');
  const storiesRoot = path.join(SRC_DIR, 'stories');

  const isTSX = (p: string) => path.extname(p) === '.tsx';
  const isStory = (p: string) => p.endsWith('.stories.tsx');

  const custom = await safeCount(customDir, isTSX);
  const ui = await safeCount(uiDir, isTSX);
  const screens = await safeCount(screensDir, isTSX);
  const routes = await safeCount(routesDir, isTSX);

  let stories = 0;
  if (await exists(storiesRoot)) {
    const all = await walk(storiesRoot);
    stories = all.filter(isStory).length;
  }

  return { custom, ui, screens, routes, stories };
}

// ---------- Playwright summary parsing ----------
type TestStats = {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  projects: string[];
  failedTests: { title: string; project?: string; message?: string }[];
};

function mergeStats(a: TestStats, b: TestStats): TestStats {
  return {
    total: a.total + b.total,
    passed: a.passed + b.passed,
    failed: a.failed + b.failed,
    skipped: a.skipped + b.skipped,
    projects: Array.from(new Set([...a.projects, ...b.projects])),
    failedTests: [...a.failedTests, ...b.failedTests],
  };
}

function emptyStats(): TestStats {
  return { total: 0, passed: 0, failed: 0, skipped: 0, projects: [], failedTests: [] };
}

function parsePlaywright(json: PlaywrightJSON): TestStats {
  const root = json?.suites ?? [];
  let stats = emptyStats();

  const traverse = (suite: PWSuite, parents: string[]) => {
    const here = suite.title ? [...parents, suite.title] : parents;

    for (const child of suite.suites ?? []) {
      traverse(child, here);
    }

    for (const spec of suite.specs ?? []) {
      const specTitle = [...here, spec.title].filter(Boolean).join(' › ');
      for (const test of spec.tests ?? []) {
        const project = test.projectName;
        const topStatus = (test as any).status as string | undefined;
        const outcome = (test as any).outcome as string | undefined;

        // Determine most reliable status
        let status = topStatus;
        if (!status && test.results && test.results.length) {
          // Prefer last result
          const last = test.results[test.results.length - 1];
          status = last.status ?? undefined;
        }
        if (!status && typeof spec.ok === 'boolean') {
          status = spec.ok ? 'passed' : 'failed';
        }
        if (!status && outcome) {
          status = outcome === 'skipped' ? 'skipped' : outcome === 'unexpected' ? 'failed' : 'passed';
        }
        status = status ?? 'unknown';

        const addition: TestStats = {
          total: 1,
          passed: status === 'passed' || status === 'expected' ? 1 : 0,
          failed: status === 'failed' || status === 'unexpected' ? 1 : 0,
          skipped: status === 'skipped' ? 1 : 0,
          projects: project ? [project] : [],
          failedTests: [],
        };

        // Capture error if failed
        if (addition.failed) {
          let message: string | undefined;
          const allRes = test.results ?? [];
          for (let i = allRes.length - 1; i >= 0; i--) {
            const e = allRes[i]?.error;
            if (e?.message) {
              message = e.message.split('\n').slice(0, 5).join('\n');
              break;
            }
          }
          addition.failedTests.push({ title: specTitle, project, message });
        }

        stats = mergeStats(stats, addition);
      }
    }
  };

  for (const s of root) traverse(s, []);
  return stats;
}

async function readPlaywrightSummary(): Promise<{ stats: TestStats | null; raw: PlaywrightJSON | null }> {
  if (!(await exists(PLAYWRIGHT_SUMMARY))) {
    return { stats: null, raw: null };
  }
  try {
    const buf = await fs.readFile(PLAYWRIGHT_SUMMARY, 'utf8');
    const json = JSON.parse(buf) as PlaywrightJSON;
    const stats = parsePlaywright(json);
    return { stats, raw: json };
  } catch (e) {
    console.warn('Failed to parse Playwright summary.json:', e);
    return { stats: null, raw: null };
  }
}

// ---------- MDX generation ----------
function badge(label: string, color: 'green' | 'red' | 'yellow') {
  const emoji = color === 'green' ? '✅' : color === 'red' ? '❌' : '⚠️';
  return `${emoji} ${label}`;
}

function formatNumber(n: number) {
  return n.toLocaleString();
}

function mdTable(rows: string[][]) {
  if (rows.length === 0) return '';
  const header = rows[0];
  const sep = header.map(() => '---');
  const lines = [header.join(' | '), sep.join(' | '), ...rows.slice(1).map((r) => r.join(' | '))];
  return lines.join('\n');
}

function renderMDX({
  counts,
  stats,
  lastUpdated,
}: {
  counts: { custom: number; ui: number; screens: number; routes: number; stories: number };
  stats: TestStats | null;
  lastUpdated: string;
}) {
  const totalComponents = counts.custom + counts.ui;
  const statusBadge = !stats
    ? badge('No recent test run', 'yellow')
    : stats.failed > 0
    ? badge('Tests failing', 'red')
    : badge('All tests passing', 'green');

  const testsTable = stats
    ? mdTable([
        ['Total', 'Passed', 'Failed', 'Skipped', 'Projects'],
        [
          formatNumber(stats.total),
          formatNumber(stats.passed),
          formatNumber(stats.failed),
          formatNumber(stats.skipped),
          stats.projects.join(', ') || '—',
        ],
      ])
    : '_No Playwright summary found._';

  const failedList =
    stats && stats.failedTests.length
      ? stats.failedTests
          .slice(0, 50)
          .map((t) => `- ${t.project ? `(${t.project}) ` : ''}${t.title}${t.message ? `\n  - ${t.message}` : ''}`)
          .join('\n')
      : '_None_';

  return `import { Meta, Markdown } from '@storybook/addon-docs/blocks'

<Meta title="Current Status" />

# Current Status

${statusBadge}  •  Last updated: ${lastUpdated}

## Project Snapshot

${mdTable([
  ['Metric', 'Count'],
  ['Custom components', formatNumber(counts.custom)],
  ['UI components', formatNumber(counts.ui)],
  ['Total components', formatNumber(totalComponents)],
  ['Screens', formatNumber(counts.screens)],
  ['Routes', formatNumber(counts.routes)],
  ['Stories', formatNumber(counts.stories)],
])}

---

## Playwright Summary

${testsTable}

### Failed tests
${failedList}

---

## Raw CI Data

- Saved summary: src/stories/00-documentation/_ci/test-summary.json
- HTML report (local runs): website/playwright-report/index.html

`;
}

// ---------- Main ----------
async function main() {
  await ensureDir(CI_DIR);

  // Counts
  const counts = await computeCounts();

  // Playwright summary (copy minimal artifact into stories dir)
  const { stats } = await readPlaywrightSummary();
  if (await exists(PLAYWRIGHT_SUMMARY)) {
    try {
      await fs.copyFile(PLAYWRIGHT_SUMMARY, PLAYWRIGHT_SUMMARY_DEST);
    } catch (e) {
      console.warn('Failed to copy Playwright summary into stories/_ci:', e);
    }
  }

  const lastUpdated = new Date().toISOString().replace('T', ' ').replace('Z', ' UTC');
  const mdx = renderMDX({ counts, stats, lastUpdated });

  await fs.writeFile(MDX_TARGET, mdx, 'utf8');

  // Log brief output for CI visibility
  const status =
    !stats ? 'no-tests' : stats.failed > 0 ? `failing(${stats.failed}/${stats.total})` : `passing(${stats.passed})`;
  console.log(
    JSON.stringify(
      {
        status,
        counts,
        tests: stats
          ? { total: stats.total, passed: stats.passed, failed: stats.failed, skipped: stats.skipped }
          : null,
        mdx: path.relative(ROOT, MDX_TARGET),
        summary: (await exists(PLAYWRIGHT_SUMMARY_DEST)) ? path.relative(ROOT, PLAYWRIGHT_SUMMARY_DEST) : null,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});