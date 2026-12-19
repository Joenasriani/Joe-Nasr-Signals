/* Same-origin navigation and legacy fragments retained after homepage consolidation. */
(() => {
  const destinations = {"signal-001": "/video-campaigns/#signal-001", "signal-002": "/video-campaigns/#signal-002", "signal-003": "/video-campaigns/#signal-003", "signal-004": "/video-campaigns/#signal-004", "signal-005": "/video-campaigns/#signal-005", "signal-007": "/animation-cgi/#signal-007", "signal-008": "/animation-cgi/#signal-008", "signal-011": "/interactive-projects/#signal-011", "signal-012": "/interactive-projects/#signal-012", "signal-013": "/interactive-projects/#signal-013", "signal-006": "/video-campaigns/#signal-006", "signal-009": "/music/#signal-009", "signal-010": "/training-workshops-lectures/#signal-010", "diff-2016-editor": "/video-campaigns/#diff-2016-editor", "games-xr-hub": "/interactive-projects/#games-xr-hub", "work-credits": "/video-campaigns/#diff-2016-editor", "campaigns-video": "/video-campaigns/#campaigns-video", "interactive-experiences": "/interactive-projects/#interactive-experiences", "research-publishing": "/publications/#research-publishing"};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0;
  const cancel=()=>{cancelAnimationFrame(frame);frame=0;};
  function navigate(hash,update=true,animate=true){
    let id;try{id=decodeURIComponent(hash.replace(/^#/,''));}catch{return;}
    if(destinations[id]){location.assign(destinations[id]);return;}
    const target=document.getElementById(id);if(!target)return;
    cancel();
    for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
    if(target.tagName==='DETAILS')target.open=true;
    if(update&&location.hash!=='#'+id)history.pushState(null,'','#'+encodeURIComponent(id));
    const header=document.querySelector('.site-header');
    const offset=(header?.getBoundingClientRect().height||0)+20;
    const end=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,target.getBoundingClientRect().top+scrollY-offset));
    const start=scrollY,distance=end-start;
    if(reduced.matches||!animate||Math.abs(distance)<2){window.scrollTo({top:end,behavior:'instant'});return;}
    const duration=Math.min(850,Math.max(450,Math.abs(distance)*.12)),began=performance.now();
    function step(now){const t=Math.min(1,(now-began)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;window.scrollTo({top:start+distance*ease,behavior:'instant'});if(t<1)frame=requestAnimationFrame(step);else frame=0;}
    frame=requestAnimationFrame(step);
  }
  window.onejoeNavigate=navigate;
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.hasAttribute('download')||link.target)return;
    const url=new URL(link.href,location.href);if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
    let id;try{id=decodeURIComponent(url.hash.slice(1));}catch{return;}
    if(!document.getElementById(id)&&!destinations[id])return;
    e.preventDefault();navigate(url.hash);
  });
  ['wheel','touchstart','pointerdown'].forEach(type=>window.addEventListener(type,cancel,{passive:true}));
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))cancel();});
  reduced.addEventListener('change',cancel);
  // A popup is a history step (#panel=…). Leaving or entering it must not scroll the page:
  // the visitor stays where the popup was opened.
  const isPanel=hash=>/(^#|&)panel=/.test(hash||'');
  window.addEventListener('hashchange',e=>{if(isPanel(new URL(e.oldURL).hash)||isPanel(location.hash))return;navigate(location.hash,false);});
  window.addEventListener('load',()=>navigate(location.hash,false,false),{once:true});
})();
