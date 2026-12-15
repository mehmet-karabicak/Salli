(() => {
  const S = globalThis.Salli;
  const removable = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200c-\u200f\u2066-\u2069]/u;
  const variants = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ی': 'ي',
    'ک': 'ك', '’': "'", '‘': "'", 'ʼ': "'", '＇': "'", 'â': 'a', 'û': 'u', 'î': 'i' };
  const word = String.raw`[\p{L}\p{M}\p{N}_]`;
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Normalize each code point, mapping normalized UTF-16 units to original spans. */
  function normalize(original, language = 'en', trackOffsets = true) {
    let text = '';
    const starts = [], ends = [];
    let start = 0;
    for (const char of original) {
      const end = start + char.length;
      if (removable.test(char)) {
        // A trailing mark belongs to the preceding visible character.
        if (trackOffsets && ends.length) ends[ends.length - 1] = end;
      } else if (/\s/u.test(char) && text.endsWith(' ')) {
        if (trackOffsets) ends[ends.length - 1] = end;
      } else {
        const lower = char === 'I' && language === 'tr' ? 'ı'
          : char === 'İ' ? 'i' : char.toLowerCase();
        const piece = /\s/u.test(char) ? ' ' : variants[lower] ?? lower;
        text += piece;
        if (trackOffsets) {
          for (let unit = 0; unit < piece.length; unit++) {
            starts.push(start);
            ends.push(end);
          }
        }
      }
      start = end;
    }
    return { text, starts, ends };
  }

  const literal = (phrase, language) => escape(normalize(phrase, language).text);
  const turkishSuffix = "'(?:[dt][ae]n?|[yn]?[aeıiuü]|n[ıiuü]n|[ıiuü]n|l[ae])";
  function arabicReference(phrase) {
    // لِ + ال contracts to لل, while بِ, كَ and a leading وَ or فَ attach normally.
    if (phrase.startsWith('ال')) return '(?:[وف]?(?:[بك]?' + phrase + '|ل' + phrase.slice(1) + '))';
    return '[وف]?[بكل]?' + phrase;
  }
  let lastSettings, compiled;
  function compile(settings) {
    if (lastSettings === settings) return compiled;
    lastSettings = settings;
    const packs = Object.entries(S.languages).filter(([id]) => settings[id]).map(([id, data]) => {
      const references = [...data.phrases, ...(settings.extended ? data.extended : [])];
      const phrases = references.map(phrase => ({ phrase, attached: id === 'ar' }));
      for (const phrase of data.titles ?? []) phrases.push({ phrase, attached: id === 'ar', title: true });
      if (settings.standalone) {
        for (const phrase of data.names) phrases.push({ phrase });
      }
      return [id, phrases, data.titleNames];
    });
    if (settings.phrases.length) packs.push(['custom', settings.phrases.map(phrase => ({ phrase }))]);
    // The salawat ligature is a Unicode letter, but can separate adjacent references.
    const before = '(?:(?<!' + word + ')|(?<=ﷺ))';
    const after = '(?:(?!' + word + ')|(?=ﷺ))';
    const shortAllowed = settings.abbreviations && !settings.strict;
    const shortValues = S.honorifics.short.map(value => normalize(value).text);
    const expressions = [...S.honorifics.full, ...settings.exceptions.filter(value =>
      shortAllowed || !shortValues.includes(normalize(value).text))].filter(value => value !== S.symbol);
    const alternation = items => [...new Set(items.map(value => literal(value)))].filter(Boolean)
      .sort((a, b) => b.length - a.length).join('|');
    const decorations = "^[\\s,‘’“”\"'\\[\\](){}\\u00ab\\u00bb:–—-]*";
    // Both built-in expressions count as complete even if the next word touches them.
    const builtInHonor = 'ﷺ|' + literal(S.full);
    compiled = {
      packs: packs.map(([id, phrases, titleNames]) => {
        const names = titleNames ? alternation(titleNames) : '';
        const namedTitle = names
          ? '(?: (?:(?:' + names + ')' + after + '|\\((?:' + names + ')\\)))?'
          : '';
        const alternatives = phrases.map(entry => ({ ...entry, value: literal(entry.phrase, id) }))
          .filter(entry => entry.value).sort((a, b) => b.value.length - a.value.length)
          .map(({ value, attached, title }) => (attached ? arabicReference(value) : value) + (title ? namedTitle : ''));
        if (id === 'en' && names) alternatives.push('(?<!\\ba |\\ban )(?:prophet|messenger) (?:' + names + ')');
        const suffix = id === 'tr' ? '(?:' + turkishSuffix + ")?(?!'" + word + ')' : '';
        return [id, alternatives.length ? new RegExp(before + '(?:' + alternatives.join('|') + ')' + suffix + after, 'gu') : null];
      }),
      honor: new RegExp(decorations + '(?:' + builtInHonor + '|(?:' + alternation(expressions) + ')' + after + ')', 'u'),
      fullHonor: new RegExp(decorations + '(?:' + builtInHonor + '|(?:' +
        alternation(S.honorifics.full.filter(value => value !== S.symbol)) + ')' + after + ')', 'u'),
      short: new RegExp(decorations + '(' + alternation(S.honorifics.short) + ')' + after, 'u'),
      contextualSaw: new RegExp(decorations +
        "(?:SAWS?" + after + "|[(\\[{\"'“‘]\\s*[Ss][Aa][Ww]\\s*[)\\]}\"'”’])", 'u'),
      englishEnding: new RegExp("('s)" + after + "|'" + word, 'uy'),
      shortAllowed
    };
    return compiled;
  }
  const MAX_TEXT = 30000;
  /** Find recognized occurrences in an editor snapshot. Offsets are UTF-16. */
  function references(original, settings) {
    if (typeof original !== 'string' || !original || original.length > MAX_TEXT) return [];
    const { packs, honor, short, contextualSaw, englishEnding, shortAllowed } = compile(settings);
    const base = normalize(original);
    const results = [];
    for (const [language, pattern] of packs) {
      if (!pattern) continue;
      const source = language === 'tr' ? normalize(original, 'tr') : base;
      for (const match of source.text.matchAll(pattern)) {
        const start = source.starts[match.index];
        let normalizedEnd = match.index + match[0].length;
        if (language === 'en') {
          // Check the ending only after choosing the longest reference. Reject other
          // attached endings so insertion cannot split a contraction or partial word.
          englishEnding.lastIndex = normalizedEnd;
          const ending = englishEnding.exec(source.text);
          if (ending) {
            if (!ending[1]) continue;
            normalizedEnd = englishEnding.lastIndex;
          }
        }
        const end = source.ends[normalizedEnd - 1];
        const following = original.slice(end, end + 260).split(/\r?\n[^\S\r\n]*\r?\n/, 1)[0];
        // Bare lowercase "saw" can be an English verb. Require casing or a wrapper.
        const nearby = normalize(following, 'en', false).text;
        const abbreviation = short.exec(nearby);
        const hasAbbreviation = Boolean(abbreviation && (
          abbreviation[1] !== 'saw' && abbreviation[1] !== 'saws' ||
          contextualSaw.test(following)));
        results.push({ start, end, text: original.slice(start, end), language,
          satisfied: honor.test(nearby) || shortAllowed && hasAbbreviation, hasAbbreviation });
      }
    }
    results.sort((a, b) => a.start - b.start || b.end - a.end);
    // Overlap clusters keep the longest reference, including satisfied matches.
    const unique = [];
    let winner, through = 0;
    for (const entry of results) {
      if (!winner || entry.start >= through) {
        if (winner) unique.push(winner);
        winner = entry;
        through = entry.end;
      } else {
        through = Math.max(through, entry.end);
        if (entry.end - entry.start > winner.end - winner.start) winner = entry;
      }
    }
    if (winner) unique.push(winner);
    return unique;
  }
  function detect(original, settings = S.defaults) {
    return references(original, settings).flatMap(entry => {
      const expansion = abbreviationEdit(original, settings, entry);
      if (expansion && (expansion.manualOnly || !settings.autoExpand || !entry.satisfied)) {
        return [{ ...entry, markerEnd: expansion.end, expansion }];
      }
      return entry.satisfied ? [] : [entry];
    });
  }
  const abbreviation = '(?:[Pp][Bb][Uu][Hh]|SA[VW]S?|ص)';
  const abbreviationProbe = new RegExp(abbreviation, 'u');
  const completedAbbreviation = new RegExp(
    '^([^\\S\\r\\n]*)(\\(' + abbreviation + '\\)|(?:' +
    abbreviation + ')(?=[\\s\\p{P}]))', 'u');
  const nextIsWord = new RegExp('^' + word, 'u');

  function abbreviationEdit(original, settings, reference) {
    if (original.slice(reference.start, reference.end) !== reference.text) return null;
    const following = original.slice(reference.end, reference.end + 260);
    const match = completedAbbreviation.exec(following);
    if (!match || !match[1] && !match[2].startsWith('(')) return null;
    const offset = reference.end + match[1].length;
    const end = offset + match[2].length;
    const tail = following.slice(match[0].length);
    if (compile(settings).fullHonor.test(normalize(tail.split(/\r?\n[^\S\r\n]*\r?\n/, 1)[0], 'en', false).text)) return null;
    const leading = match[1] ? '' : ' ';
    const trailing = nextIsWord.test(tail) ? ' ' : '';
    return { offset, end, value: leading + settings.preferred + trailing, manualOnly: match[2].includes('ص') };
  }

  /** Return only completed abbreviations whose text or completion boundary was edited. */
  function findExpansions(original, settings, changed) {
    if (!settings.autoExpand || !changed || !original || original.length > MAX_TEXT) return [];
    // Allow up to six units for a wrapped abbreviation beside the changed boundary.
    if (!abbreviationProbe.test(original.slice(Math.max(0, changed.start - 6), changed.end + 6))) return [];
    return references(original, settings).flatMap(reference => {
      if (reference.end >= changed.end || reference.end < changed.start - 260) return [];
      const expansion = abbreviationEdit(original, settings, reference);
      if (!expansion || expansion.manualOnly) return [];
      const completionEnd = expansion.end + (original[expansion.end - 1] === ')' ? 0 : 1);
      return changed.start < completionEnd && changed.end > expansion.offset
        ? [{ ...reference, markerEnd: expansion.end, expansion }] : [];
    });
  }
  Object.assign(S, { normalize, detect, findExpansions, abbreviationEdit, MAX_TEXT });
})();
