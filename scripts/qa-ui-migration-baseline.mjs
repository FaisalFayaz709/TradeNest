/** UI migration Patch 01: inventory and regression gate. No application writes. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, '.tradenest-qa');
const baselinePath = join(out, 'ui-migration-baseline.json');
const args = process.argv.slice(2);
const allowed = new Set(['--preflight', '--e2e', '--screenshots', '--compare', '--help']);
if (args.includes('--help')) {
  console.log(`Usage: node scripts/qa-ui-migration-baseline.mjs [--preflight | --e2e | --screenshots | --compare]\nDefault: run the existing baseline and additional source checks.\n--preflight: environment only. --screenshots: isolated test database + visual baseline.\n--compare: verify protected files and existing route paths against the saved baseline.`);
  process.exit(0);
}
if (args.some((arg) => !allowed.has(arg)) || args.length > 1) {
  console.error('Choose at most one supported option. See --help.');
  process.exit(2);
}
const compare = args.includes('--compare');
const preflight = args.includes('--preflight');
const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
function git(args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error('Run from a TradeNest Git checkout (Git must be installed).');
  return result.stdout;
}
// Include new, non-ignored files too, so newly introduced protected files are detected.
const paths = [...new Set(git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter(Boolean))].sort();
const protectedDirs = ['apps/api/', 'services/ai/', 'packages/contracts/', 'packages/config/', 'infrastructure/', 'apps/web/app/api/'];
const protectedExact = new Set([
  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'docker-compose.yml', 'docker-compose.deploy.yml',
  'apps/web/package.json', 'apps/web/next.config.ts', 'apps/web/next.config.mjs', 'apps/web/tsconfig.json',
  'apps/web/lib/api-client.ts', 'apps/web/lib/api-types.ts', 'apps/web/lib/server-api.ts',
  'apps/web/lib/hosted-checkout.ts', 'apps/web/lib/mutation-origin.ts', 'apps/web/lib/managed-upload.ts',
  'apps/web/lib/money.ts', 'apps/web/lib/seller-data.ts', 'apps/web/lib/admin-moderation.ts',
  'apps/web/components/session-provider.tsx', 'apps/web/components/buyer-gate.tsx',
  'apps/web/components/seller-gate.tsx', 'apps/web/components/admin-gate.tsx',
]);
const isProtected = (path) => protectedExact.has(path) || protectedDirs.some((dir) => path.startsWith(dir));
const isRoute = (path) => /^apps\/web\/app\/.*(?:^|\/)(?:page|route)\.(?:tsx?|jsx?)$/.test(path) || /^apps\/web\/app\/(?:page|route)\.(?:tsx?|jsx?)$/.test(path);
const present = (path) => existsSync(join(root, path)) && lstatSync(join(root, path)).isFile();
const protectedHashes = Object.fromEntries(paths.filter(isProtected).map((path) => [path, present(path) ? sha256(join(root, path)) : null]));
const routes = paths.filter((path) => isRoute(path) && present(path));
if (!present('apps/web/app/page.tsx') || !present('apps/api/prisma/schema.prisma') || !present('pnpm-lock.yaml')) {
  console.error('Expected TradeNest root files are missing. No baseline created.');
  process.exit(2);
}
const assets = JSON.parse(readFileSync(join(root, 'scripts/ui-prototype-assets.json'), 'utf8'));
const snapshot = {
  patch: '01', generatedAt: new Date().toISOString(), gitHead: git(['rev-parse', 'HEAD']).trim(),
  protectedHashes, routes, assets: assets.images,
};
if (compare) {
  if (!existsSync(baselinePath)) { console.error('No saved Patch 01 baseline. Run the baseline first.'); process.exit(2); }
  const before = JSON.parse(readFileSync(baselinePath, 'utf8'));
  const keys = new Set([...Object.keys(before.protectedHashes), ...Object.keys(protectedHashes)]);
  const changed = [...keys].filter((path) => before.protectedHashes[path] !== protectedHashes[path] || protectedHashes[path] === null);
  const removed = before.routes.filter((path) => !routes.includes(path));
  const added = routes.filter((path) => !before.routes.includes(path));
  for (const path of changed) console.error(`Protected file changed: ${path}`);
  for (const path of removed) console.error(`Route removed: ${path}`);
  for (const path of added) console.error(`Route added: ${path}`);
  if (changed.length || removed.length || added.length) process.exit(1);
  console.log(`PASS: ${keys.size} protected files and ${routes.length} route files match Patch 01.`);
  process.exit(0);
}
if (Object.values(protectedHashes).includes(null)) {
  console.error('A protected tracked file is missing. Restore or review it before creating the baseline.');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const checks = [];
function run(label, args) {
  console.log(`\n>>> ${label}`);
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  const status = result.status === 0 && !result.error ? 'PASS' : 'FAIL_OR_BLOCKED';
  checks.push({ label, status, exitCode: result.status });
  return status === 'PASS';
}
const baselineOk = run('Existing QA baseline', ['scripts/qa-ui-baseline.mjs', ...args]);
if (!preflight) {
  run('API contract declarations', ['scripts/verify-api-contracts.mjs']);
  run('Security source verification', ['scripts/verify-security.mjs']);
  run('Security regression tests', ['--experimental-strip-types', '--test', 'scripts/tests/security-guards.test.mjs']);
}
const report = { ...snapshot, mode: preflight ? 'preflight' : args[0] ?? 'default', checks,
  existingQaReport: '.tradenest-qa/latest.json',
  accepted: !preflight && baselineOk && checks.every((check) => check.status === 'PASS') && args.includes('--screenshots') };
const stamped = join(out, `ui-migration-${snapshot.generatedAt.replace(/[:.]/g, '-')}.json`);
writeFileSync(stamped, `${JSON.stringify(report, null, 2)}\n`);
// Never replace the initial inventory on reruns. Compare against it instead.
if (!existsSync(baselinePath)) writeFileSync(baselinePath, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
console.log(`\nRecorded ${routes.length} page/API route files, ${Object.keys(protectedHashes).length} protected files, and ${assets.images.length} prototype images.`);
console.log(`Report: ${stamped}`);
console.log('Original inventory: .tradenest-qa/ui-migration-baseline.json (retained on reruns).');
console.log(report.accepted ? 'Patch 01 screenshot baseline checks passed.' : 'Full visual acceptance is not established; review the QA results and run --screenshots when ready.');
process.exitCode = checks.every((check) => check.status === 'PASS') ? 0 : 1;
