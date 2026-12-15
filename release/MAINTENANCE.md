# Maintenance

- Review issue reports for privacy and text integrity first. Reproduce with synthetic text, record the editor kind and version, and add a regression test.
- Review multilingual pattern changes with speakers. Recheck Unicode offsets, word boundaries, opt-in language toggles and existing expressions before accepting them.
- Repeat the fixture and a small real-site matrix after Chrome or editor changes. Date the results and keep untested sites explicitly untested.
- Review private security reports promptly. Maintain minimal permissions and local-only processing. Check current Chrome Web Store policies before each submission.
- Increase the version for each release, archive the checksum, test the extracted ZIP, and update the privacy policy and listing when behavior changes. Track feedback through the approved issue channel without telemetry.
