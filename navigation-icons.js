/* Keep directional text ASCII; draw external-link indicators without font glyphs. */
(() => {
 const ns='http://www.w3.org/2000/svg';
 let queued=false;
 function update(){
  queued=false;
  for(const control of document.querySelectorAll('a[href]')){
   let destination;
   try { destination=new URL(control.href,location.href); } catch { continue; }
   if(!/^https?:$/.test(destination.protocol)||destination.origin===location.origin||destination.hostname==='joenasr.me'||destination.hostname==='www.joenasr.me')continue;
   const walk=document.createTreeWalker(control,NodeFilter.SHOW_TEXT);const nodes=[];let n;
   while((n=walk.nextNode()))if(/(?:^| )->\s*$/.test(n.data)&&!n.parentElement.closest('svg'))nodes.push(n);
   for(const label of nodes){
    label.data=label.data.replace(/(?:^| )->\s*$/,' ');
    const icon=document.createElementNS(ns,'svg');
    for(const [name,value] of Object.entries({viewBox:'0 0 24 24',width:'14',height:'14','aria-hidden':'true',focusable:'false',fill:'none',stroke:'currentColor','stroke-width':'1.5',class:'nw-icon'}))icon.setAttribute(name,value);
    const path=document.createElementNS(ns,'path');path.setAttribute('d','M5 19 19 5M5 5h14v14');icon.append(path);label.after(icon);
   }
  }
 }
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
 function init(){update();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
