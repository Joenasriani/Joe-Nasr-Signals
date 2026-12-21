/* Credential startup and same-origin homepage popup integration. */
(() => {
  'use strict';

  const root = document.documentElement;
  // Run before the first paint, but only when JavaScript is available. The
  // complete static list remains the no-JS and failed-enhancement fallback.
  root.dataset.credentialArchiveState = 'pending';
  if (location.hash !== '#records') root.classList.add('ca-booting');
  let embedded = window.parent !== window && new URLSearchParams(location.search).get('view') === 'popup';
  try {
    embedded = embedded && window.parent.location.origin === location.origin;
  } catch {
    embedded = false;
  }
  if (embedded) root.classList.add('ca-embedded');

  const send = (type, extra = {}) => {
    if (embedded) window.parent.postMessage({ type, ...extra }, location.origin);
  };
  let bootTimer;
  function settle(mode) {
    if (root.dataset.credentialArchiveState !== 'pending') return;
    root.dataset.credentialArchiveState = mode;
    clearTimeout(bootTimer);
    root.classList.remove('ca-booting');
    // A timed-out or failed enhancement is a final list fallback, not an
    // invitation to replace that list later with a tardy gallery.
    // The archive has already been laid out synchronously. A hidden iframe
    // may have throttled animation frames, so the readiness handshake must
    // not depend on one before the parent can reveal it.
    const announce = () => send('onejoe:certifications-ready', { mode });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', announce, { once: true });
    else announce();
  }
  window.addEventListener('onejoe:credential-archive-settled', event => {
    if (event.detail === 'ready' || event.detail === 'fallback') settle(event.detail);
  });
  window.addEventListener('hashchange', () => {
    if (root.dataset.credentialArchiveState === 'pending' && location.hash === '#records') root.classList.remove('ca-booting');
  });
  // The manifest request has a shorter deadline; this also covers a missing
  // enhancement script. Do not leave a slow or failing connection blocked.
  bootTimer = setTimeout(() => settle('fallback'), 10000);
  if (!embedded) return;

  let observedDialog = null;
  let lastDetailOpen = null;
  let dialogObserver = null;
  let discoveryObserver = null;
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

  // The collection footer returns through the parent dialog, never by loading
  // the homepage inside its iframe. Modified clicks preserve ordinary link behavior.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('footer.signals-collection-footer .signals-bottom-return') : null;
    if (!link) return;
    event.preventDefault();
    send('onejoe:certifications-close');
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || getDetail()?.open) return;
    event.preventDefault();
    event.stopPropagation();
    send('onejoe:certifications-close');
  }, true);

  function observeArchive() {
    discoveryObserver = new MutationObserver(observeDetail);
    discoveryObserver.observe(document.body, { childList: true, subtree: true });
    observeDetail();
    reportDetail();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeArchive, { once: true });
  else observeArchive();
})();
