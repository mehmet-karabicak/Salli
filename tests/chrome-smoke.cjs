const { spawn } = require('node:child_process');
const { mkdtemp, readFile, writeFile, cp, mkdir } = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const root = path.resolve(__dirname, '..');
const scratch = path.join(os.tmpdir(), 'salli-chrome-qa');
const packageRoot = process.env.SALLI_UNPACKED_RELEASE || root;

async function main() {
  await mkdir(scratch, { recursive: true });
  const profile = process.env.SALLI_QA_PROFILE || await mkdtemp(path.join(scratch, 'chrome-'));
  const endpointPath = path.join(profile, 'DevToolsActivePort');
  const previousEndpoint = await readFile(endpointPath, 'utf8').catch(() => '');
  const chrome = spawn((process.env.SALLI_CHROME || (process.platform === 'win32' ? path.join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe') : 'google-chrome')), [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-background-networking',
    '--disable-crash-reporter', '--disable-breakpad', '--noerrdialogs',
    '--user-data-dir=' + profile,
    '--enable-unsafe-extension-debugging', 'about:blank'
  ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CHROME_HEADLESS: '1' } });
  chrome.stdout.pipe(process.stdout);
  chrome.stderr.pipe(process.stderr);
  chrome.on('exit', (code, signal) => console.log('Chrome exited', code, signal));
  const closed = new Promise(resolve => chrome.once('exit', resolve));
  const server = spawn(process.execPath, ['tests/serve.cjs'], { cwd: root, windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    let address;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const currentEndpoint = await readFile(endpointPath, 'utf8');
        if (currentEndpoint === previousEndpoint) { await delay(100); continue; }
        const [port, endpoint] = currentEndpoint.trim().split(/\r?\n/);
        address = 'ws://127.0.0.1:' + port + endpoint;
        break;
      } catch { await delay(100); }
    }
    assert.ok(address, 'Chrome exposes an isolated debugging endpoint');
    socket = new WebSocket(address);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    const pending = new Map();
    const requests = [];
    const exceptions = [];
    let sequence = 0;
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
      if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.text);
      const callback = pending.get(message.id);
      if (callback) callback(message);
    });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(method + ' timed out'));
      }, 8000);
      pending.set(id, message => {
        pending.delete(id);
        clearTimeout(timer);
        if (message.error) reject(new Error(method + ': ' + message.error.message));
        else resolve(message.result);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const { id } = await send('Extensions.loadUnpacked', { path: packageRoot });
    console.log('Loaded unpacked extension', id);
    async function open(url) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      await send('Runtime.enable', {}, sessionId);
      await send('Network.enable', {}, sessionId);
      const contexts = await send('Page.navigate', { url }, sessionId);
      assert.ok(!contexts.errorText, contexts.errorText);
      const evaluate = async expression => {
        const result = await send('Runtime.evaluate', {
          expression, awaitPromise: true, returnByValue: true, userGesture: true
        }, sessionId);
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
        return result.result.value;
      };
      await delay(550);
      return { targetId, sessionId, evaluate };
    }
    const prefix = 'chrome-extension://' + id;
    const options = await open(prefix + '/src/options/options.html');
    assert.equal(await options.evaluate("document.title"), 'Salli settings');
    if (process.env.SALLI_PERSIST) {
      if (process.env.SALLI_PERSIST === 'seed') {
        assert.equal(await options.evaluate("chrome.runtime.getManifest().version"), '0.1.3');
        await options.evaluate("chrome.storage.local.set({preferred:'صلى الله عليه وسلم',theme:'dark',autoExpand:false,excluded:['example.test']})");
      } else {
        assert.equal(await options.evaluate("chrome.runtime.getManifest().version"), '0.2.1');
        assert.deepEqual(await options.evaluate("chrome.storage.local.get(['preferred','theme','autoExpand','excluded'])"),
          {preferred:'صلى الله عليه وسلم',theme:'dark',autoExpand:false,excluded:['example.test']});
        await send('Page.handleJavaScriptDialog', { accept: true }, options.sessionId).catch(() => {});
        const dialogRespond = event => {
          const message = JSON.parse(event.data);
          if (message.method === 'Page.javascriptDialogOpening') {
            send('Page.handleJavaScriptDialog', { accept: true }, options.sessionId).catch(() => {});
          }
        };
        socket.addEventListener('message', dialogRespond);
        await send('Page.enable', {}, options.sessionId);
        await options.evaluate("document.querySelector('#reset').click()");
        await delay(300);
        socket.removeEventListener('message', dialogRespond);
        const reset = await options.evaluate("chrome.storage.local.get(['preferred','theme','autoExpand','excluded'])");
        assert.deepEqual(reset, {preferred:'ﷺ',theme:'system',autoExpand:false,excluded:[]});
      }
      console.log('Persistence mode passed:', process.env.SALLI_PERSIST);
      await send('Browser.close').catch(() => {});
      return;
    }
    const popup = await open(prefix + '/src/popup/popup.html');
    assert.equal(await popup.evaluate("document.querySelector('#version').textContent"), 'v0.2.1');
    assert.equal(await popup.evaluate("document.querySelector('#enabled').checked"), true);
    const choices = selector => 'Array.from(document.querySelector(' + JSON.stringify(selector) + ').options, option => option.value)';
    assert.deepEqual(await popup.evaluate(choices('#preferred')), ['ﷺ', 'صلى الله عليه وسلم']);
    assert.deepEqual(await options.evaluate(choices('[data-key="preferred"]')), ['ﷺ', 'صلى الله عليه وسلم']);
    assert.equal(await options.evaluate("document.querySelector('[data-key=autoExpand]').checked"), false);
    console.log('Toolbar popup page and options page rendered');
    const fixture = await open('http://127.0.0.1:8765/');
    await fixture.evaluate("document.querySelector('#standard').focus()");
    assert.equal(await fixture.evaluate("!!document.querySelector('salli-overlay')"), false);
    const restricted = await open('chrome://extensions/');
    assert.equal(await restricted.evaluate("!!document.querySelector('salli-overlay')"), false);
    assert.equal(await popup.evaluate("document.querySelector('#site').disabled"), true);
    assert.equal(await options.evaluate("chrome.permissions.contains({origins:['http://127.0.0.1/*']})"), false);
    // Headless Chrome does not accept the native permission prompt. Use a disposable
    // manifest with only the loopback host pregranted to exercise the production JS.
    const staged = await mkdtemp(path.join(scratch, 'staging-'));
    for (const entry of ['manifest.json', 'src', 'icons', 'LICENSE']) {
      await cp(path.join(packageRoot, entry), path.join(staged, entry), { recursive: true });
    }
    const manifest = JSON.parse(await readFile(path.join(staged, 'manifest.json'), 'utf8'));
    manifest.host_permissions = ['http://127.0.0.1/*'];
    if (process.env.SALLI_LEXILOGOS) manifest.host_permissions.push('https://www.lexilogos.com/*');
    if (process.env.SALLI_CHATGPT) manifest.host_permissions.push('https://chatgpt.com/*');
    await writeFile(path.join(staged, 'manifest.json'), JSON.stringify(manifest));
    const { id: stagedId } = await send('Extensions.loadUnpacked', { path: staged });
    const testOptions = await open('chrome-extension://' + stagedId + '/src/options/options.html');
    const testPopup = await open('chrome-extension://' + stagedId + '/src/popup/popup.html');
    const assetPath = process.env.SALLI_CAPTURE ? path.join(root, 'release/store/assets') : null;
    if (assetPath) await mkdir(assetPath, { recursive: true });
    async function capture(tab, name) {
      if (!assetPath) return;
      await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, tab.sessionId);
      await delay(280);
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, tab.sessionId);
      await writeFile(path.join(assetPath, name + '.png'), Buffer.from(data, 'base64'));
    }
    assert.equal(await testOptions.evaluate("chrome.permissions.contains({origins:['http://127.0.0.1/*']})"), true);
    if (process.env.SALLI_CHATGPT) {
      const live = await open('https://chatgpt.com/');
      const selector = '#prompt-textarea';
      for (let attempt = 0; attempt < 15 && !await live.evaluate('!!document.querySelector(' + JSON.stringify(selector) + ')'); attempt++) await delay(450);
      const available = await live.evaluate('!!document.querySelector(' + JSON.stringify(selector) + ')');
      console.log('ChatGPT public composer available:', available);
      if (available) {
        await live.evaluate("document.querySelector('#prompt-textarea').focus()");
        await send('Input.insertText', { text: 'Our Prophet (SAWS)' }, live.sessionId);
        await delay(550);
        console.log('ChatGPT synthetic composer result:', await live.evaluate("document.querySelector('#prompt-textarea').textContent"));
      }
      await send('Browser.close').catch(() => {});
      return;
    }
    const page = await open(process.env.SALLI_LEXILOGOS
      ? 'https://www.lexilogos.com/keyboard/arabic.htm' : 'http://127.0.0.1:8765/');
    if (assetPath) await send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false
    }, page.sessionId);
    const exists = () => page.evaluate("!!document.querySelector('salli-overlay')");
    const focus = async selector => {
      await page.evaluate('document.querySelector(' + JSON.stringify(selector) + ').focus()');
      await delay(400);
    };
    // Inspect the closed shadow tree from DevTools without changing the app.
    const tree = async () => {
      const { root } = await send('DOM.getDocument', { depth: -1, pierce: true }, page.sessionId);
      const nodes = [];
      function walk(node) {
        nodes.push(node);
        for (const child of [...(node.children || []), ...(node.shadowRoots || [])]) walk(child);
      }
      walk(root);
      return nodes;
    };
    const marked = nodes => nodes.filter(item => item.nodeName === 'BUTTON' &&
      item.attributes?.includes('marker') && !item.attributes.includes('hidden'));
    async function click(node, button = 'left') {
      const { model } = await send('DOM.getBoxModel', { nodeId: node.nodeId }, page.sessionId);
      const [left, top, , , right, bottom] = model.border;
      const x = (left + right) / 2, y = (top + bottom) / 2;
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 }, page.sessionId);
      }
      await delay(330);
    }
    async function press(node, key, code, windowsVirtualKeyCode) {
      await send('Page.bringToFront', {}, page.sessionId);
      await send('DOM.focus', { nodeId: node.nodeId }, page.sessionId);
      assert.equal(await page.evaluate("document.activeElement.localName"), 'salli-overlay');
      for (const type of ['keyDown', 'keyUp']) {
        const text = type === 'keyDown' ? key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined : undefined;
        await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode, text }, page.sessionId);
      }
      await delay(330);
    }
    async function markerStyle(marker) {
      const { object } = await send('DOM.resolveNode', { nodeId: marker.nodeId }, page.sessionId);
      const { result } = await send('Runtime.callFunctionOn', { objectId: object.objectId,
        functionDeclaration: 'function () { const style = getComputedStyle(this); return { background: style.backgroundColor, color: style.color, border: style.borderTopWidth, shadow: style.boxShadow, top: this.getBoundingClientRect().top, cssFocus: this.matches(":focus-visible") }; }',
        returnByValue: true }, page.sessionId);
      return { ...result.value, objectId: object.objectId };
    }
    const hasPanel = async () => (await tree()).some(item => item.attributes?.includes('panel'));
    async function setPreference(page, selector, value) {
      await page.evaluate('(() => { const field = document.querySelector(' + JSON.stringify(selector) +
        '); field.value = ' + JSON.stringify(value) + '; field.dispatchEvent(new Event("change")); })()');
      await delay(140);
    }
    if (process.env.SALLI_LEXILOGOS) {
      for (let attempt = 0; attempt < 30 && !await page.evaluate("!!document.querySelector('textarea#bar')"); attempt++) await delay(300);
      assert.equal(await page.evaluate("!!document.querySelector('textarea#bar')"), true);
      await send('Page.bringToFront', {}, page.sessionId);
      await page.evaluate((() => {
        const editor = document.querySelector('#bar');
        window.salliTrace = [];
        for (const type of ['beforeinput', 'input', 'keyup', 'focus', 'blur']) {
          editor.addEventListener(type, event => window.salliTrace.push({
            type, inputType: event.inputType, prevented: event.defaultPrevented,
            selection: [editor.selectionStart, editor.selectionEnd], value: editor.value
          }));
        }
      }).toString().replace(/^/, '(') + ')()');
      async function seed(value, native) {
        await page.evaluate("(() => { const editor = document.querySelector('#bar'); editor.blur(); editor.value = ''; editor.focus(); window.salliTrace = []; })()");
        if (native) await send('Input.insertText', { text: value }, page.sessionId);
        else await page.evaluate('(() => { const editor = document.querySelector("#bar"); editor.value = ' +
          JSON.stringify(value) + '; editor.dispatchEvent(new InputEvent("input",{ bubbles:true })); })()');
        await delay(450);
      }
      const value = () => page.evaluate("document.querySelector('#bar').value");
      await seed('nbyna', true);
      console.log('Native transliteration:', { value: await value(), markers: marked(await tree()).length,
        events: await page.evaluate('salliTrace') });
      const failures = [];
      for (const expression of ['ﷺ', 'صلى الله عليه وسلم']) {
        await setPreference(testOptions, '[data-key="preferred"]', expression);
        for (const ref of ['النبي', 'الرسول', 'نبينا', 'فنبينا', 'ونبينا', 'فَنَبِيُّنَا']) {
          if (process.env.SALLI_LEXILOGOS === 'probe') break;
          for (const native of [true, false]) {
            const text = ref + ' قال';
            await seed(text, native);
            const markers = marked(await tree());
            if (markers.length === 1) await click(markers[0]);
            const actual = await value();
            const expected = ref + ' ' + expression + ' قال';
            console.log(native ? 'Native' : 'Seeded', ref, expression, markers.length, actual,
              actual === expected ? 'PASS' : 'FAIL');
            if (actual !== expected || markers.length !== 1) failures.push({ ref, expression, native, actual });
          }
        }
        await seed('النبي ﷺوالرسول؛ فَنَبِيُّنَا', true);
        for (const count of [2, 1]) {
          const markers = marked(await tree());
          if (process.env.SALLI_LEXILOGOS === 'probe') {
            console.log('Before multiple click', count, await value(), await exists(),
              (await tree()).filter(node => node.nodeName === 'BUTTON' && node.attributes?.includes('marker')).map(node => node.attributes));
            console.log('Editor bounds', await page.evaluate("JSON.stringify(document.querySelector('#bar').getBoundingClientRect())"));
          }
          if (markers.length === count) await click(markers[0]);
          if (process.env.SALLI_LEXILOGOS === 'probe') console.log('After multiple click', await page.evaluate('salliTrace'), await hasPanel());
        }
        const expected = 'النبي ﷺوالرسول ' + expression + '؛ فَنَبِيُّنَا ' + expression;
        if (await value() !== expected) failures.push({ expected, actual: await value() });
        console.log('Multiple references', expression, await value(), await value() === expected ? 'PASS' : 'FAIL');
      }
      console.log('Lexilogos failure count:', failures.length);
      if (process.env.SALLI_LEXILOGOS === 'verify') assert.deepEqual(failures, []);
      await send('Browser.close').catch(() => {});
      return;
    }
    await focus('#standard');
    assert.equal(await exists(), true);
    assert.equal(marked(await tree()).length, 1);
    await testOptions.evaluate("chrome.storage.local.set({theme:'light'})");
    await delay(250);
    let style = await markerStyle(marked(await tree())[0]);
    assert.equal(style.background, 'rgba(0, 0, 0, 0)');
    assert.equal(style.border, '0px');
    assert.equal(style.shadow, 'none');
    assert.equal(style.color, 'rgb(220, 38, 38)');
    await capture(page, '01-detection');
    await click(marked(await tree())[0]);
    assert.equal(await hasPanel(), false);
    assert.equal(await page.evaluate("document.querySelector('#standard').value"),
      'Prophet Muhammad ﷺ taught us many things. Prophet Muhammad ﷺ also encouraged patience.');
    await capture(page, '02-one-click-insertion');
    assert.equal(await exists(), false);
    await page.evaluate("document.execCommand('undo')");
    await delay(400);
    assert.equal(await exists(), true);
    await page.evaluate("document.execCommand('redo')");
    await delay(400);
    assert.equal(await exists(), false);
    const possessives = [
      ["The Prophet's", ' teachings'],
      ['The Prophet’s', ' teachings'],
      ["Our Prophet's", ' life'],
      ["Prophet Muhammad's", ' companions'],
      ["The Messenger of Allah's", ' words']
    ];
    await focus('#possessive');
    async function setPossessive(text) {
      await page.evaluate('(() => { const field = document.querySelector("#possessive"); field.value = ' +
        JSON.stringify(text) + '; field.dispatchEvent(new InputEvent("input", { bubbles: true })); })()');
      await delay(300);
    }
    for (const expression of ['ﷺ', 'صلى الله عليه وسلم']) {
      await setPreference(testOptions, '[data-key="preferred"]', expression);
      for (const [title, rest] of possessives) {
        await setPossessive(title + rest);
        const markers = marked(await tree());
        assert.equal(markers.length, 1);
        // Mirror the fixture textarea independently and compare the marker with the caret
        // immediately after the suffix, rather than inferring its placement from the edit.
        const caret = await page.evaluate('(() => { const input = document.querySelector("#possessive");' +
          'const box = input.getBoundingClientRect(), css = getComputedStyle(input);' +
          'const ctx = document.createElement("canvas").getContext("2d"); ctx.font = css.font;' +
          'return box.left + input.clientLeft + parseFloat(css.paddingLeft) + ctx.measureText(' + JSON.stringify(title) + ').width; })()');
        const { model } = await send('DOM.getBoxModel', { nodeId: markers[0].nodeId }, page.sessionId);
        assert.ok(Math.abs(model.border[0] - (caret + 3)) < 4, 'marker is after ' + title);
        await click(markers[0]);
        assert.equal(await page.evaluate("document.querySelector('#possessive').value"), title + ' ' + expression + rest);
        assert.equal(await exists(), false);
      }
      await setPossessive("The Prophet's " + expression + ' teachings');
      assert.equal(await exists(), false);
    }
    await setPreference(testOptions, '[data-key="preferred"]', 'ﷺ');
    const expansionValue = () => page.evaluate("document.querySelector('#auto-expansion').value");
    async function nativeText(text) {
      await send('Input.insertText', { text }, page.sessionId);
      await delay(420);
    }
    await focus('#auto-expansion');
    await nativeText('Our Prophet PBUH ');
    assert.equal(await expansionValue(), 'Our Prophet PBUH ');
    await click(marked(await tree())[0]);
    assert.equal(await expansionValue(), 'Our Prophet ﷺ ');
    await testOptions.evaluate("chrome.storage.local.set({autoExpand:true})");
    await delay(200);
    await page.evaluate("document.querySelector('#auto-expansion').value = ''");
    await nativeText('Our Prophet PBUH ');
    assert.equal(await expansionValue(), 'Our Prophet ﷺ ');
    await setPreference(testOptions, '[data-key="preferred"]', 'صلى الله عليه وسلم');
    await page.evaluate("document.querySelector('#auto-expansion').value = ''");
    await nativeText('Hz. Muhammed SAV');
    assert.equal(await expansionValue(), 'Hz. Muhammed SAV');
    await nativeText('S');
    assert.equal(await expansionValue(), 'Hz. Muhammed SAVS');
    await nativeText(' ');
    const expanded = 'Hz. Muhammed صلى الله عليه وسلم ';
    assert.equal(await expansionValue(), expanded);
    assert.equal(await page.evaluate("document.querySelector('#auto-expansion').selectionStart"), expanded.length);
    await page.evaluate("document.execCommand('undo')");
    await delay(400);
    assert.equal(await expansionValue(), 'Hz. Muhammed SAVS ');
    await page.evaluate("document.execCommand('redo')");
    await delay(400);
    assert.equal(await expansionValue(), expanded);
    await page.evaluate("(() => { const field = document.querySelector('#auto-expansion'); field.setSelectionRange(field.value.length, field.value.length); })()");
    await nativeText('النبي ص');
    assert.equal(await expansionValue(), expanded + 'النبي ص');
    assert.equal(await exists(), false);
    await nativeText('ادق');
    assert.equal(await expansionValue(), expanded + 'النبي صادق');
    await nativeText('. نَبِيُّنَا (ص)؛ Our Prophet (pbuh)!');
    assert.equal(await expansionValue(), expanded + 'النبي صادق. نَبِيُّنَا (ص)؛ Our Prophet صلى الله عليه وسلم!');
    await page.evaluate("document.querySelector('#auto-expansion').value = ''");
    await nativeText('قال الرسول ص ');
    assert.equal(await expansionValue(), 'قال الرسول ص ');
    assert.equal(marked(await tree()).length, 1);
    await click(marked(await tree())[0]);
    assert.equal(await expansionValue(), 'قال الرسول صلى الله عليه وسلم ');
    await page.evaluate("document.querySelector('#auto-expansion').value = ''");
    await nativeText('Prophet Muhammad صلى الله عليه وسلمs');
    assert.equal(await exists(), false);
    await page.evaluate("(() => { const field = document.querySelector('#auto-expansion'); field.value = 'the Prophet Moses end'; field.setSelectionRange(17, 18); })()");
    await nativeText('(PBUH) ');
    assert.equal(await expansionValue(), 'the Prophet Moses صلى الله عليه وسلم end');
    assert.equal(await page.evaluate("document.querySelector('#auto-expansion').selectionStart"), 'the Prophet Moses صلى الله عليه وسلم '.length);
    await focus('#limited-expansion');
    await nativeText('Our Prophet PBUH ');
    assert.equal(await page.evaluate("document.querySelector('#limited-expansion').value"), 'Our Prophet PBUH ');
    assert.equal(marked(await tree()).length, 1);
    await testOptions.evaluate("(() => { const check = document.querySelector('[data-key=autoExpand]'); check.checked = false; check.dispatchEvent(new Event('change')); })()");
    await delay(200);
    await focus('#auto-expansion');
    await page.evaluate("document.querySelector('#auto-expansion').value = ''");
    await nativeText('Our Prophet PBUH ');
    assert.equal(await expansionValue(), 'Our Prophet PBUH ');
    await testOptions.evaluate("(() => { const check = document.querySelector('[data-key=autoExpand]'); check.checked = true; check.dispatchEvent(new Event('change')); })()");
    await delay(220);
    assert.equal(await expansionValue(), 'Our Prophet PBUH ');
    await nativeText('and our Messenger (PBUH).');
    assert.equal(await expansionValue(), 'Our Prophet PBUH and our Messenger صلى الله عليه وسلم.');
    await nativeText(' Our Prophet SAW');
    assert.match(await expansionValue(), /SAW$/);
    await nativeText('S');
    assert.match(await expansionValue(), /SAWS$/);
    await nativeText('.');
    assert.match(await expansionValue(), /Our Prophet صلى الله عليه وسلم\.$/);
    await nativeText(' The Prophet saw ');
    assert.match(await expansionValue(), /The Prophet saw $/);
    await focus('#rich-expansion');
    await page.evaluate("(() => { const node = document.querySelector('#rich-expansion em').firstChild; getSelection().collapse(node, node.length); })()");
    await nativeText(').');
    assert.equal(await page.evaluate("document.querySelector('#rich-expansion').textContent"), 'Our Prophet\u00a0صلى الله عليه وسلم.');
    assert.equal(await page.evaluate("document.querySelector('#rich-expansion strong').textContent"), 'Our Prophet');
    assert.equal(await page.evaluate("document.querySelector('#rich-expansion em').textContent"), '\u00a0صلى الله عليه وسلم.');
    assert.equal(await page.evaluate("getSelection().focusOffset"), ' صلى الله عليه وسلم.'.length);
    await setPreference(testOptions, '[data-key="preferred"]', 'ﷺ');
    await focus('#rich');
    assert.equal(marked(await tree()).length, 1);
    await testOptions.evaluate("chrome.storage.local.set({theme:'dark'})");
    await delay(250);
    style = await markerStyle(marked(await tree())[0]);
    assert.equal(style.background, 'rgba(0, 0, 0, 0)');
    assert.equal(style.color, 'rgb(255, 102, 102)');
    const textTop = await page.evaluate("(() => { const range = document.createRange(); range.selectNodeContents(document.querySelector('#rich em')); return range.getBoundingClientRect().top; })()");
    assert.ok(style.top < textTop && style.top >= textTop - 6, 'superscript position');
    await setPreference(testOptions, '[data-key="preferred"]', 'صلى الله عليه وسلم');
    assert.equal(await testPopup.evaluate("document.querySelector('#preferred').value"), 'صلى الله عليه وسلم');
    await capture(testPopup, '03-toolbar-popup');
    assert.equal((await send('Runtime.callFunctionOn', { objectId: style.objectId,
      functionDeclaration: 'function () { return this.isConnected; }', returnByValue: true }, page.sessionId)).result.value, true);
    await click(marked(await tree())[0]);
    assert.equal(await hasPanel(), false);
    assert.equal(await page.evaluate("document.querySelector('#rich').textContent"),
      'Prophet Muhammad صلى الله عليه وسلم taught us patience.');
    assert.equal(await page.evaluate("!!document.querySelector('#rich strong')"), true);
    await setPreference(testPopup, '#preferred', 'ﷺ');
    assert.equal(await testOptions.evaluate("document.querySelector('[data-key=preferred]').value"), 'ﷺ');
    await focus('#rtl');
    assert.equal(await exists(), true);
    await press(marked(await tree())[0], 'Enter', 'Enter', 13);
    assert.equal(await page.evaluate("document.querySelector('#rtl').textContent"),
      'قال رَسُولُ اللَّهِ ﷺ إنما الأعمال بالنيات');
    assert.equal(await hasPanel(), false);
    await focus('#single');
    await press(marked(await tree())[0], ' ', 'Space', 32);
    assert.equal(await page.evaluate("document.querySelector('#single').value"), 'The Prophet of Islam ﷺ');
    assert.equal(await hasPanel(), false);
    await focus('#mixed');
    assert.equal(marked(await tree()).length, 2);
    await capture(page, '04-multilingual');
    const beforeDismissal = await page.evaluate("document.querySelector('#mixed').value");
    await click(marked(await tree())[0], 'right');
    assert.equal(marked(await tree()).length, 2);
    const dismiss = (await tree()).find(node => node.nodeName === 'BUTTON' &&
      node.children?.some(child => child.nodeValue === 'Dismiss'));
    assert.ok(dismiss, 'the secondary dismissal action is labeled Dismiss');
    await click(dismiss);
    assert.equal(marked(await tree()).length, 1);
    assert.equal(await page.evaluate("document.querySelector('#mixed').value"), beforeDismissal);
    await click(marked(await tree())[0]);
    assert.equal(await page.evaluate("document.querySelector('#mixed').value"),
      beforeDismissal.replace('The Messenger of Allah', 'The Messenger of Allah ﷺ'));
    await focus('#titles');
    assert.equal(marked(await tree()).length, 4);
    await click(marked(await tree())[0]);
    assert.equal(marked(await tree()).length, 3);
    await click(marked(await tree())[1]);
    assert.equal(await page.evaluate("document.querySelector('#titles').value"),
      'the Prophet ﷺ; the Prophet Moses; our Messenger ﷺ\nوَالنَّبِيُّ ﷺ؛ النَّبيُّ مُوسَى؛ لِلرَّسُولِ ﷺ');
    assert.equal(await hasPanel(), false);
    await focus('#scripted-arabic');
    await send('Input.insertText', { text: 'nbyna' }, page.sessionId);
    await delay(330);
    assert.equal(marked(await tree()).length, 1);
    await click(marked(await tree())[0]);
    assert.equal(await page.evaluate("document.querySelector('#scripted-arabic').value"), 'نبينا ﷺ');
    for (const selector of ['#readonly', '#password', '#search', '#payment', '#ignored', '#one-time-code',
      '#verification', '#email', '#telephone']) {
      await focus(selector);
      assert.equal(await exists(), false, selector);
    }
    await page.evaluate("document.querySelector('#add').click()");
    await delay(400);
    assert.equal(marked(await tree()).length, 2);
    await press(marked(await tree())[0], 'Delete', 'Delete', 46);
    assert.equal(marked(await tree()).length, 1);
    const current = await page.evaluate("(() => { const field = document.querySelector('#dynamic textarea'); field.maxLength = field.value.length + 1; return field.value; })()");
    await click(marked(await tree())[0]);
    assert.equal(await page.evaluate("document.querySelector('#dynamic textarea').value"), current);
    assert.equal(await hasPanel(), true);
    await testOptions.evaluate("chrome.storage.local.set({enabled:false})");
    await delay(400);
    assert.equal(await exists(), false);
    await testOptions.evaluate("chrome.storage.local.set({enabled:true,excluded:['127.0.0.1']})");
    await delay(400);
    assert.equal(await exists(), false);
    await testOptions.evaluate("chrome.storage.local.set({excluded:[]})");
    await focus('#dynamic textarea');
    assert.equal(await exists(), true);
    await page.evaluate("document.querySelector('#dynamic textarea').remove()");
    await delay(250);
    assert.equal(await exists(), false);
    await focus('#narrow');
    assert.equal(marked(await tree()).length, 1);
    const oldPosition = marked(await tree())[0].attributes.find(value => value.startsWith('left:'));
    await page.evaluate("document.querySelector('#narrow').style.width = '320px'");
    await delay(300);
    const newPosition = marked(await tree())[0].attributes.find(value => value.startsWith('left:'));
    assert.notEqual(oldPosition, newPosition);
    await testOptions.evaluate("document.querySelector('#allow-all').scrollIntoView({block:'center'})");
    await capture(testOptions, '05-settings-and-access');
    const localPreferences = await testOptions.evaluate("chrome.storage.local.get(null)");
    assert.ok(Object.keys(localPreferences).every(key => Object.hasOwn({enabled:1,excluded:1,preferred:1,autoExpand:1,theme:1}, key)));
    assert.deepEqual(exceptions, []);
    assert.deepEqual(requests.filter(url => /^https?:\/\//.test(url) && !url.startsWith('http://127.0.0.1:8765/')), []);
    console.log('Browser checks passed: opt-in defaults, restricted pages, marker placement, resize and removal, direct and automatic edits, live settings, fallback, history, and exclusions.');
    await send('Browser.close').catch(() => {});
  } finally {
    socket?.close();
    if (chrome.exitCode === null && chrome.signalCode === null) {
      await Promise.race([closed, delay(1500)]);
      if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill();
    }
    server.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
