
/* ONEJOE / Animation & CGI. Source catalogue is authored from video-campaigns/videos.json.
   Project navigation uses one page and one source video per ID. No automatic playback. */
(() => {
  'use strict';
  function init() {
    const hero = document.querySelector('[data-anim-stage]');
    if (!hero) return;
    const title = hero.querySelector('[data-anim-title]');
    const description = hero.querySelector('[data-anim-description]');
    const category = hero.querySelector('[data-anim-category]');
    const position = hero.querySelector('[data-anim-position]');
    const image = hero.querySelector('[data-anim-image]');
    const original = hero.querySelector('[data-anim-original]');
    const player = hero.querySelector('[data-anim-player]');
    const playButton = hero.querySelector('[data-anim-play]');
    const closePlayer = hero.querySelector('[data-anim-player-close]');
    const selectedLinks = [...document.querySelectorAll('[data-anim-featured]')];
    const tiles = [...document.querySelectorAll('[data-anim-tile]')];
    const filters = [...document.querySelectorAll('[data-anim-filter]')];
    const search = document.querySelector('[data-anim-search]');
    const count = document.querySelector('[data-anim-count]');
    const empty = document.querySelector('[data-anim-empty]');
    const byId = new Map(tiles.map(element => [element.dataset.animTile, element]));
    if (!byId.size) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let currentId = null;
    let chosenFilter = 'all';
    let continuation = null;
    const safeId = input => byId.has(input) ? input : byId.keys().next().value;

    function stopVideo() {
      const iframe = player.querySelector('iframe');
      if (iframe) iframe.remove();
      player.hidden = true;
      playButton.disabled = false;
    }

    function select(id, pushState, scrollToStage) {
      const key = safeId(id);
      const tile = byId.get(key);
      if (!tile) return;
      stopVideo();
      currentId = key;
      title.textContent = tile.dataset.animTitle || 'Selected film';
      description.textContent = tile.dataset.animDescription || 'View this project and its original video.';
      category.textContent = tile.dataset.animCategories || 'Video';
      position.textContent = String([...byId.keys()].indexOf(key) + 1).padStart(2,'0') + ' / ' + byId.size;
      const authenticFrames = {
        'mhVmc-3_lEc':'earn-games',
        'FEZA6HcCqPM':'daoversal',
        'I4TlqhBYJiU':'astronaut',
        'srPc8aLN3zE':'oco'
      };
      image.src = authenticFrames[key]
        ? '/assets/animation-cgi/' + authenticFrames[key] + '.jpg'
        : '/assets/media-thumbnails/' + encodeURIComponent(key) + '.webp';
      image.alt = 'Published video thumbnail for ' + title.textContent;
      original.href = tile.href;
      const externalOnly = tile.dataset.animPlayback === 'external';
      playButton.hidden = externalOnly;
      original.classList.toggle('anim-play', externalOnly);
      original.textContent = externalOnly ? 'Watch on YouTube ↗' : 'Original on YouTube ↗';
      selectedLinks.forEach(link => {
        if (link.dataset.animFeatured === key) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      });
      tiles.forEach(link => {
        if (link.dataset.animTile === key) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      });
      continuation?.setActive(key);
      if (pushState) {
        const url = new URL(location.href);
        url.searchParams.set('project',key);
        history.pushState({ project:key }, '', url.pathname + url.search + url.hash);
      }
      if (!reduce.matches && image.animate) {
        image.animate([{opacity:.25,transform:'scale(1.07)'},{opacity:.93,transform:'scale(1.02)'}],
          {duration:490,easing:'cubic-bezier(.22,1,.36,1)'});
      }
      if (scrollToStage) {
        const top = hero.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({top:Math.max(0,top),behavior:reduce.matches?'instant':'smooth'});
      }
    }
    function play() {
      if (!currentId || byId.get(currentId)?.dataset.animPlayback === 'external') return;
      stopVideo();
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(currentId) + '?autoplay=1&rel=0';
      iframe.title = 'Video player – ' + title.textContent;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.setAttribute('loading', 'eager');
      player.prepend(iframe);
      player.hidden = false;
      closePlayer.focus({preventScroll:true});
    }
    for (const link of [...selectedLinks, ...tiles]) {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const id = link.dataset.animFeatured || link.dataset.animTile;
        if (!byId.has(id)) return;
        event.preventDefault();
        select(id,true,link.hasAttribute('data-anim-tile'));
      });
    }
    playButton.addEventListener('click',play);
    closePlayer.addEventListener('click',() => { stopVideo(); playButton.focus({preventScroll:true}); });
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !player.hidden) {
        event.preventDefault();
        stopVideo(); playButton.focus({preventScroll:true});
      }
    });
    window.addEventListener('pagehide', stopVideo);
    window.addEventListener('popstate', () => {
      const url = new URL(location.href);
      select(url.searchParams.get('project'),false,false);
    });
    function filter() {
      const query = (search.value || '').trim().toLocaleLowerCase();
      let visible = 0;
      for (const tile of tiles) {
        const cats = (tile.dataset.animCategories || '').split('|');
        const categoryMatch = chosenFilter === 'all' || cats.includes(chosenFilter);
        const textMatch = !query || ((tile.dataset.animTitle||'') + ' ' + (tile.dataset.animDescription||'') + ' ' + cats.join(' ')).toLocaleLowerCase().includes(query);
        const show = categoryMatch && textMatch;
        tile.closest('li').hidden = !show;
        if (show) visible++;
      }
      count.textContent = visible + ' of ' + tiles.length + ' source videos';
      empty.hidden = visible > 0;
      filters.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.animFilter === chosenFilter)));
    }
    filters.forEach(button => button.addEventListener('click',() => {chosenFilter=button.dataset.animFilter;filter();}));
    search.addEventListener('input',filter);
    // Reuse the authoritative archive tiles; this shelf introduces no catalogue.
    if (window.OneJoeCollectionStrip) {
      const container = document.createElement('div');
      container.className = 'anim-continuation';
      hero.after(container);
      continuation = window.OneJoeCollectionStrip.mount({
        container,
        id: 'animation-continuation',
        title: 'Animation & CGI',
        items: [...byId].map(([id,tile]) => ({
          id,
          title: tile.dataset.animTitle,
          meta: (tile.dataset.animCategories || '').replaceAll('|',' / '),
          image: tile.querySelector('img')?.getAttribute('src'),
          href: tile.href,
          format: 'landscape'
        })),
        activeId: safeId(new URL(location.href).searchParams.get('project')),
        onSelect: item => select(item.id,true,true),
        archiveHref: '#archive',
        archiveLabel: 'Search the full collection'
      });
    }
    const url = new URL(location.href);
    select(url.searchParams.get('project'),false,false);
    filter();
    // A subtle entry reveal rather than continuously moving page content.
    if ('IntersectionObserver' in window && !reduce.matches) {
      const observer = new IntersectionObserver(entries => {
        for(const e of entries) if(e.isIntersecting) {
          e.target.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:590,easing:'cubic-bezier(.22,1,.36,1)'});
          observer.unobserve(e.target);
        }
      },{threshold:.13});
      document.querySelectorAll('.anim-tile').forEach(el => observer.observe(el));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
