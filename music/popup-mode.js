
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
    // Keep the original gallery first and reuse the archive's one streaming card row.
    const streaming=document.querySelector('.music-streaming');
    const gallery=document.getElementById('music-wall');
    if(streaming&&gallery)gallery.after(streaming);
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
        description:card.querySelector('.video-description')?.textContent?.trim()||''
      });
      // Keep article semantics and original YouTube links. Add an independent
      // keyboard-accessible selection control rather than nesting interactive roles.
      const controls=card.querySelector('.video-links');
      if(controls){
        const preview=document.createElement('button');
        preview.type='button';
        preview.className='music-popup-select';
        preview.textContent='Preview';
        preview.setAttribute('aria-label','Select '+title.textContent.trim()+' in listening room');
        preview.addEventListener('click',()=>select(id,true,true));
        controls.prepend(preview);
      }
    }

    // The poster wall is generated from the current source-backed archive articles, so no
    // independent duplicate catalogue is created.
    const wall=document.querySelector('[data-music-wall]');
    const wallRail=wall?.querySelector('[data-music-wall-rail]');
    const wallViewport=wall?.querySelector('[data-music-wall-viewport]');
    const wallFocus=wall?.querySelector('[data-music-wall-focus]');
    const wallFocusTitle=wall?.querySelector('[data-music-wall-title]');
    const wallSource=wall?.querySelector('[data-music-wall-source]');
    const wallFocusClose=wall?.querySelector('[data-music-wall-close]');
    const wallBack=wall?.querySelector('[data-music-wall-back]');
    const wallNext=wall?.querySelector('[data-music-wall-next]');
    const wallCount=wall?.querySelector('[data-music-wall-count]');
    let wallOpener=null;
    let wallFrame=null;
    let wallMotion=null;
    let focusFlight=null;
    let focusAnimation=null;
    let focusToken=0;
    let focusInert=[];
    let stageStrip=null;
    let focusStrip=null;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const safeImages={PQgbUvz5Q0M:'madman','1h2or1EDB7Q':'adjust','xmd8KSJTr0o':'victory','HxQyLwk3R-w':'painted'};
    function cancelFlight(){
      ++focusToken;
      focusAnimation?.cancel();focusAnimation=null;
      focusFlight?.remove();focusFlight=null;
    }
    function lockFocusBackground(lock){
      // The gallery focus already has the selected performance and its own collection.
      // Hide the background stage until the focus player closes, without duplicating either.
      root.toggleAttribute('data-wall-player-open', lock);
      if(lock){
        if(focusInert.length)return;
        const elements=[...wall.parentElement.children].filter(el=>el!==wall);
        elements.push(wallViewport,wall.querySelector('.music-wall-controls'),wall.querySelector('.music-wall-header'),wall.querySelector('.music-wall-archive-link'));
        focusInert=elements.filter(Boolean).map(el=>[el,el.inert]);
        focusInert.forEach(([el])=>{el.inert=true;});
      }else{
        focusInert.forEach(([el,was])=>{el.inert=was;});focusInert=[];
      }
    }
    function flyImage(from,to,src,done){
      const token=focusToken;
      if(reduced.matches||!from||!to||!from.width||!to.width){done();return;}
      const flight=document.createElement('img');
      flight.src=src;flight.alt='';flight.className='music-wall-flight';
      Object.assign(flight.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px'});
      wallFocus.append(flight);focusFlight=flight;
      const transform='translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+(from.width/to.width)+','+(from.height/to.height)+')';
      focusAnimation=flight.animate([{transform},{transform:'none'}],{duration:620,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
      focusAnimation.finished.then(()=>{if(token===focusToken){flight.remove();focusFlight=null;focusAnimation=null;done();}}).catch(()=>{});
    }
    function closeWallPlayer(restoreFocus=true,animate=true){
      if(wallFrame){wallFrame.remove();wallFrame=null}
      if(!wallFocus||wallFocus.hidden)return;
      const opener=wallOpener;
      cancelFlight();
      const finish=()=>{
        wallFocus.hidden=true;wallFocus.removeAttribute('data-opening');
        lockFocusBackground(false);
        wallMotion?.pause(false);
        if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
        wallOpener=null;
      };
      if(animate&&opener?.isConnected&&!reduced.matches){
        const art=opener.querySelector('img');
        wallFocus.dataset.opening='closing';
        flyImage(wallFocus.querySelector('[data-music-wall-player]').getBoundingClientRect(),art.getBoundingClientRect(),art.src,finish);
      }else finish();
    }
    function playWallVideo(id,trigger,autoplay=true,returnTarget=trigger){
      if(!wallFocus||!entries.has(id))return;
      const art=trigger?.querySelector('img');
      const from=art?.getBoundingClientRect();
      stopPlayback();
      closeWallPlayer(false,false);
      select(id,true,false);
      wallOpener=returnTarget||null;
      wallFocusTitle.textContent=entries.get(id).title;
      if(wallSource)wallSource.href=entries.get(id).link.href;
      const focusPlayer=wallFocus.querySelector('[data-music-wall-player]');
      const preview=document.createElement('img');
      preview.src=safeImages[id]?'/assets/music-featured/'+safeImages[id]+'.jpg':'/assets/media-thumbnails/'+encodeURIComponent(id)+'.webp';
      preview.alt='Published music performance image for '+entries.get(id).title;
      const play=document.createElement('button');
      play.type='button';play.className='music-wall-preview-play';
      play.dataset.musicWallPlay='';play.textContent='Play selected video';
      const playSelected=()=>{
        if(wallFrame){wallFrame.remove();wallFrame=null;}
        const frame=document.createElement('iframe');
        frame.title='Embedded music performance – '+entries.get(id).title;
        frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0';
        frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.referrerPolicy='strict-origin-when-cross-origin';
        frame.allowFullscreen=true;
        frame.setAttribute('loading','eager');
        preview.hidden=true;play.hidden=true;focusPlayer.append(frame);wallFrame=frame;
        wallFocusClose.focus({preventScroll:true});
      };
      play.addEventListener('click',playSelected);
      focusPlayer.replaceChildren(preview,play);
      wallFocus.hidden=false;
      wallFocus.scrollTop=0;
      wallMotion?.pause(true);
      if(returnTarget&&returnTarget!==trigger)wallMotion?.reveal(returnTarget,true);
      lockFocusBackground(true);
      cancelFlight();
      if(autoplay)playSelected();
      wallFocus.dataset.opening='opening';
      flyImage(from,focusPlayer.getBoundingClientRect(),art?.src||image.src,()=>wallFocus.removeAttribute('data-opening'));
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
        img.width=480;img.height=270;
        img.loading=i<8?'eager':'lazy';
        img.decoding='async';
        img.src=safeImages[id]?'/assets/music-featured/'+safeImages[id]+'.jpg':'/assets/media-thumbnails/'+encodeURIComponent(id)+'.webp';
        const label=document.createElement('span');
        label.className='music-wall-poster-caption';
        const number=document.createElement('small');
        number.textContent=String(i+1).padStart(2,'0')+' / '+(entry.type==='Cover'?'GUITAR':entry.type==='Original composition'?'ORIGINAL':'PERFORMANCE');
        const title=document.createElement('strong');
        title.textContent=entry.title.split(' | ')[0];
        label.append(number,title);
        button.append(img,label);
        button.addEventListener('click',()=>playWallVideo(id,button));
        frag.append(button);
      });
      wallRail.append(frag);
      wallCount.textContent=String(posterList.length).padStart(2,'0')+' VIDEOS';
      wallMotion=window.OneJoeMusicWall?.(wallViewport,wallRail,{back:wallBack,next:wallNext});
      wallFocusClose?.addEventListener('click',()=>closeWallPlayer());
      wallFocus?.addEventListener('click',e=>{if(e.target===wallFocus)closeWallPlayer()});
    }

    const originals=new Set(['PQgbUvz5Q0M','1h2or1EDB7Q']);
    const stageImages={PQgbUvz5Q0M:'madman', '1h2or1EDB7Q':'adjust', 'xmd8KSJTr0o':'victory','HxQyLwk3R-w':'painted'};
    let selected=null;
    function stopPlayback(){
      if(wallFrame)closeWallPlayer(false,false);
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
      description.textContent=entry.description;description.hidden=!entry.description;
      image.src=stageImages[safe]?'/assets/music-featured/'+stageImages[safe]+'.jpg':'/assets/media-thumbnails/'+encodeURIComponent(safe)+'.webp';
      image.alt='Published music performance image for '+entry.title;
      url.href=entry.link.href;
      entries.forEach(v=>v.card.removeAttribute('data-music-active'));
      entry.card.setAttribute('data-music-active','true');
      wallRail?.querySelectorAll('[data-music-wall-video]').forEach(button=>{
        if(button.dataset.musicWallVideo===safe)button.setAttribute('aria-current','true');
        else button.removeAttribute('aria-current');
      });
      stageStrip?.setActive(safe);
      focusStrip?.setActive(safe);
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
    wallFocus?.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const items=[...wallFocus.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),iframe')].filter(el=>el.tabIndex>=0&&!el.hidden&&el.getClientRects().length);
      const first=items[0],last=items[items.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
    if(window.OneJoeCollectionStrip){
      const items=[...entries].map(([id,entry])=>({
        id,title:entry.title,meta:entry.type,href:entry.link.href,format:'landscape',
        image:safeImages[id]?'/assets/music-featured/'+safeImages[id]+'.jpg':'/assets/media-thumbnails/'+encodeURIComponent(id)+'.webp'
      }));
      const stageShelf=document.createElement('div');
      stageShelf.className='music-stage-collection';root.append(stageShelf);
      stageStrip=window.OneJoeCollectionStrip.mount({container:stageShelf,id:'music-stage-collection',title:'More performances',items,
        onSelect:item=>select(item.id,true,false),archiveHref:'#catalog-heading',archiveLabel:'Search the full music archive'});
      const focusShelf=document.createElement('div');
      focusShelf.className='music-focus-collection';wallFocus?.querySelector('.music-wall-focus-inner').append(focusShelf);
      focusStrip=window.OneJoeCollectionStrip.mount({container:focusShelf,id:'music-focus-collection',title:'More performances',items,
        onSelect:(item,button)=>playWallVideo(item.id,button,false,wallRail?.querySelector('[data-music-wall-video="'+item.id+'"]')),
        archiveHref:'/music/',archiveLabel:'Open full music archive'});
    }
    select(params.get('video'),false,false);
    if(wallViewport){
      const active=wallRail?.querySelector('.music-wall-poster[aria-current="true"]');
      if(active){
        requestAnimationFrame(()=>{
          wallMotion?.reveal(active,true);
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
