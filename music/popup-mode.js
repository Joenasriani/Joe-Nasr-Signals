
/* Music popup mode: the single source archive at /music/ is reused, never duplicated. */
(() => {
  'use strict';
  function init() {
    const params = new URLSearchParams(location.search);
    if (params.get('view') !== 'popup') return;
    document.documentElement.classList.add('music-popup');
    const root=document.getElementById('music-popup-intro');
    const archive=document.getElementById('video-list');
    if(!root||!archive)return;
    const heading=root.querySelector('[data-music-title]');
    const kind=root.querySelector('[data-music-type]');
    const description=root.querySelector('[data-music-desc]');
    const image=root.querySelector('[data-music-image]');
    const url=root.querySelector('[data-music-link]');
    const player=root.querySelector('[data-music-player]');
    const start=root.querySelector('[data-music-play]');
    const stop=root.querySelector('[data-music-stop]');
    const cards=[...archive.querySelectorAll('.video-card')];
    const entries=new Map();
    for(const card of cards){
      const link=card.querySelector('.video-links a[href*="youtube.com/watch"]');
      const title=card.querySelector('.video-title');
      if(!link||!title)continue;
      const id=new URL(link.href).searchParams.get('v');
      if(!id||entries.has(id))continue;
      entries.set(id,{
        card,link,title:title.textContent.trim(),
        type:(()=>{const t=card.querySelector('.video-meta:last-child')?.textContent?.trim()||'';return t.startsWith('YouTube ID:')?'Music performance':t||'Music performance'})(),
        description:card.querySelector('.video-description')?.textContent?.trim()||'From the original music collection.'
      });
      // Keep article semantics and original YouTube links. Add an independent
      // keyboard-accessible selection control rather than nesting interactive roles.
      const controls=card.querySelector('.video-links');
      if(controls){
        const preview=document.createElement('button');
        preview.type='button';
        preview.className='music-popup-select';
        preview.textContent='Select in listening room';
        preview.setAttribute('aria-label','Select '+title.textContent.trim()+' in listening room');
        preview.addEventListener('click',()=>select(id,true,true));
        controls.prepend(preview);
      }
    }

    // The poster wall is generated from the ORIGINAL 82 archive articles, so no
    // independent duplicate catalogue is created.
    const wall=document.querySelector('[data-music-wall]');
    const wallRail=wall?.querySelector('[data-music-wall-rail]');
    const wallViewport=wall?.querySelector('[data-music-wall-viewport]');
    const wallFocus=wall?.querySelector('[data-music-wall-focus]');
    const wallFocusTitle=wall?.querySelector('[data-music-wall-title]');
    const wallSource=wall?.querySelector('[data-music-wall-source]');
    const wallSourceBottom=wall?.querySelector('[data-music-wall-source-bottom]');
    const wallFocusClose=wall?.querySelector('[data-music-wall-close]');
    const wallBack=wall?.querySelector('[data-music-wall-back]');
    const wallNext=wall?.querySelector('[data-music-wall-next]');
    const wallCount=wall?.querySelector('[data-music-wall-count]');
    let wallOpener=null;
    let wallFrame=null;
    const safeImages={PQgbUvz5Q0M:'madman','1h2or1EDB7Q':'adjust','xmd8KSJTr0o':'victory','HxQyLwk3R-w':'painted'};
    function closeWallPlayer(restoreFocus=true){
      if(wallFrame){wallFrame.remove();wallFrame=null}
      if(wallFocus)wallFocus.hidden=true;
      if(restoreFocus&&wallOpener?.isConnected)wallOpener.focus({preventScroll:true});
      wallOpener=null;
    }
    function playWallVideo(id,trigger){
      if(!wallFocus||!entries.has(id))return;
      stopPlayback();
      closeWallPlayer(false);
      select(id,true,false);
      wallOpener=trigger||null;
      wallFocusTitle.textContent=entries.get(id).title;
      if(wallSource)wallSource.href=entries.get(id).link.href;
      if(wallSourceBottom)wallSourceBottom.href=entries.get(id).link.href;
      const frame=document.createElement('iframe');
      frame.title='Embedded music performance – '+entries.get(id).title;
      frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0';
      frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.allowFullscreen=true;
      frame.setAttribute('loading','eager');
      wallFocus.querySelector('[data-music-wall-player]').append(frame);
      wallFrame=frame;
      wallFocus.hidden=false;
      wallFocusClose.focus({preventScroll:true});
    }
    if(wall&&wallRail&&wallViewport){
      const posterList=[...entries.entries()];
      const frag=document.createDocumentFragment();
      posterList.forEach(([id,entry],i)=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='music-wall-poster';
        button.dataset.musicWallVideo=id;
        button.title=entry.title;
        button.setAttribute('aria-label','Play '+entry.title);
        const img=document.createElement('img');
        img.alt='';
        img.loading=i<32?'eager':'lazy';
        img.decoding='async';
        img.src=safeImages[id]?'/assets/music-featured/'+safeImages[id]+'.jpg':'https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/mqdefault.jpg';
        const span=document.createElement('span');
        span.textContent=String(i+1).padStart(2,'0');
        button.append(img,span);
        button.addEventListener('click',()=>playWallVideo(id,button));
        frag.append(button);
      });
      wallRail.append(frag);
      wallCount.textContent=String(posterList.length).padStart(2,'0')+' SOURCE VIDEOS';
      let raf=0;
      const curve=()=>{
        raf=0;
        const center=wallViewport.getBoundingClientRect().left+wallViewport.clientWidth/2;
        const half=Math.max(1,wallViewport.clientWidth/2);
        wallRail.querySelectorAll('.music-wall-poster').forEach(button=>{
          const rect=button.getBoundingClientRect();
          const dist=(rect.left+rect.width/2-center)/half;
          const bend=Math.max(-1.4,Math.min(1.4,dist));
          button.style.setProperty('--wall-angle',(-bend*27).toFixed(1)+'deg');
          button.style.setProperty('--wall-depth',(Math.abs(bend)*-29).toFixed(1)+'px');
        });
      };
      const scheduleCurve=()=>{if(!raf)raf=requestAnimationFrame(curve)};
      wallViewport.addEventListener('scroll',scheduleCurve,{passive:true});
      window.addEventListener('resize',scheduleCurve,{passive:true});
      requestAnimationFrame(curve);
      const move=direction=>wallViewport.scrollBy({left:direction*wallViewport.clientWidth*.68,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
      wallBack?.addEventListener('click',()=>move(-1));
      wallNext?.addEventListener('click',()=>move(1));
      wallFocusClose?.addEventListener('click',()=>closeWallPlayer());
      wallFocus?.addEventListener('click',e=>{if(e.target===wallFocus)closeWallPlayer()});
    }

    const originals=new Set(['PQgbUvz5Q0M','1h2or1EDB7Q']);
    const stageImages={PQgbUvz5Q0M:'madman', '1h2or1EDB7Q':'adjust', 'xmd8KSJTr0o':'victory','HxQyLwk3R-w':'painted'};
    let selected=null;
    function stopPlayback(){
      if(wallFrame)closeWallPlayer(false);
      player.replaceChildren(stop);
      player.hidden=true;
      start.disabled=false;
    }
    function select(id, updateUrl, scrollUp){
      const safe=entries.has(id)?id:entries.keys().next().value;
      const entry=entries.get(safe);if(!entry)return;
      stopPlayback();selected=safe;
      heading.textContent=entry.title.split(' | ')[0];
      kind.textContent=(originals.has(safe)||/original composition/i.test(entry.type))?'Original composition':entry.type==='Cover'?'Guitar interpretation':entry.type||'Music performance';
      description.textContent=entry.description;
      image.src=stageImages[safe]?'/assets/music-featured/'+stageImages[safe]+'.jpg':'https://i.ytimg.com/vi/'+encodeURIComponent(safe)+'/hqdefault.jpg';
      image.alt='Published music performance image for '+entry.title;
      url.href=entry.link.href;
      entries.forEach(v=>v.card.removeAttribute('data-music-active'));
      entry.card.setAttribute('data-music-active','true');
      wallRail?.querySelectorAll('[data-music-wall-video]').forEach(button=>{
        if(button.dataset.musicWallVideo===safe)button.setAttribute('aria-current','true');
        else button.removeAttribute('aria-current');
      });
      if(updateUrl){
        const u=new URL(location.href);u.searchParams.set('video',safe);
        history.replaceState(history.state,'',u.pathname+u.search+u.hash);
      }
      if(scrollUp) root.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    }
    start.addEventListener('click',()=>{
      if(!selected)return;
      stopPlayback();
      const frame=document.createElement('iframe');
      frame.title='Music video: '+heading.textContent;
      frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(selected)+'?autoplay=1&rel=0';
      frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      player.prepend(frame);player.hidden=false;
      stop.focus({preventScroll:true});
    });
    stop.addEventListener('click',()=>{stopPlayback();start.focus({preventScroll:true})});
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&wallFocus&&!wallFocus.hidden){e.preventDefault();e.stopImmediatePropagation();closeWallPlayer();return;}
      if(e.key==='Escape'&&!player.hidden){e.preventDefault();e.stopImmediatePropagation();stopPlayback();start.focus({preventScroll:true})}
    },true);
    select(params.get('video'),false,false);
    if(wallViewport){
      const active=wallRail?.querySelector('.music-wall-poster[aria-current="true"]');
      if(active){
        requestAnimationFrame(()=>{
          const target=active.offsetLeft-(wallViewport.clientWidth-active.offsetWidth)/2;
          wallViewport.scrollLeft=Math.max(0,target);
        });
      }
    }
    const meta=document.querySelector('meta[name=robots]');
    if(meta) meta.content='noindex,nofollow';
    else {const m=document.createElement('meta');m.name='robots';m.content='noindex,nofollow';document.head.append(m);}
    try{window.parent.postMessage({type:'onejoe:music-ready'},location.origin)}catch{}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
