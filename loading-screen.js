(() => {
  'use strict';
  const screen = document.getElementById('mwLoading');
  if (!screen) return;
  const started = Date.now();
  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    const wait = Math.max(0, 1900 - (Date.now() - started));
    setTimeout(() => {
      screen.classList.add('is-hidden');
      setTimeout(() => screen.remove(), 650);
    }, wait);
  };
  if (document.readyState === 'complete') dismiss();
  else window.addEventListener('load', dismiss, { once: true });
  // Safety fallback for slow/offline image or resource loading.
  setTimeout(dismiss, 7000);
})();