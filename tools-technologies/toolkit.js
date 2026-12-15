(() => {
  const input = document.querySelector('#tool-search');
  if (!input) return;
  const groups = [...document.querySelectorAll('.tool-section')];
  const result = document.querySelector('#tool-results');
  const norm = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filter() {
    const terms = norm(input.value).trim().split(/\s+/).filter(Boolean);
    let total = 0, shownGroups = 0;
    groups.forEach(group => {
      let visible = 0;
      group.querySelectorAll('.tool-item').forEach(item => {
        const text = norm(group.querySelector('h2').textContent + ' ' + item.textContent);
        item.hidden = !terms.every(term => text.includes(term));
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
  document.querySelector('#tool-reset').addEventListener('click', () => { input.value = ''; filter(); input.focus(); });
  document.querySelectorAll('.tool-disciplines a').forEach(a => a.addEventListener('click', () => { input.value = ''; filter(); }));
  document.addEventListener('visibilitychange', () => {
    document.querySelector('.tool-orbit-type').style.animationPlayState = document.hidden ? 'paused' : 'running';
  });
})();
