/* Same-origin navigation and legacy fragments retained after homepage consolidation. */
(() => {
  const destinations = {"signal-001": "/video-campaigns/#signal-001", "signal-002": "/video-campaigns/#signal-002", "signal-003": "/video-campaigns/#signal-003", "signal-004": "/video-campaigns/#signal-004", "signal-005": "/video-campaigns/#signal-005", "signal-007": "/animation-cgi/#signal-007", "signal-008": "/animation-cgi/#signal-008", "signal-011": "/interactive-projects/#signal-011", "signal-012": "/interactive-projects/#signal-012", "signal-013": "/interactive-projects/#signal-013", "signal-006": "/video-campaigns/#signal-006", "signal-009": "/music/#signal-009", "signal-010": "/training-workshops-lectures/#signal-010", "diff-2016-editor": "/video-campaigns/#diff-2016-editor", "games-xr-hub": "/interactive-projects/#games-xr-hub", "work-credits": "/video-campaigns/#diff-2016-editor", "campaigns-video": "/video-campaigns/#campaigns-video", "interactive-experiences": "/interactive-projects/#interactive-experiences", "research-publishing": "/publications/#research-publishing"};
  function revealHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (destinations[id]) { location.replace(destinations[id]); return; }
    const target = document.getElementById(id);
    if (!target) return;
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    if (target.tagName === 'DETAILS') target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block: 'start', behavior: 'instant'}));
  }
  window.addEventListener('hashchange', revealHash);
  window.addEventListener('load', revealHash, {once: true});
  revealHash();
})();
