# Salli — Salawat Writing Assistant

**Version 0.2.0 · Unlisted beta candidate**

![A red Salli reminder beside a reference in the synthetic Chrome fixture](release/store/assets/01-detection.png)

Salli is a free Chrome extension that gently reminds you to send ṣalāh and salām when you mention the Prophet Muhammad ﷺ while writing online. It recognizes references in English, Arabic, Turkish, and Persian.

A red asterisk appears next to an eligible reference. Click it once to insert your saved preference, either ﷺ (the default) or صلى الله عليه وسلم. Press Alt+Shift+S from the editor to focus the first visible marker, then Enter or Space to insert. Right-click a marker and choose **Dismiss**, or press Delete while it is focused. Salli never submits a form or sends a message.

## Load into Chrome

Store installation after approval **[official Chrome Web Store link]**. Open that listing and choose **Add to Chrome**. The ZIP below is for unpacked development and release verification.

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and select the **salli** directory containing `manifest.json`. If you downloaded the release ZIP, extract it first and select the extracted folder.
3. Open an HTTP or HTTPS website where you want reminders. Open the Salli toolbar popup from Chrome’s Extensions menu and select **Allow on this site**. Approve the Chrome permission prompt. Reload the site if needed.
4. Open a supported text field and type `Prophet Muhammad`. After a brief pause, click the asterisk to insert your preferred expression. Typing `Prophet Muhammad ﷺ` should leave the field without a reminder.
5. Use **Settings** to adjust detection, theme, insertion, and access. Use the browser’s Extensions menu to pin Salli for quicker access, if desired.

After changing files, open `chrome://extensions`, click **Reload** on the Salli card, and reload the web pages you are testing. If Chrome has withheld access, grant it again from the toolbar.

On update, a previously saved English or custom insertion preference resets to ﷺ. Salli still recognizes complete expressions and configured exceptions in your writing.

For English possessives, Salli keeps the original apostrophe and places the expression after the full reference, as in “The Prophet’s ﷺ teachings.”

## Automatic abbreviation expansion

By default, **Automatically expand abbreviations** lets Salli replace completed PBUH (any case), uppercase SAV, SAVS, SAW, or SAWS, and standalone ص after a recognized reference. Parenthesized forms work too. Type a space or punctuation after a bare abbreviation, or close its parentheses. Salli replaces the abbreviation with صلى الله عليه وسلم, independently of your preferred expression for clicks.

Turn off **Automatically expand abbreviations** in Settings to keep your abbreviations and continue using ordinary click-to-insert reminders. Salli checks the edit locally. If a field cannot safely replace the abbreviation, Salli offers a reminder instead. Native undo works where the editor supports it.

## Development and testing

The extension runs directly from source with no build step, remote fonts, or third-party libraries. Use Node.js 22 or later for the development commands.

```sh
node --test tests/*.test.js
node tests/serve.cjs
```

Open `http://127.0.0.1:8765/` in Chrome with Salli loaded. Grant that site access from the toolbar. The fixture includes examples in all four languages, sample excluded fields, and a button that adds an editor dynamically. See [Testing](docs/TESTING.md) for the browser matrix.

## Detection and privacy

Default detection includes “the Prophet,” “the Messenger,” “our Prophet,” and “our Messenger,” plus النبي, الرسول, نبينا, and رسولنا. Arabic titles can include tashkīl and attached prefixes such as وَ, بِ, and لِ. Titles can also name other prophets, as in “the Prophet Moses” and النبي موسى. Standalone names remain opt-in, and indefinite phrases such as “a prophet” and نبي are excluded. Salli checks each occurrence for a nearby honorific. Accepting an abbreviation for reminder suppression is a software preference and does not establish a religious ruling.

Salli processes the focused editor locally. It has no accounts, analytics, ads, backend, external services, or network requests. Only preferences are persisted by Salli. Website permission grants are managed by Chrome. [Privacy policy](PRIVACY.md)

## Compatibility

The initial adapters cover ordinary textareas, suitable text inputs, and ordinary or plaintext contenteditable fields in top-level HTTP(S) pages. The extension skips browser-restricted pages, sensitive fields it can identify, and documents above 30,000 UTF-16 units. Search is opt-in. Only the focused editor is scanned, and an editor shows at most 30 reminders at a time.

Canvas-based editors, editors inside frames or site Shadow DOM, and specialized editor models require future work. Marker placement can vary with browser zoom, custom scrolling containers, fonts, mixed directions, and CSS transforms. Keyboard activation and native undo depend on how the site handles focus and editing. If an insertion cannot be completed, Salli offers to copy the selected expression where the browser allows clipboard writing. Gmail, Reddit, X, Facebook, WhatsApp Web, Telegram Web, ChatGPT, and GitHub are compatibility targets for further testing.

## Contribute

To refine a rule or add a language, follow [Contributing](docs/CONTRIBUTING.md). Report false positives with a short, invented example, the language and settings involved, and the expected result. For editor issues, include the Chrome version, editor type and reproduction steps. Planned work includes testing common composition tools, improving placement in atypical layouts, and adding adapter support where generic editing proves insufficient.

[Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md) · [License](LICENSE) · [Store preparation](docs/RELEASE.md)

[Compatibility matrix](docs/COMPATIBILITY.md) · [Release report](release/RELEASE-REPORT.md) · [Security reporting](SECURITY.md) · [Genuine extension screenshots](release/store/ASSETS.md)
