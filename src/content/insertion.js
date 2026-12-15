(() => {
  const S = globalThis.Salli;
  /** Verify that the same unsatisfied occurrence still exists in the same text. */
  function planInsertion(current, previous, match, expression, settings) {
    if (current !== previous || !S.expressions.includes(expression)) return null;
    const fresh = S.detect(current, settings).find(item => item.start === match.start &&
      item.end === match.end && item.text === match.text);
    if (!fresh || fresh.expansion) return null;
    const following = current.slice(match.end);
    const spaceAfter = following && !/^[\s.,!?;:،؛؟…)\]}»”’'–—-]/u.test(following) ? ' ' : '';
    return { offset: match.end, value: ' ' + expression + spaceAfter };
  }
  function restoreOffset(offset, plan) {
    const end = plan.end ?? plan.offset;
    if (offset < plan.offset) return offset;
    if (offset < end) return plan.offset + Math.min(offset - plan.offset, plan.value.length);
    return offset + plan.value.length - (end - plan.offset);
  }
  function edit(editor, settings, makePlan, automatic = false, explicit = false) {
    const active = document.activeElement;
    if (!(active === editor || editor.contains(active) || active?.localName === 'salli-overlay') ||
        S.editorFor(editor, settings) !== editor) return false;
    if (!automatic || explicit) editor.focus({ preventScroll: true });
    if (!(document.activeElement === editor || editor.contains(document.activeElement)) ||
        S.editorFor(editor, settings) !== editor) return false;
    const state = S.snapshot(editor);
    const plan = makePlan(state.text);
    if (!plan) return false;
    const editEnd = plan.end ?? plan.offset;
    const expected = state.text.slice(0, plan.offset) + plan.value + state.text.slice(editEnd);
    if (!state.runs) {
      // Chromium can truncate insertText to fit maxlength. Refuse the entire edit instead.
      if (editor.maxLength >= 0 && expected.length > editor.maxLength) return false;
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const direction = editor.selectionDirection;
      editor.setSelectionRange(plan.offset, editEnd);
      // Chromium's native insertText path participates in undo and dispatches input.
      try { document.execCommand('insertText', false, plan.value); } catch { /* check actual outcome below */ }
      const success = editor.value === expected;
      if (success || editor.value === state.text) {
        editor.setSelectionRange(success ? restoreOffset(start, plan) : start,
          success ? restoreOffset(end, plan) : end, direction);
      }
      return success;
    }
    const selection = document.getSelection();
    if (!selection) return false;
    let range;
    let savedSelection;
    if (automatic) {
      // Replacing across formatting nodes could delete markup with the abbreviation.
      const run = state.runs.find(item => item.start <= plan.offset && editEnd <= item.end);
      if (!run) return false;
      range = document.createRange();
      range.setStart(run.node, plan.offset - run.start);
      range.setEnd(run.node, editEnd - run.start);
      const toOffset = (node, offset) => {
        const run = state.runs.find(item => item.node === node);
        return run ? run.start + offset : null;
      };
      savedSelection = [toOffset(selection.anchorNode, selection.anchorOffset),
        toOffset(selection.focusNode, selection.focusOffset)];
      if (savedSelection.includes(null)) return false;
    } else range = S.rangeAt(state, plan.offset);
    if (!range || !editor.contains(range.startContainer)) return false;
    const old = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    selection.removeAllRanges();
    selection.addRange(range);
    try { document.execCommand('insertText', false, plan.value); } catch { /* offer clipboard fallback */ }
    const updated = S.snapshot(editor);
    const success = updated.text === expected;
    if (success && savedSelection) {
      const [anchor, focus] = savedSelection.map(offset => S.rangeAt(updated, restoreOffset(offset, plan)));
      if (anchor && focus) selection.setBaseAndExtent(anchor.startContainer, anchor.startOffset,
        focus.startContainer, focus.startOffset);
    }
    if (!success && old && editor.contains(old.commonAncestorContainer) && updated.text === state.text) {
      selection.removeAllRanges();
      selection.addRange(old);
    }
    return success;
  }
  function insert(editor, previous, match, expression, settings) {
    return edit(editor, settings, current => planInsertion(current, previous, match, expression, settings));
  }
  function replaceAbbreviation(editor, previous, match, settings, explicit = false) {
    const { offset, end } = match.expansion;
    return edit(editor, settings, current => {
      if (current !== previous) return null;
      const fresh = S.abbreviationEdit(current, settings, match);
      return fresh?.offset === offset && fresh.end === end ? fresh : null;
    }, true, explicit);
  }
  Object.assign(S, { planInsertion, insert, replaceAbbreviation, restoreOffset });
})();
