import { initApp } from './js/app.js';

function boot() {
  if (window.__PORTFOLIO_APP__?.destroy) {
    window.__PORTFOLIO_APP__.destroy();
  }
  window.__PORTFOLIO_APP__ = initApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
