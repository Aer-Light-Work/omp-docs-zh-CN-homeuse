(() => {
  const key = 'omp-docs-layout';
  const root = document.documentElement;
  const offline = location.protocol === 'file:';
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  const requested = offline ? history.state?.layout ?? new URLSearchParams(location.search).get('layout') : null;
  root.dataset.layout = (requested ?? saved) === 'wide' ? 'wide' : 'center';

  document.addEventListener('DOMContentLoaded', () => {
    const buttons = document.querySelectorAll('.layout-switch button');
    // File URLs need not share storage, so carry the mode in chapter links.
    const chapterLinks = offline ? document.querySelectorAll('a[href$=".html"], a[href*=".html#"]') : [];
    const localLinks = [...chapterLinks].filter(link => link.protocol === 'file:');
    function apply(mode) {
      root.dataset.layout = mode;
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.view === mode));
      for (const link of localLinks) {
        const url = new URL(link.href);
        url.searchParams.set('layout', mode);
        link.href = url.href;
      }
    }
    apply(root.dataset.layout);
    for (const button of buttons) button.addEventListener('click', () => {
      const mode = button.dataset.view;
      apply(mode);
      if (offline) history.replaceState({ layout: mode }, '');
      try { localStorage.setItem(key, mode); } catch { /* Switching still works. */ }
    });
  });
})();
