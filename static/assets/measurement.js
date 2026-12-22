(() => {
  'use strict';
  const id = 'G-NK4MM67R24';
  const key = 'mobius.analytics.v1';
  const lifetime = 180 * 86400;
  const panel = document.querySelector('#analytics-choice');
  const settings = document.querySelector('#analytics-settings');
  if (!panel || !settings) return;
  let active = false;
  let timer;
  window.mobiusAnalyticsConsent = false;

  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && typeof item.allow === 'boolean' && Number.isFinite(item.until)
          && item.until > Date.now() && item.until <= Date.now() + lifetime * 1000) return item;
    } catch {}
    return null;
  }

  function clearCookies() {
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    }
  }

  function stop() {
    clearTimeout(timer);
    window.mobiusAnalyticsConsent = false;
    window['ga-disable-' + id] = true;
    clearCookies();
    if (active) location.reload();
  }

  function start(until) {
    clearTimeout(timer);
    function expire() {
      const remaining = until - Date.now();
      if (remaining <= 0) return stop();
      timer = setTimeout(expire, Math.min(remaining, 2147483647));
    }
    expire();
    if (active || location.origin !== 'https://mobiussystems.be' || until <= Date.now()) return;
    active = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    let source = '';
    try { source = new URL(document.referrer).origin; } catch {}
    gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_update: false,
      cookie_expires: Math.max(1, Math.floor((until - Date.now()) / 1000)),
      page_location: location.origin + location.pathname,
      page_referrer: source
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    script.onload = () => {
      window.mobiusAnalyticsConsent = !window['ga-disable-' + id] && until > Date.now();
    };
    document.head.appendChild(script);
  }

  settings.hidden = false;
  settings.onclick = () => {
    panel.hidden = false;
    panel.querySelector('button').focus();
  };
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      const item = { allow: button.value === 'yes', until: Date.now() + lifetime * 1000 };
      try { localStorage.setItem(key, JSON.stringify(item)); } catch {}
      panel.hidden = true;
      if (item.allow) start(item.until);
      else stop();
    };
  }
  function sync() {
    const item = read();
    panel.hidden = !!item;
    if (item?.allow) start(item.until);
    else stop();
  }
  window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  sync();
})();
