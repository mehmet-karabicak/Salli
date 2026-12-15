# Reviewer instructions

Salli needs no account, backend, or payment. On any HTTP(S) page with a standard text field, open Salli from Chrome’s Extensions menu and choose **Allow on this site**, then approve Chrome’s access prompt. Close the popup and refresh the page if reminders are missing.

1. Type `The Prophet Muhammad` and pause. Click the red asterisk to insert the currently selected expression.
2. In Salli’s toolbar dropdown, choose the other expression. Repeat with `Our Prophet`. Both supported choices are Arabic.
3. With **Automatically expand abbreviations** enabled, type `Our Prophet SAW`, pause, type `S`, then press Space. The abbreviation should remain visible until Space, then become صلى الله عليه وسلم. Disable the setting and repeat to check that the abbreviation remains.
4. Right-click an unedited marker and select **Dismiss** to remove that reminder.
5. Disable the site in the toolbar or revoke its grant from Settings or Chrome’s extension permission controls. Chrome may require a refresh when access changes.

For a local, synthetic fixture, run `node tests/serve.cjs` in the source repository and open `http://127.0.0.1:8765/`. The packaged extension includes no fixture and works on eligible fields on permitted websites.
