importScripts('../shared/settings.js');

const scriptId = 'salli-writing';
const files = [
  'src/shared/settings.js', 'src/languages/patterns.js', 'src/content/detector.js',
  'src/content/editor.js', 'src/content/insertion.js', 'src/content/reminder.js',
  'src/content/content.js'
];

async function reconcile() {
  const { origins = [] } = await chrome.permissions.getAll();
  const matches = origins.filter(origin => /^(https?|\*):\/\//.test(origin));
  const [current] = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
  if (!matches.length) {
    if (current) await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
    return;
  }
  const definition = { id: scriptId, matches, js: files, runAt: 'document_idle' };
  if (current) await chrome.scripting.updateContentScripts([definition]);
  else await chrome.scripting.registerContentScripts([definition]);
}

let pending = Promise.resolve();
function refresh() {
  pending = pending.catch(() => {}).then(reconcile);
  return pending;
}
const wake = () => { refresh().catch(() => console.warn('Salli could not refresh its site registration.')); };
chrome.runtime.onInstalled.addListener(() => {
  wake();
  Salli.migratePreference().catch(() => console.warn('Salli could not migrate its preferred expression.'));
});
chrome.runtime.onStartup.addListener(wake);
chrome.permissions.onAdded.addListener(wake);
chrome.permissions.onRemoved.addListener(async () => {
  wake();
  // Existing content scripts need to release their UI and in-memory snapshot.
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(tabs.map(tab => chrome.tabs.sendMessage(tab.id, { type: 'salli-permissions' })));
});
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message?.type === 'salli-access' && sender.url) {
    try {
      const url = new URL(sender.url);
      if (!/^https?:$/.test(url.protocol)) return;
      chrome.permissions.contains({ origins: [url.protocol + '//' + url.hostname + '/*'] })
        .then(respond, () => respond(false));
      return true;
    } catch { return; }
  }
  if (message?.type !== 'salli-attach' || sender.tab || sender.url !== chrome.runtime.getURL('src/popup/popup.html') ||
      !Number.isInteger(message.tabId) || message.tabId < 0) return;
  refresh().then(async () => {
    const tab = await chrome.tabs.get(message.tabId);
    const url = new URL(tab.url);
    if (!/^https?:$/.test(url.protocol)) return false;
    const origin = url.protocol + '//' + url.hostname + '/*';
    if (!await chrome.permissions.contains({ origins: [origin] })) return false;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files });
    return true;
  }).then(respond, () => respond(false));
  return true;
});
