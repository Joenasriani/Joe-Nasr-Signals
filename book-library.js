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
  const reports=[...shelf.querySelectorAll('.nw-pub-item-quest-xsa,[data-library-research]')];
  if(reports.length){const research=el('div','library-research');research.append(el('span','','Research'));const list=el('ul');reports.forEach(report=>list.append(report));research.append(list);stage.after(research);}
  shelf.classList.add('library-shelf');shelf.setAttribute('aria-label','Book shelf. Swipe or use the arrow buttons to browse.');
  const items=[...shelf.children];let active=0,frame=0;
  const controls=el('div','library-controls'),status=el('span','library-status');status.setAttribute('aria-live','polite');
  function paint(){frame=0;const r=shelf.getBoundingClientRect(),center=r.left+r.width/2;let nearest=0,distance=Infinity;
   items.forEach((item,i)=>{const box=item.getBoundingClientRect(),d=(box.left+box.width/2-center)/Math.max(box.width,1);if(Math.abs(d)<distance){distance=Math.abs(d);nearest=i;}item.style.setProperty('--book-turn',Math.max(-22,Math.min(22,-d*18))+'deg');item.style.setProperty('--book-depth',String(Math.max(.84,1-Math.abs(d)*.09)));});
   active=nearest;items.forEach((item,i)=>{item.classList.toggle('is-current',i===active);item.querySelector('a').setAttribute('aria-current',String(i===active));});status.textContent=`${active+1} / ${items.length} · Swipe or drag to browse`;prev.disabled=active===0;next.disabled=active===items.length-1;
  }
  selectShelf=(index,instant=false)=>{const item=items[Math.max(0,Math.min(items.length-1,index))];shelf.scrollTo({left:item.offsetLeft-(shelf.clientWidth-item.offsetWidth)/2,behavior:instant||reduced.matches?'instant':'smooth'});};
  const prev=el('button','','←'),next=el('button','','→');prev.type=next.type='button';prev.setAttribute('aria-label','Previous book');next.setAttribute('aria-label','Next book');prev.addEventListener('click',()=>selectShelf(active-1));next.addEventListener('click',()=>selectShelf(active+1));controls.append(status,prev,next);stage.append(controls);
  shelf.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(paint);},{passive:true});
  shelf.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const i=items.findIndex(item=>item.contains(e.target));const n=Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowRight'?1:-1)));selectShelf(n);items[n].querySelector('a').focus({preventScroll:true});}});
  let drag=null,moved=false;
  shelf.addEventListener('pointerdown',e=>{moved=false;if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,left:shelf.scrollLeft};});
  shelf.addEventListener('pointermove',e=>{if(!drag||e.buttons!==1)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6){moved=true;shelf.classList.add('is-dragging');}if(moved){e.preventDefault();shelf.scrollLeft=drag.left-dx;}});
  window.addEventListener('pointerup',()=>{if(drag){drag=null;shelf.classList.remove('is-dragging');}});
  shelf.addEventListener('dragstart',e=>e.preventDefault());
  shelf.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation();moved=false;}},true);
  new ResizeObserver(()=>{selectShelf(active,true);paint();}).observe(shelf);selectShelf(0,true);paint();
  const hint=stage.querySelector('.nw-pub-stage-floor');if(hint)hint.textContent='Pick a book to open it';
 }
 const dialog=el('dialog','library-reader');dialog.id='library-reader';dialog.setAttribute('aria-labelledby','library-title');
 const header=el('header','library-reader-bar'),close=el('button','','Close & return ×');close.type='button';close.setAttribute('aria-label','Close book and return to shelf');header.append(el('span','','The reading room'),close);
 const viewport=el('div','library-reader-scroll'),spread=el('div','library-spread'),left=el('div','library-page library-title-page'),right=el('div','library-page library-reading-page');
 const cover=el('div','library-turn-cover'),front=el('div','library-cover-front'),back=el('div','library-cover-back');cover.setAttribute('aria-hidden','true');cover.append(front,back);spread.append(left,right,cover);viewport.append(spread);dialog.append(header,viewport);document.body.append(dialog);
 let origin=null,source=null,oldOverflow='',scrollYBefore=0,phase='closed',token=0,animations=[],fly=null;
 function cancel(){token++;animations.forEach(a=>a.cancel());animations=[];fly?.remove();fly=null;}
 async function animate(node,frames,options){if(reduced.matches)return;const a=node.animate(frames,options);animations.push(a);try{await a.finished;}catch{} }
 const ease='cubic-bezier(.22,1,.36,1)';
 async function travel(from,to,returning=false){
  if(reduced.matches||!from.width||!to.width)return;
  fly=source.cloneNode();fly.className='library-flight';fly.alt='';Object.assign(fly.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});dialog.append(fly);
  await animate(fly,[{transform:'none'},{transform:`translate(${to.left-from.left}px,${to.top-from.top}px) scale(${to.width/from.width},${to.height/from.height})`}],{duration:returning?340:460,easing:ease,fill:'both'});fly?.remove();fly=null;
 }
 async function openBook(button,record,home){
  if(phase!=='closed'||document.querySelector('dialog[open]'))return;
  origin=button;source=button.querySelector('img');if(!source)return;
  cancel();const mine=token;phase='opening';scrollYBefore=window.scrollY;oldOverflow=document.body.style.overflow;
  const start=source.getBoundingClientRect();left.replaceChildren();right.replaceChildren();front.replaceChildren();back.replaceChildren();
  const title=record.querySelector('h2,h3').textContent;
  const plate=source.cloneNode();plate.removeAttribute('loading');left.append(plate,el('span','library-plate-label','Published cover'));
  right.append(el('span','library-page-label','About this publication'));const heading=el('h2','',title);heading.id='library-title';right.append(heading);
  const selectors=home?'.nw-pub-overline,.nw-pub-deck,.nw-pub-description,.nw-pub-reference':'.meta,.intro,.doi';
  record.querySelectorAll(selectors).forEach(n=>right.append(n.cloneNode(true)));
  const links=el('div','library-reading-links');record.querySelectorAll(home?'.nw-pub-actions a':'.actions a').forEach(a=>links.append(a.cloneNode(true)));right.append(links);
  front.append(source.cloneNode());back.append(left.cloneNode(true));
  dialog.showModal();document.body.style.overflow='hidden';viewport.scrollTop=0;close.focus({preventScroll:true});origin.setAttribute('aria-expanded','true');origin.classList.add('book-picked');
  dialog.dataset.phase='opening';cover.hidden=false;cover.style.transform='rotateY(0deg)';spread.style.visibility='hidden';
  const end=cover.getBoundingClientRect();await travel(start,end);if(mine!==token)return;
  spread.style.visibility='';
  const angle=matchMedia('(max-width:700px)').matches?-110:-180;
  await animate(cover,[{transform:'rotateY(0deg)'},{transform:`rotateY(${angle}deg)`}],{duration:650,easing:'cubic-bezier(.4,0,.18,1)',fill:'both'});if(mine!==token)return;
  cover.style.transform=`rotateY(${angle}deg)`;cover.hidden=true;phase='open';dialog.dataset.phase='open';
 }
 async function shut(){
  if(phase==='closed'||phase==='closing')return;cancel();const mine=token;phase='closing';dialog.dataset.phase='closing';spread.style.visibility='';viewport.scrollTop=0;
  cover.hidden=false;const angle=matchMedia('(max-width:700px)').matches?-110:-180;
  await animate(cover,[{transform:`rotateY(${angle}deg)`},{transform:'rotateY(0deg)'}],{duration:420,easing:ease,fill:'both'});if(mine!==token)return;
  cover.style.transform='rotateY(0deg)';const from=cover.getBoundingClientRect(),to=source.getBoundingClientRect();spread.style.visibility='hidden';await travel(from,to,true);if(mine===token)dialog.close();
 }
 close.addEventListener('click',shut);dialog.addEventListener('cancel',e=>{e.preventDefault();shut();});
 dialog.addEventListener('close',()=>{cancel();phase='closed';document.body.style.overflow=oldOverflow;origin?.classList.remove('book-picked');origin?.setAttribute('aria-expanded','false');window.scrollTo({top:scrollYBefore,behavior:'instant'});origin?.focus({preventScroll:true});spread.style.visibility='';});
 reduced.addEventListener('change',()=>{if(reduced.matches)animations.forEach(a=>a.finish());});
 homeBooks.forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-controls','library-reader');a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();openBook(a,document.querySelector(`[data-publication-detail="${a.dataset.publicationOpen}"]`),true);},true);});
 archiveBooks.forEach(record=>{const figure=record.querySelector('.reading-cover');if(!figure)return;const b=el('button','library-archive-pick');b.type='button';b.setAttribute('aria-label','Pick up '+record.querySelector('h3').textContent);b.setAttribute('aria-haspopup','dialog');while(figure.firstChild)b.append(figure.firstChild);figure.append(b);b.addEventListener('click',()=>openBook(b,record,false));});
})();
