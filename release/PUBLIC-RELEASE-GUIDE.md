# Transition from unlisted to public

1. Review beta reports using synthetic reproduction steps. Prioritize data loss and privacy issues, then wrong text edits, permissions, editor compatibility, and presentation.
2. Before public release, require passing full regression tests and a smoke test of the exact package on a clean Chrome profile. Close critical security and high-severity privacy issues. Recheck any reproducible corruption, wrong-editor edit, duplicate insertion, or premature abbreviation expansion. Verify native grant and revocation, and obtain enough beta feedback to establish that the supported workflow works for people outside the fixture.
3. Confirm accurate website disclosures, privacy policy and support contacts. Ensure screenshots are current and identify remaining compatibility gaps. Increase the version if shipping an update.
4. In the existing item’s Developer Dashboard, update metadata as needed and change visibility from Unlisted to Public under Distribution. Follow the dashboard’s review and publishing steps. Use the existing listing and ID.
5. Verify public discovery and installation in a clean profile, then share approved copy. Retain the source, per-version checksums, changelog, and a dated compatibility matrix for future releases.

[Distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution) · [Updates](https://developer.chrome.com/docs/webstore/update)
