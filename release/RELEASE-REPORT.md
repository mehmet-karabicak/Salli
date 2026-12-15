# Salli 0.2.0 beta release report

**Prepared December 14, 2026 · Conditionally ready for unlisted beta submission**

The package is built, reproducible and tested. The owner still needs to verify the native optional permission lifecycle, finalize and host the privacy policy, confirm Dashboard disclosures and account details, and submit the package. Public rollout depends on beta results. No repository, privacy page, listing, or announcement was published.

## Release files

| Deliverable | Location |
| --- | --- |
| Chrome upload ZIP | [salli-0.2.0.zip](salli-0.2.0.zip) |
| SHA-256 | [SHA256SUMS.txt](SHA256SUMS.txt) |
| Security and local data audit | [SECURITY-AUDIT.md](../docs/SECURITY-AUDIT.md) |
| Compatibility | [COMPATIBILITY.md](../docs/COMPATIBILITY.md) |
| Release checklist | [TODO.md](../TODO.md) |
| Owner submission and updates | [Beta guide](BETA-RELEASE-GUIDE.md) · [Public transition](PUBLIC-RELEASE-GUIDE.md) |
| Tester materials | [Beta testing](BETA-TESTING.md) · [Invitation and announcements](ANNOUNCEMENTS.md) |
| Listing materials | [Listing](store/STORE-LISTING.md) · [Privacy and permissions](store/PRIVACY-DISCLOSURES.md) · [Reviewer instructions](store/REVIEWER-INSTRUCTIONS.md) |
| Branding and screenshots | [Store assets](store/ASSETS.md) |
| Privacy site | [Landing page](../docs/index.html) · [Privacy policy](../docs/privacy.html) |
| Maintenance and resume | [Maintenance](MAINTENANCE.md) · [Resume](RESUME.md) |

The ZIP has 21 runtime entries with a root Manifest V3 manifest, bundled JS/CSS/HTML, the required PNG icons and the MIT license. Source, documentation, Git metadata, profiles and promotional assets stay outside the ZIP. Two runs on the same PowerShell/.NET toolchain produced identical hashes.

## Changes and findings

- The expansion list adds **uppercase SAW and SAWS** in bare and parenthesized form. The user can pause after SAW and continue typing SAWS. A bare abbreviation needs whitespace or punctuation before replacement. Lowercase and mixed-case variants are never auto-expanded. Lowercase “saw” no longer loses its reminder because uppercase SAW appears later in the text.
- The editor now rejects text fields labelled with the one-time-code hint. The service worker verifies sender, popup URL, tab ID, scheme and existing permission before an attach.
- Honorific normalization avoids unnecessary offset arrays, and routine edits without a nearby abbreviation skip expansion analysis.
- The existing two insertion options, instant marker insertion, concise Dismiss action, language packs, and opt-in website access were reviewed. No browser permissions or dependencies were added.
- Source inspection found no runtime HTTP(S) or analytics APIs, remote code, text logging, clipboard reads, or persistent storage of writing. The loopback network assertions found no non-loopback HTTP(S) requests on instrumented app/fixture pages. Website and browser traffic were outside that claim.
- The audit found no verified critical or high-severity issue in scope. It records the sensitivity of mislabelled fields, browser/editor ownership of editing behavior, and manual test gaps.

## Verification

**Automated suite** — 121 total, 121 passed, 0 failed, 0 skipped. JavaScript syntax checks and packaged asset validation passed. The test suite covers case and completion timing, an immediate context, normalization with original offsets, contracted Arabic prefixes, possessive suffixes, settings, IME gating, and undo-event handling.

**Browser** — Isolated Windows Chrome 158 checks exercised extracted-package startup, toolbar and Settings rendering, no initial optional grants, restricted pages, active-permission editor behavior on a disposable loopback-granted copy, keyboard insertion, transparent markers in light and dark themes, resize and editor removal, preference synchronization, separate automation settings, mouse dismissal, long/short expressions, native history, sensitive fields, and safe fallback prompts. An unpacked 0.1.3 to 0.2.0 restart test preserved preferences, and Reset restored defaults. Lexilogos passed all 12 Arabic reference/preference combinations and both multi-reference runs. A signed-out ChatGPT probe exposed no composer in that session. [Compatibility and limitations](../docs/COMPATIBILITY.md)

**Store assets** — 16, 32, 48 and 128 px icons, two opaque PNG promotional tiles, and five genuine 1280×800 Chrome fixture PNGs. The toolbar screenshot shows the real popup document with its full Arabic option selected, without a native dropdown or browser chrome. The asset notes give instructions for capturing that native view if desired.

**Performance** — The final Node benchmark ran 50 timed iterations after 10 warm-ups on synthetic dense inputs. Detector median/p95 times were approximately 3.1/4.1 ms at 1,000 UTF-16 units, 39.2/62.0 ms at 10,000 units, and 156.1/211.1 ms at 30,000 units. Full expansion planning was approximately 7.2/12.7 ms, 75.8/96.9 ms, and 207.0/228.9 ms respectively. Inputs above 30,000 units were refused in 0.001 ms p95. These figures describe one environment and exclude Chrome layout and typing latency. Dense near-limit editors can still pause. Ordinary edits without an abbreviation near the edit avoid the planning path.

## Reproduce and verify

From the project directory using PowerShell 7 and Node 24:

```powershell
node --test tests/*.test.js
node tests/benchmark.cjs
pwsh -File scripts/package.ps1
Get-Content release/SHA256SUMS.txt
(Get-FileHash release/salli-0.2.0.zip -Algorithm SHA256).Hash.ToLowerInvariant()
node tests/chrome-smoke.cjs
```

Extract the ZIP to a fresh folder and set `SALLI_UNPACKED_RELEASE` to that directory before rerunning the Chrome smoke script. For a manual Chrome check, select the extracted folder with **Load unpacked** at `chrome://extensions`, run `node tests/serve.cjs` from the source directory, and grant loopback access through the toolbar. The authenticated fixture-free Store install is an owner verification after approval.

## Owner and tester actions

1. In a normal Chrome profile, verify actual optional grant, revocation, navigation, overlay removal, clipboard, and real IME. Check screen-reader labels and native popup appearance. Sense-check the screenshots at store thumbnail size.
2. Replace the owner contact, MIT copyright and effective date placeholders. Host the policy page over public HTTPS, check it signed out, enable private reporting, and apply the [unlisted submission guide](BETA-RELEASE-GUIDE.md).
3. After approval, give testers the official URL and the [tester guide](BETA-TESTING.md). Ask them to verify the expected version, the basic reminder workflow and automatic expansion using synthetic drafts. Report unexpected edits, missed references, or positions with the editor type.
4. Triage beta feedback and verify [public release criteria](PUBLIC-RELEASE-GUIDE.md) before changing the existing listing’s visibility.

## Official guidance checked

Verified December 14, 2026. Consult the Dashboard again before submission because UI and requirements can change. [Overview](https://developer.chrome.com/docs/webstore/) · [Program policies and Limited Use](https://developer.chrome.com/docs/webstore/program-policies/policies) · [Developer registration](https://developer.chrome.com/docs/webstore/register) · [Listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) · [Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) · [Distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution) · [Image requirements](https://developer.chrome.com/docs/webstore/images)
