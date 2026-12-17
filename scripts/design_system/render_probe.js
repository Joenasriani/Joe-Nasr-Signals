(rootSel) => {
  const root = document.querySelector(rootSel);
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0' && (rootSel !== 'body' || !el.closest('dialog:not([open]),[hidden]')) && (rootSel === 'body' ? !el.closest('dialog[open]') : true); };
  const P = c => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const hex = c => c ? '#' + [c.r,c.g,c.b].map(v => Math.round(v).toString(16).padStart(2,'0')).join('') + (c.a < 1 ? '@' + +c.a.toFixed(2) : '') : null;
  const lum = ({r,g,b}) => { const f = v => { v/=255; return v<=.03928? v/12.92 : Math.pow((v+.055)/1.055,2.4)}; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
  const bgOf = el => { let e = el; while (e) { const s = getComputedStyle(e); if (s.backgroundImage && s.backgroundImage !== 'none') return null; const c = P(s.backgroundColor); if (c && c.a > .9) return c; e = e.parentElement; } return {r:241,g:239,b:234,a:1}; };
  const fam = s => s.fontFamily.split(',')[0].replace(/["']/g,'').trim();
  const role = el => { const t = el.tagName.toLowerCase(); const c = (el.className && el.className.toString()) || '';
    if (/^h[1-6]$/.test(t)) return t; if (/kicker|eyebrow|label|tag|meta|chip/i.test(c)) return 'label'; if (t === 'button' || /button|btn|cta/i.test(c)) return 'control'; if (t === 'a') return 'link'; if (t === 'p') return 'body'; if (/caption|figcaption/i.test(c + t)) return 'caption'; return 'other'; };
  const text = {}, colours = {}, contrast = [], small = {}, families = {};
  const els = [...root.querySelectorAll('*')].filter(vis);
  for (const el of els) {
    const s = getComputedStyle(el);
    for (const [k, v] of [['fg', s.color], ['bg', s.backgroundColor], ['border', parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth) ? (parseFloat(s.borderTopWidth) ? s.borderTopColor : s.borderBottomColor) : null]]) {
      const c = P(v); if (!c || c.a < .05) continue; if (k === 'fg' && ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const key = k + ' ' + hex(c); colours[key] = (colours[key] || 0) + 1; }
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (own.length < 2) continue;
    const r = role(el); const f = fam(s);
    families[f] = (families[f] || 0) + 1;
    const k = `${r} | ${f} ${s.fontWeight} ${s.fontSize}/${s.lineHeight === 'normal' ? 'normal' : (parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(2)} ls:${(parseFloat(s.letterSpacing) / parseFloat(s.fontSize) || 0).toFixed(3)}em ${s.textTransform === 'uppercase' ? 'UC' : ''}`;
    text[k] = (text[k] || 0) + 1;
    const size = parseFloat(s.fontSize); if (size < 12) small[size + 'px'] = (small[size + 'px'] || 0) + 1;
    const fg = P(s.color), bg = bgOf(el); if (fg && bg && !(parseFloat(s.webkitTextStrokeWidth) > 0 && fg.a === 0)) {
      const a = fg.a; const m = {r: fg.r*a+bg.r*(1-a), g: fg.g*a+bg.g*(1-a), b: fg.b*a+bg.b*(1-a)}; const L1 = lum(m), L2 = lum(bg); const ratio = (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
      const large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700); if (ratio < (large ? 3 : 4.5)) contrast.push({t: own.slice(0,30), fg: hex(m), bg: hex(bg), ratio: +ratio.toFixed(2), size}); }
  }
  const controls = {};
  for (const el of root.querySelectorAll('button, a[href], summary, input, select')) { if (!vis(el)) continue; const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    const boxed = P(s.backgroundColor)?.a > .05 || parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderLeftWidth) > 0;
    const inline = !boxed && el.tagName === 'A' && el.parentElement && ['P','LI','SPAN','DD'].includes(el.parentElement.tagName) && el.parentElement.textContent.trim().length > el.textContent.trim().length + 10;
    const k = `${el.tagName.toLowerCase()} ${boxed ? 'boxed' : inline ? 'inline' : 'text'} | ${fam(s)} ${s.fontWeight} ${s.fontSize} ${s.textTransform === 'uppercase' ? 'UC' : ''} | bg ${hex(P(s.backgroundColor))} | bd ${s.borderTopWidth}/${s.borderBottomWidth} ${hex(P(s.borderBottomColor))} | r ${s.borderTopLeftRadius}`;
    const c = controls[k] = controls[k] || {n: 0, h: [], ex: []}; c.n++; c.h.push(Math.round(r.height)); if (c.ex.length < 3) c.ex.push((el.getAttribute('aria-label') || el.textContent || el.placeholder || '').trim().slice(0, 26)); }
  for (const c of Object.values(controls)) { c.hmin = Math.min(...c.h); c.hmax = Math.max(...c.h); c.under24 = c.h.filter(x => x < 24).length; c.under44 = c.h.filter(x => x < 44).length; delete c.h; }
  const frames = {};
  for (const im of root.querySelectorAll('img, video, iframe')) { if (!vis(im)) continue; const r = im.getBoundingClientRect(); const s = getComputedStyle(im);
    const sec = im.closest('section[id], [class*=grid], [class*=strip], [class*=list], section'); const k = (sec ? (sec.id || sec.className.toString().split(' ')[0]) : '?') + ' | ' + s.objectFit;
    const f = frames[k] = frames[k] || {n: 0, ratios: {}, crops: []}; f.n++; const rr = (r.width / r.height).toFixed(2); f.ratios[rr] = (f.ratios[rr] || 0) + 1;
    if (im.naturalWidth && s.objectFit === 'cover') { const nat = im.naturalWidth / im.naturalHeight; f.crops.push(+(1 - Math.min(nat, r.width / r.height) / Math.max(nat, r.width / r.height)).toFixed(2)); } }
  for (const f of Object.values(frames)) { f.maxCrop = f.crops.length ? Math.max(...f.crops) : null; delete f.crops; }
  const sections = rootSel === 'body' ? [...document.querySelectorAll('main > section, main > div > section, main > article, body > section, body > main > *')].filter(vis).map(s => { const cs = getComputedStyle(s); const h = s.querySelector('h1,h2'); const k = s.querySelector('[class*=kicker],[class*=eyebrow]');
    return {id: s.id || s.className.toString().slice(0, 30), bg: hex(P(cs.backgroundColor)), padT: Math.round(parseFloat(cs.paddingTop)), padB: Math.round(parseFloat(cs.paddingBottom)), hLeft: h && vis(h) ? Math.round(h.getBoundingClientRect().left) : null, kLeft: k && vis(k) ? Math.round(k.getBoundingClientRect().left) : null, h: h ? h.textContent.trim().slice(0, 26) : null, height: Math.round(s.getBoundingClientRect().height)}; }) : null;
  const hd = rootSel === 'body' ? document.querySelector('header') : null; const ft = rootSel === 'body' ? [...document.querySelectorAll('footer')].pop() : null;
  const sig = e => e ? {cls: e.className.toString().slice(0, 50), h: Math.round(e.getBoundingClientRect().height), bg: hex(P(getComputedStyle(e).backgroundColor)), pos: getComputedStyle(e).position, font: fam(getComputedStyle(e))} : null;
  return {text, families, colours, contrastFails: contrast.length, contrastExamples: contrast.slice(0, 6), small, controls, frames, sections, header: sig(hd), footer: sig(ft),
    overflowX: rootSel === 'body' ? document.documentElement.scrollWidth - innerWidth : null, height: rootSel === 'body' ? document.documentElement.scrollHeight : null,
    bodyBg: rootSel === 'body' ? hex(P(getComputedStyle(document.body).backgroundColor)) : hex(P(getComputedStyle(root).backgroundColor))};
}
