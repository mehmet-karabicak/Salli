# Chrome Web Store preparation

## Short description

Salli gently reminds you to send ṣalāh and salām upon the Prophet Muhammad ﷺ while writing online.

## Long description

Salli — Salawat Writing Assistant shows a small red asterisk near recognized references to the Prophet Muhammad ﷺ in supported online writing fields. Click once to insert your saved expression, either ﷺ or صلى الله عليه وسلم. Right-click and choose **Dismiss** to hide that reminder.

Salli recognizes references in English, Arabic, Turkish, and Persian. Automatic abbreviation expansion can replace completed PBUH, uppercase SAV, SAVS, SAW, or SAWS, and standalone ص after recognized references. Choose your preferred click-to-insert expression, enable languages, add your own phrases, adjust marker appearance, and decide which websites may run Salli.

Salli is free and processes writing locally on your device. It has no accounts, tracking, ads, or external services. Its reminders are voluntary. It works with standard Chrome text fields and some editable web content. Support varies with the website’s editor, and canvas-based editors are outside this release’s scope.

## Release checklist

- [ ] Replace the MIT copyright placeholder with the owner’s chosen copyright notice.
- [ ] Complete the browser matrix in [Testing](TESTING.md), including a site-by-site pass, assistive technology, and OS coverage.
- [ ] Review reminder rules and translations with fluent speakers.
- [ ] Review all four icon sizes in the Chrome toolbar and Extensions page.
- [ ] Host the [privacy policy draft](../PRIVACY.md) at a public URL approved by the owner and prepare screenshots from the local fixture.
- [ ] Confirm the description, Chrome Web Store policy disclosures, permission justifications, and destination account before submission.
- [x] Validate the release ZIP and verify that it loads in a clean Chrome profile.
- [ ] Submit only with the owner’s authorization.

The release ZIP contains the manifest, runtime source, icons, and license. Development fixtures, repository configuration, and documentation stay in the source distribution.

See the [0.2.0 beta release report](../release/RELEASE-REPORT.md) for the current package, official listing drafts, screenshots, privacy page, and owner handoff.
