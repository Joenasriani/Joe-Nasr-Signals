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
 // The public itch.io player is versioned. Update its upload ID when replacing a build.
 const games = new Map(Object.entries({
  "brick-xr-builder": "https://legocraftvr.vercel.app/",
  "diorama": "https://diorama-game.vercel.app/",
  "ascension": "https://joenasriani.github.io/ascension-opt/",
  "pathway": "https://itch.io/embed-upload/18127138",
  "ar-tetris-xr": "https://artetris.vercel.app/",
  "hand-drone-xs": "https://itch.io/embed-upload/17513223",
  "paradigm-shift": "https://itch.io/embed-upload/15727777",
  "cosmic-velocity-gyro-control": "https://itch.io/embed-upload/17634201",
  "happy-collector-good-habits-adventure": "https://itch.io/embed-upload/17767554",
  "routing-protocol": "https://itch.io/embed-upload/17618544",
  "gibberlink-academy": "https://itch.io/embed-upload/17458957",
  "cheese-maze-mouse": "https://itch.io/embed-upload/17610283",
  "ball-sort-3d": "https://itch.io/embed-upload/17475745",
  "klotski": "https://itch.io/embed-upload/17576696",
  "cheese-heist-mouse": "https://itch.io/embed-upload/17528969",
  "old-bounce": "https://itch.io/embed-upload/17597326",
  "in-a-stickman-s-world": "https://itch.io/embed-upload/17802102",
  "quantum-entanglement": "https://itch.io/embed-upload/17589821",
  "sector-glow-cyber-extract": "https://itch.io/embed-upload/16564990"
}));
 function gamePlayer(id,title,link){
  const url=games.get(id);
  if(!url)return null;
  const player=node('div','oj-game-player');
  const frame=node('iframe');
  frame.title=title+' game';
  frame.allow='fullscreen; autoplay; gamepad; accelerometer; gyroscope; magnetometer; xr-spatial-tracking; camera';
  frame.allowFullscreen=true;
  frame.src=url;
  const controls=node('div','oj-game-controls');
  const direct=node('a','','Open in new tab ->');
  direct.href=link?.href || url;
  direct.target='_blank';
  direct.rel='noopener noreferrer';
  controls.append(direct);
  const full=node('button','','Fullscreen');
  full.type='button';
  function updateLabel(){
   full.textContent=document.fullscreenElement===player || player.classList.contains('is-expanded')?'Exit fullscreen':'Fullscreen';
  }
  player.addEventListener('fullscreenchange',updateLabel);
  full.addEventListener('click',async()=>{
   if(document.fullscreenElement===player)await document.exitFullscreen();
   else if(player.classList.contains('is-expanded'))player.classList.remove('is-expanded');
   else {
    try { await player.requestFullscreen(); }
    catch { player.classList.add('is-expanded'); }
   }
   updateLabel();
  });
  controls.append(full);
  player.append(frame,controls);
  return player;
 }
 // Both direct links and the collection strip select an article by toggling hidden.
 const gallery=document.getElementById('experience-gallery');
 if(gallery){
  let current;
  function syncGame(){
   const article=gallery.open ? gallery.querySelector('[data-experience-detail]:not([hidden])') : null;
   if(current===article)return;
   current?.querySelector('.oj-game-player')?.remove();
   current=article || null;
   if(!article)return;
   const key=article.dataset.experienceDetail;
   const id=({'brick-xr':'brick-xr-builder','spatial-tetris':'ar-tetris-xr'})[key] || key;
   const player=gamePlayer(id,article.querySelector('h2').textContent,article.querySelector('.nw-experience-site'));
   if(player)article.prepend(player);
  }
  new MutationObserver(syncGame).observe(gallery,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  syncGame();
 }
 // One dialog, original record content, explicit launch links, no preloaded games.
 const records=[...document.querySelectorAll('#projects.project-grid>.record')];
 if(records.length&&typeof HTMLDialogElement!=='undefined'){
  const dialog=node('dialog','spatial-dialog');dialog.setAttribute('aria-labelledby','spatial-detail-title');
  const head=node('header');head.append(node('span','','Interactive experiences / Project collection'));const close=node('button','spatial-close','Close ×');close.type='button';head.append(close);
  const detail=node('div','spatial-detail'),art=node('div','spatial-art'),copy=node('div','spatial-copy');detail.append(art,copy);dialog.append(head,detail);document.body.append(dialog);
  let origin=null,sourceImage=null,y=0,oldOverflow='',closing=false,serial=0,selection=[];
  const picker=node('section','project-picker'),grid=node('div');
  picker.append(node('h3','','Project index'),grid);
  dialog.append(picker);
  function showIndex(active,rebuild){
   if(rebuild){
    grid.replaceChildren(...selection.map(item=>{
     const tile=node('button'),thumb=item.querySelector('img');
     tile.type='button';
     if(thumb){
      const image=node('img');
      image.alt='';image.loading='lazy';image.decoding='async';image.src=thumb.src;
      tile.append(image);
     }
     tile.append(node('span','',item.querySelector('h2,h3').textContent));
     tile.addEventListener('click',()=>open(item,item.querySelector('.spatial-open')));
     return tile;
    }));
    picker.hidden=selection.length<2;
   }
   for(const tile of grid.children)tile.removeAttribute('aria-current');
   grid.children[active]?.setAttribute('aria-current','true');
   dialog.scrollTop=0;
  }
  function open(record,button){
   const switching=dialog.open;if(!switching){selection=records.filter(item=>!item.hidden);if(!selection.includes(record))selection=[record];origin=button;y=scrollY;oldOverflow=document.body.style.overflow;}dialog.dataset.panelItem=record.id;sourceImage=record.querySelector('img');closing=false;serial++;
   art.replaceChildren();copy.replaceChildren();
   const player=gamePlayer(record.id,record.querySelector("h2,h3").textContent,record.querySelector(".record-links a"));
   if(player)art.append(player);
   else if(sourceImage){const img=sourceImage.cloneNode();img.removeAttribute('loading');if(img.dataset.full){img.removeAttribute('srcset');img.removeAttribute('sizes');img.removeAttribute('width');img.removeAttribute('height');img.src=img.dataset.full;}art.append(img);}else art.append(node('span','',record.querySelector('h2,h3').textContent));
   const title=node('h2','',record.querySelector('h2,h3').textContent);title.id='spatial-detail-title';copy.append(title);
   for(const e of record.querySelectorAll('.meta,.source-scope,.doi'))copy.append(e.cloneNode(true));
   const description=record.querySelector(':scope>p,.intro');if(description)copy.append(description.cloneNode(true));
   const actions=node('div','spatial-actions');for(const a of record.querySelectorAll('.record-links>a,.actions>a'))actions.append(a.cloneNode(true));copy.append(actions);
   const nav=node('nav','panel-item-navigation');nav.setAttribute('aria-label','Browse projects');const index=selection.indexOf(record);nav.append(node('span','',`${index+1} / ${selection.length}`));for(const [label,step] of [['Previous project',-1],['Next project',1]]){const b=node('button','',label);b.type='button';b.disabled=index+step<0||index+step>=selection.length;b.addEventListener('click',()=>{const next=selection[index+step];open(next,next.querySelector('.spatial-open'));});nav.append(b);}copy.append(nav);
   showIndex(index,!switching);
   if(!switching)dialog.showModal();document.body.style.overflow='hidden';close.focus({preventScroll:true});flight(sourceImage,art.querySelector('img'),dialog);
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
 const reel=document.querySelector('.anim-feature-reel');
 if(reel){
  reel.classList.add('spatial-reel');const items=[...reel.querySelectorAll('[data-anim-featured]')],controls=node('div','spatial-controls');
  ['Previous film','Next film'].forEach((label,i)=>{const b=node('button','',i?'Next ->':'<- Previous');b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>{let n=items.findIndex(x=>x.getAttribute('aria-current')==='true');const item=items[(n+(i?1:-1)+items.length)%items.length];item.click();reel.scrollTo({left:item.offsetLeft-reel.offsetLeft-(reel.clientWidth-item.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});});controls.append(b);});reel.after(controls);
  let start=null,dragged=false;reel.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopImmediatePropagation();dragged=false;}},true);reel.addEventListener('dragstart',e=>e.preventDefault());reel.addEventListener('pointerdown',e=>{dragged=false;if(e.pointerType==='mouse')start={x:e.clientX,left:reel.scrollLeft};});reel.addEventListener('pointermove',e=>{if(start&&e.buttons===1){if(Math.abs(start.x-e.clientX)>6)dragged=true;reel.scrollLeft=start.left+start.x-e.clientX;}});window.addEventListener('pointerup',()=>{start=null;});
 }
})();
