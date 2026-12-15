const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');
require('../src/content/insertion.js');
const S = globalThis.Salli;

const apply = (text, expression, index = 0) => {
  const plan = S.planInsertion(text, text, S.detect(text)[index], expression, S.defaults);
  assert.ok(plan);
  return text.slice(0, plan.offset) + plan.value + text.slice(plan.offset);
};

test('preserves surrounding text and whitespace', () => {
  assert.equal(apply('The Prophet Muhammad   taught us.', 'ﷺ'), 'The Prophet Muhammad ﷺ   taught us.');
});
test('leaves punctuation in place', () => {
  assert.equal(apply('The Messenger of Allah, and others.', 'ﷺ'), 'The Messenger of Allah ﷺ, and others.');
});
test('refuses stale snapshots, including offsets with identical text', () => {
  const text = 'Prophet Muhammad teaches patience';
  const match = S.detect(text)[0];
  assert.equal(S.planInsertion('Prophet Muhammad teaches charity', text, match, 'ﷺ', S.defaults), null);
  assert.equal(S.planInsertion(text, text, { ...match, end: match.end + 1 }, 'ﷺ', S.defaults), null);
});
test('refuses duplicate insertions even with pre-existing valid offsets', () => {
  const text = 'Prophet Muhammad';
  const match = S.detect(text)[0];
  assert.equal(S.planInsertion(text + ' ﷺ', text + ' ﷺ', match, 'ﷺ', S.defaults), null);
});
test('strict mode uses replacement for a complete abbreviation', () => {
  const text = 'Prophet Muhammad (PBUH)';
  const settings = S.clean({ strict: true });
  const match = S.detect(text, settings)[0];
  assert.equal(S.planInsertion(text, text, match, 'PBUH', settings), null);
  assert.equal(S.planInsertion(text, text, match, 'ﷺ', settings), null);
  assert.deepEqual(match.expansion, { offset: 17, end: text.length, value: 'ﷺ', manualOnly: false });
});
test('accepts either Arabic expression and rejects the former English insertion option', () => {
  const text = 'Prophet Muhammad';
  assert.equal(apply(text, S.symbol), 'Prophet Muhammad ﷺ');
  assert.equal(apply(text, S.full), 'Prophet Muhammad صلى الله عليه وسلم');
  assert.equal(S.planInsertion(text, text, S.detect(text)[0], 'Peace and blessings be upon him', S.defaults), null);
});

test('inserts after a definite English title before punctuation', () => {
  assert.equal(apply('🙂 Our Messenger, we read.', S.symbol), '🙂 Our Messenger ﷺ, we read.');
});

for (const expression of S.expressions) {
  test('places ' + expression + ' after the original English apostrophe and s', () => {
    const examples = [
      ["The Prophet's", ' teachings'],
      ['The Prophet’s', ' teachings'],
      ["Our Prophet's", ' life'],
      ["Prophet Muhammad's", ' companions'],
      ["The Messenger of Allah's", ' words'],
      ['🙂 THE PROPHET’S', ',  as written']
    ];
    for (const [title, rest] of examples) {
      assert.equal(apply(title + rest, expression), title + ' ' + expression + rest);
    }
  });
}

test('inserts at the original offset after attached Arabic prefixes and trailing tashkīl', () => {
  const text = '🙂 قال لِلنَّبِيِّ، ثم تابع.';
  const [match] = S.detect(text);
  assert.equal(match.start, text.indexOf('لِ'));
  assert.equal(match.end, text.indexOf('،'));
  assert.equal(apply(text, S.full), '🙂 قال لِلنَّبِيِّ صلى الله عليه وسلم، ثم تابع.');
});

for (const expression of S.expressions) {
  test('inserts ' + expression + ' on independently detected titles after an existing ﷺ', () => {
    const titles = ['النبي', 'الرسول', 'نبينا', 'فنبينا', 'ونبينا', 'فَنَبِيُّنَا'];
    let text = 'النبي ﷺ' + titles.join('؛ ');
    for (const title of titles) {
      const [match] = S.detect(text);
      assert.equal(match.text, title);
      assert.equal(text.slice(match.start, match.end), title);
      text = apply(text, expression);
    }
    assert.equal(text, 'النبي ﷺ' + titles.map(title => title + ' ' + expression).join('؛ '));
    assert.deepEqual(S.detect(text), []);
  });
}
test('targets only the explicitly selected occurrence', () => {
  assert.equal(apply('Prophet Muhammad and Prophet Muhammad.', 'ﷺ', 1),
    'Prophet Muhammad and Prophet Muhammad ﷺ.');
});
test('inserts after Arabic diacritics and Turkish suffixes', () => {
  assert.equal(apply('قال رَسُولُ اللَّهِ إنما', S.full), 'قال رَسُولُ اللَّهِ صلى الله عليه وسلم إنما');
  assert.equal(apply('Hz. Muhammed’in adı', 'ﷺ'), 'Hz. Muhammed’in ﷺ adı');
});
