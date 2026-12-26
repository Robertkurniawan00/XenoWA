'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MODULES_DIR = path.join(ROOT, 'src', 'modules');
const OUT_FILE = path.join(ROOT, 'src', 'enhancer.js');

const MODULE_ORDER = [
  '01-core.js',
  '02-i18n.js',
  '03-state-and-ui-helpers.js',
  '04-lock-screen.js',
  '05-wa-enhancers.js',
  '06-suite-tabs.js',
  '07-modal-and-init.js'
];

function stripCommonJsExport(source) {
  return source.replace(/\n\s*if\s*\(typeof module !== 'undefined' && module\.exports\)\s*\{\s*\n\s*module\.exports = XenoCore;\s*\n\s*\}\s*$/, '\n');
}

function build() {
  const parts = [];
  for (const name of MODULE_ORDER) {
    const filePath = path.join(MODULES_DIR, name);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing enhancer module: ${filePath}`);
    }
    let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    if (name === '01-core.js') {
      content = stripCommonJsExport(content);
    }
    parts.push(`  // --- Module: ${name} ---\n${content}`);
  }

  const bundle = [
    '/**',
    ' * XenoWA 2.0 - Bundled WhatsApp Web Enhancer',
    ' * GENERATED FILE - DO NOT EDIT DIRECTLY.',
    ' * Edit files in src/modules/ and run `npm run build`.',
    ' */',
    '(function () {',
    "  'use strict';",
    '',
    parts.join('\n\n'),
    '})();',
    ''
  ].join('\n');

  fs.writeFileSync(OUT_FILE, bundle, 'utf8');
  console.log(`[build] Generated ${path.relative(ROOT, OUT_FILE)} (${Buffer.byteLength(bundle, 'utf8')} bytes from ${MODULE_ORDER.length} modules)`);
}

build();
