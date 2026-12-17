import json, os, sys
from playwright.sync_api import sync_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765'
PAGES={'home':'/','training':'/training-workshops-lectures/','publications':'/publications/','certifications':'/certifications/','interactive':'/interactive-projects/','video':'/video-campaigns/','music':'/music/','tools':'/tools-technologies/','animation':'/animation-cgi/','faq':'/faq/','terms':'/terms/','itchio':'/games/itchio/'}
JS=r"""() => {
 const out={};
 const strip = s => s.replace(/::?(hover|focus-visible|focus-within|focus|active|visited|before|after|placeholder|marker|selection|first-letter|first-line|-webkit-[\w-]+|-moz-[\w-]+|target|checked|disabled|open|popover-open|backdrop|modal|scrollbar[\w-]*)(\([^)]*\))?/g,'').replace(/:not\(\s*\)/g,'');
 const walk=(rules,src)=>{ for(const r of rules){ if(r.cssRules && !r.selectorText){ walk(r.cssRules,src); continue;} if(!r.selectorText) continue;
   const o=out[src]=out[src]||{rules:0,unmatched:0,ex:[]}; o.rules++;
   const sels=r.selectorText.split(',').map(s=>strip(s.trim())||'*'); let hit=false;
   for(const s of sels){ try{ if(document.querySelector(s)){hit=true;break;} }catch(e){hit=true;break;} }
   if(!hit){o.unmatched++; o.ex.push(r.selectorText.slice(0,120));} } };
 [...document.styleSheets].forEach((sh,i)=>{ let src=sh.href?new URL(sh.href).pathname:('inline#'+i+(sh.ownerNode&&sh.ownerNode.id?'('+sh.ownerNode.id+')':'')); try{walk(sh.cssRules,src);}catch(e){} });
 return out; }"""
res={}
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}),args=['--no-sandbox'])
    for w,h in [(1440,900),(390,844)]:
        pg=b.new_page(viewport={'width':w,'height':h})
        pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        for n,p in PAGES.items():
            pg.goto(BASE+p,wait_until='load')
            H=pg.evaluate('document.documentElement.scrollHeight'); y=0
            while y<H: pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(60); y+=h
            pg.wait_for_timeout(500)
            r=pg.evaluate(JS)
            for src,v in r.items():
                k=(n,src); cur=res.get(k)
                if not cur: res[k]=v
                else:
                    # a rule is unmatched only if unmatched at both widths: approximate with min
                    if v['unmatched']<cur['unmatched']: res[k]=v
    b.close()
out={f'{n} {s}':v for (n,s),v in res.items()}
json.dump(out,open('rule-match.json','w'))
tot=sum(v['rules'] for v in out.values()); un=sum(v['unmatched'] for v in out.values())
print('rules',tot,'unmatched',un)
for k,v in sorted(out.items(),key=lambda x:-x[1]['unmatched'])[:40]:
    print(f"  {k[:62]:62} {v['unmatched']:4}/{v['rules']:4}  {v['ex'][:3]}")
