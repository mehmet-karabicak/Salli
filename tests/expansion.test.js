const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');
require('../src/content/insertion.js');
const S = globalThis.Salli;

function expand(text, settings = S.defaults, range = { start: 0, end: text.length }) {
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
  ['قال النبي ص ', 'قال النبي صلى الله عليه وسلم '],
  ['قال الرسول (ص)', 'قال الرسول صلى الله عليه وسلم'],
  ['وَبِنَبِيِّنَا ص،', 'وَبِنَبِيِّنَا صلى الله عليه وسلم،'],
  ['فنبينا ص؛', 'فنبينا صلى الله عليه وسلم؛'],
  ['The Prophet(PBUH),', 'The Prophet صلى الله عليه وسلم,'],
  ['The Prophet (pbuh)teachings', 'The Prophet صلى الله عليه وسلم teachings'],
  ['Hz. Muhammed (SAV), Hazreti Muhammed (SAVS)', 'Hz. Muhammed صلى الله عليه وسلم, Hazreti Muhammed صلى الله عليه وسلم'],
  ['🙂 Prophet Muhammad’s PBUH  companions', '🙂 Prophet Muhammad’s صلى الله عليه وسلم  companions'],
  ['the Prophet Moses (PBUH)', 'the Prophet Moses صلى الله عليه وسلم'],
  ['النبي موسى ص،', 'النبي موسى صلى الله عليه وسلم،'],
  ['Prophet Noah PBUH; حضرت محمد (ص)', 'Prophet Noah صلى الله عليه وسلم; حضرت محمد صلى الله عليه وسلم']
]) {
  test('expands ' + text, () => {
    assert.equal(expand(text), expected);
    assert.equal(expand(text, S.clean({ preferred: S.full, abbreviations: false, strict: true })), expected);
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
  assert.equal(expand(text, S.defaults, { start: text.indexOf('!'), end: text.indexOf('!') + 1 }),
    'Our Prophet PBUH. Hz. Muhammed صلى الله عليه وسلم! end');
  assert.equal(expand(text, S.defaults, { start: text.indexOf('end'), end: text.length }), text);
});

test('the automatic setting is independent of ordinary reminders and language settings', () => {
  const text = 'Our Prophet PBUH ';
  assert.equal(S.defaults.autoExpand, true);
  assert.equal(expand(text, S.clean({ autoExpand: false })), text);
  assert.equal(expand(text, S.clean({ en: false })), text);
  assert.equal(S.detect('Our Prophet', S.clean({ autoExpand: false })).length, 1);
});

test('range replacement retains selection before, within and after the edit', () => {
  const plan = { offset: 10, end: 14, value: S.full };
  assert.equal(S.restoreOffset(7, plan), 7);
  assert.equal(S.restoreOffset(12, plan), 12);
  assert.equal(S.restoreOffset(14, plan), 10 + S.full.length);
  assert.equal(S.restoreOffset(18, plan), 14 + S.full.length);
});
