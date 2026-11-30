(() => {
  'use strict';
  if (location.hostname !== 'www.joenasr.me' || window.__signalsAnalytics) return;
  window.__signalsAnalytics = true;
  const key = 'signals-analytics-consent-v1';
  const id = 'G-PRKKDNTL93';
  let started = false;
  const read = () => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const save = value => { try { localStorage.setItem(key, value); } catch (_) {} };
  function start() {
    if (started) return;
    started = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('consent', 'default', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js', new Date());
    gtag('config', id, {allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:document.referrer.split(/[?#]/)[0]});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }
  function init() {
    const onTerms = location.pathname.replace(/\/$/, '') === '/terms';
    if (!onTerms) {
      const footer = document.querySelector('footer') || document.body;
      const link = document.createElement('a');
      link.href = '/terms/';
      link.textContent = 'Terms & Privacy';
      link.style.cssText = 'font:inherit;font-size:11px;line-height:1.5;color:inherit;text-decoration:underline;display:inline-block;margin:8px 12px;';
      footer.appendChild(link);
      if (read() === 'granted') start();
      return;
    }
    const status = document.getElementById('analytics-status');
    const render = () => { status.textContent = read() === 'granted' ? 'Analytics enabled' : 'Analytics disabled'; };
    document.getElementById('analytics-allow').addEventListener('click', () => { save('granted'); render(); });
    document.getElementById('analytics-decline').addEventListener('click', () => {
      save('denied');
      window['ga-disable-' + id] = true;
      for (const item of document.cookie.split(';')) {
        const name = item.split('=')[0].trim();
        if (/^_ga(?:_|$)/.test(name)) for (const domain of ['', ';domain=joenasr.me',';domain=www.joenasr.me']) document.cookie = name + '=;Max-Age=0;path=/' + domain;
      }
      render();
    });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
