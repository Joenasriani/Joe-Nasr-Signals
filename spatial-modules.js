/* Progressive, page-scoped interactions. Music is deliberately excluded. */
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 async function flight(source,target,host,reverse=false){
  if(reduced.matches||!source||!target)return;
  const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();
  if(!a.width||!b.width||a.bottom<0||a.top>innerHeight)return;
  const from=reverse?b:a,to=reverse?a:b;
  const img=source.cloneNode();img.removeAttribute('id');img.className='spatial-flight';img.alt='';img.setAttribute('aria-hidden','true');
  Object.assign(img.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px',transformOrigin:'0 0'});host.append(img);
  target.style.visibility='hidden';
  try{await img.animate([{transform:'none'},{transform:`translate(${to.left-from.left}px,${to.top-from.top}px) scale(${to.width/from.width},${to.height/from.height})`}],{duration:reverse?280:480,easing:'cubic-bezier(.22,1,.36,1)'}).finished;}catch{}finally{img.remove();target.style.visibility='';}
 }
 // One dialog, original record content, explicit launch links, no preloaded games.
 const records=[...document.querySelectorAll('#projects.project-grid>.record,#publications>.pub[data-publication-kind="book"]')];
 if(records.length&&typeof HTMLDialogElement!=='undefined'){
  const dialog=node('dialog','spatial-dialog');dialog.setAttribute('aria-labelledby','spatial-detail-title');
  const head=node('header');head.append(node('span','','Explore the work'));const close=node('button','spatial-close','Close ×');close.type='button';head.append(close);
  const detail=node('div','spatial-detail'),art=node('div','spatial-art'),copy=node('div','spatial-copy');detail.append(art,copy);dialog.append(head,detail);document.body.append(dialog);
  let origin=null,sourceImage=null,y=0,oldOverflow='',closing=false,serial=0;
  function open(record,button){
   if(dialog.open)return;origin=button;y=scrollY;oldOverflow=document.body.style.overflow;sourceImage=record.querySelector('img');closing=false;serial++;
   art.replaceChildren();copy.replaceChildren();
   if(sourceImage){const img=sourceImage.cloneNode();img.removeAttribute('loading');art.append(img);}else art.append(node('span','',record.querySelector('h2,h3').textContent));
   const title=node('h2','',record.querySelector('h2,h3').textContent);title.id='spatial-detail-title';copy.append(title);
   for(const e of record.querySelectorAll('.meta,.source-scope,.doi'))copy.append(e.cloneNode(true));
   const description=record.querySelector(':scope>p,.intro');if(description)copy.append(description.cloneNode(true));
   const actions=node('div','spatial-actions');for(const a of record.querySelectorAll('.record-links>a,.actions>a'))actions.append(a.cloneNode(true));copy.append(actions);
   dialog.showModal();document.body.style.overflow='hidden';close.focus({preventScroll:true});flight(sourceImage,art.querySelector('img'),dialog);
  }
  async function shut(){if(!dialog.open||closing)return;closing=true;const token=++serial;await flight(sourceImage,art.querySelector('img'),dialog,true);if(token===serial)dialog.close();}
  close.addEventListener('click',shut);dialog.addEventListener('cancel',e=>{e.preventDefault();shut();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut();}});
  dialog.addEventListener('close',()=>{serial++;document.body.style.overflow=oldOverflow;window.scrollTo({top:y,behavior:'instant'});origin?.focus({preventScroll:true});art.replaceChildren();closing=false;});
  records.forEach(record=>{
   const figure=record.querySelector('.project-art,.reading-cover');
   const button=node('button','spatial-open');button.type='button';button.setAttribute('aria-label','Explore '+record.querySelector('h2,h3').textContent);button.setAttribute('aria-haspopup','dialog');
   if(figure){while(figure.firstChild)button.append(figure.firstChild);figure.append(button);}else{button.textContent='Explore project';button.classList.add('spatial-text-open');record.append(button);}
   button.addEventListener('click',()=>open(record,button));
  });
 }
 // Six destinations stay links when JS is unavailable; explicit buttons preview when enhanced.
 const network=document.querySelector('.signal-network');
 if(network){
  const links=[...network.querySelectorAll('.signal-card')];network.dataset.spatialIndex='';
  const focus=node('div','signal-focus'),image=node('img'),info=node('div'),title=node('strong'),go=node('a');info.append(title,go);focus.append(image,info);network.prepend(focus);
  const buttons=[];
  function select(i){const a=links[i];image.src=a.querySelector('img').src;image.alt=a.querySelector('img').alt;title.textContent=a.querySelector('span').textContent;go.textContent='Explore '+title.textContent+' ↗';go.href=a.href;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));if(!reduced.matches)image.animate([{opacity:.4,transform:'perspective(800px) rotateY(-12deg) translateY(10px)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});}
  links.forEach((a,i)=>{const b=node('button','signal-card');b.type='button';b.innerHTML=a.innerHTML;b.setAttribute('aria-label','Preview '+a.querySelector('span').textContent);b.addEventListener('click',()=>select(i));a.replaceWith(b);buttons.push(b);});select(0);
 }
 const reel=document.querySelector('.anim-feature-reel');
 if(reel){
  reel.classList.add('spatial-reel');const items=[...reel.querySelectorAll('[data-anim-featured]')],controls=node('div','spatial-controls');
  ['Previous film','Next film'].forEach((label,i)=>{const b=node('button','',i?'Next →':'← Previous');b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>{let n=items.findIndex(x=>x.getAttribute('aria-current')==='true');const item=items[(n+(i?1:-1)+items.length)%items.length];item.click();reel.scrollTo({left:item.offsetLeft-reel.offsetLeft-(reel.clientWidth-item.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});});controls.append(b);});reel.after(controls);
  let start=null,dragged=false;reel.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopImmediatePropagation();dragged=false;}},true);reel.addEventListener('dragstart',e=>e.preventDefault());reel.addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse')start={x:e.clientX,left:reel.scrollLeft};});reel.addEventListener('pointermove',e=>{if(start&&e.buttons===1){if(Math.abs(start.x-e.clientX)>6)dragged=true;reel.scrollLeft=start.left+start.x-e.clientX;}});window.addEventListener('pointerup',()=>{start=null;});
 }
})();
