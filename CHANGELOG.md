# Changelog

## 0.2.1

- Make Latin abbreviation expansion opt-in and use the preferred expression for replacements.
- Show a click-to-replace reminder after completed ص and after Latin abbreviations when automatic expansion is off.
- Recognize the long expression when another letter touches it, and prompt users to refresh open tabs after updating.

## 0.2.0

- Expand uppercase SAW and SAWS only after a recognized reference and a completion delimiter or closing parenthesis.
- Exclude generic text inputs marked as one-time-code fields, narrow the service worker’s attach-message validation, and shorten the automatic-expansion scan for unrelated edits.
- Add deterministic packaging, the release checksum, a Chrome smoke test, security and compatibility reports, store assets, and an owner handoff for the unlisted beta.

## 0.1.3

- Automatically expand completed PBUH, uppercase SAV and SAVS, and standalone ص after recognized references. Accept parenthesized forms and provide an independent setting to turn expansion off.
- Allow reminders for references that name another prophet, keeping the title and recognized name together.

## 0.1.2

- Place reminders and insert salawat after English apostrophe-s endings, preserving the source apostrophe and capitalization. Recognize existing salawat after the complete reference.

## 0.1.1

- Show a superscript-like red asterisk on a transparent button with a visible keyboard focus ring.
- Insert the saved expression on click, Enter, or Space. Right-click reveals **Dismiss** for that occurrence. Delete dismisses a focused reminder directly.
- Detect definite English and Arabic titles by default, including attached Arabic prefixes and tashkīl. Skip short titles followed by a recognized name of another prophet.
- Detect script-managed edits that cancel `beforeinput` without firing `input`, as on the Lexilogos Arabic keyboard. Recognize references immediately after an existing ﷺ.
- Limit insertion preferences to ﷺ and صلى الله عليه وسلم. Migrate unsupported saved preferences to ﷺ and apply preference changes to open editors.
- Offer an explicit copy action when native insertion fails.

## 0.1.0

- Added opt-in Chrome website access and global and per-site controls.
- Added English, Arabic, Turkish, and Persian detection with nearby honorific recognition.
- Added focused-editor reminders, explicit insertion, dismissal, and clipboard fallback.
- Added toolbar and full settings pages, tests, a local browser fixture, and store preparation documentation.
