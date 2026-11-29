/** Patch 20: verify the UI migration without replacing the original Patch 01 baseline. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, '.tradenest-qa');
const baselineFile = join(output, 'ui-migration-baseline.json');
const args = process.argv.slice(2);
const usage = 'Usage: node scripts/qa-ui-migration-final.mjs [--dependency-commit <reviewed Git commit>] [--checks | --screenshots]';
if (args.includes('--help')) { console.log(usage); process.exit(0); }
let upgradeRef = null;
let mode = 'integrity';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dependency-commit' && upgradeRef === null && /^[0-9a-f]{7,40}$/i.test(args[i + 1] ?? '')) upgradeRef = args[++i];
  else if (['--checks', '--screenshots'].includes(args[i]) && mode === 'integrity') mode = args[i].slice(2);
  else { console.error(usage); process.exit(2); }
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
function git(args) {
  const result = spawnSync('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`Git check failed: ${args[0]}`);
  return result.stdout;
}
const present = (path) => existsSync(join(root, path)) && lstatSync(join(root, path)).isFile();
const fileHash = (path) => present(path) ? hash(readFileSync(join(root, path))) : null;
const list = (bytes) => bytes.toString('utf8').split('\0').filter(Boolean);
const errors = [];
const approved = [];
const checks = [];
const fail = (message) => { errors.push(message); console.error(`FAIL: ${message}`); };
if (!existsSync(baselineFile)) { console.error('Original Patch 01 baseline missing. Recover it; do not create a new baseline from the migrated UI.'); process.exit(2); }
const baseline = JSON.parse(readFileSync(baselineFile, 'utf8'));
if (baseline.patch !== '01' || !baseline.protectedHashes || !Array.isArray(baseline.routes) || !Array.isArray(baseline.assets)) { console.error('Invalid Patch 01 baseline.'); process.exit(2); }
const paths = [...new Set(list(git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'])))].sort();
const protectedDirs = ['apps/api/', 'services/ai/', 'packages/contracts/', 'packages/config/', 'infrastructure/', 'apps/web/app/api/'];
const protectedExact = new Set(Object.keys(baseline.protectedHashes));
const isProtected = (path) => protectedExact.has(path) || protectedDirs.some((dir) => path.startsWith(dir));
const isRoute = (path) => /^apps\/web\/app\/.*(?:^|\/)(?:page|route)\.(?:tsx?|jsx?)$/.test(path) || /^apps\/web\/app\/(?:page|route)\.(?:tsx?|jsx?)$/.test(path);
const expected = { ...baseline.protectedHashes };
// Only the exact Patch 17 moderation helper bytes are approved, not arbitrary later edits.
const moderationPath = 'apps/web/lib/admin-moderation.ts';
if (Object.hasOwn(expected, moderationPath)) {
  expected[moderationPath] = 'bd008a01ad36baf57f24987f31bb1b992cbbb2219a4b15de571146af0e27e593';
  approved.push({ path: moderationPath, reason: 'Patch 17 validated dialog reason adapter' });
}
// The lockfile was updated on the user's machine. Approve only the reviewed dependency commit,
// not whatever happens to be present in the current working tree.
if (upgradeRef) {
  try {
    const commit = git(['rev-parse', '--verify', `${upgradeRef}^{commit}`]).toString().trim();
    git(['merge-base', '--is-ancestor', commit, 'HEAD']);
    const changed = list(git(['diff-tree', '--no-commit-id', '--name-only', '-z', '-r', commit])).sort();
    const dependencyPaths = ['apps/web/package.json', 'pnpm-lock.yaml'];
    if (!isDeepStrictEqual(changed, dependencyPaths)) throw new Error('Expected only the web manifest and pnpm lockfile in the reviewed commit.');
    const previous = JSON.parse(git(['show', `${commit}^:apps/web/package.json`]).toString());
    const updated = JSON.parse(git(['show', `${commit}:apps/web/package.json`]).toString());
    if (updated.dependencies?.next !== '^16.4.6' && updated.dependencies?.next !== '16.4.6') throw new Error('Expected the approved Next.js 16.4.6 update.');
    previous.dependencies.next = updated.dependencies.next;
    if (!isDeepStrictEqual(previous, updated)) throw new Error('Unexpected web manifest changes in the dependency commit.');
    for (const path of dependencyPaths) {
      if (hash(git(['show', `${commit}^:${path}`])) !== baseline.protectedHashes[path]) throw new Error(`Original dependency bytes do not match baseline: ${path}`);
    }
    for (const path of dependencyPaths) {
      expected[path] = hash(git(['show', `${commit}:${path}`]));
      approved.push({ path, reason: `Explicitly reviewed dependency commit ${commit}` });
    }
  } catch (error) { fail(`Dependency approval rejected: ${error.message}`); }
}
for (const path of new Set([...Object.keys(expected), ...paths.filter(isProtected)])) {
  if (!Object.hasOwn(expected, path)) fail(`Unexpected protected file: ${path}`);
  else if (fileHash(path) !== expected[path]) fail(`Protected file missing or changed: ${path}`);
}
const routes = paths.filter((path) => isRoute(path) && present(path));
for (const path of baseline.routes) if (!routes.includes(path)) fail(`Removed route: ${path}`);
for (const path of routes) if (!baseline.routes.includes(path)) fail(`Added route: ${path}`);
const assetManifest = JSON.parse(readFileSync(join(root, 'scripts/ui-prototype-assets.json'), 'utf8'));
if (!isDeepStrictEqual(assetManifest.images, baseline.assets)) fail('Prototype asset inventory differs from Patch 01.');
let verifiedAssets = 0;
for (const image of baseline.assets) {
  if (!/^apps\/web\/public\/[a-zA-Z0-9._-]+$/.test(image.target) || !present(image.target) || lstatSync(join(root, image.target)).size !== image.bytes || fileHash(image.target) !== image.sha256) fail(`Original asset missing or changed: ${image.target}`);
  else verifiedAssets++;
}
console.log(`Integrity: ${Object.keys(expected).length} protected paths, ${routes.length} route files, ${verifiedAssets}/${baseline.assets.length} original images.`);
for (const item of approved) console.log(`Reviewed exception: ${item.path} (${item.reason})`);
const integrityPassed = errors.length === 0;
function run(label, command, argv) {
  console.log(`\n>>> ${label}`);
  const result = spawnSync(command, argv, { cwd: root, stdio: 'inherit' });
  const status = result.status === 0 && !result.error ? 'PASS' : 'FAIL_OR_BLOCKED';
  checks.push({ label, status, exitCode: result.status });
  console.log(`[${status}] ${label}`);
}
if (mode !== 'integrity' && integrityPassed) {
  // Reuse the existing local-toolchain and isolated-E2E database safeguards.
  run('Existing architecture, frontend, typecheck, lint and build QA', process.execPath, ['scripts/qa-ui-baseline.mjs', ...(mode === 'screenshots' ? ['--screenshots'] : [])]);
  run('API contract declarations', process.execPath, ['scripts/verify-api-contracts.mjs']);
  run('Security source verification (disabled CI remains a failure)', process.execPath, ['scripts/verify-security.mjs']);
  const tests = readdirSync(join(root, 'scripts/tests')).filter((name) => name.endsWith('.test.mjs')).sort().map((name) => `scripts/tests/${name}`);
  run('All existing source regression tests', process.execPath, ['--experimental-strip-types', '--test', ...tests]);
}
const timestamp = new Date().toISOString();
const report = { patch: '20', timestamp, gitHead: git(['rev-parse', 'HEAD']).toString().trim(), originalBaseline: baseline.generatedAt, mode, approved, integrityPassed, verifiedAssets, routeCount: routes.length, errors, checks, fullAcceptance: mode === 'screenshots' && integrityPassed && checks.length > 0 && checks.every((check) => check.status === 'PASS') };
mkdirSync(output, { recursive: true });
const reportPath = join(output, `ui-final-${timestamp.replace(/[:.]/g, '-')}.json`);
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`\nReport: ${reportPath}`);
console.log(report.fullAcceptance ? 'Automated final checks passed; manually review captured screens before release.' : 'Full runtime/visual acceptance is not established.');
process.exitCode = integrityPassed && checks.every((check) => check.status === 'PASS') ? 0 : 1;
