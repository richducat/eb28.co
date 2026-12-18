const PENDING_KEY = '__eb28PendingGa4Events';

function pagePath() {
  if (typeof window === 'undefined') return '';
  return window.location.pathname || '';
}

export function trackGa4Event(eventName, params = {}) {
  if (typeof window === 'undefined' || !eventName) return;
  const detail = params && typeof params === 'object' ? params : {};

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, detail);
    return;
  }

  const pending = Array.isArray(window[PENDING_KEY]) ? window[PENDING_KEY] : [];
  pending.push({ eventName, detail });
  window[PENDING_KEY] = pending;
}

function isAiCheckupHref(href, pathname) {
  const target = String(href || '');
  const path = String(pathname || '').toLowerCase().replace(/\/$/, '') || '/';
  const onLocalAi = path === '/local-ai' || path === '/ai';
  return (
    target === '/local-ai/#checkup' ||
    target === '/ai/#checkup' ||
    (onLocalAi && (target === '#checkup' || /#checkup$/.test(target)))
  );
}

function isFitCallCta(href, text) {
  const label = String(text || '').replace(/\s+/g, ' ').trim();
  const target = String(href || '');
  return /15-minute fit call/i.test(label) || (/fit call/i.test(label) && /(?:\?|&)intent=call(?:&|$)/.test(target));
}

export function installGa4ClickTracking() {
  if (typeof document === 'undefined' || document.documentElement.dataset.eb28Ga4Clicks === 'on') return;
  document.documentElement.dataset.eb28Ga4Clicks = 'on';

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;

    const href = link.getAttribute('href') || '';
    const text = link.textContent || '';
    const path = pagePath();

    if (isAiCheckupHref(href, path)) {
      trackGa4Event('ai_checkup_request', {
        method: 'click',
        link_url: href,
        page_path: path,
      });
    }

    if (isFitCallCta(href, text)) {
      trackGa4Event('fit_call_click', {
        method: 'click',
        link_url: href,
        page_path: path,
      });
    }
  });
}
