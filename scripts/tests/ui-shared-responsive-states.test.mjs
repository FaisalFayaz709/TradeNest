import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function source(path) {
  return readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
}

test('loading state is announced without speaking the animation', () => {
  const text = source('apps/web/components/loading-state.tsx');
  assert.match(text, /role="status"/);
  assert.match(text, /aria-live="polite"/);
  assert.match(text, /aria-hidden="true"/);
  assert.match(text, /min-w-0/);
});

test('error notices keep alert semantics and wrap long messages', () => {
  const text = source('apps/web/components/error-notice.tsx');
  assert.match(text, /role="alert"/);
  assert.match(text, /\[overflow-wrap:anywhere\]/);
  assert.match(text, /\{message\}/);
});

test('empty states adapt padding and actions at small screen sizes', () => {
  const text = source('apps/web/components/empty-state.tsx');
  assert.match(text, /px-4 py-10/);
  assert.match(text, /sm:px-8 sm:py-14/);
  assert.match(text, /\[&>\*\]:w-full/);
  assert.match(text, /sm:\[&>\*\]:w-auto/);
  assert.match(text, /aria-hidden="true"/);
});

test('page headings and actions stay flexible on tablet widths', () => {
  const text = source('apps/web/components/page-shell.tsx');
  assert.match(text, /px-3 py-6/);
  assert.match(text, /lg:flex-row lg:items-end/);
  assert.match(text, /lg:max-w-\[50%\]/);
});

test('shared table scroller exposes a keyboard-focusable named region', () => {
  const text = source('apps/web/components/table-scroll.tsx');
  assert.match(text, /role="region"/);
  assert.match(text, /aria-label=\{label\}/);
  assert.match(text, /tabIndex=\{0\}/);
  assert.match(text, /overflow-x-auto/);
  assert.match(text, /Swipe or scroll sideways/);
});

test('all admin moderation tables retain columns and actions inside an accessible scroller', () => {
  const directory = source('apps/web/components/admin/moderation-directory.tsx');
  const css = source('apps/web/components/admin/moderation-directory.css');
  for (const kind of ['products', 'users', 'sellers']) {
    const text = source(`apps/web/app/admin/${kind}/page.tsx`);
    assert.match(text, /<ModerationDirectory<[^>]+> rows=\{rows\} onAction=\{moderate\}/);
    assert.match(text, /columns=\{\[/);
    assert.match(text, /actions=\{row =>/);
    assert.match(text, new RegExp(`moderateResource<[^>]+>\\('${kind}',`));
  }
  assert.match(directory, /<TableScroll label=\{`[^`]+moderation table`\}>/);
  assert.match(directory, /<\/table><\/TableScroll>/);
  assert.match(css, /\.tn-ad-table\{[^}]*min-width:760px/);
  assert.match(directory, /columns\.map\(column => <th scope="col"/);
  assert.match(directory, /columns\.map\(column => <td/);
  assert.match(directory, /onClick=\{\(\) => inspect\(row\)\}/);
  assert.match(directory, /actions\(selected\)\.map/);
  assert.match(directory, /onSubmit=\{confirm\}/);
  assert.match(directory, /await onAction\(selected, action, clean\)/);
  assert.match(directory, /clean\.length < 10 \|\| clean\.length > 500/);
});
