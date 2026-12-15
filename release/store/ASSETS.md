# Store assets

The four extension icons are PNGs at 16, 32, 48, and 128 pixels square. Use **icon128.png** for the store icon. The opaque promotional tiles are **promo-small.png** at 440×280 and **promo-marquee.png** at 1400×560. Generate the promo art on Windows with `pwsh -File scripts/store-assets.ps1`.

The five 1280×800 PNG screenshots show the actual extension running in Chrome on synthetic fixture text. They cover detection, insertion results, the toolbar popup document, mixed-direction text, and Settings. The popup image shows the Arabic full expression selected. The browser smoke test inspected both available choices. The native select menu is outside the headless screenshot.

For a native toolbar replacement screenshot, use a fresh Chrome profile, grant the fixture access, open the toolbar popup, and capture the popup with the preferred-expression chooser open. Keep both choices legible, remove identifying UI, and use 1280×800 or 640×400. The local capture route does not reproduce the browser's native permission dialog.

[Official store image guidance](https://developer.chrome.com/docs/webstore/images)
