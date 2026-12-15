const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/content/detector.js');

const { normalize } = globalThis.Salli;
test('maps trailing marks, surrogate pairs and repeated whitespace', () => {
  const original = '🙂  رَسـوُلُ';
  const mapped = normalize(original);
  assert.equal(mapped.text, '🙂 رسول');
  assert.deepEqual(mapped.starts, [0, 0, 2, 4, 6, 8, 10]);
  assert.deepEqual(mapped.ends, [2, 2, 4, 6, 8, 10, 12]);
  assert.equal(original.slice(mapped.starts[3], mapped.ends[6]), 'رَسـوُلُ');
});
test('normalizes Persian yeh, kaf and nonjoining characters', () => {
  assert.equal(normalize('پیامبر ا‌کرم').text, 'پيامبر اكرم');
});
test('retains special Turkish casing and folds apostrophes', () => {
  assert.equal(normalize('İ I Allah’ın', 'tr').text, "i ı allah'ın");
});
test('sanitizes defaults, appearance, custom lists and site keys', () => {
  const S = globalThis.Salli;
  const result = S.clean({ color: '#a1b2c3', size: 50, en: true, tr: 'false',
    phrases: [' foo ', 'foo', 12], excluded: ['HTTPS://Example.com/path', 'file:///tmp', '*.example.com'] });
  assert.equal(result.color, '#a1b2c3');
  assert.equal(result.size, S.defaults.size);
  assert.equal(result.tr, true);
  assert.deepEqual(result.phrases, ['foo']);
  assert.deepEqual(result.excluded, ['example.com']);
});

test('validates exactly two insertion preferences and defaults to the ligature', () => {
  const S = globalThis.Salli;
  assert.deepEqual(S.expressions, ['ﷺ', 'صلى الله عليه وسلم']);
  assert.equal(S.clean().preferred, 'ﷺ');
  for (const preferred of S.expressions) assert.equal(S.clean({ preferred }).preferred, preferred);
  for (const preferred of ['PBUH', 'Peace and blessings be upon him', '', null]) {
    assert.equal(S.clean({ preferred }).preferred, 'ﷺ');
  }
});

test('migrates an older preference in stored settings and leaves valid values intact', async t => {
  const S = globalThis.Salli;
  const stored = { preferred: 'Peace and blessings be upon him', excluded: ['example.com'] };
  const set = t.mock.fn(async values => Object.assign(stored, values));
  globalThis.chrome = { storage: { local: { get: async () => ({ ...stored }), set } } };
  t.after(() => { delete globalThis.chrome; });
  await S.migratePreference();
  assert.deepEqual(stored, { preferred: 'ﷺ', excluded: ['example.com'] });
  stored.preferred = S.full;
  await S.migratePreference();
  assert.equal(stored.preferred, S.full);
  assert.equal(set.mock.callCount(), 1);
});
