/* Real covers, a browsable shelf, and a reversible pick/open/return interaction. */
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;};
 const shelf=document.querySelector('.nw-pub-books');
 const homeBooks=[...document.querySelectorAll('[data-publication-open]')].filter(a=>a.querySelector('img'));
 const archiveBooks=[...document.querySelectorAll('#publications>.pub[data-publication-kind="book"],#publications>.pub[data-library-volume]')];
 if(!homeBooks.length&&!archiveBooks.length)return;
 let selectShelf=()=>{};
 if(shelf){
  const stage=shelf.closest('.nw-publications-stage');stage.classList.add('library-stage');
  shelf.classList.add('library-shelf');shelf.setAttribute('aria-label','Book shelf. Swipe or use the arrow buttons to browse.');
  const items=[...shelf.children];let active=0,frame=0;
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  let hoverFrame=0,hoverSpeed=0,hoverPosition=0,hoverTime=0;
  const controls=el('div','library-controls'),status=el('span','library-status');status.setAttribute('aria-live','polite');
  function paint(){frame=0;const r=shelf.getBoundingClientRect(),center=r.left+parseFloat(getComputedStyle(shelf).paddingLeft)+items[0].offsetWidth/2;let nearest=0,distance=Infinity;
   items.forEach((item,i)=>{const box=item.getBoundingClientRect(),d=(box.left+box.width/2-center)/Math.max(box.width,1);if(Math.abs(d)<distance){distance=Math.abs(d);nearest=i;}item.style.setProperty('--book-turn',Math.max(-22,Math.min(22,-d*18))+'deg');item.style.setProperty('--book-depth',String(Math.max(.84,1-Math.abs(d)*.09)));});
   active=nearest;items.forEach((item,i)=>{item.classList.toggle('is-current',i===active);item.querySelector('a').setAttribute('aria-current',String(i===active));});status.textContent=`${active+1} / ${items.length} · ${finePointer.matches&&!reduced.matches?'Move cursor toward an edge or drag':'Swipe or drag to browse'}`;prev.disabled=active===0;next.disabled=active===items.length-1;
  }
  selectShelf=(index,instant=false)=>{stopHover();const item=items[Math.max(0,Math.min(items.length-1,index))];shelf.scrollTo({left:item.offsetLeft-parseFloat(getComputedStyle(shelf).paddingLeft),behavior:instant||reduced.matches?'instant':'smooth'});};
  const prev=el('button','','<-'),next=el('button','','->');prev.type=next.type='button';prev.setAttribute('aria-label','Previous book');next.setAttribute('aria-label','Next book');prev.addEventListener('click',()=>selectShelf(active-1));next.addEventListener('click',()=>selectShelf(active+1));controls.append(status,prev,next);stage.append(controls);
  shelf.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(paint);},{passive:true});
  shelf.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const i=items.findIndex(item=>item.contains(e.target));const n=Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowRight'?1:-1)));selectShelf(n);items[n].querySelector('a').focus({preventScroll:true});}});
  let drag=null,moved=false;
  // One shelf-level pointer handler: the outer quarters control direction and speed.
  // The middle half is stationary so a visitor can inspect or click a book.
  function stopHover(restoreSnap=true){
   hoverSpeed=0;hoverTime=0;
   if(hoverFrame)cancelAnimationFrame(hoverFrame);hoverFrame=0;
   if(restoreSnap)shelf.classList.remove('is-hover-rolling');
  }
  function roll(now){
   hoverFrame=0;
   if(!hoverSpeed||drag||!finePointer.matches||reduced.matches||document.querySelector('dialog[open]')){stopHover();return;}
   const dt=hoverTime?Math.min((now-hoverTime)/1000,.05):0;hoverTime=now;
   const limit=Math.max(0,shelf.scrollWidth-shelf.clientWidth);
   hoverPosition=Math.max(0,Math.min(limit,hoverPosition+hoverSpeed*dt));
   shelf.scrollTo({left:hoverPosition,behavior:'instant'});
   if((hoverSpeed<0&&hoverPosition<=0)||(hoverSpeed>0&&hoverPosition>=limit)){stopHover(false);return;}
   hoverFrame=requestAnimationFrame(roll);
  }
  function trackHover(e){
   if(e.pointerType!=='mouse'||e.buttons||!finePointer.matches||reduced.matches||document.querySelector('dialog[open]')){stopHover();return;}
   const box=shelf.getBoundingClientRect();if(!box.width)return;
   const x=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width));
   const edge=x<.25?(x-.25)/.25:x>.75?(x-.75)/.25:0;
   if(!edge){stopHover(false);return;}
   hoverSpeed=Math.sign(edge)*Math.pow(Math.abs(edge),1.35)*520;
   if(!hoverFrame){hoverPosition=shelf.scrollLeft;hoverTime=0;shelf.classList.add('is-hover-rolling');hoverFrame=requestAnimationFrame(roll);}
  }
  shelf.addEventListener('pointerleave',()=>stopHover());
  window.addEventListener('blur',()=>stopHover());
  shelf.addEventListener('pointerdown',e=>{stopHover(false);moved=false;if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,left:shelf.scrollLeft};});
  shelf.addEventListener('pointermove',e=>{if(!drag){trackHover(e);return;}if(e.buttons!==1)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6){moved=true;shelf.classList.add('is-dragging');}if(moved){e.preventDefault();shelf.scrollLeft=drag.left-dx;}});
  window.addEventListener('pointerup',()=>{if(drag){drag=null;shelf.classList.remove('is-dragging');if(moved)stopHover();}});
  shelf.addEventListener('pointercancel',()=>{drag=null;shelf.classList.remove('is-dragging');stopHover();});
  shelf.addEventListener('dragstart',e=>e.preventDefault());
  shelf.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation();moved=false;}},true);
  new ResizeObserver(()=>{selectShelf(active,true);paint();}).observe(shelf);selectShelf(0,true);paint();
  const hint=stage.querySelector('.nw-pub-stage-floor');if(hint)hint.textContent='Pick a book to open it';
 }
 const dialog=el('dialog','library-reader');dialog.id='library-reader';dialog.setAttribute('aria-labelledby','library-title');
 const header=el('header','library-reader-bar'),close=el('button','','Close & return ×');close.type='button';close.setAttribute('aria-label','Close book and return to shelf');header.append(el('span','','The reading room'),close);
 const viewport=el('div','library-reader-scroll'),spread=el('div','library-spread'),left=el('div','library-page library-title-page'),right=el('div','library-page library-reading-page');
 const cover=el('div','library-turn-cover'),front=el('div','library-cover-front'),back=el('div','library-cover-back');cover.setAttribute('aria-hidden','true');cover.append(front,back);spread.append(left,right,cover);viewport.append(spread);dialog.append(header,viewport);document.body.append(dialog);
 const browse=el('section','library-reader-browse'),browseHead=el('div','library-browse-head'),rail=el('div','library-reader-shelf');
 browse.setAttribute('aria-label','Browse other books');browseHead.append(el('h3','','Keep reading'));
 const browsePrev=el('button','','<-'),browseNext=el('button','','->');
 for(const [b,label,dir] of [[browsePrev,'Browse previous books',-1],[browseNext,'Browse next books',1]]){b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>rail.scrollBy({left:dir*rail.clientWidth*.75,behavior:reduced.matches?'instant':'smooth'}));browseHead.append(b);}
 rail.setAttribute('aria-label','Book covers');browse.append(browseHead,rail);viewport.append(browse);
 const choices=[];let selectedButton=null;
 let origin=null,source=null,oldOverflow='',oldPadding='',scrollYBefore=0,phase='closed',token=0,animations=new Set(),fly=null;
 const ease='cubic-bezier(.22,1,.36,1)';
 // Travel between the visible image bounds, preserving the cover's proportions.
 function imageBounds(image){const r=image.getBoundingClientRect(),ratio=(image.naturalWidth||source.naturalWidth)/(image.naturalHeight||source.naturalHeight);if(!ratio)return r;const width=Math.min(r.width,r.height*ratio),height=width/ratio;return {left:r.left+(r.width-width)/2,top:r.top+(r.height-height)/2,width,height};}
 const cloneCover=()=>{const image=source.cloneNode();image.removeAttribute('loading');image.removeAttribute('id');image.decoding='sync';return image;};
 function cancel(){token++;animations.forEach(a=>a.cancel());animations.clear();}
 async function animate(node,frames,options){
  if(reduced.matches)return;
  const a=node.animate(frames,options);animations.add(a);
  try{await a.finished;}catch{}finally{animations.delete(a);a.cancel();}
 }
 async function travel(from,to,returning=false){
  if(reduced.matches||!from.width||!to.width)return;
  const image=cloneCover();fly=image;image.className='library-flight';image.alt='';
  Object.assign(image.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});dialog.append(image);
  await animate(image,[{transform:'none'},{transform:`translate(${to.left-from.left}px,${to.top-from.top}px) scale(${to.width/from.width},${to.height/from.height})`}],{duration:returning?340:420,easing:ease,fill:'both'});
  image.remove();if(fly===image)fly=null;
 }
 function setPhase(value){phase=value;dialog.dataset.phase=value;right.inert=value!=='open';}
 function opened(){cover.style.transform='rotateY(-180deg)';spread.style.visibility='';setPhase('open');}
 async function openBook(button,record,home,pick){
  const switching=phase==='open'&&dialog.open;
  if((!switching&&(phase!=='closed'||document.querySelector('dialog[open]')))||!record||switching&&button===selectedButton)return;
  if(switching){cancel();setPhase('closing');const turn=token;await animate(cover,[{transform:'rotateY(-180deg)'},{transform:'rotateY(0deg)'}],{duration:380,easing:ease,fill:'both'});if(turn!==token)return;origin?.classList.remove('book-picked');origin?.setAttribute('aria-expanded','false');}
  dialog.dataset.panelItem=button.dataset.publicationOpen||record.id;
  selectedButton=button;choices.forEach(c=>c.pick.setAttribute('aria-pressed',String(c.button===button)));
  origin=button;source=button.querySelector('img');if(!source)return;
  cancel();const mine=token;setPhase('lifting');if(!switching){scrollYBefore=window.scrollY;oldOverflow=document.body.style.overflow;oldPadding=document.body.style.paddingRight;}
  const start=imageBounds(pick?.querySelector('img')||source);left.replaceChildren();right.replaceChildren();front.replaceChildren();back.replaceChildren();
  const title=record.querySelector('h2,h3').textContent;
  // The inside of the front cover is plain paper: the cover is not shown twice (Joe, 18 Dec).
  right.append(el('span','library-page-label','About this publication'));const heading=el('h2','',title);heading.id='library-title';right.append(heading);
  const selectors=home?'.nw-pub-overline,.nw-pub-deck,.nw-pub-description,.nw-pub-reference':'.meta,.intro,.doi';
  record.querySelectorAll(selectors).forEach(n=>right.append(n.cloneNode(true)));
  const links=el('div','library-reading-links');record.querySelectorAll(home?'.nw-pub-actions a':'.actions a').forEach(a=>links.append(a.cloneNode(true)));right.append(links);
  front.append(cloneCover());back.append(left.cloneNode(true));
  const gap=window.innerWidth-document.documentElement.clientWidth;
  if(gap&&!switching)document.body.style.paddingRight=(parseFloat(getComputedStyle(document.body).paddingRight)+gap)+'px';
  document.body.style.overflow='hidden';if(!switching)dialog.showModal();viewport.scrollTop=0;close.focus({preventScroll:true});origin.setAttribute('aria-expanded','true');origin.classList.add('book-picked');
  cover.hidden=false;cover.style.transform='rotateY(0deg)';spread.style.visibility='hidden';
  await travel(start,imageBounds(front.querySelector('img')));if(mine!==token)return;
  spread.style.visibility='';setPhase('opening');
  await animate(cover,[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],{duration:850,easing:'cubic-bezier(.32,.02,.2,1)',fill:'both'});if(mine!==token)return;
  opened();
 }
 async function shut(){
  if(phase==='closed'||phase==='closing')return;
  const inFlight=fly?.getBoundingClientRect();
  const current=phase==='open'?'rotateY(-180deg)':getComputedStyle(cover).transform;
  cover.style.transform=current;cancel();const mine=token;setPhase('closing');
  if(inFlight){
   spread.style.visibility='hidden';await travel(inFlight,imageBounds(source),true);
  }else{
   // Reverse the current hinge position, including a partially opened cover.
   spread.style.visibility='';
   await animate(cover,[{transform:current},{transform:'rotateY(0deg)'}],{duration:560,easing:ease,fill:'both'});if(mine!==token)return;
   cover.style.transform='rotateY(0deg)';const from=imageBounds(front.querySelector('img'));spread.style.visibility='hidden';await travel(from,imageBounds(source),true);
  }
  if(mine===token)dialog.close();
 }
 close.addEventListener('click',shut);dialog.addEventListener('cancel',e=>{e.preventDefault();shut();});
 dialog.addEventListener('close',()=>{cancel();fly?.remove();fly=null;setPhase('closed');document.body.style.overflow=oldOverflow;document.body.style.paddingRight=oldPadding;origin?.classList.remove('book-picked');origin?.setAttribute('aria-expanded','false');window.scrollTo({top:scrollYBefore,behavior:'instant'});origin?.focus({preventScroll:true});spread.style.visibility='';});
 reduced.addEventListener('change',()=>{if(reduced.matches)animations.forEach(a=>a.finish());});
 // Orientation/window changes must not leave a cover flying to stale geometry.
 window.addEventListener('resize',()=>{if(phase==='lifting'||phase==='opening'){cancel();fly?.remove();fly=null;opened();}else if(phase==='closing'){cancel();dialog.close();}});
 homeBooks.forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-controls','library-reader');a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();openBook(a,document.querySelector(`[data-publication-detail="${a.dataset.publicationOpen}"]`),true);},true);});
 archiveBooks.forEach(record=>{const figure=record.querySelector('.reading-cover');if(!figure)return;const b=el('button','library-archive-pick');b.type='button';b.setAttribute('aria-label','Pick up '+record.querySelector('h3').textContent);b.setAttribute('aria-haspopup','dialog');while(figure.firstChild)b.append(figure.firstChild);figure.append(b);b.addEventListener('click',()=>openBook(b,record,false));});
 function addChoice(button,record,home){
  if(!record||!button.querySelector('img'))return;
  const pick=el('button','library-reader-pick');pick.type='button';pick.dataset.panelItem=button.dataset.publicationOpen||record.id;pick.setAttribute('aria-pressed','false');
  const title=record.querySelector('h2,h3').textContent;pick.setAttribute('aria-label','Open '+title);
  const image=button.querySelector('img').cloneNode();image.removeAttribute('id');image.alt='';image.loading='eager';
  pick.append(image,el('span','',title));pick.addEventListener('click',()=>openBook(button,record,home,pick));rail.append(pick);choices.push({button,pick});
 }
 homeBooks.forEach(b=>addChoice(b,document.querySelector(`[data-publication-detail="${b.dataset.publicationOpen}"]`),true));
 archiveBooks.forEach(r=>addChoice(r.querySelector('.library-archive-pick'),r,false));
 rail.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const i=choices.findIndex(c=>c.pick===e.target),n=Math.max(0,Math.min(choices.length-1,i+(e.key==='ArrowRight'?1:-1)));choices[n].pick.focus();});

})();
