(() => {
  const S = globalThis.Salli;
  const sensitive = /(?:^|[^a-z])(?:pass(?:word|code)?|pwd|otp|one[-_\s]+time(?:[-_\s]+code)?|2fa|mfa|pin|cvv|cvc|cc|card|credit|debit|payment|iban|routing|bank|auth(?:entication)?|verification|security|email|phone|tel|username|login|token)(?:$|[^a-z])/i;
  function editorFor(target, settings) {
    if (!(target instanceof HTMLElement)) return null;
    let editor = target.closest('input, textarea');
    if (!editor && target.isContentEditable) {
      editor = target;
      while (editor.parentElement?.isContentEditable) editor = editor.parentElement;
    }
    if (!editor?.isConnected || editor.matches(':disabled, [readonly], [aria-readonly="true"]') ||
        editor.closest('[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"]') ||
        !editor.getClientRects().length || getComputedStyle(editor).visibility !== 'visible') return null;
    if (editor instanceof HTMLInputElement &&
        (!settings.singleLine || !(editor.type === 'text' || editor.type === 'search' && settings.search))) return null;
    if (!settings.search && (editor.getAttribute('role') === 'searchbox' || editor.closest('[role="search"]'))) return null;
    const hints = [editor.id, editor.getAttribute('name'), editor.getAttribute('autocomplete'),
      editor.getAttribute('aria-label'), editor.getAttribute('placeholder'), editor.getAttribute('inputmode'),
      editor.getAttribute('data-salli-ignore'),
      ...Array.from(editor.labels ?? [], label => label.textContent.slice(0, 160))];
    // Inspect only field metadata, never neighboring form values.
    if (editor.closest('[data-salli-ignore]') || hints.some(value =>
      value && sensitive.test(value.replace(/([a-z])([A-Z])/g, '$1 $2')))) return null;
    return editor;
  }

  const block = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|DIV|DL|DT|DD|FIGCAPTION|FIGURE|FOOTER|H[1-6]|HEADER|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/;
  /** Build a bounded text snapshot and retain DOM positions for visible text runs. */
  function snapshot(editor) {
    if (!editor.isContentEditable) return { text: editor.value };
    let text = '';
    let nodesSeen = 0;
    let unsupported = false;
    const runs = [];
    const newline = () => { if (text && !text.endsWith('\n')) text += '\n'; };
    function walk(parent, depth) {
      for (const node of parent.childNodes) {
        if (++nodesSeen > 5000 || depth > 100 || text.length > S.MAX_TEXT) {
          unsupported = true;
          return;
        }
        if (node.nodeType === Node.TEXT_NODE && node.length) {
          runs.push({ node, start: text.length, end: text.length + node.length });
          text += node.data;
        } else if (node instanceof HTMLElement && !node.matches('script, style, template, [hidden], [aria-hidden="true"]')) {
          if (!node.isContentEditable) {
            // Embedded widgets must break phrase matching across their boundary.
            text += '\ufffc';
            continue;
          }
          if (node.tagName === 'BR') text += '\n';
          else {
            const isBlock = block.test(node.tagName);
            if (isBlock) newline();
            walk(node, depth + 1);
            if (isBlock) newline();
          }
        }
        if (unsupported) return;
      }
    }
    walk(editor, 0);
    return unsupported ? { text: '' } : { text, runs };
  }
  function rangeAt(state, offset) {
    const run = state.runs?.find(item => item.start < offset && offset <= item.end) ??
      state.runs?.find(item => item.start === offset);
    if (!run?.node.isConnected || offset - run.start > run.node.length) return null;
    const range = document.createRange();
    range.setStart(run.node, offset - run.start);
    range.collapse(true);
    return range;
  }

  const mirrorProperties = ['font', 'fontKerning', 'fontFeatureSettings', 'fontVariationSettings',
    'letterSpacing', 'lineHeight', 'wordSpacing', 'textTransform', 'textIndent', 'textAlign',
    'direction', 'tabSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'overflowWrap', 'wordBreak', 'whiteSpace', 'unicodeBidi'];
  function coordinates(editor, state, surface, locate) {
    if (state.runs) {
      locate(offset => rangeAt(state, offset)?.getBoundingClientRect());
      return;
    }
    const bounds = editor.getBoundingClientRect();
    if (editor.offsetWidth && Math.abs(bounds.width - editor.offsetWidth) > 2) {
      locate(() => null);
      return;
    }
    const style = getComputedStyle(editor);
    const mirror = document.createElement('div');
    for (const property of mirrorProperties) mirror.style[property] = style[property];
    const single = editor instanceof HTMLInputElement;
    Object.assign(mirror.style, {
      position: 'fixed', visibility: 'hidden', pointerEvents: 'none', boxSizing: 'border-box',
      left: (bounds.left + editor.clientLeft - editor.scrollLeft) + 'px',
      top: (bounds.top + editor.clientTop - editor.scrollTop +
        (single ? Math.max(0, (editor.clientHeight - (parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2) -
          parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / 2) : 0)) + 'px',
      width: editor.clientWidth + 'px',
      whiteSpace: single || editor.wrap === 'off' ? 'pre' : 'pre-wrap',
      overflowWrap: single ? 'normal' : 'break-word'
    });
    if (style.direction === 'rtl' && single) mirror.dir = 'rtl';
    const node = document.createTextNode(state.text + '\u200b');
    mirror.append(node);
    surface.append(mirror);
    try {
      const range = document.createRange();
      locate(offset => {
        range.setStart(node, offset);
        range.collapse(true);
        return range.getBoundingClientRect();
      });
    } finally { mirror.remove(); }
  }
  Object.assign(S, { editorFor, snapshot, rangeAt, coordinates });
})();
