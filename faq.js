(() => {
 'use strict';
 if(document.body.classList.contains('faq-page')){
  if(window.self!==window.top){document.body.classList.add('faq-embedded');document.querySelector('.faq-end a').addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();parent.postMessage({type:'faq-about'},location.origin);});document.addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage({type:'faq-close'},location.origin);});}
  const items=[...document.querySelectorAll('.faq-item')],search=document.querySelector('#faq-search'),expand=document.querySelector('#faq-expand'),count=document.querySelector('#faq-count');
  document.querySelector('.faq-controls').hidden=false;
  const visible=()=>items.filter(x=>!x.hidden);
  const sync=()=>{expand.textContent=visible().length&&visible().every(x=>x.open)?'Collapse all':'Expand all';expand.disabled=!visible().length;};
  search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase();items.forEach(x=>{x.hidden=!x.textContent.toLocaleLowerCase().includes(q);});const n=visible().length;count.textContent=`${n} of ${items.length} questions`;document.querySelector('#faq-empty').hidden=n!==0;sync();});
  expand.addEventListener('click',()=>{const open=!visible().every(x=>x.open);visible().forEach(x=>x.open=open);sync();});
  items.forEach(item=>item.addEventListener('toggle',()=>{sync();if(item.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches)item.querySelector('.faq-answer').animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});}));
  const target=document.getElementById(location.hash.slice(1));if(target?.matches('.faq-item'))target.open=true;
 }
 const triggers=[...document.querySelectorAll('[data-faq-open]')];if(!triggers.length)return;
 const dialog=document.createElement('dialog');dialog.className='faq-modal';dialog.setAttribute('aria-label','Questions and answers');
 dialog.innerHTML='<div class="faq-modal-bar"><span>WORK & BACKGROUND</span><a href="/faq/" target="_blank" rel="noopener">Full page ↗</a><button type="button" aria-label="Close questions and answers">Close ×</button></div><iframe title="Questions and answers about Joe Nasr"></iframe>';
 document.body.append(dialog);const frame=dialog.querySelector('iframe'),close=dialog.querySelector('button');let origin,overflow;
 triggers.forEach(a=>a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();origin=a;overflow=document.body.style.overflow;document.body.style.overflow='hidden';if(!frame.hasAttribute('src'))frame.src='/faq/';dialog.showModal();close.focus();}));
 close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{document.body.style.overflow=overflow;origin?.focus({preventScroll:true});});
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||!dialog.open)return;if(e.data?.type==='faq-close')dialog.close();if(e.data?.type==='faq-about'){dialog.close();requestAnimationFrame(()=>{location.hash='about';document.querySelector('#about')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});}});
})();
