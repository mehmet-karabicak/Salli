const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');
require('../src/content/insertion.js');
const S = globalThis.Salli;

const automatic = S.clean({ autoExpand: true, preferred: S.full });
function expand(text, settings = automatic, range = { start: 0, end: text.length }) {
  return S.findExpansions(text, settings, range).reverse().reduce((current, { expansion }) =>
    current.slice(0, expansion.offset) + expansion.value + current.slice(expansion.end), text);
}

for (const [text, expected] of [
  ['Our Prophet PBUH ', 'Our Prophet صلى الله عليه وسلم '],
  ['The Prophet pBuH,', 'The Prophet صلى الله عليه وسلم,'],
  ['Hz. Muhammed SAV.', 'Hz. Muhammed صلى الله عليه وسلم.'],
  ['Hz. Muhammed SAVS!', 'Hz. Muhammed صلى الله عليه وسلم!'],
  ['Our Prophet SAW ', 'Our Prophet صلى الله عليه وسلم '],
  ['Our Prophet SAWS.', 'Our Prophet صلى الله عليه وسلم.'],
  ['Our Prophet (SAW); the Prophet (SAWS)', 'Our Prophet صلى الله عليه وسلم; the Prophet صلى الله عليه وسلم'],
  ['قال النبي ص ', 'قال النبي ص '],
  ['قال الرسول (ص)', 'قال الرسول (ص)'],
  ['وَبِنَبِيِّنَا ص،', 'وَبِنَبِيِّنَا ص،'],
  ['فنبينا ص؛', 'فنبينا ص؛'],
  ['The Prophet(PBUH),', 'The Prophet صلى الله عليه وسلم,'],
  ['The Prophet (pbuh)teachings', 'The Prophet صلى الله عليه وسلم teachings'],
  ['Hz. Muhammed (SAV), Hazreti Muhammed (SAVS)', 'Hz. Muhammed صلى الله عليه وسلم, Hazreti Muhammed صلى الله عليه وسلم'],
  ['🙂 Prophet Muhammad’s PBUH  companions', '🙂 Prophet Muhammad’s صلى الله عليه وسلم  companions'],
  ['the Prophet Moses (PBUH)', 'the Prophet Moses صلى الله عليه وسلم'],
  ['النبي موسى ص،', 'النبي موسى ص،'],
  ['Prophet Noah PBUH; حضرت محمد (ص)', 'Prophet Noah صلى الله عليه وسلم; حضرت محمد (ص)']
]) {
  test('expands ' + text, () => {
    assert.equal(expand(text), expected);
    assert.equal(expand(text, S.clean({ autoExpand: true, preferred: S.full, abbreviations: false, strict: true })), expected);
  });
}

test('waits for a real trailing boundary or a completed pair of parentheses', () => {
  for (const text of ['Our Prophet PBUH', 'Our Prophet SAW', 'Our Prophet SAWS', 'Our Prophet (SAW',
    'Hz. Muhammed SAV', 'Hz. Muhammed SAVS', 'Hz. Muhammed (SAV',
    'Hz. Muhammed (SAV ', 'النبي ص', 'النبي صَ', 'النبي صادق', 'النبي (صادق)']) {
    assert.equal(expand(text), text);
  }
});

test('ignores isolated abbreviations, lowercase SAV, unrelated names, and existing expressions', () => {
  for (const text of ['PBUH ', 'SAV SAVS SAW SAWS ', 'ص ', 'The Prophet sav ', 'Hz. Muhammed savs ', 'Hz. Muhammed Sav ',
    'Our Prophet saw his companions.', 'Our Prophet saws ', 'Our Prophet (saw)', 'Our Prophet SaW ',
    'The Prophet (sav)', 'Muhammad PBUH ', 'a prophet PBUH ', 'a prophet Moses PBUH ',
    'الرسول صلى الله عليه وسلم', 'The Prophet ﷺ', 'Our Prophet PBUH ﷺ', 'Our Prophet (PBUH) صلى الله عليه وسلم',
    'The Prophet. PBUH ', 'The Prophet\nPBUH ', 'النبي صباح الخير']) {
    assert.equal(expand(text), text);
  }
});

test('limits replacement to the new abbreviation or its completion boundary', () => {
  const text = 'Our Prophet PBUH. Hz. Muhammed SAVS! end';
  assert.equal(expand(text, automatic, { start: text.indexOf('!'), end: text.indexOf('!') + 1 }),
    'Our Prophet PBUH. Hz. Muhammed صلى الله عليه وسلم! end');
  assert.equal(expand(text, automatic, { start: text.indexOf('end'), end: text.length }), text);
});

test('the automatic setting is independent of ordinary reminders and language settings', () => {
  const text = 'Our Prophet PBUH ';
  assert.equal(S.defaults.autoExpand, false);
  assert.equal(expand(text, S.clean({ autoExpand: false })), text);
  assert.equal(expand(text, S.clean({ en: false, autoExpand: true })), text);
  assert.equal(S.detect('Our Prophet', S.clean({ autoExpand: false })).length, 1);
});

test('automatic Latin replacements use the preferred expression', () => {
  assert.equal(expand('Our Prophet PBUH ', S.clean({ autoExpand: true })), 'Our Prophet ﷺ ');
});

test('completed abbreviations offer a marker at their end and replace the token on activation', () => {
  for (const [text, token] of [['قال الرسول ص ', 'ص'], ['قال الرسول (ص)', '(ص)'], ['Our Prophet PBUH ', 'PBUH']]) {
    const [match] = S.detect(text);
    const start = text.indexOf(token);
    assert.equal(match.markerEnd, start + token.length);
    for (const preferred of S.expressions) {
      const plan = S.abbreviationEdit(text, S.clean({ preferred }), match);
      assert.equal(plan.offset, start);
      assert.equal(plan.end, match.markerEnd);
      assert.equal(plan.value, preferred);
    }
  }
  assert.deepEqual(S.detect('قال الرسول ص'), []);
  assert.equal(S.detect('قال الرسول صباحا')[0].expansion, undefined);
  const [saw] = S.detect('Our Prophet saw a sign.');
  assert.equal(saw.markerEnd, undefined);
  assert.equal(saw.end, 'Our Prophet'.length);
});

test('range replacement retains selection before, within and after the edit', () => {
  const plan = { offset: 10, end: 14, value: S.full };
  assert.equal(S.restoreOffset(7, plan), 7);
  assert.equal(S.restoreOffset(12, plan), 12);
  assert.equal(S.restoreOffset(14, plan), 10 + S.full.length);
  assert.equal(S.restoreOffset(18, plan), 14 + S.full.length);
});
