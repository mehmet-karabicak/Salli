# Salli 0.2.0 release checklist

## Section 5 — User experience and reliability

- [x] **Verified** automated detector and offset cases across English, Arabic, Turkish, and Persian, including SAW/SAWS and possessives.
- [x] **Verified** Chrome restart and unpacked 0.1.3 → 0.2.0 upgrade retained settings, and Reset restored defaults.
- [x] **Verified** toolbar/options synchronization, visible-marker preference changes, global/site exclusions, automatic expansion toggle, and ordinary editor behavior on loopback.
- [ ] **Partially complete** fresh install and restricted pages verified. Native optional grant, revocation, permission persistence, navigation, and post-revocation overlay cleanup require interactive verification.
- [ ] **Partially complete** keyboard and visual fixture checks are done. Real IME, assistive technology, actual clipboard writes, browser zoom, and broader scrolling/resize coverage remain.
- [ ] **Blocked by environment** authenticated composers were not opened. Signed-out ChatGPT did not expose a composer in the isolated profile.
- [ ] **Requires beta tester feedback** validate common real editors and extended workflows using synthetic drafts.

## Section 6 — Security and privacy

- [x] **Verified** reviewed packaged runtime, dependencies, permissions, storage, clipboard path, source network APIs, and the fixture network trace.
- [x] **Implemented and verified** one-time-code exclusion and narrowed attach-message validation.
- [ ] **Partially complete** generic sensitive-field exclusions and dense-text performance have known limits. Continue targeted checks in real editors.
- [x] **Implemented** audit, private-reporting route draft, and compatibility matrix.
- [ ] **Requires owner action** enable a private reporting channel and verify the contact route.

## Section 7 — GitHub and documentation

- [x] **Implemented** initialized local Git on main, expanded ignore rules, preserved the MIT placeholder, added issue and PR templates, and updated documentation.
- [x] **Implemented** self-contained policy webpage and GitHub Pages instructions.
- [ ] **Requires owner action** choose public identity, finalize copyright and contact, create or attach the authorized GitHub remote, and publish the approved policy page.

## Section 8 — Chrome Web Store preparation

- [x] **Verified** consulted official requirements, built 0.2.0 reproducibly, checked archive and permissions, and exercised the extracted ZIP.
- [x] **Implemented** listing draft, permission justifications, privacy draft, reviewer instructions, icons, promo tiles, and five genuine Chrome screenshots.
- [ ] **Requires owner action** review assets in dashboard preview, confirm contact, final privacy URL, category, permissions, and current disclosure questions, then personally certify.

## Section 9 — Unlisted beta

- [x] **Implemented** submission, feedback, and update instructions plus a draft invitation.
- [ ] **Requires owner action** register and pay applicable fee, enable two-step verification, submit with Unlisted visibility, and verify the approved installation link from a clean profile.
- [ ] **Requires beta tester feedback** complete the agreed smoke matrix without sharing private text and record results before promotion.

## Section 10 — Public release

- [x] **Implemented** public release criteria, public transition guide, announcement drafts, resume bullets, and maintenance plan.
- [ ] **Requires beta tester feedback** evaluate unresolved bugs and verify the public release criteria.
- [ ] **Requires owner action** publish the existing listing publicly only after approving the release. Verify delivery and share the approved announcement.
