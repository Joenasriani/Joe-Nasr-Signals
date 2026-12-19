const cinemaImages=new Set(["-MqtMG3NpyE", "-NJwAHOHiPE", "-OCfCMZNzJg", "-VQmNYdOAwU", "-b85O87LCxc", "-cKdl3O2KCI", "-ydiQViCok0", "0HWa-PjZwWA", "0wp0HXai5R4", "1LbMbABrca4", "1XJL2jIgUGg", "1YsqT05TZsM", "1h2or1EDB7Q", "1opzhAEfFVQ", "2ON-S4auxxQ", "2PvEAK27gVE", "2lmn_UKAFds", "3Hivw9_JQ6o", "3KRTv5xkyhc", "3KcFhO_Zb88", "3PpfVgkFgA4", "3cdRcxKXtKs", "4-All2XR1Y0", "4D3zsCw5_ts", "4NsWSbipPFo", "4VBOeXcjOuo", "4eoeTqt9UOk", "4fn1v2KcMkA", "4orZO_WDYVQ", "4zOfvYwckEw", "5bs7c1KCuQw", "6B17RrBgZoA", "6IVPufxZdOk", "6vrHgXfkzpU", "7N-86oG0xsE", "7Ncmevdo1WI", "7P8abJssLdY", "82Dw6RUuqa4", "8MuCiHFsNnY", "8V0JVGTU8rU", "8jGJMjvI6RY", "9EgSarePV5g", "9MpVWuh_A4c", "9Q4L-4me0R4", "9iKmIDVAaq4", "A9p3HDKJddo", "AGm32l8i_nQ", "AqRRJ9Tkf7Y", "BDotbRsjLpE", "BE3Lq3xUiUg", "BGcUmBZei3I", "BIHM50xkO7g", "BR4A7BIARGk", "BahcaNHs170", "BkPhcPugTrU", "BoFXrzxsDaM", "C1y3wDN7HLw", "CEKD59tYQgk", "CI8mbXLaJ30", "CIxiM29imKw", "DuDUKOUJANo", "E66TU6-WjRg", "EYSiU_mvqTM", "EcGfd2IhQS0", "F86ESPw35LY", "F9hRYCRWYfQ", "FEZA6HcCqPM", "FXalaeLXxoM", "Fj5bmbw1vnk", "G4S3mh2Hjwo", "GFnobivxME0", "GWdWHs0Kfr4", "GnDRLF0SfRM", "GqwXOEIclvo", "GxFCbc5czTw", "HK6-howOxi4", "HVhPOXfT2ZU", "H_mDPcMciWA", "HxQyLwk3R-w", "I4TlqhBYJiU", "I7TCv5ekag8", "IGKI8jjRtGs", "IU_qMlQmcm8", "IrIMwqLmOzo", "J564S-VSWVg", "JbUDuqVrJsA", "Jbmq-5mZHWI", "Jrclu08YnjU", "JuDoZ1tEG5Y", "K90C5VmZaTs", "KC2WoTr82Ho", "KCHM1yFLO1s", "KMMVzJddThc", "KY_xvsXcNg0", "KqJcBcVw6uE", "KyhTnXoIf6o", "LIllvOpN5kM", "LnumRoULeIM", "MTND4MSUnFE", "NEK6PraNqpg", "NJiXp08UUJc", "NQ7WfiRgq_g", "NQvMyU-YKHI", "NjZgBjeUVKw", "Nk1iRGnGYKA", "Nnldr7qDZs4", "OajrLdSXzHA", "OmCLp9PBBd0", "PQgbUvz5Q0M", "Pa5x-GMpTtA", "PhLp-GlmGdM", "Po-OE16Zi7g", "Psq-qWtOzN8", "QA_my5J7p6g", "QIE8gNiBQPk", "QSuc_cpGdpc", "QbczhpinRUg", "QoyvZ2Pgfpg", "R44sjkF2gls", "R5YDB9ndqSY", "RAaUj43Mj-k", "RBUZFhfegio", "RF3SS4k_1vg", "RFX7eiWxTBg", "ROlZS7WPGds", "RPtuZf2MD2M", "RRcNZgVKufE", "R_OgfQqBIEY", "SL44XPDj1zY", "SPytsP6LeGI", "SrX4kXUgerA", "T9XB5Siq9sM", "TTG921WUu5E", "Tsy03RMKcBI", "U0YPG5fVHSs", "U1FPZZCcaFo", "UNk93EkC1ag", "VH6i9VkrxCc", "W20MffUAlTE", "W9AixRBXjVs", "Wa_Qd1Daqyg", "Wm_q07dzAJE", "XBkZ-nMZ214", "XX0LIutlRXw", "XgEKYnPPq-A", "XiKg6Nh08xU", "XogWU5swj70", "Xv_8W4yEztI", "YFKLmkTwvWA", "YP9ObXp06_Y", "YsWHo6CpI-M", "YyYbGFIQcgw", "ZDrxOlzmQqU", "ZNGpeCZxe-A", "ZgTuKcNRhCE", "_FD4iFGqSHY", "_JWvt4gmZgg", "_S3FQoaIJHQ", "_TP60tozwd8", "_dENTGTI9Uc", "_fblhjK9tKo", "_n3KubbcQBw", "_oF6aTfQDR0", "_rUlYkWX7M8", "_w3ogbGkdrM", "aQ29nZ5U8D0", "aadDW4TjQFo", "amYp2v1jL6Q", "bU774MfPRxs", "bYuCVg7GHSg", "b_HI2H7dYFY", "beSOaFzMfIo", "bzOLNhkFlsA", "c2nF-hRVRr0", "cCvBH8Gqlms", "cJkEah6fB5k", "ccHJYsreX70", "cuoTTpz_qiI", "dNrmkv9zTCY", "dSDKNJu2v9U", "dUImFNFP1jw", "dnlGWNE-758", "e0B-1oay1A0", "e2u70VTazvU", "eBzvsU-jLZw", "eD97V4Ylo00", "ejGMXZRVSUY", "f2MsyVSDaU0", "fGRcQUpDM-4", "fWh4ECK2Lxk", "fwQiQ8eFt9o", "fzn47J4PUtY", "gShfAUitOMU", "gYL5wZtWx3I", "ghZmIZNg398", "gkIN9DZOgYY", "h2XN5N4oqMo", "hNbrAMRi3Tw", "hXLNDkRxqkY", "hgTMmPqxGPQ", "husVgZRcOtg", "hvZ3sUaTfxo", "i6ScASwPlvU", "iLH3FcSK_VI", "iTx-FjPgvV8", "iiYL4KIbvHc", "ittBbTsNqT8", "iyErX-NtkKE", "j2XFqckVViU", "jEnl2ELZqQw", "jIDTyVX_Z-8", "jTQm-RiwLms", "jVcM2N7Zmhg", "kCe0cVRYm4Y", "kpcrPx1huLo", "kvmCU-dMWqU", "l7-VV73EFfU", "lMtBBnFnPCk", "lrC7UOq180w", "m6pBAPw3h9U", "mBS6PSK6D7Q", "mWOU4SId39A", "mhVmc-3_lEc", "mpc1JXmEe98", "nPV0aso4cSM", "nQ3aY56tM1A", "nQHh-t47IFU", "nnFrTfYvIv8", "nqIqY_66Vrs", "nqdAL6admR0", "ntt9pp4EvN4", "nuW5I6G2XTY", "o8Zc5uQ-UeM", "o_Mq8YTCsoI", "oxNlq2PcSck", "pUJae0lRwqs", "q6TAXpw5NPc", "qCsbazuEpmg", "qa3u606n0yg", "quqKOnLppmo", "r6-W8989RRk", "rPjcpMJ5TNU", "rUDjUbuATDg", "rcQgWjCqPXw", "rpRAI7Hqc78", "rso6Yn7dpto", "ryWxtIu8Do4", "sUKml4SbzZc", "sWjvGcMS87w", "srPc8aLN3zE", "tQ6Ah68jS3w", "t_vhWPNDxqo", "tbFg6GeTIjA", "tfd3Pq3WLlI", "tmK4zxJPB6M", "tr_I5iqMtgA", "uR31xah3kpo", "udtqKJqDmiQ", "uoF4D8FKsPs", "vDN-Alq3ClA", "vcD7KReYYdE", "ve9qRnIJEM4", "vfzIZSfu3fI", "vgf5PYkm9BQ", "vp8ytlNEVQo", "wTMNBmSIVIY", "wWtQ49qdukg", "wb-qPpbYnb4", "ws-mbNRk6j4", "x1PGJYTc4pY", "xNyaqMNlUug", "xXRWLz23pDg", "xjLj1AC7PBA", "xkHQup-vzzA", "xl8RM6Cr5-w", "xmd8KSJTr0o", "xvLd7rwbL34", "yIui0LuV2I4", "yOw-_K31stk", "yejOu-2QO0s", "zNnk-JdwpiY", "zPz2HGxVPNw"]);
const cinemaHeroImages={ve9qRnIJEM4:"/assets/newwebsite/adidas.jpg",'9MpVWuh_A4c':"/assets/newwebsite/elie-saab.jpg"};
const cinemaImage=id=>cinemaImages.has(id)?`<img src="/assets/media-thumbnails/${esc(id)}.webp" alt="" width="480" height="270" loading="lazy" decoding="async">`:`<span class="cinema-placeholder">View film</span>`;
const list=document.querySelector('#video-list');
const searchInput=document.querySelector('#search');
const categorySelect=document.querySelector('#category');
const categoryIndex=document.querySelector('#category-index');
const summary=document.querySelector('#inventory-summary');
const empty=document.querySelector('#empty');
let catalog,sharedTags=new Set();
// Show 12 at a time; search and filters still cover every video (Joe, 18 Dec).
const PAGE=12;let shown=PAGE;
const more=document.createElement('div');more.className='list-more';more.hidden=true;more.innerHTML='<button type="button" class="oj-btn oj-btn--secondary"></button>';list.after(more);
more.querySelector('button').addEventListener('click',()=>{shown+=PAGE;draw(true);list.children[shown-PAGE]?.querySelector('button,a')?.focus({preventScroll:true});});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sortedVideos=()=>catalog.videos.filter(v=>catalog.campaignArchiveIds.includes(v.videoId)).sort((a,b)=>(a.editorialOrder??a._sourceOrder)-(b.editorialOrder??b._sourceOrder));
function filteredVideos(){
 const category=categorySelect.value;
 const query=searchInput.value.trim().toLocaleLowerCase();
 return sortedVideos().filter(v=>(!category||v.categories.includes(category))&&(!query||[v.title,v.displayTitle,v.publicDescription??'',v.videoId,...v.categories].join(' ').toLocaleLowerCase().includes(query)));
}
function draw(append=false){
 const items=filteredVideos();
 const offset=append?list.children.length:0;
 const markup=items.slice(offset,shown).map((v,i)=>`<article class="video-card">
   <div class="number">${String(offset+i+1).padStart(3,'0')}<button type="button" class="cinema-thumb" data-cinema-id="${esc(v.videoId)}" aria-label="Preview ${esc(v.displayTitle||v.title)}">${cinemaImage(v.videoId)}</button></div>
   <div><h3 class="video-title">${esc(v.displayTitle||v.title)}</h3>
     ${(t=>t.length?`<div class="tags">${t.map(c=>`<span class="tag">${esc(c)}</span>`).join('')}</div>`:'')(v.categories.filter(c=>!sharedTags.has(c)))}
     ${(v.publicDescription??'')?`<p class="video-description">${esc(v.publicDescription??'')}</p>`:''}
     <div class="video-meta video-id"><span>YouTube ID: ${esc(v.videoId)}</span></div>
     
     ${v.additionalSources.map(s=>`<div class="project-reference"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></div>`).join('')}
   </div>
   <div class="video-links"><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Open on YouTube <span class="link-arrow" aria-hidden="true">↗</span></a></div>
 </article>`).join('');
 if(append)list.insertAdjacentHTML('beforeend',markup);else list.innerHTML=markup;
 summary.textContent=`${items.length} of ${catalog.videos.filter(v=>catalog.campaignArchiveIds.includes(v.videoId)).length} videos`;
 empty.hidden=items.length!==0;
 more.hidden=items.length<=shown;more.querySelector('button').textContent=`Show more (${items.length-shown} left)`;
 Array.from(list.children).slice(offset).forEach(card=>{const b=card.querySelector('[data-cinema-id]');b?.addEventListener('click',()=>screenFilm(b.dataset.cinemaId,b));});
 if(!cinemaReady)setupCinema();
 else if(cinemaCurrent&&!items.some(v=>v.videoId===cinemaCurrent.videoId)){stopCinema();cinemaStage.hidden=true;cinemaOrigin=null;}
}
async function init(){
 try{
  const response=await fetch('/video-campaigns/videos.json',{cache:'no-store'});
  if(!response.ok)throw new Error('Inventory could not be loaded.');
  catalog=await response.json();
  catalog.videos.forEach((v,i)=>v._sourceOrder=i);
  // Tags carried by every campaign video say nothing on a campaign-only page, so cards show only the tags that differ (Joe, 18 Dec).
  {const vs=sortedVideos();sharedTags=new Set(catalog.categories.filter(c=>vs.length&&vs.every(v=>v.categories.includes(c))));}
  for(const c of catalog.categories.filter(c=>sortedVideos().some(v=>v.categories.includes(c)))){const option=document.createElement('option');option.value=c;option.textContent=c;categorySelect.append(option);const button=document.createElement('button');button.type='button';button.className='category-chip';button.textContent=`${c} · ${sortedVideos().filter(v=>v.categories.includes(c)).length}`;button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>{shown=PAGE;categorySelect.value=categorySelect.value===c?'':c;syncChips();draw()});categoryIndex.append(button)}
  draw();
 }catch(e){summary.textContent='Search is temporarily unavailable. Browse the complete list below.';more.hidden=true;}
 finally{document.documentElement.classList.remove('campaign-pending');}
}
function syncChips(){for(const b of categoryIndex.children)b.setAttribute('aria-pressed',String(categorySelect.value&&b.textContent.startsWith(categorySelect.value+' ·')))}
searchInput.addEventListener('input',()=>{shown=PAGE;if(catalog)draw()});
categorySelect.addEventListener('change',()=>{shown=PAGE;syncChips();if(catalog)draw()});
document.querySelector('#clear').addEventListener('click',()=>{shown=PAGE;searchInput.value='';categorySelect.value='';syncChips();if(catalog)draw();searchInput.focus()});


let cinemaReady=false,cinemaStage,cinemaScreen,cinemaTitle,cinemaDescription,cinemaStrip,cinemaPlay,cinemaOrigin=null,cinemaY=0,cinemaCurrent;
function stopCinema(){cinemaScreen?.querySelector('iframe')?.remove();if(cinemaPlay)cinemaPlay.hidden=false;}
function screenFilm(id,origin){
 const film=sortedVideos().find(v=>v.videoId===id);if(!film)return;
 if(origin){cinemaOrigin=origin;cinemaY=scrollY;}
 stopCinema();cinemaCurrent=film;cinemaStage.hidden=false;
 const image=cinemaScreen.querySelector('img');image.hidden=!cinemaImages.has(film.videoId);if(!image.hidden)image.src=cinemaHeroImages[film.videoId]||'/assets/media-thumbnails/'+film.videoId+'.webp';else image.removeAttribute('src');cinemaScreen.dataset.label=image.hidden?(film.displayTitle||film.title):'';image.alt=film.displayTitle||film.title;
 cinemaTitle.textContent=film.displayTitle||film.title;cinemaDescription.textContent=film.publicDescription||'';
 cinemaStage.querySelector('.cinema-original').href=film.url;
 const related=filteredVideos().filter(v=>v.videoId!==id&&v.categories.some(c=>film.categories.includes(c))).slice(0,12);
 cinemaStrip.innerHTML=related.map(v=>`<button type="button" data-film="${esc(v.videoId)}">${cinemaImage(v.videoId)}${esc(v.displayTitle||v.title)}</button>`).join('');
 cinemaStrip.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>screenFilm(b.dataset.film)));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{opacity:.3,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
 if(origin)cinemaStage.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function setupCinema(){
 cinemaReady=true;cinemaStage=document.createElement('section');cinemaStage.className='cinema-stage';cinemaStage.setAttribute('aria-label','Campaign screening room');
 cinemaStage.innerHTML='<div class="cinema-screen"><img alt=""><button type="button" class="cinema-play">Play film</button></div><div class="cinema-heading"><h2></h2><button type="button" class="cinema-close">Close player</button></div><p></p><a class="cinema-original cinema-return" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a><div class="cinema-strip" aria-label="Related films"></div><div class="spatial-controls"><button type="button" aria-label="Previous related films">←</button><button type="button" aria-label="Next related films">→</button></div>';
 document.querySelector('.nw-featured').after(cinemaStage);document.querySelector('.nw-featured').hidden=true;
 cinemaScreen=cinemaStage.querySelector('.cinema-screen');cinemaTitle=cinemaStage.querySelector('h2');cinemaDescription=cinemaStage.querySelector('p');cinemaStrip=cinemaStage.querySelector('.cinema-strip');cinemaPlay=cinemaStage.querySelector('.cinema-play');
 cinemaPlay.addEventListener('click',()=>{stopCinema();const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(cinemaCurrent.videoId)+'?autoplay=1&rel=0';f.title=cinemaCurrent.displayTitle||cinemaCurrent.title;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';cinemaScreen.append(f);cinemaPlay.hidden=true;});
 cinemaStage.querySelector('.cinema-close').addEventListener('click',()=>{stopCinema();cinemaStage.hidden=true;if(cinemaOrigin){window.scrollTo({top:cinemaY,behavior:'instant'});cinemaOrigin.focus({preventScroll:true});}});
 cinemaStage.querySelectorAll('.spatial-controls button').forEach((b,i)=>b.addEventListener('click',()=>cinemaStrip.scrollBy({left:(i?1:-1)*cinemaStrip.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})));
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!cinemaStage.hidden)cinemaStage.querySelector('.cinema-close').click();});window.addEventListener('pagehide',stopCinema);
 screenFilm(sortedVideos()[0].videoId);
}
init();
