# Testing Salli

## Automated tests

From the directory containing the manifest, run `node --test tests/*.test.js` with Node.js 22 or later. Tests exercise the detector, normalization, settings validation, and insertion planning. JavaScript syntax can also be checked using `node --check` on each script.

Run the isolated Chromium smoke suite with `node tests/chrome-smoke.cjs` using Node.js 24 and a recent Chrome that exposes the DevTools unpacked-extension loading command. Set `SALLI_CHROME` to the Chrome binary when it differs from the default and `SALLI_UNPACKED_RELEASE` to an extracted ZIP directory for package checks. The smoke suite uses a loopback fixture and disposable copy with a test-only host grant for editor checks. Its initial grant-state checks load the genuine package. Set `SALLI_CAPTURE=1` to generate screenshots. Disposable profiles go under `salli-chrome-qa` in the operating system’s temporary directory.

`node tests/benchmark.cjs` measures detector CPU time on deliberately dense synthetic text. See [Compatibility](COMPATIBILITY.md) for tested editors and remaining manual checks.

## Local Chrome fixture

1. Load Salli unpacked and run `node tests/serve.cjs` from the project root.
2. Open `http://127.0.0.1:8765/`, then grant access from the toolbar. The server listens only on loopback. To choose another port, set the `SALLI_TEST_PORT` environment variable before running the command.
3. Run the checks below with default settings, then repeat relevant checks with the option under test enabled. Reload Chrome’s extension and the fixture after changes to source code.

| Area | Check |
| --- | --- |
| Detection | The standard textarea has two references. Initially only the second shows a marker. Repeat in Arabic, Turkish, and Persian. |
| Definite titles | In the default-title textarea, check that unsatisfied titles receive markers, including titles that name Moses. Insertion should follow the full Arabic span, including the final diacritic. |
| Script-managed input | Type or paste Arabic using a native text-entry action in the script-managed textarea. For ordinary Latin keyboard testing, enter `nbyna` with a single browser text-insertion action. Verify that a marker appears after the page handles the edit without firing `input`, then click it. The live Lexilogos check also covers both expressions and two unsatisfied titles following an existing ﷺ. |
| Existing expressions | Type ﷺ or صلى الله عليه وسلم after a reference, then type a letter immediately after it. Neither expression should produce another reminder. |
| Abbreviation reminders | With automatic expansion off, type PBUH or ص after a reference. Press Space and check that the asterisk appears after the abbreviation. Click it and verify that the selected expression replaces the abbreviation. Repeat with parenthesized forms. |
| Automatic expansion | Turn the setting on. Type SAV after a reference, pause, add S, then press Space. Verify the selected expression replaces SAVS. Check that lowercase “saw” stays in the text, and that standalone ص still needs a click. |
| Automatic editing | Type or paste several completed abbreviations into the expansion field. Check punctuation, the caret, undo and redo, and the setting toggle. The limited-length field should retain the abbreviation and show a reminder if the replacement will not fit. |
| English possessives | In the possessive textarea, try straight and curly apostrophes and both preferences. The marker and insertion should follow the final s. A title with an existing expression after its suffix should have no marker. |
| Positioning | Check light and dark themes. The asterisk should sit slightly raised with a transparent background. Scroll and resize in both placement modes. |
| Direct insertion | Click a marker once with each preference selected. Verify insertion without a choice dialog and verify that changing the preference while a marker is visible affects its next activation. Previously inserted text should stay as written. |
| Rich editing | Insert an expression after the reference split across formatting runs. Check the resulting text and formatting, then undo and redo. |
| Dismissal | Right-click one of two markers and choose **Dismiss**. The other should remain and editor text should stay unchanged. Edit the dismissed phrase to verify it can be detected again. |
| Keyboard | Press Alt+Shift+S from the editor to focus a marker. Check the focus ring, use Enter or Space to insert, and press Delete to dismiss a focused marker. |
| Clipboard fallback | Set a test textarea’s maximum length to its current text length and activate a marker. Confirm the value is unchanged and Salli offers a copy action. Test copying separately on a site that allows clipboard writes. |
| IME | Compose characters using an IME. Reminders should resume only after composition ends. |
| Dynamic fields | Add an editor from the fixture button and check its markers. Remove the focused editor with DevTools and check that its markers disappear. |
| Sensitive fields | Check disabled, read-only, password, payment, and explicit opt-out samples. Check default search exclusion and the opt-in setting. |
| Settings | Change theme, language, marker size, global enablement and site exclusion. Verify changes in an already-open fixture tab. |
| Permissions | Revoke access and verify the overlay disappears. Confirm a fresh host does not show reminders before its grant. |
| Browser layouts | Test Windows and macOS where available, browser zoom, dark theme, nested scrolling, and at least one screen reader. |

To test a real site, use a disposable composition and avoid submitting it. Record which operation worked, which adapter or editor was involved, and what Chrome reported. A passing fixture does not establish site-wide compatibility.
