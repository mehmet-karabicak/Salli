# Architecture

Salli is a Manifest V3 extension with a toolbar popup, an options page, an event-driven service worker, and content scripts that run in Chrome’s isolated world. No runtime module loaders or bundling are required.

```mermaid
flowchart LR
  UI[Toolbar and options] --> P[Chrome website grants]
  UI --> S[Local preferences]
  P --> W[Service worker]
  W --> C[Registered content scripts]
  S --> C
  E[Focused editor] --> A[Editor adapter]
  A --> D[Local detector]
  D --> R[Shadow DOM reminder]
  R -->|Explicit insert| I[Native browser editing]
  I --> E
```

## Loading and permissions

`manifest.json` requests `storage`, `scripting`, and `activeTab`. The toolbar uses temporary active-tab visibility to decide whether it can offer a persistent host grant for the current HTTP(S) site. The options page can request broad HTTP(S) access in response to a user action. Access grants and excluded hostnames serve different purposes. An exclusion pauses reminders on a granted hostname. Revoking a Chrome grant takes away script access.

The worker reconciles its dynamic registration on installation, startup and permission events. It serializes registration changes to avoid duplicate registrations. A toolbar grant can also attach the scripts to the currently open tab. Other open pages may need a reload. The worker answers permission checks by looking at the browser-provided sender URL. It never receives editor snapshots. On permission removal, it contacts already-open content scripts so they can discard state and recheck access. Only top-level HTTP(S) pages are registered. [Chrome scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting) · [Chrome permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions)

The registration lists classic scripts in dependency order. Each module uses a private function scope and exports a small set of functions on the isolated-world `Salli` object. A bootstrap guard keeps repeat attachment from creating duplicate listeners. Extension UI pages use ordered deferred scripts. Tests load the same classic files in Node.

## Preferences

`settings.js` validates and supplies defaults on every read, including partial or older preferences. It also supplies the same two insertion choices to both settings surfaces. The service worker migrates an unsupported stored preference to ﷺ on update. Settings pages and content scripts subscribe to local-storage changes. A preference-only change updates the value used by existing markers without rebuilding them. Content scripts check their website permission before attaching editor listeners. The options page stores literal custom detection and exception lists, limited to 40 entries of up to 120 characters per list.

## Detection and offsets

`languages/patterns.js` defines conservative, extended and standalone literals for each language, plus complete and abbreviated honorifics. `detector.js` compiles escaped literals from the enabled packs. It applies Unicode word boundaries and a bounded set of common apostrophe-led Turkish suffixes. English and Arabic titles can include a following known prophet name so the reference ends after the name. The Arabic pack allows an attached conjunction and preposition on reference phrases, including the contraction لِ + ال → لل. The matched span includes the prefix. Literal alternation favors specific phrases. Across packs, overlap clusters keep the longest occurrence and consider whether that occurrence already has an honorific before displaying any reminder.

Normalization folds selected Arabic and Persian letter variants, removes Arabic diacritics and tatwīl, folds apostrophe variants, handles Turkish dotted and dotless I, and collapses whitespace. For each normalized UTF-16 code unit, parallel arrays identify its start and end in the original string. A removed trailing mark extends the previous unit’s span. A multi-unit code point maps to the complete original code point. Offsets therefore match both JavaScript slices and HTML editing APIs.

Honorific detection checks a bounded window immediately after each reference, stops at a blank line, allows common wrappers and separators, and matches expressions on word boundaries. Bare lowercase “saw” can be an English verb, so undotted SAW requires uppercase or an enclosing wrapper. Strict mode keeps reminders beside common abbreviations. The Unicode folds are deliberately narrow to reduce false positives and preserve the direct offset mapping.

For English, after selecting the longest reference, the detector extends its span through an attached apostrophe-s at a word boundary. The original-offset map keeps straight or curly apostrophes and original capitalization. The detector skips other attached endings such as apostrophe-d and apostrophe-ll. Apostrophe-s can also mean “is” or “has,” so those identical spellings stay attached to the reference. The same mapped end drives marker placement, insertion, and honorific detection.

## Editor lifecycle and geometry

Document-level focus, input, and composition listeners discover supported fields, including dynamically created editors. The adapter checks the input type, editability, visibility and identifying metadata before reading a value. It snapshots native controls directly and maps contenteditable text runs to DOM offsets, using separators for block boundaries and embedded widgets.

A debounce of 200 ms keeps detection away from the typing path. A capturing `beforeinput` listener schedules a read after sites have handled the edit. Some sites cancel the browser event and set the field value directly, which can skip both the normal `input` event and DOM mutations. The normal `input` handler shares the debounce and continues to invalidate markers promptly. Composition events still pause scanning. The active snapshot and previous detection results are reused if text and settings are unchanged. A scoped MutationObserver tracks the editor and its ancestor chain. A ResizeObserver and scroll events trigger animation-frame-coalesced position updates. The editor cap is 30,000 UTF-16 code units, and contenteditable traversal also has node and depth limits. Leaving the editor releases observers, reminders and the snapshot.

A closed Shadow DOM attached outside the editable content holds the transparent marker buttons. A hidden mirror renders a real text range in native controls using the field’s metrics and scroll offsets. For contenteditable fields, a collapsed DOM Range locates the end of the match. When geometry is unavailable, markers fall back to the editor edge. The asterisk never enters the editor DOM or value.

## Explicit insertion

Click, Enter, and Space activate the same native button and use the current saved expression. Insertion rechecks the editor, permission state, snapshot, offsets, and whether an honorific now satisfies the reference. The native browser `insertText` editing command lets Chromium manage the edit, dispatch `input`, and maintain the undo stack when supported. It is used deliberately because direct value assignment or replacing rich-editor markup can break the site’s model and undo history. Native inputs have their selection restored using edit-adjusted offsets. Rich editors keep the native caret after a successful insertion. When an insertion fails and the marker remains active, a small nonmodal panel offers to copy the chosen expression.

Right-click opens a secondary panel with a single **Dismiss** action. Delete dismisses a focused marker directly. Dismissals last while the editor remains active. Edits wholly before or after a dismissed occurrence can move or preserve its offset. Editing inside a reference releases the dismissal.

## Automatic expansion

The same reference detector supplies candidates. A separate case-sensitive check reads the original text after each reference. Bare abbreviations need a following whitespace or punctuation character. Balanced parentheses provide their own completion boundary. The range covers the abbreviation and its matching parentheses, and Salli skips replacement when a full expression already follows.

The content script tracks a short-lived snapshot from trusted editing events and checks the changed range after the debounce. Opening an editor, changing settings, and undoing or redoing an edit leave existing abbreviations alone. IME composition gates expansion until it ends. Automatic replacements use the native editing path, with explicit ranges applied from right to left. The adapter preserves the active selection when it can map it safely and declines rich-text replacements that cross formatting nodes. A failed replacement leaves a marker for the occurrence.

## Limits and data boundaries

The worker and toolbar use site information for permission management. Only the content script handles text, and it keeps the active editor state in memory. No custom phrases are executed as code. The permission interface cannot precisely describe every editor’s behavior, so the implementation favors skipping unsupported contexts and refusing stale edits.
