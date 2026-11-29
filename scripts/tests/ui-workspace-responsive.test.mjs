import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
const source = (name) => readFileSync(path.join(root, 'apps/web/components', name), 'utf8');
const workspace = source('workspace-nav.tsx');
const chrome = source('application-chrome.tsx');
const seller = source('seller/seller-shell.tsx');
const admin = source('admin/admin-shell.tsx');
const css = readFileSync(path.join(root, 'apps/web/app/globals.css'), 'utf8');

function pathsFor(role) {
  const block = workspace.match(new RegExp(`\\b${role}: \\[([\\s\\S]*?)\\n  \\],`));
  assert.ok(block, `${role} navigation is defined`);
  const account = workspace.match(new RegExp(`\\b${role}: '(/[^']+)'`));
  assert.ok(account, `${role} settings route is defined`);
  return [...block[1].matchAll(/\{ href: '([^']+)', label:/g)].map(match => match[1]).concat(account[1]).sort();
}

test('both workspaces retain every existing destination', () => {
  assert.deepEqual(pathsFor('SELLER'), [
    '/seller', '/seller/products', '/seller/inventory', '/seller/orders', '/seller/analytics',
    '/seller/ai-insights', '/seller/payments', '/seller/escrow', '/seller/disputes', '/seller/settings',
  ].sort());
  assert.deepEqual(pathsFor('ADMIN'), [
    '/admin', '/admin/users', '/admin/sellers', '/admin/products', '/admin/orders',
    '/admin/payments', '/admin/escrow', '/admin/disputes', '/admin/fraud-alerts',
    '/admin/reports', '/admin/settings',
  ].sort());
  assert.match(workspace, /linksByRole\[user\.role\]\.map\(navLink\)/);
  assert.match(workspace, /navLink\(\{ href: settings, label: 'Settings'/);
});

test('small and tablet viewports get compact keyboard-operable navigation', () => {
  assert.match(workspace, /<button ref=\{menuRef\} type="button"/);
  assert.match(workspace, /aria-expanded=\{open\} aria-controls="tn-workspace-mobile-navigation"/);
  assert.match(workspace, /onClick=\{\(\) => setOpen\(!open\)\}/);
  assert.match(workspace, /id="tn-workspace-mobile-navigation" hidden=\{!open\}/);
  assert.match(workspace, /xl:hidden/);
  assert.match(workspace, /event\.key === 'Escape' && open/);
  assert.match(workspace, /setOpen\(false\); menuRef\.current\?\.focus\(\)/);
  assert.match(workspace, /max-h-\[calc\(100dvh-4rem\)\]/);
  assert.match(workspace, /overflow-y-auto overscroll-contain/);
});

test('desktop workspaces get a sticky sidebar only at xl and above', () => {
  assert.match(chrome, /tn-workspace-grid min-h-screen/);
  assert.match(workspace, /<aside className="tn-workspace-sidebar hidden[^\"]*xl:block/);
  assert.match(css, /@media \(min-width: 1280px\) \{\s*\.tn-workspace-grid \{[^}]*grid-template-columns: 248px minmax\(0, 1fr\);[^}]*\}\s*\.tn-workspace-sidebar \{[^}]*position: sticky;[^}]*height: 100dvh;[^}]*overflow-y: auto;/);
  assert.match(workspace, /<nav aria-label="Main navigation"/);
  assert.match(workspace, /<nav aria-label="Account navigation"/);
});

test('nav announces the active section and resets on route change', () => {
  assert.match(workspace, /aria-current=\{active \? 'page' : undefined\}/);
  assert.match(chrome, /<WorkspaceTopbar key=\{`\$\{workspace\.id\}:\$\{pathname\}`} user=\{workspace\} pathname=\{pathname\}/);
  assert.match(workspace, /current\?\.label \?\? 'Workspace'/);
  assert.match(workspace, /onNavigate=\{\(\) => setOpen\(false\)\}/);
  assert.match(workspace, /focus-visible:outline-2/);
});

test('both existing auth gates still wrap their workspaces', () => {
  assert.match(seller, /<SellerGate>[\s\S]*\{children\}[\s\S]*<\/SellerGate>/);
  assert.match(admin, /<AdminGate>[\s\S]*\{children\}[\s\S]*<\/AdminGate>/);
  assert.match(chrome, /user\.role === 'SELLER' && within\(pathname, '\/seller'\)/);
  assert.match(chrome, /user\.role === 'ADMIN' && within\(pathname, '\/admin'\)/);
  assert.match(chrome, /workspace \? <WorkspaceNav key=\{workspace\.id\} user=\{workspace\} pathname=\{pathname\}/);
});
