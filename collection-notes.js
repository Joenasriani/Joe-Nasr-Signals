/* Reveal source records reached through a retained fragment. */
(() => {
  function reveal() {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    if (target.tagName === 'DETAILS') target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block:'start', behavior:'instant'}));
  }
  window.addEventListener('hashchange', reveal);
  window.addEventListener('load', reveal, {once:true});
})();
