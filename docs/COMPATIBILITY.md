# Compatibility matrix

Verified December 14, 2026. The browser was desktop Chrome 158 on Windows. **Passed** applies only to exercised operations. **Partially supported** indicates that some operations were verified and others remain pending or editor-dependent. No sign-ins, messages, or posts were submitted.

| Website or editor type | Detection | Marker positioning | Direct insertion | Automatic abbreviation expansion | Dismissal | Undo and redo | Known limitations | Testing status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HTML textarea, loopback | Verified | Verified, including possessives and width changes | Verified | Verified, including SAW and SAWS boundaries | Verified | Verified | Dense 30k-unit input can pause; scroll/zoom combinations need wider coverage | Passed |
| Single-line inputs, loopback | Verified | Verified | Verified | Length-limit fallback verified | Not tested separately | Not tested separately | Metadata and length can exclude editing | Partially supported |
| Contenteditable, loopback | Verified | Verified for ordinary and RTL text | Verified | Verified with a single formatting run | Shared controls; not repeated in every rich editor | Not tested for rich-editor-specific history | Cross-format automatic replacements can fall back to a marker | Partially supported |
| Dynamic and mixed-direction editors, loopback | Verified | Verified in fixture | Verified | Mixed-script textarea verified | Verified | Not tested separately | Page transforms and complex scrolling can shift markers | Partially supported |
| Lexilogos Arabic Keyboard | Verified for six Arabic references | Clickable markers verified | Both expressions verified for all six, including independent later references | Not tested live | Not tested live | Not tested live | Site rewrites the text field itself. Salli rescans after canceled beforeinput | Partially supported |
| ChatGPT | Not tested | Not tested | Not tested for this release | Not tested | Not tested | Not tested | Logged-out isolated-session probe did not expose the composer. An earlier build was tested by the owner | Not tested |
| Gmail | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Authenticated compose flow pending | Not tested |
| Reddit | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Logged-in comment composer pending | Not tested |
| X | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Logged-in post composer pending | Not tested |
| Facebook | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Logged-in composer pending | Not tested |
| WhatsApp Web | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Account pairing required to reach chat editor | Not tested |
| Telegram Web | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Authenticated chat editor pending | Not tested |
| Google Keep | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Authenticated note editor pending | Not tested |
| GitHub comments | Not tested | Not tested | Not tested | Not tested | Not tested | Not tested | Authenticated comment composer pending | Not tested |
| Chrome-restricted pages | Out of scope | Out of scope | Out of scope | Out of scope | Out of scope | Out of scope | Chrome restricts injection | Unsupported |
| Canvas-only and cross-frame specialist editors | Out of scope | Out of scope | Out of scope | Out of scope | Out of scope | Out of scope | No supported textarea or contenteditable path | Unsupported |

Before release, verify an actual optional permission prompt and revocation in a normal browser window, actual clipboard behavior, real OS IME, and screen readers. When trying an external service, keep a disposable draft with invented text and avoid submitting it.
