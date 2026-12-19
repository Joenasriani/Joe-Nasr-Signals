/* Same-origin homepage popup integration; standalone certificates are unchanged. */
(() => {
  'use strict';

  if (window.parent === window || new URLSearchParams(location.search).get('view') !== 'popup') return;
  try {
    if (window.parent.location.origin !== location.origin) return;
  } catch {
    return;
  }

  document.documentElement.classList.add('ca-embedded');

  let observedDialog = null;
  let lastDetailOpen = null;
  let dialogObserver = null;
  let discoveryObserver = null;
  const send = (type, extra = {}) => window.parent.postMessage({ type, ...extra }, location.origin);
  const getDetail = () => document.querySelector('.ca-dialog');

  function reportDetail() {
    const open = Boolean(getDetail()?.open);
    if (open === lastDetailOpen) return;
    lastDetailOpen = open;
    send('onejoe:certifications-detail', { open });
  }

  function observeDetail() {
    const detail = getDetail();
    if (!detail || detail === observedDialog) return;
    observedDialog = detail;
    dialogObserver?.disconnect();
    dialogObserver = new MutationObserver(reportDetail);
    dialogObserver.observe(detail, { attributes: true, attributeFilter: ['open'] });
    detail.addEventListener('close', reportDetail);
    detail.addEventListener('cancel', () => queueMicrotask(reportDetail));
    discoveryObserver?.disconnect();
    reportDetail();
  }

  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin ||
        event.data?.type !== 'onejoe:certifications-reset-detail') return;
    const detail = getDetail();
    if (detail?.open && typeof detail.close === 'function') detail.close();
    reportDetail();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || getDetail()?.open) return;
    event.preventDefault();
    event.stopPropagation();
    send('onejoe:certifications-close');
  }, true);

  function ready() {
    send('onejoe:certifications-ready');
    discoveryObserver = new MutationObserver(observeDetail);
    discoveryObserver.observe(document.body, { childList: true, subtree: true });
    observeDetail();
    reportDetail();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
