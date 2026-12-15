# Salli 0.2.0 security and privacy audit

**December 14, 2026** · Source review and isolated Chrome verification. This is an implementation audit of this build with a limited runtime sample.

## Scope and method

Reviewed the Manifest V3 manifest, background registration and message handlers, all content modules, settings and toolbar pages, label and attribute handling, Chrome Storage, book-keeping for edits, packaging, and policy copy. Searched runtime source for network APIs, remote URLs, analytics, logging, unsafe HTML and dynamic code. Inspected all ZIP entries and compared their hashes with source. Exercised editor behavior in a clean Chrome profile and monitored DevTools network traffic for the loopback fixture and extension UI pages. Website requests on real sites are separate from Salli’s runtime.

## Findings

| Severity | Finding | Files and disposition |
| --- | --- | --- |
| Medium | A type=text field annotated with the standard one-time-code hint could enter the editor adapter. | Fixed in editor.js. The Chrome fixture covers OTP, verification, payment, email, phone, password, read-only, search and opted-out fields. |
| Low | The attach message accepted any extension page and did not explicitly reject non-integer tab IDs before lookup. | Fixed in background.js by validating extension sender, popup URL, tab ID and HTTP(S) scheme in addition to the grant check. |
| Low | A later uppercase SAW could cause nearby lowercase “saw” to be treated as an abbreviation for ordinary reminder suppression. | Fixed in detector.js by anchoring the context check to the same reference. Automatic expansion accepts only uppercase SAW and SAWS. |
| Medium | The detector can take noticeable CPU time on dense near-limit documents. | Optimized in detector.js. Honorific probes skip allocating offset maps and normal keystrokes without an abbreviation near the edit skip expansion analysis. The 30k-unit limit and debounce remain. |
| Medium | Mislabelled payment or authentication fields can resemble ordinary editors. Third-party editor scripts can also independently alter a native edit. | Residual. Type, editability, visibility, names, labels, role, autocomplete, ancestor opt-outs and supported editing primitives provide layered checks. Unsupported editing ranges use a fallback. Test with representative editor integrations before widening support. |
| Low | A native Chrome permission prompt, real OS IME, and actual clipboard write were outside this headless fixture. | Manual items remain in TODO.md. No inference of native behavior from a staged host grant. |

No critical or high severity issue was identified in the reviewed scope. This audit does not guarantee the absence of vulnerabilities.

## Permission inventory

| Exact name | Scope | Feature and narrower alternatives |
| --- | --- | --- |
| storage | Required | Saves options. Removing it would lose consistent settings across tabs and restarts. Content scripts read those same options. |
| scripting | Required | Registers local scripts on allowed pages and attaches to the active tab after grant. Static always-installed content scripts would change the opt-in per-site design. |
| activeTab | Required manifest permission, temporary access after user invocation | Reads the active tab URL for the toolbar and identifies the origin before an explicit site grant. Persistent tabs permission is absent and would be broader. |
| http://*/*, https://*/* | Optional host permissions | Allow opt-in to a user-chosen site. Granting a single current host is narrower and is the primary path. The all-sites option requires a separate user action. Chrome blocks restricted pages. |

The manifest avoids history, persistent tabs, clipboardRead, clipboardWrite, cookies, webRequest, and external messaging. Clipboard fallback uses the gesture-gated browser API and can be blocked by browser or site policy.

## Data flow and application boundaries

```mermaid
flowchart LR
  E[Focused eligible editor] --> M[Transient local snapshot]
  M --> D[Detector and offset map]
  D --> O[Marker overlay]
  O -->|Activation| W[Native editor edit]
  D -->|Enabled expansion after an eligible edit| W
  W --> E
  O -->|Explicit Copy after fallback| C[System clipboard]
  P[Extension preferences] <--> S[chrome.storage.local]
  T[Site identity and tab ID] --> A[Chrome grant and local script activation]
```

Messages carry site and tab context, never an editor snapshot. Local storage holds validated preference keys, including user-entered custom phrases and excluded hosts. Chrome owns grants. No written messages, activity history, detected references, or browsing log are persisted. Salli makes no runtime requests and does not use remote scripts, fonts, image URLs, analytics, ads, or runtime dependencies. The loopback suite’s network assertions found no non-loopback HTTP(S) requests on instrumented pages. This check does not cover every browser process or every site.

Custom phrases are escaped literals with capped count and length. DOM text uses textContent, native button/select construction, and explicit styles. Manifest V3’s default extension CSP applies. The package has no eval, dynamic code constructor, external scripts, or third-party libraries. The packaging script includes only local runtime files, validates assets, and hashes packages. The clipboard path is user initiated and only writes the chosen expression.

## Performance and reliability

The content script observes only the current editor and its ancestor chain. Mutation, resize and scroll work is scoped and coalesced. There is no repeating poll. Rendered markers and in-memory editor state are dropped when switching away, disabling the site, or revoking access. The service worker responds to permission and extension lifecycle events and registers local scripts. Selection uses original-text offsets, with a no-edit fallback for cross-format replacements and limited controls. Dense and very large editors remain a practical limit. See the [release measurements](../release/RELEASE-REPORT.md).

## Recommendation

Conditionally ready for unlisted beta submission after the owner completes the native permission lifecycle, reviews the privacy and permission declarations, and hosts the final policy and contact details. Public rollout depends on beta feedback and the [public release criteria](../release/PUBLIC-RELEASE-GUIDE.md).

[Chrome Web Store policies](https://developer.chrome.com/docs/webstore/program-policies/policies) · [Permission APIs](https://developer.chrome.com/docs/extensions/reference/api/permissions) · [Remote code guidance](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
