'use strict';
// outil de diagnostic (non commité) : l'arbre visible d'un onglet
const path=require('path');require('./_porte-banc.cjs');const P=require('./design-passe.cjs');const B=require('./_base-messages-stock.cjs');
(async()=>{await new Promise(r=>P.srv.listen(P.PORT,r));const nav=await P.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-angle=swiftshader']});
const o=await P.ouvrir(nav,{W:390,sombre:true,b:P.base(),url:'/manifest.webmanifest',api:B.apiVolume,dsf:2});
const s=await o.ctx.newCDPSession(o.pg);await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34,left:0,right:0}});
for(const tab of (process.env.ONGLETS||'journee').split(',')){await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`,{waitUntil:'domcontentloaded'});await P.pret(o.pg);
if(process.env.SCROLL)await o.pg.evaluate(y=>{window.scrollTo(0,+y);document.scrollingElement.scrollTop=+y},process.env.SCROLL);await o.pg.waitForTimeout(600);
await o.pg.screenshot({path:(process.env.SHOT||'/tmp/x')+'-'+tab+'.png'});
const t=await o.pg.evaluate((prof)=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.top<900&&r.bottom>0&&getComputedStyle(e).visibility!=='hidden'};
const walk=(e,d)=>{if(d>prof)return;for(const c of e.children){if(!vis(c))continue;const r=c.getBoundingClientRect();const cs=getComputedStyle(c);const cl=typeof c.className==='string'?c.className.trim().split(/\s+/).slice(0,3).join('.'):'';const da=[...c.attributes].filter(a=>a.name.startsWith('data-')).slice(0,2).map(a=>a.name+(a.value&&a.value.length<20?'='+a.value:'')).join(' ');
const own=[...c.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').slice(0,30);
out.push(' '.repeat(d)+c.tagName.toLowerCase()+(cl?'.'+cl:'')+(da?' ['+da+']':'')+` ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`+(cs.position!=='static'?' pos='+cs.position+(cs.position==='sticky'?'@'+cs.top:'')+' z='+cs.zIndex:'')+(own?' «'+own+'»':''));walk(c,d+1);}};walk(document.body,0);return out.join('\n');},+(process.env.PROF||14));
console.log('=== '+tab+'\n'+t);}
await nav.close();P.srv.close();})();
