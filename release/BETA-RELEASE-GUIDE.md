# Unlisted beta for the project owner

## Prepare GitHub and the privacy URL

The local Git repository is initialized without a remote. Review files, choose your Git identity, and replace the publisher placeholders and MIT copyright notice. Create an empty GitHub repository yourself if desired. Run these commands in the Salli project directory after reviewing the staged changes.

```bash
git status --short
git add .
git diff --cached --stat
git commit -m "Prepare Salli v0.2.0 beta"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

Enable **Settings → Pages → Deploy from a branch**, select **main** and **/docs**, and save. Wait for deployment. Open the site using **Visit site**, then verify the public HTTPS privacy page at `https://OWNER.github.io/REPOSITORY/privacy.html` in a signed-out window. Replace the proposed effective date and privacy contact before publishing. Enable **Security → Private vulnerability reporting** where available and remove the private-contact placeholder.

[GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Prepare, submit, and share

1. Sign in to the [Developer Dashboard](https://chrome.google.com/webstore/devconsole) with your publisher Google account. Complete developer registration and pay the one-time registration fee shown there. Enable account two-step verification and verify the email or identity information the Dashboard requests. [Registration](https://developer.chrome.com/docs/webstore/register) · [Account setup](https://developer.chrome.com/docs/webstore/set-up-account)
2. Re-run outstanding owner checks in [the release checklist](../TODO.md). Verify the archive checksum. Upload `salli-0.2.0.zip` as a new item only if there is no existing item for this extension.
3. Complete the listing using [the draft](store/STORE-LISTING.md). Upload icon128.png, the small promotional tile, and genuine screenshots. The marquee is optional. [Listing instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)
4. Enter the public privacy URL and complete the [disclosure draft](store/PRIVACY-DISCLOSURES.md) using the signed-in dashboard’s questions. Review the exact justifications and personally certify any applicable data-use statements. Paste the [reviewer instructions](store/REVIEWER-INSTRUCTIONS.md) where reviewer notes are requested. [Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
5. Set visibility to **Unlisted** and choose distribution regions. Anyone with the resulting URL can install. Use the preview to check links, branding, language, screenshots, and category. [Distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution)
6. Submit for review. Track Dashboard status and publisher email. If Google requests corrections, update the listing or code as applicable, use a higher manifest version for a new build, rerun tests, and resubmit. A staged submission may require you to click Publish after approval. [Publishing](https://developer.chrome.com/docs/webstore/publish) · [Review](https://developer.chrome.com/docs/webstore/review-process)
7. Open the approved installation link in a clean profile and confirm visibility, publisher, version and permission behavior. Share it with friends using the [beta guide](BETA-TESTING.md). Preserve the same listing ID for future updates.

All account, payment, hosting, certification, and submission actions are for the owner.

## Updates

Fix the issue and test it, increase the manifest version, update the changelog and relevant disclosures, regenerate and validate the ZIP, upload it to the same listing, and submit it for review. Publish after approval or use the scheduled publication option offered by the dashboard. Log the release version and ZIP checksum. Chrome normally updates Store-installed extensions automatically on its own schedule. Unpacked installations need a reload on `chrome://extensions` and a page refresh. A newly required permission can require user approval. To confirm delivery, ask testers to open the toolbar and report its version string, or compare it with the extension card under `chrome://extensions`.

[Update instructions](https://developer.chrome.com/docs/webstore/update)
