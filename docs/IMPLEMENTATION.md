# Salli 0.1.3 implementation report

For the 0.2.0 beta candidate and current QA results, see the [release report](../release/RELEASE-REPORT.md).

## Automatic abbreviation expansion

The default-on **Automatically expand abbreviations** setting enables replacement of completed PBUH, uppercase SAV and SAVS, and standalone ص, including parenthesized forms. The output is always صلى الله عليه وسلم. Click-to-insert reminders still use the separate expression preference. Automatic edits require a trusted edit in the active editor, respect IME composition, and use a bounded check immediately following a reference. Existing full salawat suppress expansion. A replacement that cannot safely fit or preserve formatting leaves a reminder and preserves the abbreviation.

References can name other prophets. Known names stay in the matched span so the reminder or expansion follows the complete reference. Standalone and indefinite references retain their existing safeguards.

## English possessives

English references now include an attached apostrophe-s in their original-text span. The marker, insertion, and honorific check all use the same end offset, so “The Prophet’s teachings” becomes “The Prophet’s ﷺ teachings” with the original punctuation intact. Other attached apostrophe endings are skipped to avoid splitting contractions. Identical apostrophe-s contractions can also use the extended span. Turkish grammatical suffix handling was reviewed and covered by regression tests without changing its matching rules.

## Changes

Salli shows a raised red asterisk on a transparent button. The button has a small click target, a pointer cursor, and a visible keyboard focus ring. The default red is #DC2626 in light themes, with a lighter #FF6666 in dark themes. Custom colors still apply. Textarea mirrors, contenteditable ranges, and edge placement remain available.

Click, Enter, and Space insert the saved preference immediately. Right-click reveals a single **Dismiss** action, and Delete dismisses a focused marker directly. Dismissals last while the editor remains active and can be invalidated by editing the reference. Site-level controls remain in the toolbar and settings.

Default detection includes definite and possessive titles in English and Arabic. Arabic matches accept attached conjunctions and prepositions and preserve original offsets around tashkīl. The detector continues to exclude indefinite titles and standalone names by default. The short-title safeguard skips a following known name of another prophet, and longer matches and nearby honorifics retain their existing behavior.

The toolbar and full settings page offer exactly two expressions, ﷺ and صلى الله عليه وسلم. Both read and write the same local preference. A change to this preference reaches existing markers via Chrome Storage events, and future activations use the new value. On upgrade, unsupported saved values, including the former English option and custom insertion strings, are migrated to ﷺ. Written honorifics and user-configured recognition exceptions continue to work. Previously inserted text remains as written.

The native editing path still checks the editor, current text, offsets, and existing expressions. Native controls with too little room for the complete insertion offer a copy action instead of allowing a truncated edit. The copy action appears after insertion fails with an active marker and requires a separate user action. Permissions and local-only processing are unchanged.

## Lexilogos investigation

Lexilogos uses a native right-to-left textarea. Its transliteration script cancels `beforeinput` for `insertText`, rewrites the value, restores vertical scroll, and computes the caret from the length of the transliterated prefix. Its `keyup` handler also normalizes the value asynchronously. The on-screen keyboard updates the selection and value directly. Chrome tracing recorded the canceled event and no subsequent `input` event for transliterated text. Previously, Salli could miss such edits or keep a marker tied to its old snapshot. A control run supplied an `input` event for the same text and inserted both expressions successfully. [Keyboard page](https://www.lexilogos.com/keyboard/arabic.htm) · [Transliteration handlers](https://www.lexilogos.com/code/car_ar.js?ver=11) · [On-screen keyboard handler](https://www.lexilogos.com/code/base.js)

Salli now schedules its normal scan from `beforeinput` even if the page cancels the default action. The change applies to eligible editors on any permitted site and leaves the native insertion and rich-text paths intact. A separate detector adjustment treats ﷺ as a boundary even when placed directly next to a title. This preserves recognition of the existing expression while allowing a neighboring title to receive its own reminder.

## Modified source files

| Area | Files |
| --- | --- |
| Manifest and preferences | `manifest.json`, `src/background/background.js`, `src/shared/settings.js` |
| Reminders, editing, and detection | `src/content/content.js`, `src/content/reminder.js`, `src/content/insertion.js`, `src/content/detector.js`, `src/languages/patterns.js` |
| Toolbar and settings | `src/popup/popup.html`, `src/popup/popup.js`, `src/options/options.html`, `src/options/options.js` |
| Tests and local fixture | `tests/content.test.js`, `tests/detector.test.js`, `tests/expansion.test.js`, `tests/insertion.test.js`, `tests/normalization.test.js`, `tests/test-page.html`, `tests/test-page.js` |
| Documentation | `README.md`, `CHANGELOG.md`, `PRIVACY.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION.md`, `docs/TESTING.md`, `docs/RELEASE.md` |

## Verification

- All 116 Node tests passed. Tests cover contextual completion, case rules, parenthesized and bare forms, names and possessives, mixed languages, selection offsets, IME gating, undo-event handling, settings, and the earlier Lexilogos and possessive regressions.
- Headless Chrome 158 loaded the extracted release, rendered the toolbar popup and settings as extension pages, and confirmed that site access starts ungranted. A disposable copy using the same runtime code and a loopback-only manifest grant exercised the editing workflow.
- In the v0.1.3 Chrome fixture, SAV and SAVS remained unchanged until a delimiter arrived, and صادق stayed unchanged. The browser verified mixed-script replacements, a caret in the middle of existing text, native textarea undo and redo, the disabled setting, and a reminder when a length limit prevented replacement. Replacement in a formatted contenteditable preserved the surrounding markup and the caret.
- In the v0.1.2 Chrome fixture, all five requested unsatisfied references displayed their markers after the suffix and inserted correctly with each preference. Both already-satisfied examples displayed no reminder.
- On the live Lexilogos page, an isolated test copy passed all 12 combinations of the six requested Arabic references and two preferences through the site’s input handler. The same 12 passed when seeded by an explicit `input` event. Both preferences also passed an independent multi-reference edit with a title immediately after an existing ﷺ.
- Browser checks passed for transparent light and dark backgrounds, raised placement, both expressions with single-click insertion, Enter and Space, formatted contenteditable, RTL, independent reminders, the right-click **Dismiss** action, Delete dismissal, textarea undo and redo, live settings changes, and the copy prompt when the field lacked space. The default-title fixture inserted after an English title and an Arabic title with attached وَ and trailing tashkīl. It suppressed reminders for the named references to Moses and for titles with an existing expression.
- All 21 ZIP files matched their source counterparts. The ZIP has the manifest at its root and includes runtime assets and the license.

## Known limitations

The earlier live ChatGPT verification was for v0.1.0. Live ChatGPT retesting, the native Chrome permission prompt, actual clipboard writes, real IME typing, and assistive technology remain to be verified. Complex editors may control focus, undo, and edit acceptance. Marker placement can vary with unusual layouts, and the fallback can close when the editor or occurrence disappears.

## Install and test

Extract `salli-0.1.3.zip`. At `chrome://extensions`, enable **Developer mode** and choose **Load unpacked** with the extracted directory. If Chrome already runs Salli from the updated source directory, use **Reload** on its card and refresh the site. Run `node --test tests/*.test.js` from the source directory. See [Testing](TESTING.md) for the local fixture and [Release preparation](RELEASE.md) for the publication checklist.
