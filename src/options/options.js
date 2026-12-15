(() => {
  const S = globalThis.Salli;
  const id = key => document.getElementById(key);
  const all = ['http://*/*', 'https://*/*'];
  const fields = [...document.querySelectorAll('[data-key]')];
  document.querySelector('[data-key="preferred"]').replaceChildren(
    ...S.expressions.map(expression => new Option(expression, expression)));
  const button = (label, action) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', () => run(action));
    return element;
  };
  async function run(action) {
    try {
      await action();
      await render();
    } catch (error) { id('status').textContent = error.message || 'The change could not be saved.'; }
  }
  function row(label, control) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = label;
    item.append(name);
    if (control) item.append(control);
    return item;
  }
  async function render() {
    const settings = await S.read();
    document.documentElement.dataset.theme = settings.theme;
    for (const field of fields) {
      if (field === document.activeElement && ['text', 'textarea', 'number'].includes(field.type)) continue;
      const value = settings[field.dataset.key];
      if (field.type === 'checkbox') field.checked = value;
      else field.value = Array.isArray(value) ? value.join('\n') : String(value);
    }
    id('controls').disabled = false;
    const list = settings.excluded.map(host => row(host, button('Remove', () => S.setSite(host, true))));
    id('excluded').replaceChildren(...(list.length ? list : [row('No excluded websites')]));
    id('clear').disabled = !list.length;
    const { origins = [] } = await chrome.permissions.getAll();
    const grants = origins.map(origin => row(origin, button('Revoke', async () => {
      if (!await chrome.permissions.remove({ origins: [origin] })) throw new Error('Manage this permission in Chrome’s extension settings.');
    })));
    id('granted').replaceChildren(...(grants.length ? grants : [row('No website access granted')]));
    id('allow-all').disabled = await chrome.permissions.contains({ origins: all });
  }
  id('preferences').addEventListener('submit', event => event.preventDefault());
  for (const field of fields) {
    field.addEventListener('change', () => run(async () => {
      if (!field.reportValidity()) return;
      const key = field.dataset.key;
      let value = field.type === 'checkbox' ? field.checked : field.value;
      if (field.tagName === 'TEXTAREA') value = value.split(/\r?\n/);
      if (key === 'extended') value = value === 'true';
      if (key === 'size') value = Number(value);
      await S.write({ [key]: value });
      id('status').textContent = 'Preferences saved.';
    }));
  }
  id('exclusion-form').addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const host = S.hostname(id('hostname').value);
      if (!host) throw new Error('Enter a valid HTTP or HTTPS hostname.');
      await S.setSite(host, false);
      id('hostname').value = '';
      id('status').textContent = host + ' excluded.';
    });
  });
  id('clear').addEventListener('click', () => run(() => S.write({ excluded: [] })));
  id('allow-all').addEventListener('click', () => run(async () => {
    const granted = await chrome.permissions.request({ origins: all });
    id('status').textContent = granted ? 'Website access granted. Reload open websites if needed.' : 'Website access was not granted.';
  }));
  id('reset').addEventListener('click', () => {
    if (confirm('Restore Salli’s default preferences?')) run(async () => {
      await S.write(S.defaults);
      id('status').textContent = 'Default preferences restored.';
    });
  });
  chrome.storage.onChanged.addListener(() => run(() => {}));
  chrome.permissions.onAdded.addListener(() => run(() => {}));
  chrome.permissions.onRemoved.addListener(() => run(() => {}));
  run(() => {});
})();
