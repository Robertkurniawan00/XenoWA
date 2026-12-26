'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  escapeHtml,
  escapeCsvCell,
  csvFromRows,
  vcardFromContacts,
  sanitizeFileName,
  normalizePhone,
  parseNumbersInput,
  parseRecipientsInput,
  resolveSpintax,
  formatTemplate,
  buildQuickReminderLocalValue,
  filterCommandItems,
  extractTrailingSlashQuery,
  replaceTrailingSlashQuery,
  applySyntaxColoring,
  matchAutoReplyRule,
  sanitizeQuickReplies,
  sanitizeAutoReplyRules,
  sanitizeContactNotes,
  sanitizeBlastPresets,
  sanitizeReminders,
  getDueReminders,
  pickLargestMediaCandidate,
  sanitizeRecentDirectChats,
  pushCappedEntry,
  isBlockCodeElement,
  applyBackupPayload,
  validateSettings,
  createPinRecord,
  verifyPinInput,
  sanitizeAutoReplySchedule,
  isWithinBusinessHours,
  computePhoneSetOp,
  splitLongMessage,
  countSpintaxCombinations,
  generateSpintaxSamples,
  findUnknownTemplateVars,
  analyzeMessageRisk,
  transformText,
  cleanTrackingParamsInText,
  extractEntitiesFromText,
  sortContacts,
  buildWaMeLink,
  DEFAULT_SETTINGS
} = require('../src/modules/01-core');

test('escapeHtml escapes dangerous HTML characters', () => {
  assert.equal(escapeHtml('<script>"alert(\'x\')" & more</script>'),
    '&lt;script&gt;&quot;alert(&#039;x&#039;)&quot; &amp; more&lt;/script&gt;');
  assert.equal(escapeHtml(null), '');
});

test('CSV export includes UTF-8 BOM and prevents formula injection', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('+628123'), `"'+628123"`);
  assert.equal(escapeCsvCell('Name "A"'), `"Name ""A"""`);

  const csv = csvFromRows(['Name', 'Phone'], [['Alice', '628123456789']]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"Name","Phone"'));
  assert.ok(csv.includes('"Alice","628123456789"'));
});

test('vcardFromContacts outputs valid vCard 3.0 entries', () => {
  const vcf = vcardFromContacts([{ name: 'Budi\nSantoso', phone: '628123456789' }]);
  assert.ok(vcf.includes('BEGIN:VCARD'));
  assert.ok(vcf.includes('FN:Budi Santoso'));
  assert.ok(vcf.includes('TEL;TYPE=CELL:+628123456789'));
  assert.ok(vcf.includes('END:VCARD'));
});

test('normalizePhone and parseNumbersInput deduplicate and report stats', () => {
  assert.equal(normalizePhone('0812-3456-7890', '62'), '6281234567890');
  assert.equal(normalizePhone('+62 812 3456 7890', '62'), '6281234567890');
  assert.equal(normalizePhone('62081234567890', '62'), '6281234567890');
  assert.equal(normalizePhone('006281234567890', '62'), '6281234567890');

  const parsed = parseNumbersInput('08123456789\n+628123456789\n628571111222\n12345', { defaultCountryCode: '62' });
  assert.deepEqual(parsed.numbers, ['628123456789', '628571111222']);
  assert.equal(parsed.duplicatesRemoved, 1);
  assert.equal(parsed.invalidCount, 1);
});

test('resolveSpintax preserves placeholders and handles nested choices', () => {
  assert.equal(resolveSpintax('{Halo|Hai} {nomor}', () => 0), 'Halo {nomor}');
  assert.equal(resolveSpintax('{Halo|{Selamat Pagi|Pagi}}', () => 0.99), 'Pagi');

  const formatted = formatTemplate('Hi {nomor} on {date} {time}', {
    phone: '628123456789',
    date: '26/12/2026',
    time: '21:30'
  });
  assert.equal(formatted, 'Hi 628123456789 on 26/12/2026 21:30');
});

test('quick reply slash detection ignores URLs and preserves prefix text', () => {
  assert.equal(extractTrailingSlashQuery('check https://example.com/test'), null);
  assert.deepEqual(extractTrailingSlashQuery('Halo kak /re'), {
    token: '/re',
    query: 're',
    startIndex: 9
  });
  assert.equal(replaceTrailingSlashQuery('Halo kak /re', 'Silakan transfer'), 'Halo kak Silakan transfer');
  assert.equal(replaceTrailingSlashQuery('/info', 'Halo!'), 'Halo!');
});

test('applySyntaxColoring uses single pass and never corrupts HTML attributes', () => {
  const src = '// comment with "quote"\nconst x = 42;\nconst s = "hello";';
  const html = applySyntaxColoring(src);

  assert.ok(html.includes('<span class="rk-hl-comment">// comment with &quot;quote&quot;</span>'));
  assert.ok(html.includes('<span class="rk-hl-keyword">const</span>'));
  assert.ok(html.includes('<span class="rk-hl-number">42</span>'));
  assert.ok(html.includes('<span class="rk-hl-string">&quot;hello&quot;</span>'));
  // Ensure no nested class attribute corruption occurred
  assert.equal(html.includes('<span class=<span'), false);
});

test('matchAutoReplyRule supports multi-keyword and all match types', () => {
  const rules = [
    { id: '1', keyword: 'harga, price', matchType: 'contains', replyText: 'Cek katalog', enabled: true },
    { id: '2', keyword: 'hi', matchType: 'exact', replyText: 'Halo!', enabled: true },
    { id: '3', keyword: 'order', matchType: 'startsWith', replyText: 'Siap order', enabled: true },
    { id: '4', keyword: 'stok', matchType: 'word', replyText: 'Stok tersedia', enabled: true },
    { id: '5', keyword: 'off', matchType: 'contains', replyText: 'Disabled', enabled: false }
  ];

  assert.equal(matchAutoReplyRule('Berapa list price kak?', rules)?.id, '1');
  assert.equal(matchAutoReplyRule('hi', rules)?.id, '2');
  assert.equal(matchAutoReplyRule('high', rules), null);
  assert.equal(matchAutoReplyRule('Order 2 pcs', rules)?.id, '3');
  assert.equal(matchAutoReplyRule('cek stok dulu', rules)?.id, '4');
  assert.equal(matchAutoReplyRule('restok', rules), null);
  assert.equal(matchAutoReplyRule('turn off', rules), null);
});

test('validateSettings blocks prototype pollution and clamps numeric fields', () => {
  const malicious = JSON.parse('{"__proto__":{"polluted":true},"blastMinDelay":1,"blastMaxDelay":0,"autoResponderCooldown":99999,"defaultVnSpeed":9,"defaultCountryCode":"+62abc","pinLockEnabled":"yes"}');
  const validated = validateSettings(malicious, DEFAULT_SETTINGS);

  assert.equal(({}).polluted, undefined);
  assert.equal(validated.blastMinDelay, 2);
  assert.equal(validated.blastMaxDelay, 3);
  assert.equal(validated.autoResponderCooldown, 1440);
  assert.equal(validated.defaultVnSpeed, 1);
  assert.equal(validated.defaultCountryCode, '62');
  assert.equal(validated.pinLockEnabled, false);
});

test('PIN hashing creates salted SHA-256 record and verifies properly', async () => {
  const record = await createPinRecord('2580');
  assert.match(record.pinHash, /^[a-f0-9]{64}$/);
  assert.match(record.pinSalt, /^[a-f0-9]{32}$/);
  assert.equal(record.pinCode, '');

  assert.equal(await verifyPinInput('2580', record), true);
  assert.equal(await verifyPinInput('7777', record), false);
  assert.equal(await verifyPinInput('12', record), false);

  // Legacy plaintext compatibility
  assert.equal(await verifyPinInput('7777', { pinCode: '7777' }), true);
  assert.equal(await verifyPinInput('1111', { pinCode: '7777' }), false);
});

test('sanitizeFileName removes invalid Windows path characters', () => {
  assert.equal(sanitizeFileName('a<b>c:d/e\\f|g?h*i.csv'), 'a_b_c_d_e_f_g_h_i.csv');
});

test('contact notes, recent direct chats, and capped logs sanitize properly', () => {
  const notes = sanitizeContactNotes([
    { id: 'n1', contact: 'Budi', phone: '+62 812-345', tag: 'vip', note: 'Follow up Monday' },
    { id: 'n2', contact: '', note: 'Missing contact' },
    { id: 'n3', contact: 'Siti', tag: 'unknown_tag', note: 'Needs invoice' }
  ]);
  assert.equal(notes.length, 2);
  assert.equal(notes[0].phone, '+62812345');
  assert.equal(notes[0].tag, 'vip');
  assert.equal(notes[1].tag, 'general');

  const recent = sanitizeRecentDirectChats(['+62 812-345-6789', '628123456789', '123', '628570001112']);
  assert.deepEqual(recent, ['628123456789', '628570001112']);

  const log = [];
  for (let i = 1; i <= 5; i++) pushCappedEntry(log, i, 3);
  assert.deepEqual(log, [3, 4, 5]);
});

test('isBlockCodeElement distinguishes inline code from multi-line/pre blocks', () => {
  assert.equal(isBlockCodeElement('code', 'npm start'), false);
  assert.equal(isBlockCodeElement('code', 'const a = 1;\nconst b = 2;'), true);
  assert.equal(isBlockCodeElement('pre', 'echo hi'), true);
});

test('applyBackupPayload supports both replace and merge modes safely', () => {
  const current = validateSettings({
    quickReplies: [{ id: '1', trigger: '/hi', text: 'Halo' }],
    autoReplyRules: [{ id: 'a1', keyword: 'harga', matchType: 'contains', replyText: 'Info harga', enabled: true }],
    contactNotes: [{ id: 'n1', contact: 'Alice', note: 'Existing', tag: 'vip' }],
    recentDirectChats: ['628111111111']
  }, DEFAULT_SETTINGS);

  const incoming = {
    quickReplies: [
      { id: '1', trigger: '/hi', text: 'Halo Updated' },
      { id: '2', trigger: '/bye', text: 'Sampai jumpa' }
    ],
    autoReplyRules: [
      { id: 'a2', keyword: 'alamat', matchType: 'contains', replyText: 'Jakarta', enabled: true }
    ],
    contactNotes: [{ id: 'n2', contact: 'Bob', note: 'New lead', tag: 'followup' }],
    recentDirectChats: ['628222222222', '628111111111']
  };

  const merged = applyBackupPayload(current, incoming, 'merge', DEFAULT_SETTINGS);
  assert.equal(merged.quickReplies.length, 2);
  assert.equal(merged.quickReplies.find((q) => q.trigger === '/hi').text, 'Halo Updated');
  assert.equal(merged.autoReplyRules.length, 2);
  assert.equal(merged.contactNotes.length, 2);
  assert.deepEqual(merged.recentDirectChats, ['628222222222', '628111111111']);

  const replaced = applyBackupPayload(current, incoming, 'replace', DEFAULT_SETTINGS);
  assert.equal(replaced.autoReplyRules.length, 1);
  assert.equal(replaced.contactNotes.length, 1);

  assert.equal(sanitizeQuickReplies('bad', []).length, 0);
  assert.equal(sanitizeAutoReplyRules('bad', []).length, 0);
});

test('blast presets, reminders, and due-reminder detection work accurately', () => {
  const presets = sanitizeBlastPresets([
    { id: 'p1', name: 'Promo', message: '{Halo|Hai} promo!' },
    { id: 'p2', name: '', message: 'No name' }
  ]);
  assert.equal(presets.length, 1);
  assert.equal(presets[0].name, 'Promo');

  const now = Date.parse('2026-12-26T15:00:00.000Z');
  const reminders = sanitizeReminders([
    { id: 'r1', title: 'Past due', phone: '+62 812', dueAt: '2026-12-26T14:55:00.000Z', fired: false },
    { id: 'r2', title: 'Already fired', dueAt: '2026-12-26T14:00:00.000Z', fired: true },
    { id: 'r3', title: 'Future', dueAt: '2026-12-26T16:00:00.000Z', fired: false },
    { id: 'r4', title: 'Invalid date', dueAt: 'not-a-date' }
  ]);
  assert.equal(reminders.length, 3);
  const due = getDueReminders(reminders, now);
  assert.equal(due.length, 1);
  assert.equal(due[0].id, 'r1');
  assert.equal(due[0].phone, '+62812');
});

test('pickLargestMediaCandidate skips small avatar thumbnails and prefers story media', () => {
  const picked = pickLargestMediaCandidate([
    { src: 'https://example.com/avatar.jpg', isVideo: false, width: 40, height: 40 },
    { src: 'https://example.com/story.jpg', isVideo: false, width: 540, height: 960 }
  ]);
  assert.equal(picked.src, 'https://example.com/story.jpg');

  const videoPicked = pickLargestMediaCandidate([
    { src: 'https://example.com/poster.jpg', isVideo: false, width: 540, height: 960 },
    { src: 'https://example.com/clip.mp4', isVideo: true, width: 500, height: 800 }
  ]);
  assert.equal(videoPicked.src, 'https://example.com/clip.mp4');
  assert.equal(pickLargestMediaCandidate([]), null);
});

test('parseRecipientsInput handles personalized phone,name and CSV header skipping', () => {
  const raw = [
    'phone,name',
    '0812-3456-7890, Budi Santoso',
    'Siti Rahma|628571112223',
    '+6281234567890, Duplicate Budi',
    '6281999888777',
    '628111222333,6281444555666',
    'bad'
  ].join('\n');

  const parsed = parseRecipientsInput(raw, { defaultCountryCode: '62' });
  assert.equal(parsed.recipients.length, 4);
  assert.deepEqual(parsed.recipients[0], { phone: '6281234567890', name: 'Budi Santoso' });
  assert.deepEqual(parsed.recipients[1], { phone: '628571112223', name: 'Siti Rahma' });
  assert.deepEqual(parsed.recipients[2], { phone: '6281999888777', name: '' });
  assert.equal(parsed.duplicatesRemoved, 1);
  assert.equal(parsed.invalidCount, 1);

  const msg = formatTemplate('Halo {nama} ({hari})', {
    phone: '6281234567890',
    name: 'Budi',
    day: 'Sabtu'
  });
  assert.equal(msg, 'Halo Budi (Sabtu)');
});

test('buildQuickReminderLocalValue and filterCommandItems work cleanly', () => {
  const base = Date.parse('2026-12-26T10:00:00');
  assert.equal(buildQuickReminderLocalValue('15m', base), '2026-12-26T10:15');
  assert.equal(buildQuickReminderLocalValue('1h', base), '2026-12-26T11:00');
  assert.equal(buildQuickReminderLocalValue('3h', base), '2026-12-26T13:00');
  assert.equal(buildQuickReminderLocalValue('tomorrow9', base), '2026-12-27T09:00');

  const items = [
    { label: 'Bulk Sender', keywords: 'broadcast massal' },
    { label: 'Lock Screen', keywords: 'pin security' }
  ];
  assert.equal(filterCommandItems(items, '').length, 2);
  assert.equal(filterCommandItems(items, 'massal').length, 1);
  assert.equal(filterCommandItems(items, 'pin')[0].label, 'Lock Screen');
});

test('auto-reply business-hours schedule handles normal and overnight spans', () => {
  const disabled = sanitizeAutoReplySchedule({ enabled: false });
  assert.equal(isWithinBusinessHours(disabled, new Date('2026-12-27T02:00:00')), true);

  const daySched = sanitizeAutoReplySchedule({
    enabled: true,
    mode: 'inside',
    start: '09:00',
    end: '17:00',
    days: [1, 2, 3, 4, 5]
  });
  // 2026-12-28 is Monday
  assert.equal(isWithinBusinessHours(daySched, new Date('2026-12-28T10:30:00')), true);
  assert.equal(isWithinBusinessHours(daySched, new Date('2026-12-28T20:00:00')), false);
  // 2026-12-27 is Sunday
  assert.equal(isWithinBusinessHours(daySched, new Date('2026-12-27T11:00:00')), false);

  const afterHours = { ...daySched, mode: 'outside' };
  assert.equal(isWithinBusinessHours(afterHours, new Date('2026-12-28T20:00:00')), true);
  assert.equal(isWithinBusinessHours(afterHours, new Date('2026-12-28T10:30:00')), false);

  const overnight = sanitizeAutoReplySchedule({
    enabled: true,
    mode: 'inside',
    start: '22:00',
    end: '06:00',
    days: [1] // Monday night into Tuesday morning
  });
  assert.equal(isWithinBusinessHours(overnight, new Date('2026-12-28T23:30:00')), true);
  assert.equal(isWithinBusinessHours(overnight, new Date('2026-12-29T04:00:00')), true);
  assert.equal(isWithinBusinessHours(overnight, new Date('2026-12-29T12:00:00')), false);
});

test('computePhoneSetOp computes diff, intersect, union, and onlyB accurately', () => {
  const a = '08123456789\n628111111111\n628222222222';
  const b = '628123456789\n628333333333';
  assert.deepEqual(computePhoneSetOp(a, b, 'diff', '62').result, ['628111111111', '628222222222']);
  assert.deepEqual(computePhoneSetOp(a, b, 'intersect', '62').result, ['628123456789']);
  assert.equal(computePhoneSetOp(a, b, 'union', '62').result.length, 4);
  assert.deepEqual(computePhoneSetOp(a, b, 'onlyB', '62').result, ['628333333333']);
});

test('splitLongMessage splits cleanly with prefixes without losing text', () => {
  const para = 'Halo dunia ini adalah pesan panjang yang perlu dipecah menjadi beberapa bagian.';
  const text = `${para}\n\n${para}\n\n${para}`;
  const parts = splitLongMessage(text, 120, true);
  assert.ok(parts.length >= 2);
  assert.match(parts[0], /^\(1\/\d+\) /);
  assert.deepEqual(splitLongMessage('pendek', 200, true), ['pendek']);
  assert.deepEqual(splitLongMessage('   ', 200, true), []);
});

test('spintax analyzer, unknown vars, and deterministic risk scoring work accurately', () => {
  assert.equal(countSpintaxCombinations('{Halo|Hai} {Bapak|Ibu|Kak}'), 6);
  const samples = generateSpintaxSamples('{Halo|Hai} {A|B}', 4);
  assert.ok(samples.length >= 2 && samples.length <= 4);
  assert.deepEqual(findUnknownTemplateVars('Halo {nama}, order {kode_unik} siap!'), ['{kode_unik}']);

  const clean = analyzeMessageRisk('{Halo|Hai} {nama}, berikut jadwal kami hari {hari}.');
  assert.equal(clean.level, 'low');
  assert.equal(clean.spintaxCombos, 2);

  const risky = analyzeMessageRisk('PROMO HEBOH GILA BESAR BESARAN!!!! BELI SEKARANG JUGA JANGAN SAMPAI KETINGGALAN!!!! {unclosed {foo} https://a.com https://b.com https://c.com');
  assert.equal(risky.level, 'high');
  assert.ok(risky.warnings.includes('unbalanced_braces'));
  assert.ok(risky.warnings.includes('unknown_vars'));
  assert.ok(risky.warnings.includes('high_caps'));
  assert.ok(risky.warnings.includes('many_links'));
});

test('transformText, cleanTrackingParamsInText, extractEntitiesFromText, sortContacts, and buildWaMeLink work cleanly', () => {
  assert.equal(transformText('Halo', 'bold'), '*Halo*');
  assert.equal(transformText('Halo', 'italic'), '_Halo_');
  assert.equal(transformText('Halo', 'strike'), '~Halo~');
  assert.equal(transformText('code', 'mono'), '`code`');
  assert.equal(transformText('*Halo* _dunia_', 'strip'), 'Halo dunia');
  assert.equal(transformText('a\nb\na', 'dedup'), 'a\nb');
  assert.equal(transformText('c\na\nb', 'sort'), 'a\nb\nc');
  assert.equal(transformText('  hi \n\n there  ', 'trim'), 'hi\nthere');
  assert.equal(transformText('hello world', 'title'), 'Hello World');

  const dirty = 'Cek https://example.com/item?id=10&utm_source=wa&fbclid=xyz&gclid=999 sekarang!';
  assert.equal(cleanTrackingParamsInText(dirty), 'Cek https://example.com/item?id=10 sekarang!');

  const entities = extractEntitiesFromText('Link https://xenowa.dev, email cs@xenowa.dev, telp 0812-3456-7890 #promo #diskon', '62');
  assert.deepEqual(entities.urls, ['https://xenowa.dev']);
  assert.deepEqual(entities.emails, ['cs@xenowa.dev']);
  assert.deepEqual(entities.phones, ['6281234567890']);
  assert.deepEqual(entities.hashtags, ['#promo', '#diskon']);

  const sorted = sortContacts([
    { name: 'Zara', phone: '6282', role: 'Member' },
    { name: 'Budi', phone: '6281', role: 'Admin' },
    { name: 'Andi', phone: '6283', role: 'Member' }
  ], 'role_admin');
  assert.equal(sorted[0].name, 'Budi');
  assert.equal(sortContacts(sorted, 'name_asc')[0].name, 'Andi');
  assert.equal(sortContacts(sorted, 'name_desc')[0].name, 'Zara');
  assert.equal(sortContacts(sorted, 'phone_asc')[0].phone, '6281');

  assert.equal(buildWaMeLink('0812-3456-789', 'Halo gan', '62'), 'https://wa.me/628123456789?text=Halo%20gan');
  assert.equal(buildWaMeLink('0812-3456-789', '', '62'), 'https://wa.me/628123456789');
  assert.equal(buildWaMeLink('123'), '');
});
