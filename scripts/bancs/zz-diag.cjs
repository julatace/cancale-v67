'use strict';
const I=require('./_achats-iphone.cjs');
(async()=>{const S=await I.demarrer(10793);const o=await I.ouvrir(S,{url:'/?tab=journee',attendre:'[data-v4-journee]',repos:3500});const pg=o.pg||o.page;
console.log(JSON.stringify(await pg.evaluate(()=>{const p=JSON.parse(localStorage.getItem('vrm_colis_aposter')||'{}');delete p.liste;const e=document.querySelector('[data-v4-a-envoyer]');const k=Object.keys(e).find(x=>x.startsWith('__reactFiber'));let f=e[k],out=[];while(f&&out.length<12){if(f.memoizedProps&&typeof f.type==='function'){const q=f.memoizedProps;out.push([('pub' in q)?'pub:'+JSON.stringify(q.pub&&{t:q.pub.total,m:q.pub.montant}):'','calculs' in q?'calculs:'+q.calculs:'',Object.keys(q).length]);}f=f.return;}return {p,out,barres:localStorage.getItem('vrm_barres'),b:[...document.querySelectorAll('[data-n-onglet],[data-onglet]')].map(x=>x.innerText)}})));
process.exit(0)})().catch(e=>{console.log(e);process.exit(1)})
