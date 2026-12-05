// Google Analytics 4 adapter with Consent Mode v2 and a consent banner.
// Exposes globalThis.Analytics. Events always land in window.dataLayer;
// gtag.js only loads when GA_ID is real and the page is not served locally.
(function () {
  const GA_ID = 'G-QSY9YNDX18'; // GA4 Measurement ID
  const CONSENT_KEY = 'ccaf_analytics_consent'; // 'granted' | 'denied'
  const TIMER_KEY = 'ccaf_quiz_timer';          // {elapsed, since} active ms

  const local = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  // Consent defaults must precede config. Cookieless pings until granted.
  gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500,
  });
  const stored = local.get(CONSENT_KEY);
  if (stored === 'granted') gtag('consent', 'update', { analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', GA_ID);

  const isLocal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!/X{4,}/.test(GA_ID) && !isLocal) {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function track(name, params) { gtag('event', name, params || {}); }

  // --- Active quiz timer: counts only while tab visible, survives reloads ---
  const timer = {
    read() { try { return JSON.parse(local.get(TIMER_KEY)); } catch (e) { return null; } },
    write(t) { local.set(TIMER_KEY, JSON.stringify(t)); },
    start() { this.write({ elapsed: 0, since: Date.now() }); },
    pause() { const t = this.read(); if (t && t.since) this.write({ elapsed: t.elapsed + Date.now() - t.since, since: null }); },
    resume() { const t = this.read(); if (t && !t.since) this.write({ elapsed: t.elapsed, since: Date.now() }); },
    seconds() { const t = this.read(); return t ? Math.round((t.elapsed + (t.since ? Date.now() - t.since : 0)) / 1000) : null; },
    clear() { local.del(TIMER_KEY); },
  };
  document.addEventListener('visibilitychange', () => document.hidden ? timer.pause() : timer.resume());
  window.addEventListener('pagehide', () => timer.pause());
  timer.resume();

  // --- Consent banner ---
  function setConsent(value) {
    local.set(CONSENT_KEY, value);
    gtag('consent', 'update', { analytics_storage: value });
    hideBanner();
  }
  function showBanner() { document.getElementById('consent').classList.remove('hidden'); document.body.classList.add('has-consent'); }
  function hideBanner() { document.getElementById('consent').classList.add('hidden'); document.body.classList.remove('has-consent'); }
  function initBanner() {
    if (!stored) showBanner();
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-consent]');
      if (!el) return;
      const v = el.dataset.consent;
      if (v === 'settings') showBanner(); else setConsent(v);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBanner); else initBanner();

  globalThis.Analytics = { track, timer };
})();
