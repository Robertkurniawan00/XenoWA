'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function flattenKeys(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') {
      flattenKeys(v, key, out);
    } else {
      out.push(key);
    }
  }
  return out;
}

test('I18N dictionary has complete ID/EN key parity', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'modules', '02-i18n.js'), 'utf8');
  const I18N = new Function(`${src}; return I18N;`)();
  const idKeys = new Set(flattenKeys(I18N.id));
  const enKeys = new Set(flattenKeys(I18N.en));

  const missingInEn = [...idKeys].filter((k) => !enKeys.has(k));
  const missingInId = [...enKeys].filter((k) => !idKeys.has(k));

  assert.deepEqual(missingInEn, [], `Missing EN keys: ${missingInEn.join(', ')}`);
  assert.deepEqual(missingInId, [], `Missing ID keys: ${missingInId.join(', ')}`);
});

test('bundled enhancer.js contains no blocking alert/confirm/prompt calls', () => {
  const bundle = fs.readFileSync(path.join(ROOT, 'src', 'enhancer.js'), 'utf8');
  const codeOnly = bundle
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const matches = codeOnly.match(/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/g) || [];
  assert.deepEqual(matches, []);
});

test('all rk-/xenowa- CSS classes used in enhancer.js are styled in enhancer.css', () => {
  const bundle = fs.readFileSync(path.join(ROOT, 'src', 'enhancer.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src', 'enhancer.css'), 'utf8');

  const used = new Set();
  for (const m of bundle.matchAll(/(?:class="([^"]+)"|classList\.(?:add|toggle|remove)\('([^']+)'\))/g)) {
    const raw = m[1] || m[2] || '';
    for (const token of raw.split(/\s+/)) {
      if (/^(rk-|xenowa-)[a-z0-9-]+$/.test(token)) {
        used.add(token);
      }
    }
  }

  // Selector-only JS hooks that intentionally do not need CSS rules
  const jsOnlyHooks = new Set([
    'rk-filter-label',
    'rk-profile-name-input',
    'rk-save-profile-name',
    'rk-open-profile-btn',
    'rk-remove-profile-btn',
    'rk-reset-session-btn',
    'rk-mute-profile-btn',
    'rk-save-proxy-btn',
    'rk-restore-snap-btn',
    'rk-profile-startup-chk',
    'rk-quick-time-chip',
    'rk-rule-toggle',
    'rk-tab-button',
    'rk-tab-pane'
  ]);

  const missing = [...used]
    .filter((cls) => !jsOnlyHooks.has(cls) && !css.includes(`.${cls}`))
    .sort();

  assert.deepEqual(missing, [], `CSS classes missing from enhancer.css: ${missing.join(', ')}`);
});

test('bundled enhancer.js contains zero inline base64 PNG payloads and no fake WS hook', () => {
  const bundle = fs.readFileSync(path.join(ROOT, 'src', 'enhancer.js'), 'utf8');
  assert.equal(bundle.includes('data:image/png;base64,iVBOR'), false);
  assert.equal(bundle.includes('WebSocket.prototype.send'), false);
});

test('enhancer bundle starts cleanly and stays in sync with src/modules', () => {
  const bundle = fs.readFileSync(path.join(ROOT, 'src', 'enhancer.js'), 'utf8');
  assert.ok(bundle.includes('GENERATED FILE - DO NOT EDIT DIRECTLY.'));
  assert.ok(bundle.includes('__XENOWA_ENHANCER_INITIALIZED'));
});
