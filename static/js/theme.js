// Run before the stylesheet so the first frame uses the saved colour scheme.
(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'progresege_theme';
  let preference = 'system';
  try {
    const saved = localStorage.getItem(key);
    if (['light', 'dark'].includes(saved)) preference = saved;
  } catch {
    // Storage is optional in private windows.
  }

  function applyTheme() {
    const theme = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.preference = preference;
    document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#101627' : '#edf3ff';
    document.querySelectorAll('[data-scheme]').forEach(button => {
      button.setAttribute('aria-pressed', button.dataset.scheme === preference);
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-scheme]');
    if (!button) return;
    preference = button.dataset.scheme;
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(applyTheme);
    } else {
      applyTheme();
    }
    try {
      localStorage.setItem(key, preference);
    } catch {
      // The active choice still applies for this visit.
    }
  });
  system.addEventListener('change', applyTheme);
  applyTheme();
})();
