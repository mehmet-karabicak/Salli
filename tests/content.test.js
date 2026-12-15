const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');

const content = readFileSync(join(__dirname, '../src/content/content.js'), 'utf8');

test('detects edits made by a canceled beforeinput without an input event', async () => {
  const listeners = new Map();
  const timers = new Map();
  const editor = { value: '', isConnected: true };
  let timerId = 0;
  let reminders = [];
  const runScans = () => {
    for (const [id, callback] of timers) {
      timers.delete(id);
      callback();
    }
  };
  class Reminder {
    host = { isConnected: false };
    clear() { reminders = []; }
    render(matches) { reminders = Array.from(matches); }
  }
  class Observer {
    observe() {}
    disconnect() {}
  }
  const settings = Salli.clean({ autoExpand: true });
  runInNewContext(content, {
    Salli: {
      ...Salli, Reminder, read: async () => settings,
      editorFor: target => target === editor ? editor : null,
      snapshot: target => ({ text: target.value }),
      replaceAbbreviation(target, snapshot, match) {
        assert.equal(target.value, snapshot);
        const { offset, end, value } = match.expansion;
        target.value = snapshot.slice(0, offset) + value + snapshot.slice(end);
        return true;
      }
    },
    document: { activeElement: editor, addEventListener: (type, callback) => listeners.set(type, callback) },
    window: { addEventListener() {} },
    location: { hostname: 'example.test' },
    chrome: {
      runtime: { sendMessage: async () => true, onMessage: { addListener() {} } },
      storage: { onChanged: { addListener() {} } }
    },
    AbortController, MutationObserver: Observer, ResizeObserver: Observer,
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); }
  });
  await new Promise(setImmediate);
  runScans();
  assert.deepEqual(reminders, []);

  const event = { target: editor, isComposing: false, defaultPrevented: false };
  listeners.get('beforeinput')(event);
  // A site listener cancels the default edit and assigns a transliterated value.
  event.defaultPrevented = true;
  editor.value = 'النبي ﷺ؛ فَنَبِيُّنَا';
  runScans();
  assert.deepEqual(reminders.map(match => match.text), ['فَنَبِيُّنَا']);

  listeners.get('compositionstart')({ target: editor });
  listeners.get('beforeinput')({ target: editor, isComposing: true });
  editor.value = 'ونبينا';
  runScans();
  assert.deepEqual(reminders, []);
  listeners.get('compositionend')({ target: editor });
  runScans();
  assert.deepEqual(reminders.map(match => match.text), ['ونبينا']);

  listeners.get('compositionstart')({ target: editor, isTrusted: true });
  listeners.get('beforeinput')({ target: editor, isTrusted: true, isComposing: true, inputType: 'insertCompositionText' });
  editor.value = 'Our Prophet PBUH ';
  runScans();
  assert.equal(editor.value, 'Our Prophet PBUH ');
  listeners.get('compositionend')({ target: editor, isTrusted: true });
  runScans();
  assert.equal(editor.value, 'Our Prophet ﷺ ');

  listeners.get('beforeinput')({ target: editor, isTrusted: true, inputType: 'historyUndo' });
  editor.value = 'Our Prophet PBUH ';
  listeners.get('input')({ target: editor, isTrusted: true, inputType: 'historyUndo' });
  runScans();
  assert.equal(editor.value, 'Our Prophet PBUH ');
});
