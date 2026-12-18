const search=document.querySelector('#search'),clear=document.querySelector('#clear'),summary=document.querySelector('#inventory-summary'),empty=document.querySelector('#empty');
// Repeat recordings of the same piece stay in the page for the 3D wall but are left out of the list (Joe, 18 Dec).
const cards=[...document.querySelectorAll('.video-card')].filter(c=>!c.dataset.repeatOf);
function draw(){const q=search.value.trim().toLocaleLowerCase();let count=0;for(const c of cards){c.hidden=!c.textContent.toLocaleLowerCase().includes(q);if(!c.hidden)count++}summary.textContent=q?`${count} of ${cards.length} music videos`:`${cards.length} music videos`;empty.hidden=count!==0}
search.addEventListener('input',draw);clear.addEventListener('click',()=>{search.value='';draw();search.focus()});draw();
