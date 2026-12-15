(() => {
  const S = globalThis.Salli;
  if (S.running) {
    S.refreshAccess();
    return;
  }
  S.running = true;
  const DEBOUNCE_MS = 200;
  const MAX_REMINDERS = 30;
  let settings = S.clean();
  let editor, state, previous, lastSettings, records = [], dismissed = [], composing = false;
  let beforeEdit, beforeComposition, editing = false, failed = [];
  let timer, frame, activeListeners;
  let permissionGeneration = 0;
  let access = false;
  const enabledHere = () => access && settings.enabled && !settings.excluded.includes(location.hostname);
  const overlay = new S.Reminder(
    match => {
      dismissed.push(match);
      render(true);
      editor?.focus({ preventScroll: true });
    },
    match => {
      if (!editor || !enabledHere() || composing) return;
      if (match.expansion) {
        if (!S.replaceAbbreviation(editor, previous, match, settings, true)) return settings.preferred;
        render(true);
        return;
      }
      // Use the live preference even if this marker was rendered before it changed.
      const expression = settings.preferred;
      if (!S.insert(editor, previous, match, expression, settings)) return expression;
      render(true);
    }
  );

  const observer = new MutationObserver(changes => {
    if (!editor?.isConnected || S.editorFor(editor, settings) !== editor) {
      setEditor(null);
      return;
    }
    if (changes.some(change => editor.contains(change.target))) requestScan();
    else requestPosition();
  });
  const resize = new ResizeObserver(() => requestPosition());

  function requestPosition() {
    if (frame || !editor || !overlay.markers?.length) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (editor?.isConnected && state) overlay.position(editor, state);
    });
  }
  function requestScan() {
    clearTimeout(timer);
    if (!composing) timer = setTimeout(render, DEBOUNCE_MS);
  }
  function changedRange(before, after) {
    let start = 0, suffix = 0;
    const length = Math.min(before.length, after.length);
    while (start < length && before[start] === after[start]) start++;
    while (suffix < length - start &&
        before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;
    return { start, end: after.length - suffix };
  }
  function expandEditedAbbreviations(target, current, before) {
    if (before.length > S.MAX_TEXT || current.text.length > S.MAX_TEXT) return current;
    const candidates = S.findExpansions(current.text, settings, changedRange(before, current.text));
    for (const match of candidates.slice(0, MAX_REMINDERS).reverse()) {
      if (target !== editor || composing || !enabledHere()) break;
      const oldText = current.text;
      editing = true;
      let success;
      try { success = S.replaceAbbreviation(target, oldText, match, settings); }
      finally { editing = false; }
      current = S.snapshot(target);
      if (!success) {
        if (current.text !== oldText) {
          failed = [];
          break;
        }
        failed.push(match);
        continue;
      }
      const delta = current.text.length - oldText.length;
      failed = failed.map(item => ({ ...item, start: item.start + delta, end: item.end + delta,
        markerEnd: item.markerEnd + delta,
        expansion: { ...item.expansion, offset: item.expansion.offset + delta, end: item.expansion.end + delta } }));
    }
    return current;
  }
  /** Preserve dismissals in unchanged prefixes and suffixes of the text. */
  function rebaseDismissals(current) {
    if (previous == null || previous === current || !dismissed.length) return;
    const { start: prefix, end } = changedRange(previous, current);
    const delta = current.length - previous.length;
    dismissed = dismissed.flatMap(match => {
      if (match.end <= prefix) return [match];
      if (match.start >= end - delta) {
        return [{ ...match, start: match.start + delta, end: match.end + delta }];
      }
      return [];
    });
  }
  function render(force = false) {
    if (!editor || !enabledHere() || composing) return;
    if (S.editorFor(editor, settings) !== editor) { setEditor(null); return; }
    state = S.snapshot(editor);
    const before = beforeEdit;
    beforeEdit = undefined;
    if (!settings.autoExpand || state.text !== previous) failed = [];
    if (before !== undefined && settings.autoExpand && before !== state.text &&
        (document.activeElement === editor || editor.contains(document.activeElement))) {
      const target = editor;
      const updated = expandEditedAbbreviations(target, state, before);
      if (editor !== target || !enabledHere() || composing) return;
      state = updated;
      force = true;
    }
    if (previous !== state.text || lastSettings !== settings) {
      rebaseDismissals(state.text);
      previous = state.text;
      lastSettings = settings;
      records = S.detect(state.text, settings);
      force = true;
    }
    if (!force && overlay.host.isConnected) return;
    const shown = [...records.filter(match => !failed.some(item => item.start === match.start)), ...failed]
      .sort((a, b) => a.start - b.start).filter(match => !dismissed.some(item =>
      item.start === match.start && item.end === match.end && item.text === match.text));
    overlay.render(shown.slice(0, MAX_REMINDERS), settings);
    requestPosition();
  }
  function setEditor(next) {
    if (editor === next) return;
    clearTimeout(timer);
    observer.disconnect();
    resize.disconnect();
    overlay.clear();
    editor = next;
    state = undefined;
    previous = undefined;
    beforeEdit = beforeComposition = undefined;
    failed = [];
    records = [];
    dismissed = [];
    composing = false;
    if (!editor) return;
    const attributes = ['disabled', 'readonly', 'contenteditable', 'hidden', 'aria-hidden',
      'aria-readonly', 'aria-disabled', 'inert', 'type', 'autocomplete', 'class', 'style',
      'id', 'name', 'role', 'aria-label', 'placeholder', 'inputmode', 'data-salli-ignore'];
    observer.observe(editor, { attributes: true, attributeFilter: attributes,
      childList: editor.isContentEditable, subtree: editor.isContentEditable, characterData: editor.isContentEditable });
    // Observe the ancestor chain directly to detect removal without scanning the page.
    for (let parent = editor.parentElement; parent; parent = parent.parentElement) {
      observer.observe(parent, { childList: true, attributes: true, attributeFilter: attributes });
    }
    resize.observe(editor);
    requestScan();
  }
  function handleInput(event) {
    if (editing) return;
    const next = S.editorFor(event.target, settings);
    if (!next) return;
    setEditor(next);
    if (event.isComposing) {
      composing = true;
      overlay.clear();
      return;
    }
    if (event.isTrusted && /^(?:history|delete)/.test(event.inputType)) beforeEdit = undefined;
    // Old markers cannot target changed text. Rebuild once typing settles.
    overlay.clear();
    requestScan();
  }
  function synchronize() {
    if (!enabledHere()) {
      activeListeners?.abort();
      activeListeners = null;
      setEditor(null);
      return;
    }
    if (!activeListeners) {
      activeListeners = new AbortController();
      const options = { capture: true, signal: activeListeners.signal };
      document.addEventListener('focusin', event => {
        if (event.target !== overlay.host) setEditor(S.editorFor(event.target, settings));
      }, options);
      document.addEventListener('focusout', event => {
        if (event.relatedTarget === overlay.host) return;
        // Chrome can report the body during a focus transition into a shadow tree.
        setTimeout(() => {
          if (!enabledHere()) return;
          const focus = document.activeElement;
          if (focus !== overlay.host && focus !== editor && !editor?.contains(focus)) {
            setEditor(S.editorFor(focus, settings));
          }
        }, 0);
      }, options);
      document.addEventListener('input', handleInput, options);
      document.addEventListener('beforeinput', event => {
        if (event.isComposing || editing) return;
        const next = S.editorFor(event.target, settings);
        if (!next) return;
        setEditor(next);
        if (event.isTrusted) {
          if (settings.autoExpand && event.inputType?.startsWith('insert') && !composing) {
            beforeEdit ??= S.snapshot(next).text;
          } else if (/^(?:history|delete)/.test(event.inputType)) {
            beforeEdit = undefined;
          }
        }
        // Some editors cancel beforeinput and write the replacement value themselves.
        // Read it after dispatch even when the browser never emits an input event.
        requestScan();
      }, options);
      document.addEventListener('compositionstart', event => {
        const next = S.editorFor(event.target, settings);
        if (!next) return;
        setEditor(next);
        beforeComposition = event.isTrusted && settings.autoExpand ? beforeEdit ?? S.snapshot(next).text : undefined;
        beforeEdit = undefined;
        composing = true;
        clearTimeout(timer);
        overlay.clear();
      }, options);
      document.addEventListener('compositionend', event => {
        if (S.editorFor(event.target, settings) !== editor) return;
        composing = false;
        beforeEdit = beforeComposition;
        beforeComposition = undefined;
        requestScan();
      }, options);
      document.addEventListener('pointerdown', event => {
        if (!event.composedPath().includes(overlay.host)) overlay.close();
      }, options);
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && overlay.panel) overlay.close(true);
        if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey &&
            event.code === 'KeyS' && !event.isComposing) {
          const first = overlay.markers?.find(({ button }) => !button.hidden);
          if (!first) return;
          event.preventDefault();
          first.button.focus({ preventScroll: true });
        }
      }, options);
      window.addEventListener('scroll', requestPosition, { ...options, passive: true });
      window.addEventListener('resize', requestPosition, options);
      window.visualViewport?.addEventListener('resize', requestPosition, options);
      window.visualViewport?.addEventListener('scroll', requestPosition, options);
    }
    if (document.activeElement !== overlay.host) setEditor(S.editorFor(document.activeElement, settings));
    render(true);
  }
  S.refreshAccess = async () => {
    const generation = ++permissionGeneration;
    const granted = await chrome.runtime.sendMessage({ type: 'salli-access' }).catch(() => false);
    if (generation !== permissionGeneration) return;
    access = granted === true;
    synchronize();
  };
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === 'salli-permissions') {
      access = false;
      synchronize();
      S.refreshAccess();
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const keys = Object.keys(changes).filter(key => Object.hasOwn(S.defaults, key));
    if (!keys.length) return;
    if (keys.length === 1 && keys[0] === 'preferred') {
      settings.preferred = S.preferredExpression(changes.preferred.newValue);
      overlay.close();
      return;
    }
    settings = S.clean({ ...settings, ...Object.fromEntries(keys.map(key => [key, changes[key].newValue])) });
    synchronize();
  });
  S.read().then(value => { settings = value; return S.refreshAccess(); }).catch(() => {});
})();
