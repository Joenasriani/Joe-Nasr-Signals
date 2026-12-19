/* Font-independent directional icons. Approved music/training surfaces are excluded. */
(() => {
 const paths={'↗':'M5 19 19 5M5 5h14v14','↘':'M5 5l14 14M5 19h14V5','↓':'M12 4v16M5 13l7 7 7-7','↑':'M12 20V4M5 11l7-7 7 7','←':'M20 12H4m7-7-7 7 7 7','→':'M4 12h16m-7-7 7 7-7 7'};
 const excluded='#music-featured,#music-gallery,#training,#training-gallery,.nw-training-dialog,.nw-training-photos';
 let queued=false;
 function update(){
  queued=false;
  for(const control of document.querySelectorAll('a,button,summary')){
   if(control.closest(excluded))continue;
   const walk=document.createTreeWalker(control,NodeFilter.SHOW_TEXT);const nodes=[];let n;
   while(n=walk.nextNode())if(/[↗↘↓↑←→]/.test(n.data)&&!n.parentElement.closest('svg'))nodes.push(n);
   for(const text of nodes){const part=document.createDocumentFragment();for(const char of text.data){if(!paths[char]){part.append(document.createTextNode(char));continue;}
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('width','14');svg.setAttribute('height','14');svg.style.cssText='display:inline-block;vertical-align:middle;flex:none;fill:none;stroke:currentColor;stroke-width:1.5';const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[char]);svg.append(path);part.append(svg);
   }text.replaceWith(part);}
  }
 }
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
 function init(){update();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
