const search=document.querySelector('#search'),clear=document.querySelector('#clear'),summary=document.querySelector('#inventory-summary'),empty=document.querySelector('#empty');
// Repeat recordings of the same piece stay in the page for the 3D wall but are left out of the list (Joe, 18 Dec).
const cards=[...document.querySelectorAll('.video-card')].filter(c=>!c.dataset.repeatOf);
// Show 12 at a time; search still covers every card (Joe, 18 Dec).
const PAGE=12;let shown=PAGE;const list=document.querySelector('#video-list');
const more=document.createElement('div');more.className='list-more';more.innerHTML='<button type="button" class="oj-btn oj-btn--secondary"></button>';list.after(more);
more.querySelector('button').addEventListener('click',()=>{shown+=PAGE;draw();cards.filter(c=>!c.hidden)[shown-PAGE]?.querySelector('a,button')?.focus({preventScroll:true})});
function draw(){const q=search.value.trim().toLocaleLowerCase();let count=0;for(const c of cards){const hit=c.textContent.toLocaleLowerCase().includes(q);c.hidden=!hit||count>=shown;if(hit)count++}more.hidden=count<=shown;more.querySelector('button').textContent=`Show more (${count-shown} left)`;summary.textContent=q?`${count} of ${cards.length} music videos`:`${cards.length} music videos`;empty.hidden=count!==0}
search.addEventListener('input',()=>{shown=PAGE;draw()});clear.addEventListener('click',()=>{shown=PAGE;search.value='';draw();search.focus()});draw();
