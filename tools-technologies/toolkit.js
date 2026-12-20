(() => {
  const input = document.querySelector('#tool-search');
  if (!input) return;
  const groups = [...document.querySelectorAll('.tool-section')];
  const result = document.querySelector('#tool-results');
  const norm = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let chosen = -1;
  function filter() {
    const terms = norm(input.value).trim().split(/\s+/).filter(Boolean);
    let total = 0, shownGroups = 0;
    groups.forEach((group, groupIndex) => {
      let visible = 0;
      group.querySelectorAll('.tool-item').forEach(item => {
        const text = norm(group.querySelector('h2').textContent + ' ' + item.textContent);
        item.hidden = (chosen !== -1 && groupIndex !== chosen) || !terms.every(term => text.includes(term));
        if (!item.hidden) visible++;
      });
      group.hidden = !visible;
      group.querySelector('.group-count').textContent = `${visible} ${visible === 1 ? "entry" : "entries"}`;
      total += visible;
      if (visible) shownGroups++;
    });
    result.textContent = `${total} ${total === 1 ? "tool" : "tools"} across ${shownGroups} ${shownGroups === 1 ? "discipline" : "disciplines"}`;
    document.querySelector('#tool-empty').hidden = total !== 0;
  }
  input.addEventListener('input', filter);
  document.querySelector('#tool-reset').addEventListener('click', () => { input.value = ''; chosen = -1; updateSelection(); filter(); input.focus(); });
  document.querySelectorAll('.tool-disciplines a').forEach((a,i) => a.addEventListener('click', () => { input.value = ''; chosen = i; updateSelection(); filter(); }));
  const orbit = document.querySelector('.tool-orbit');
  const nav = document.createElement('div');nav.className='tool-orbit-nav';nav.setAttribute('aria-label','Select a tool discipline');
  const labels=['Design & Video','3D & XR','Generative AI','Development','Automation','Marketing','Music & Audio'];
  const paths=['/video-campaigns/','/interactive-projects/','/interactive-projects/','/interactive-projects/','/interactive-projects/','/video-campaigns/','/music/'];
  const related=document.createElement('div');related.className='tool-related';related.hidden=true;document.querySelector('.tool-search').after(related);
  function updateSelection(){
    [...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(chosen===i)));
    groups.forEach((g,i)=>g.dataset.selected=String(chosen===i));
    related.hidden=chosen<0;related.replaceChildren();
    if(chosen>=0){const text=document.createElement('span');text.textContent=labels[chosen];const link=document.createElement('a');link.href=paths[chosen];link.textContent='Explore the related collection ->';related.append(text,link);}
  }
  labels.forEach((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{chosen=chosen===i?-1:i;input.value='';updateSelection();filter();document.querySelector('.tool-search').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});nav.append(b);});orbit.append(nav);

  document.addEventListener('visibilitychange', () => {
    document.querySelector('.tool-orbit-type').style.animationPlayState = document.hidden ? 'paused' : 'running';
  });
})();
