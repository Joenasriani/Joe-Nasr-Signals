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
    const footer = document.querySelector('footer') || document.body;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Analytics preferences';
    button.style.cssText = 'font:inherit;font-size:12px;background:transparent;color:inherit;border:0;text-decoration:underline;cursor:pointer;margin:8px 12px;';
    footer.appendChild(button);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label','Analytics preferences');
    dialog.style.cssText = 'max-width:min(420px,calc(100vw - 32px));padding:24px;border:1px solid #101317;background:#f7f7f5;color:#101317;font:15px/1.5 Arial,sans-serif;z-index:10001;';
    const title = document.createElement('h2'); title.textContent = 'Analytics preferences';
    const info = document.createElement('p'); info.textContent = 'Optional Google Analytics measures visits, engagement and links clicked. Allowing analytics lets Google receive usage data and store analytics cookies. You can change your choice here at any time.';
    dialog.append(title,info);
    const link = document.createElement('a'); link.href='https://policies.google.com/technologies/partner-sites'; link.textContent='How Google uses data'; link.target='_blank'; link.rel='noopener noreferrer'; dialog.appendChild(link);
    const controls = document.createElement('div'); controls.style.cssText='display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;';
    for (const [value,label] of [['denied','Decline'],['granted','Allow analytics']]) {
      const choice = document.createElement('button'); choice.type='button'; choice.textContent=label; choice.style.cssText='font:inherit;padding:8px 12px;border:1px solid #101317;background:#f7f7f5;color:#101317;cursor:pointer;';
      choice.addEventListener('click', () => {
        save(value);
        if (value === 'granted') start();
        else {
          window['ga-disable-' + id] = true;
          if (started) {
            gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
            for (const item of document.cookie.split(';')) {
              const name=item.split('=')[0].trim();
              if (/^_ga(?:_|$)/.test(name)) for (const domain of ['', ';domain=joenasr.me',';domain=www.joenasr.me']) document.cookie=name+'=;Max-Age=0;path=/'+domain;
            }
            location.reload(); return;
          }
        }
        dialog.close();
      });
      controls.appendChild(choice);
    }
    dialog.appendChild(controls); document.body.appendChild(dialog);
    button.addEventListener('click',()=>dialog.showModal());
    if (read() === 'granted') start();
    else if (read() !== 'denied') dialog.showModal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
