(() => {
  const S = globalThis.Salli ??= {};
  const expressions = Object.freeze(['ﷺ', 'صلى الله عليه وسلم']);
  const preferredExpression = value => expressions.includes(value) ? value : expressions[0];
  const defaults = {
    enabled: true, preferred: expressions[0], en: true, ar: true, tr: true, fa: true,
    theme: 'system', singleLine: true, search: false, extended: false,
    standalone: false, abbreviations: true, autoExpand: false, strict: false, phrases: [], exceptions: [],
    color: '#dc2626', size: 16, marker: 'inline', animation: false, excluded: []
  };
  function clean(raw = {}) {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const value = raw[key];
      if (typeof defaults[key] === 'boolean' && typeof value === 'boolean') result[key] = value;
      if (Array.isArray(defaults[key]) && Array.isArray(value)) {
        result[key] = [...new Set(value.filter(item => typeof item === 'string')
          .map(item => key === 'excluded' ? hostname(item) : item.trim().slice(0, 120))
          .filter(Boolean))].slice(0, key === 'excluded' ? 500 : 40);
      }
    }
    if (['system', 'light', 'dark'].includes(raw.theme)) result.theme = raw.theme;
    if (['inline', 'badge'].includes(raw.marker)) result.marker = raw.marker;
    if (typeof raw.color === 'string' && /^#[a-f0-9]{6}$/i.test(raw.color)) result.color = raw.color;
    if (Number.isInteger(raw.size) && raw.size >= 12 && raw.size <= 24) result.size = raw.size;
    result.preferred = preferredExpression(raw.preferred);
    return result;
  }
  function hostname(value) {
    try {
      const url = new URL(value.includes('://') ? value.trim() : 'https://' + value.trim());
      return /^https?:$/.test(url.protocol) && !url.username && !url.password &&
        !url.hostname.includes('*') ? url.hostname : '';
    } catch { return ''; }
  }
  const read = async () => clean(await chrome.storage.local.get(Object.keys(defaults)));
  const write = values => {
    const validated = clean(values);
    return chrome.storage.local.set(Object.fromEntries(Object.keys(values)
      .filter(key => Object.hasOwn(defaults, key)).map(key => [key, validated[key]])));
  };
  async function setSite(host, enabled) {
    const { excluded } = await read();
    const next = excluded.filter(item => item !== host);
    if (!enabled) next.unshift(host);
    return write({ excluded: next });
  }
  async function migratePreference() {
    const { preferred } = await chrome.storage.local.get('preferred');
    if (preferred !== undefined && !expressions.includes(preferred)) {
      await write({ preferred: defaults.preferred });
    }
  }
  Object.assign(S, { defaults, clean, read, write, hostname, setSite, expressions,
    preferredExpression, migratePreference, symbol: expressions[0], full: expressions[1] });
})();
