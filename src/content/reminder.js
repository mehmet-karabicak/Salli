(() => {
  const S = globalThis.Salli;
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
:host { all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; }
.surface { color-scheme: light dark; font: 14px/1.35 system-ui, sans-serif; color: CanvasText; }
.light { color-scheme: light; } .dark { color-scheme: dark; }
button { font: inherit; cursor: pointer; pointer-events: auto; }
button:focus-visible { outline: 2px solid #26946b; outline-offset: 2px; }
.marker { appearance: none; position: fixed; border: 0; background: transparent; box-shadow: none;
  color: var(--marker); font: 800 var(--size)/1 system-ui; padding: 1px 3px; min-width: 16px; min-height: 16px; }
.marker:not(:focus-visible) { outline: none; }
.dark .marker { color: var(--dark-marker); }
@media (prefers-color-scheme: dark) { .system .marker { color: var(--dark-marker); } }
.animate .marker:hover { transform: scale(1.13); }
.panel { position: fixed; pointer-events: auto; background: Canvas; color: CanvasText; padding: 12px;
  width: min(252px, calc(100vw - 38px)); border: 1px solid GrayText; border-radius: 10px;
  display: grid; gap: 7px; box-shadow: 0 4px 16px #0003; }
.panel button { text-align: start; background: Canvas; color: CanvasText; border: 1px solid GrayText;
  min-height: 32px; border-radius: 5px; padding: 4px 8px; }
.panel button:hover { background: color-mix(in srgb, #176347 12%, Canvas); }
.panel p { margin: 0; }
.dismiss-panel { width: max-content; padding: 4px; }
[hidden] { display: none !important; }
@media (prefers-reduced-motion: reduce) { .animate .marker:hover { transform: none; } }
`.trim());

  class Reminder {
    constructor(onDismiss, onInsert) {
      this.onDismiss = onDismiss;
      this.onInsert = onInsert;
      this.host = document.createElement('salli-overlay');
      this.root = this.host.attachShadow({ mode: 'closed' });
      this.root.adoptedStyleSheets = [styles];
      this.surface = document.createElement('div');
      this.root.append(this.surface);
      this.root.addEventListener('pointerdown', event => {
        // Mouse interaction can retain the editor caret. Keyboard controls still take focus.
        if (event.pointerType === 'mouse' && event.target instanceof HTMLButtonElement) event.preventDefault();
      });
      this.root.addEventListener('keydown', event => {
        if (event.key === 'Escape' && this.panel) {
          event.stopPropagation();
          this.close(true);
        }
      });
    }
    clear() {
      this.close();
      this.markers = [];
      this.surface.replaceChildren();
      this.host.remove();
    }
    close(focus = false) {
      if (!this.panel) return;
      this.panel.remove();
      this.panel = null;
      if (focus) this.anchor?.focus({ preventScroll: true });
      this.anchor = null;
    }
    render(matches, settings) {
      this.clear();
      this.settings = settings;
      if (!matches.length) return;
      this.surface.className = 'surface ' + settings.theme + (settings.animation ? ' animate' : '');
      this.surface.style.setProperty('--marker', settings.color);
      this.surface.style.setProperty('--dark-marker', settings.color === S.defaults.color ? '#ff6666' : settings.color);
      this.surface.style.setProperty('--size', settings.size + 'px');
      this.markers = matches.map((match, index) => {
        const button = this.button('*', event => {
          if (!event.isTrusted) return;
          this.close();
          const failedExpression = this.onInsert(match);
          if (failedExpression && button.isConnected) this.showCopy(button, failedExpression);
        });
        button.className = 'marker';
        button.title = 'Insert salawat · Right-click for Dismiss';
        button.setAttribute('aria-label', 'Insert salawat, reminder ' + (index + 1) + '. Dismiss with Delete.');
        button.setAttribute('aria-keyshortcuts', 'Delete');
        button.addEventListener('contextmenu', event => {
          if (!event.isTrusted) return;
          event.preventDefault();
          event.stopPropagation();
          this.openPanel(button, 'Salli reminder actions', [
            this.button('Dismiss', dismissEvent => {
              if (dismissEvent.isTrusted) this.onDismiss(match);
            })
          ], 'dismiss-panel');
        });
        button.addEventListener('keydown', event => {
          if (!event.isTrusted || event.key !== 'Delete') return;
          event.preventDefault();
          event.stopPropagation();
          this.onDismiss(match);
        });
        this.surface.append(button);
        return { button, match };
      });
      document.documentElement.append(this.host);
    }
    button(label, action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', action);
      return button;
    }
    openPanel(anchor, label, contents, extraClass = '') {
      this.close();
      this.anchor = anchor;
      const panel = this.panel = document.createElement('div');
      panel.className = extraClass ? 'panel ' + extraClass : 'panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', label);
      panel.append(...contents);
      this.surface.append(panel);
      this.placePanel();
      panel.querySelector('button').focus({ preventScroll: true });
    }
    showCopy(anchor, expression) {
      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      status.textContent = 'Salli could not insert the expression. You can copy it and paste it yourself.';
      const copy = this.button('Copy ' + expression, async event => {
        if (!event.isTrusted) return;
        try {
          await navigator.clipboard.writeText(expression);
          status.textContent = 'Expression copied.';
        } catch { status.textContent = 'Clipboard unavailable. Expression: ' + expression; }
        this.placePanel();
      });
      copy.dir = 'auto';
      this.openPanel(anchor, 'Salli clipboard fallback', [status, copy]);
    }
    placePanel() {
      if (!this.panel || !this.anchor) return;
      if (this.anchor.hidden) { this.close(); return; }
      const box = this.anchor.getBoundingClientRect();
      const width = this.panel.offsetWidth, height = this.panel.offsetHeight;
      this.panel.style.left = Math.max(6, Math.min(box.left, innerWidth - width - 6)) + 'px';
      this.panel.style.top = Math.max(6, Math.min(box.bottom + 5 + height <= innerHeight
        ? box.bottom + 5 : box.top - height - 5, innerHeight - height - 6)) + 'px';
      this.panel.style.maxHeight = 'calc(100vh - 36px)';
      this.panel.style.overflow = 'auto';
    }
    position(editor, state) {
      if (!this.markers?.length) return;
      const bounds = editor.getBoundingClientRect();
      const rtl = getComputedStyle(editor).direction === 'rtl';
      let fallback = 0;
      const viewport = bounds.right > 0 && bounds.bottom > 0 && bounds.left < innerWidth && bounds.top < innerHeight;
      S.coordinates(editor, state, this.surface, point => {
        for (const { button, match } of this.markers) {
          const rect = this.settings.marker === 'inline' ? point(match.markerEnd ?? match.end) : null;
          const inline = rect?.height > 0;
          const rawX = inline ? rect.left + (rtl ? -12 : 3)
            : Math.min(bounds.right, innerWidth - 4) - (++fallback * 20);
          const rawY = inline ? rect.top - 3 : bounds.top - 16;
          button.hidden = !viewport || (inline && (rect.bottom < Math.max(0, bounds.top) ||
            rect.top > Math.min(innerHeight, bounds.bottom) ||
            rect.left < Math.max(0, bounds.left) - 2 || rect.left > Math.min(innerWidth, bounds.right) + 2));
          button.style.left = Math.max(0, Math.min(rawX, innerWidth - 20)) + 'px';
          button.style.top = Math.max(0, Math.min(rawY, innerHeight - 24)) + 'px';
        }
      });
      this.placePanel();
    }
  }
  S.Reminder = Reminder;
})();
