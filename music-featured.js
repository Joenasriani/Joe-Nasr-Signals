
/* Four homepage music entries open one same-origin, source-backed full-screen collection. */
(() => {
  'use strict';
  function init() {
    const dialog=document.getElementById('music-gallery');
    if(!document.body.classList.contains('nw-home')||!dialog||typeof dialog.showModal!=='function')return;
    let iframe=dialog.querySelector('[data-music-frame]');
    const closeButton=dialog.querySelector('[data-music-close]');
    const loading=dialog.querySelector('[data-music-loading]');
    const openers=[...document.querySelectorAll('a[data-music-open]')];
    const archiveOpener=document.querySelector('a[data-music-archive-open]');
    const valid=new Set(openers.map(a=>a.dataset.musicOpen));
    if(!iframe||!closeButton||!loading||valid.size!==4)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let origin=null,position=null,phase='closed',animations=[],token=0;
    const root=document.documentElement;
    openers.concat(archiveOpener?[archiveOpener]:[]).forEach(a=>{
      a.setAttribute('aria-haspopup','dialog');
      a.setAttribute('aria-controls',dialog.id);
      a.setAttribute('aria-expanded','false');
    });
    function cleanAnimations(){
      animations.forEach(a=>{try{a.cancel()}catch{}});
      animations=[];
      dialog.removeAttribute('data-transition');
    }
    function boundsOf(el){
      if(!el?.isConnected)return null;
      const r=el.getBoundingClientRect();
      if(r.width<=0||r.height<=0||r.bottom<=0||r.top>=innerHeight)return null;
      return {top:Math.max(0,r.top),right:Math.max(0,innerWidth-r.right),bottom:Math.max(0,innerHeight-r.bottom),left:Math.max(0,r.left)};
    }
    function clip(b){return 'inset('+b.top+'px '+b.right+'px '+b.bottom+'px '+b.left+'px)'}
    function open(key,anchor){
      if(dialog.open||phase!=='closed'||document.querySelector('dialog[open]'))return false;
      const id=valid.has(key)?key:openers[0].dataset.musicOpen;
      position={x:scrollX,y:scrollY,overflow:document.body.style.overflow,padding:document.body.style.paddingRight};
      origin=anchor;
      loading.hidden=false;
      iframe.setAttribute('aria-hidden','true');
      iframe.setAttribute('inert','');
      iframe.tabIndex=-1;
      const freshFrame=iframe.cloneNode(false);
      freshFrame.src='/music/?view=popup&video='+encodeURIComponent(id);
      iframe.replaceWith(freshFrame);iframe=freshFrame;iframe.addEventListener('load',frameLoaded);
      dialog.dataset.panelItem=id;
      try{dialog.showModal()}catch{iframe.removeAttribute('src');return false}
      document.body.style.overflow='hidden';
      root.classList.add('nw-dialog-open');
      if(origin)origin.setAttribute('aria-expanded','true');
      phase='opening';
      closeButton.focus({preventScroll:true});
      const b=boundsOf(anchor);
      const n=++token;
      if(reduced.matches||!b||!dialog.animate){phase='open';return true}
      dialog.dataset.transition='opening';
      animations.push(dialog.animate([{clipPath:clip(b)},{clipPath:'inset(0px)'}],{duration:580,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'}));
      Promise.allSettled(animations.map(a=>a.finished)).then(()=>{
        if(token===n&&dialog.open&&phase==='opening'){cleanAnimations();phase='open'}
      });
      return true;
    }
    function close(){
      if(!dialog.open||phase==='closing')return;
      const b=boundsOf(origin);
      phase='closing';
      ++token;
      cleanAnimations();
      if(!reduced.matches&&b&&dialog.animate){
        dialog.dataset.transition='closing';
        const animation=dialog.animate([{clipPath:'inset(0px)'},{clipPath:clip(b)}],{duration:320,easing:'cubic-bezier(.55,0,.8,.45)',fill:'both'});
        animations.push(animation);
        animation.finished.catch(()=>{}).then(()=>{if(dialog.open&&phase==='closing')dialog.close()});
      }else dialog.close();
    }
    function cleanup(){
      ++token;cleanAnimations();
      dialog.removeAttribute('data-detail-open');
      const b=document.body;
      b.style.overflow=position?.overflow||'';
      b.style.paddingRight=position?.padding||'';
      root.classList.remove('nw-dialog-open');
      const emptyFrame=iframe.cloneNode(false);emptyFrame.removeAttribute('src');
      iframe.replaceWith(emptyFrame);iframe=emptyFrame; // unload media without adding iframe history
      iframe.setAttribute('aria-hidden','true');
      iframe.setAttribute('inert','');
      loading.hidden=false;
      if(position){
        const behavior=root.style.scrollBehavior;
        root.style.scrollBehavior='auto';
        scrollTo(position.x,position.y);
        if(origin?.isConnected)origin.focus({preventScroll:true});
        root.style.scrollBehavior=behavior;
      }
      if(origin)origin.setAttribute('aria-expanded','false');
      origin=null;position=null;phase='closed';
    }
    function clickHandler(event,key,anchor){
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      if(open(key,anchor))event.preventDefault();
    }
    openers.forEach(a=>a.addEventListener('click',e=>clickHandler(e,a.dataset.musicOpen,a)));
    if(archiveOpener)archiveOpener.addEventListener('click',e=>clickHandler(e,openers[0].dataset.musicOpen,archiveOpener));
    closeButton.addEventListener('click',close);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('close',cleanup);
    window.addEventListener('message',e=>{
      if(e.origin!==location.origin||e.source!==iframe.contentWindow||!dialog.open)return;
      if(e.data?.type==='onejoe:music-ready'){
        loading.hidden=true;
        iframe.removeAttribute('inert');
        iframe.setAttribute('aria-hidden','false');
        iframe.tabIndex=0;
      }else if(e.data?.type==='onejoe:music-detail'&&typeof e.data.open==='boolean'){
        dialog.toggleAttribute('data-detail-open',e.data.open);
      }
    });
    function frameLoaded(){
      if(!dialog.open)return;
      // Source page is same-origin; load event is a fallback if the ready message races.
      loading.hidden=true;
      iframe.removeAttribute('inert');
      iframe.setAttribute('aria-hidden','false');
      iframe.tabIndex=0;
    }
    iframe.addEventListener('load',frameLoaded);
    reduced.addEventListener('change',e=>{
      if(e.matches&&dialog.open&&phase==='opening'){
        animations.forEach(a=>{try{a.finish()}catch{}});
      }
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
