/* A popup is one browser-history step; item changes replace that step. */
(() => {
 'use strict';
 const definitions=[
  ['training','.nw-training-dialog','[data-training-open]',()=>''],
  ['credentials','.nw-certifications-dialog','#learning a[href="/certifications/"]',()=> ''],
  ['faq','.faq-modal','[data-faq-open]',()=> ''],
  ['venture','.nw-venture-dialog','[data-venture-open]',d=>d.querySelector('[data-venture-detail]:not([hidden])')?.dataset.ventureDetail||'','data-venture-open'],
  ['experience','.nw-experience-dialog','[data-experience-open]',d=>d.querySelector('[data-experience-detail]:not([hidden])')?.dataset.experienceDetail||'','data-experience-open'],
  ['film','.nw-project-dialog','[data-project]',d=>d.dataset.panelItem||'','data-project'],
  ['music','#music-gallery','[data-music-open]',d=>d.dataset.panelItem||'','data-music-open'],
  ['research','.nw-publication-dialog','[data-publication-open="quest-xsa"]',()=> 'quest-xsa'],
  ['book','.library-reader','[data-publication-open],.library-archive-pick',d=>d.dataset.panelItem||''],
  ['project','.spatial-dialog','.spatial-open',d=>d.dataset.panelItem||'']
 ];
 const bound=new WeakSet();let restoring=false,queued=false,baseURL=location.pathname+location.search,callback=null;
 const state=()=>{const p=new URLSearchParams(location.hash.slice(1));return {name:p.get('panel'),item:p.get('item')||''};};
 const address=(name,item)=>location.pathname+location.search+'#'+new URLSearchParams({panel:name,...(item?{item}: {})});
 const finish=()=>{const fn=callback;callback=null;fn?.();};
 // Closing steps back one history entry; the browser may restore an older scroll position for it.
 // Keep the visitor where the popup was opened (the position the popup itself restored on close).
 const keep=()=>{const x=scrollX,y=scrollY;addEventListener('popstate',()=>{scrollTo(x,y);requestAnimationFrame(()=>scrollTo(x,y));},{once:true});};
 function sync(def,dialog){
  if(restoring||!dialog.open)return;
  const item=def[3](dialog),s=state(),url=address(def[0],item);
  if(s.name===def[0]){if(location.href!==new URL(url,location.href).href)history.replaceState(history.state,'',url);return;}
  baseURL=location.pathname+location.search+location.hash;
  history.pushState({...history.state,onejoePanel:true,onejoeReturn:baseURL},'',url);
 }
 function bind(){for(const def of definitions){const d=document.querySelector(def[1]);if(!d||bound.has(d))continue;bound.add(d);
  new MutationObserver(()=>sync(def,d)).observe(d,{attributes:true,attributeFilter:['open','hidden','src','data-panel-item','data-active-photo','aria-pressed'],childList:true,subtree:true});
  d.addEventListener('close',()=>{if(restoring)return;if(state().name===def[0]){if(history.state?.onejoePanel){keep();history.back();}else{history.replaceState(history.state,'',baseURL);finish();}}else finish();});
 }}
 function opener(def,item){const all=[...document.querySelectorAll(def[2])].filter(x=>!x.closest('dialog'));return all.find(x=>def[4]?x.getAttribute(def[4])===item:(x.dataset.publicationOpen||x.closest('.pub,.record')?.id)===item)||all[0];}
 async function waitFor(test){for(let n=0;n<100;n++){if(test())return true;await new Promise(r=>setTimeout(r,30));}return false;}
 async function restore(){
  if(restoring){queued=true;return;}restoring=true;bind();const wanted=state(),def=definitions.find(x=>x[0]===wanted.name);
  for(const d of document.querySelectorAll('dialog[open]')){const own=definitions.find(x=>d.matches(x[1]));if(own?.[0]===wanted.name)continue;const closed=new Promise(resolve=>d.addEventListener('close',resolve,{once:true}));if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();await closed;}
  if(def){const d=document.querySelector(def[1]);if(d&&!d.open)opener(def,wanted.item)?.click();await waitFor(()=>d?.open);
   if(d?.open&&wanted.item&&def[3](d)!==wanted.item){await waitFor(()=>{const choice=[...d.querySelectorAll('[data-collection-item],.library-reader-pick')].find(x=>x.dataset.collectionItem===wanted.item||x.dataset.panelItem===wanted.item);if(choice){choice.click();return true;}if(def[0]==='training'){const photo=d.querySelector(`[data-photo-id="${CSS.escape(wanted.item)}"]`);if(photo){photo.click();return true;}}return def[3](d)===wanted.item;});}
  }
  restoring=false;finish();if(queued){queued=false;restore();}
 }
 window.onejoeCloseAndNavigate=(dialog,fn)=>{callback=fn;dialog.close();};
 window.addEventListener('popstate',restore);
 function init(){bind();new MutationObserver(bind).observe(document.body,{childList:true,subtree:true});const wanted=state();if(wanted.name){if(!history.state?.onejoePanel){const url=location.href;history.replaceState(history.state,'',baseURL);history.pushState({...history.state,onejoePanel:true,onejoeReturn:baseURL},'',url);}restore();}}
 if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();
