(() => {
  const S = globalThis.Salli;
  const byId = id => document.getElementById(id);
  const enabled = byId('enabled'), site = byId('site'), grant = byId('grant');
  const preferred = byId('preferred'), note = byId('site-note'), status = byId('status');
  preferred.replaceChildren(...S.expressions.map(expression => new Option(expression, expression)));
  let tab, host, origin;
  const report = () => { status.textContent = 'Salli could not save this change.'; };

  async function render() {
    const settings = await S.read();
    document.documentElement.dataset.theme = settings.theme;
    enabled.checked = settings.enabled;
    enabled.disabled = preferred.disabled = false;
    preferred.value = settings.preferred;
    const access = origin && await chrome.permissions.contains({ origins: [origin] });
    site.checked = Boolean(access && !settings.excluded.includes(host));
    site.disabled = !access;
    grant.hidden = !origin || access;
    note.textContent = origin ? (access ? host : 'Allow access to show reminders on ' + host + '.')
      : 'Chrome restricts extension access on this page.';
  }

  enabled.addEventListener('change', () => S.write({ enabled: enabled.checked }).catch(report));
  site.addEventListener('change', async () => {
    try {
      await S.setSite(host, site.checked);
      if (site.checked) await attach();
    } catch { report(); }
  });
  preferred.addEventListener('change', () => S.write({ preferred: preferred.value }).catch(report));
  byId('settings').addEventListener('click', () => chrome.runtime.openOptionsPage().catch(report));
  byId('version').textContent = 'v' + chrome.runtime.getManifest().version;

  async function attach() {
    const attached = await chrome.runtime.sendMessage({ type: 'salli-attach', tabId: tab.id });
    status.textContent = attached ? '' : 'Reload the site to start Salli. Chrome may restrict this page.';
  }
  grant.addEventListener('click', async () => {
    try {
      if (!await chrome.permissions.request({ origins: [origin] })) {
        status.textContent = 'Website access was not granted.';
        return;
      }
      await S.setSite(host, true);
      await attach();
      await render();
    } catch { report(); }
  });

  (async () => {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url) {
      const url = new URL(tab.url);
      const store = url.hostname === 'chromewebstore.google.com' ||
        url.hostname === 'chrome.google.com' && url.pathname.startsWith('/webstore');
      if (/^https?:$/.test(url.protocol) && !store) {
        host = url.hostname;
        origin = url.protocol + '//' + host + '/*';
      }
    }
    await render();
  })().catch(report);
  chrome.storage.onChanged.addListener(() => render().catch(report));
  chrome.permissions.onAdded.addListener(() => render().catch(report));
  chrome.permissions.onRemoved.addListener(() => render().catch(report));
})();
