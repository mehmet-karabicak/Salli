# Dashboard privacy and permission drafts

Reviewed against official guidance on December 14, 2026. The publisher must confirm the fields shown in the signed-in dashboard and personally certify applicable disclosures.

## Single purpose

Salli helps users add or expand expressions of ṣalāh and salām beside recognized references in supported writing fields.

## Permission justifications

| Permission | Draft justification |
| --- | --- |
| storage | Stores preferences locally, including language, expression, automation, website exclusions, and optional custom phrases. Writing and detection results stay outside persistent storage. |
| scripting | Registers the local editor script after website access is granted and can activate it in the current open tab. All code ships in the package. |
| activeTab | Lets the user open Salli to identify the current HTTP(S) website and offer the right site control, including before a host grant exists. No persistent tabs or history permission is requested. |
| Optional http://*/* and https://*/* | Allow scripts to run on only the HTTP(S) websites granted by the user. Salli offers a current-site grant and a separately chosen all-sites grant. No host access is required at installation. |

## Data handling and remote code

The content script accesses the active editable field solely to detect references, draw reminders, and apply the requested or enabled edit locally. When automatic abbreviation expansion is enabled, Salli may replace a completed recognized abbreviation with the full Arabic expression. Website content and detected examples remain in temporary memory. Only deliberate settings changes are persisted. An explicit Copy action can write the expression to the system clipboard. Salli has no code path for sending writing, sharing it with third parties, telemetry, ad tracking, or reading the clipboard.

The packaged runtime has only local code and resources. Review the uploaded ZIP before choosing the remote-code declaration. Chrome Storage contains preferences and granted-site information is managed by Chrome. The site receiving the user’s edits controls its own data handling.

## Owner verification and certification

Chrome’s User Data FAQ requires disclosure of local data handling too. Review the current data categories and distinguish locally accessing or processing website content from collecting or transmitting that content. In particular, disclose website content processing in the policy and verify how the Dashboard categorizes this use and stored preferences. Do not infer checkbox answers from the absence of a server alone. Verify the policy URL and contact, the exact packaging, and the Limited Use commitments before certifying.

[Official privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) · [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) · [Program policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
