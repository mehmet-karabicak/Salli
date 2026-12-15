const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');
const S = globalThis.Salli;
const find = (text, changes) => S.detect(text, S.clean(changes));

const fixtures = [
  ['English without an expression', 'The Prophet Muhammad taught us.', ['The Prophet Muhammad']],
  ['ligature', 'Prophet Muhammad ﷺ', []],
  ['English abbreviation', 'Prophet Muhammad PBUH', []],
  ['complete written English expression', 'Prophet Muhammad (May Allah send peace and blessings upon him).', []],
  ['English casing', 'THE MESSENGER OF ALLAH', ['THE MESSENGER OF ALLAH']],
  ['multiple in one sentence', 'Prophet Mohammed met the Messenger of Allah', ['Prophet Mohammed', 'the Messenger of Allah']],
  ['multiple paragraphs', 'Prophet Mohammad\n\nThe Prophet of Islam', ['Prophet Mohammad', 'The Prophet of Islam']],
  ['local honorific only', 'Prophet Muhammad ﷺ taught us. Prophet Muhammad also encouraged patience.', ['Prophet Muhammad']],
  ['standalone conservative', 'Muhammad and Mohamed', []],
  ['standalone opt-in', 'Muhammad and Mohamed', ['Muhammad'], { standalone: true }],
  ['Arabic', 'قال رسول الله إنما الأعمال', ['رسول الله']],
  ['Arabic with diacritics', 'رَسُولُ اللَّهِ', ['رَسُولُ اللَّهِ']],
  ['Arabic with tatwīl', 'رســـول اللــه', ['رســـول اللــه']],
  ['Arabic expression with marks', 'رسول الله صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', []],
  ['Turkish', 'Hz. Muhammed Mustafa ve Efendimiz Muhammed', ['Hz. Muhammed Mustafa', 'Efendimiz Muhammed']],
  ['Turkish casing', 'ALLAH’IN RESULÜ ve PEYGAMBERİMİZ', ['ALLAH’IN RESULÜ', 'PEYGAMBERİMİZ']],
  ['Turkish suffix', "Allah'ın Resulü’nün ve Hz. Muhammedʼe", ["Allah'ın Resulü’nün", 'Hz. Muhammedʼe']],
  ['Turkish expression', 'Hz. Muhammed (S.A.V.) ve Peygamberimiz Aleyhissalâtü vesselâm', []],
  ['Persian', 'حضرت محمد مصطفی و پیامبر گرامی اسلام', ['حضرت محمد مصطفی', 'پیامبر گرامی اسلام']],
  ['Persian variants', 'پيامبر اكرم و پيامبر اسلام', ['پيامبر اكرم', 'پيامبر اسلام']],
  ['Persian abbreviation offers a replacement reminder', 'حضرت محمد (ص)', ['حضرت محمد']],
  ['overlap', 'محمد رسول الله', ['محمد رسول الله']],
  ['overlap with satisfied longest', 'محمد رسول الله ﷺ', []],
  ['parenthesized abbreviation', 'Prophet Muhammad [S.A.W.]', []],
  ['punctuation and whitespace', '“Prophet\n   Muhammad,” [peace be upon him]', []],
  ['empty', '', []],
  ['very long input cap', ' '.repeat(S.MAX_TEXT) + 'Prophet Muhammad', []],
  ['long supported input', 'ordinary text '.repeat(1800) + 'Prophet Muhammad', ['Prophet Muhammad']],
  ['emoji before a reference', '👩🏽‍💻 Prophet Muhammad!', ['Prophet Muhammad']],
  ['beginning and end', 'Prophet Muhammad; Prophet Muhammad', ['Prophet Muhammad', 'Prophet Muhammad']],
  ['custom literal punctuation', 'Envoy (X+Y) and Envoy XYY', ['Envoy (X+Y)'], { phrases: ['Envoy (X+Y)'] }],
  ['custom exception', 'Prophet Muhammad [with love + respect]', [], { exceptions: ['with love + respect'] }],
  ['other prophets and substrings', 'Prophet Moses, Prophet Isa, النبي عيسى, Peygamber Musa, xProphet Muhammadxyz',
    ['Prophet Moses', 'Prophet Isa', 'النبي عيسى']],
  ['strict abbreviations', 'Prophet Muhammad (PBUH)', ['Prophet Muhammad'], { strict: true }],
  ['abbreviation recognition off', 'Prophet Muhammad (SAW)', ['Prophet Muhammad'], { abbreviations: false }],
  ['strict and custom short preference', 'Prophet Muhammad (PBUH)', ['Prophet Muhammad'], { strict: true, preferred: 'PBUH' }],
  ['former English option still recognized in text', 'Prophet Muhammad (Peace and blessings be upon him)', []],
  ['written Persian expression', 'حضرت محمد صلی الله علیه و آله وسلم', []],
  ['written transliteration', 'Prophet Muhammad Sallallahu alayhi wa sallam', []],
  ['abbreviation requires context and boundary', 'Prophet Muhammad sawmill. Prophet Muhammad said PBUH.', ['Prophet Muhammad', 'Prophet Muhammad']],
  ['bare lowercase saw is a verb', 'Prophet Muhammad saw his companions.', ['Prophet Muhammad']],
  ['later uppercase SAW does not suppress a lowercase verb', 'Our Prophet saw a sign. Our Prophet SAW.', ['Our Prophet'], { autoExpand: true }],
  ['wrapped legacy saw can suppress a reminder without automatic expansion', 'Our Prophet [saw]', []],
  ['honorific does not cross paragraphs', 'Prophet Muhammad\n\nﷺ', ['Prophet Muhammad']],
  ['language disabled', 'Prophet Muhammad and رسول الله', ['رسول الله'], { en: false }],
  ['extended opt-in', 'المصطفى', ['المصطفى'], { extended: true }],
  ['English definite default titles', 'the prophet and THE MESSENGER; Our Prophet and our messenger',
    ['the prophet', 'THE MESSENGER', 'Our Prophet', 'our messenger']],
  ['Arabic definite default titles', 'قال النبي والرسول ونبينا ورسولنا',
    ['النبي', 'والرسول', 'ونبينا', 'ورسولنا']],
  ['unprefixed Arabic titles', 'النبي الرسول نبينا رسولنا', ['النبي', 'الرسول', 'نبينا', 'رسولنا']],
  ['Arabic titles with tashkīl', 'قال النَّبِيّ والرَّسُولُ', ['النَّبِيّ', 'والرَّسُولُ']],
  ['Arabic attached conjunctions and prepositions', 'والنبي والرسول بالنبي للرسول فَلِلنَّبِيِّ وبِرَسولنا كَالنبي',
    ['والنبي', 'والرسول', 'بالنبي', 'للرسول', 'فَلِلنَّبِيِّ', 'وبِرَسولنا', 'كَالنبي']],
  ['existing expressions after short titles', 'the Prophet ﷺ; our messenger (PBUH); وَالنَّبِيُّ ﷺ؛ لِلرَّسُولِ صلى الله عليه وسلم', [], { autoExpand: true }],
  ['built-in long form remains recognized with an attached Latin letter', 'Prophet Muhammad صلى الله عليه وسلمs', []],
  ['built-in long form remains recognized with an attached Arabic letter', 'قال الرسول صلى الله عليه وسلمس', []],
  ['symbol remains recognized with an attached letter', 'Prophet Muhammad ﷺs', []],
  ['a neighboring salawat ligature forms a boundary on both sides', 'النبيﷺوالرسول؛ نبيناﷺفَنَبِيُّنَا',
    ['والرسول', 'فَنَبِيُّنَا']],
  ['longer titles take precedence', 'the Prophet Muhammad; the Messenger of Allah; وَالنَّبِيُّ مُحَمَّدٌ؛ نبينا الكريم',
    ['the Prophet Muhammad', 'the Messenger of Allah', 'وَالنَّبِيُّ مُحَمَّدٌ', 'نبينا الكريم']],
  ['longer titles with existing expressions', 'the Prophet Muhammad ﷺ; والنبي محمد صلى الله عليه وسلم', []],
  ['explicit English other prophets', 'the Prophet Moses; our messenger (Jesus); OUR PROPHET Abraham; the messenger Noah',
    ['the Prophet Moses', 'our messenger (Jesus)', 'OUR PROPHET Abraham', 'the messenger Noah']],
  ['explicit Arabic other prophets', 'النبي موسى؛ وبالنَّبيِّ إِبْرَاهِيمَ؛ الرسول (عيسى)؛ النبي الكريم نوح',
    ['النبي موسى', 'وبالنَّبيِّ إِبْرَاهِيمَ', 'الرسول (عيسى)', 'النبي الكريم نوح']],
  ['explicit other prophet does not hide a nearby independent reference', 'the Prophet Moses and the Prophet ﷺ; والنبي موسى ثم الرسول',
    ['the Prophet Moses', 'والنبي موسى', 'الرسول']],
  ['indefinite titles and standalone names remain excluded', 'a prophet; a messenger; Muhammad; نبي؛ رسول؛ ونبي؛ برسول؛ محمد', []],
  ['does not match titles embedded in words', 'xThe Prophet; the Prophetic; our messengers; وبالنبيين؛ كالرسولية؛ تبالنبي؛ نبيناكم', []],
  ['straight English possessive', "The Prophet's teachings", ["The Prophet's"]],
  ['curly English possessive', 'The Prophet’s teachings', ['The Prophet’s']],
  ['possessive after Our Prophet', "Our Prophet's life", ["Our Prophet's"]],
  ['possessive after Prophet Muhammad', "Prophet Muhammad's companions", ["Prophet Muhammad's"]],
  ['possessive after The Messenger of Allah', "The Messenger of Allah's words", ["The Messenger of Allah's"]],
  ['ligature after English possessive', "The Prophet's ﷺ teachings", []],
  ['full salawat after English possessive', "The Prophet's صلى الله عليه وسلم teachings", []],
  ['all-uppercase possessive and adjacent salawat', "THE PROPHET’Sﷺ teachings", []],
  ['other attached contractions do not split references',
    "The Prophet’d speak. The Messenger of Allah'll speak. Prophet Muhammad've spoken.", []],
  ['incomplete boundary and unrelated prefixes are excluded',
    "The Prophet'something. The Prophet’s2. XThe Prophet's.", []],
  ['closing quotation mark is not part of the title', '‘The Prophet’ was mentioned.', ['The Prophet']],
  ['explicit other prophets include possessive suffixes', "the Prophet Moses’s teachings", ['the Prophet Moses’s']],
  ['names alone and indefinite titles stay excluded', 'Moses, Jesus, a prophet Moses and a messenger Noah', []],
  ['Turkish grammatical endings still retain their full span',
    "Hz. Muhammed'den ve Allah’ın Resulü’nün ve Hz. Muhammed’e ﷺ", ["Hz. Muhammed'den", 'Allah’ın Resulü’nün']],
  ['unknown Turkish endings are not split', "Hz. Muhammed'xyz", []]
];
for (const [label, input, expected, settings] of fixtures) {
  test(label, () => assert.deepEqual(find(input, settings).map(match => match.text), expected));
}
test('reports original UTF-16 offsets and language independently', () => {
  const input = '🙂 Prophet Muhammad ﷺ. قال رَسُولُ اللَّهِ:';
  const [match] = find(input);
  assert.equal(match.start, input.indexOf('رَ'));
  assert.equal(match.end, input.indexOf(':'));
  assert.equal(match.language, 'ar');
  assert.equal(input.slice(match.start, match.end), 'رَسُولُ اللَّهِ');
});

test('applies possessive handling to every default English phrase and title', () => {
  for (const phrase of [...S.languages.en.phrases, ...S.languages.en.titles]) {
    const title = phrase.toUpperCase() + '’S';
    const text = '🙂 ' + title + '  teachings';
    const [match] = find(text);
    assert.equal(match.start, '🙂 '.length, title);
    assert.equal(match.end, text.indexOf('  '), title);
    assert.equal(match.text, title);
  }
});
