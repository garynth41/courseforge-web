/* Apply the saved appearance before styles load, without touching course data. */
(() => {
  'use strict';
  const key = 'courseforge-theme';
  const valid = value => value === 'dark' || value === 'light';
  const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  let preference = null;
  try { const stored = globalThis.localStorage?.getItem(key); if (valid(stored)) preference = stored; } catch {}
  let theme;
  function apply(value) {
    theme = value;
    document.documentElement.dataset.theme = value;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', value === 'dark' ? '#111521' : '#f5f6fb');
    document.querySelectorAll('[data-action="toggle-theme"]').forEach(button => {
      button.setAttribute('aria-checked', String(value === 'dark'));
      button.setAttribute('title', value === 'dark' ? 'Turn dark mode off' : 'Turn dark mode on');
    });
    document.dispatchEvent(new CustomEvent('courseforge-theme-change', {detail:{theme:value}}));
    return value;
  }
  function setTheme(value) {
    if (!valid(value)) throw new TypeError('Choose light or dark appearance.');
    preference = value;
    try { globalThis.localStorage?.setItem(key, value); } catch {}
    return apply(value);
  }
  globalThis.CourseForgeTheme = Object.freeze({getTheme:() => theme, setTheme, toggleTheme:() => setTheme(theme === 'dark' ? 'light' : 'dark')});
  apply(preference || (media?.matches ? 'dark' : 'light'));
  media?.addEventListener?.('change', event => { if (!preference) apply(event.matches ? 'dark' : 'light'); });
  globalThis.addEventListener?.('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = valid(event.newValue) ? event.newValue : null;
    apply(preference || (media?.matches ? 'dark' : 'light'));
  });
})();
