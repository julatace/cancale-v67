// ═══════════════════════════════════════════════════════════════════════════
// BANC : STATISTIQUES PLUS VISUELLES — LE PANORAMA (1er déc. 2026)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/stats-visuelles.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « améliore l'onglet stat, fais de meilleures stats, je veux que tout soit plus visuel ».
// La page (src/natif/ecrans/StatsPanorama.jsx, src/statsPanorama.js) n'invente aucun chiffre : chaque
// nombre affiché est comparé ici à SON propriétaire —
//   · VENDU par jour / semaine / mois : calculé À LA MAIN ci-dessous sur les ventes inventées
//     (même forme que la base, le dépôt est public) — la règle de la tuile (`ventesFaites`, date de vente) ;
//   · REÇU de chaque barre : re-sommé ici depuis la ligne PUBLIÉE par Ventes (`vinted_urssaf_mois.recuJours`,
//     date de versement) — vendu ≠ reçu, jamais la même série ;
//   · BÉNÉFICE BRUT de chaque barre : à la main (vente − prix d'achat saisi), « — » quand AUCUN prix n'est connu ;
//   · RÉPARTITION : chaque site et chaque compte, et leur somme = la tuile « Vendu » ;
//   · ÉCARTS : Vendu = `data-sv-ecart` de la tuile ; Bénéfice (semaine) à la main ; Bénéfice (mois) = la ligne
//     « Bénéfice » de « Comparer deux mois » (même règle `beneficeDuMoisPub`), ou rien.
// Cas : A tout lu (+ Leboncoin) · B prix d'achat tous connus (écart du bénéfice) · P un compte illisible
// (« au moins », aucun écart, aucune part en %) · L Leboncoin illisible (sa ligne « — », jamais 0) ·
// C ventes illisibles (« — » partout, aucun montant). 390 tactile et 1512, clair et sombre.
// Jugé sur des data-* et des nombres (§6.4). Doit échouer sur main (aucun panorama) et par mutation.
// `BANC_CAPTURE=<dossier>` : captures stats-*.png.
const path=require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
const { metaVersData } = require('./_meta.cjs');
const fs=require('fs'), http=require('http');
const DIST=path.join(__dirname,'..','..','dist');
const PORT=Number(process.env.BANC_PORT)||4517;
const CAPT=process.env.BANC_CAPTURE||'';

// L'heure de la page : jeudi 29 octobre 2026, 15 h (heure locale de la machine).
const MAINTENANT=new Date(2026,9,29,15,0,0);
const D=(y,m,j,h=12)=>new Date(y,m-1,j,h,0,0);
const iso=(d)=>d.toISOString();
const accounts=[
  { id:1, vinted_user_id:'111', login:'atelier_sneak', domain:'www.vinted.fr', updated_at:iso(MAINTENANT), created_at:iso(D(2025,1,1)), owner:null },
  { id:2, vinted_user_id:'222', login:'paris_kicks', domain:'www.vinted.fr', updated_at:iso(MAINTENANT), created_at:iso(D(2025,1,1)), owner:null },
];
// [compte, tx, prix, statut, date de vente, titre, mise en ligne (ou null)]
const FIN='Commande finalisée';
const VENTES=[
  ['111','93001',60,FIN,D(2026,10,27,10),'Nike Air Max 90 taille 42',D(2026,10,24,10)],
  ['222','93002',50,FIN,D(2026,10,26,11),'Nike Air Max 90 taille 43',D(2026,10,16,11)],
  ['111','93003',70,FIN,D(2026,10,21,14),'Adidas Samba taille 42',D(2026,10,20,14)],
  ['222','93004',40,FIN,D(2026,10,5,10),'Adidas Samba taille 41',null],
  ['111','93005',30,'Le paiement a été validé',D(2026,10,29,9),'Nike Dunk taille 40',null],
  ['222','93006',25,'Commande annulée',D(2026,10,12,9),'Nike Dunk taille 39',null],
  ['111','93007',80,FIN,D(2026,9,15,12),'Adidas Samba taille 42',D(2026,9,1,12)],
  ['111','93008',45,FIN,D(2026,9,30,18),'Puma Suede taille 41',D(2026,9,28,18)],
  ['222','93009',100,FIN,D(2026,3,10,12),'Nike Cortez taille 44',D(2026,3,1,12)],
  ['111','93010',55,FIN,D(2025,11,20,12),'Nike Cortez taille 44',null],
  ['111','93011',35,FIN,D(2025,2,2,12),'Puma Suede taille 40',null],
];
// Prix d'achat saisis : 93002 et 93008 n'en ont PAS.
const OV={ '93001':{buyPrice:'20'}, '93003':{buyPrice:'30'}, '93004':{buyPrice:'10'}, '93007':{buyPrice:'50'}, '93009':{buyPrice:'40'} };
// Boost payé saisi sur deux fiches (2,40 € et 1,50 €).
const FICHES={ '593001':{ fees:'2,40' }, '593002':{ fees:'1,50' } };
const sec=(d)=>Math.floor(d.getTime()/1000);
const ilya=(j)=>new Date(MAINTENANT.getTime()-j*86400000);
// En ligne : 111 → 95, 40 et 5 jours ; 222 → 2 jours ⇒ 4 annonces, 2 depuis 30 j et plus.
const EN_LIGNE={ '111':[ {id:700001,title:'Nike Cortez taille 41',price:{amount:'80',currency_code:'EUR'},created_at_ts:sec(ilya(95))},
  {id:700002,title:'Puma Suede taille 42',price:{amount:'50',currency_code:'EUR'},created_at_ts:sec(ilya(40))},
  {id:700003,title:'Asics Gel taille 43',price:{amount:'60',currency_code:'EUR'},created_at_ts:sec(ilya(5))} ],
  '222':[ {id:700004,title:'Vans Old Skool taille 40',price:{amount:'40',currency_code:'EUR'},created_at_ts:sec(ilya(2))} ] };
// Les annonces VENDUES (fermées) restent dans le dressing lu, avec leur date de mise en ligne.
const vendues=(uid)=>VENTES.filter(v=>v[0]===uid&&v[6]).map(v=>({ id:Number(v[1])+500000, title:v[5], price:{amount:String(v[2]),currency_code:'EUR'}, created_at_ts:sec(v[6]), is_closed:true, promoted:false }));
const vente=(v)=>({ transaction_id:Number(v[1]), id:Number(v[1]), title:v[5], price:{amount:String(v[2]),currency_code:'EUR'}, status:v[3], date:iso(v[4]) });
const rows=[];
for(const a of accounts){
  const uid=a.vinted_user_id;
  rows.push({ id:`harvest_${uid}_orders_sold`, data:{ capturedAt:iso(MAINTENANT), payload:{ my_orders:VENTES.filter(v=>v[0]===uid).map(vente) } } });
  rows.push({ id:`harvest_${uid}_listings`, data:{ capturedAt:iso(new Date(MAINTENANT.getTime()-60000)), payload:{ items:[...EN_LIGNE[uid].map(x=>({...x,promoted:false})),...vendues(uid)] } } });
}
for(const v of VENTES) if(v[3]===FIN) rows.push({ id:`harvest_${v[0]}_txn_${v[1]}`, data:{ capturedAt:iso(MAINTENANT), payload:{ transaction:{ id:Number(v[1]), item_id:Number(v[1])+500000, status:450, status_title:FIN, status_updated_at:iso(v[4]), buyer:{ country_code:'FR' } } } } });
rows.push({ id:'vinted_listing_dates', data:{} });
rows.push({ id:'lbc_ventes', data:{ ventes: { T77:{ txId:'T77', isSeller:true, title:'Nike Air Max 90 blanche', price:4000, dateVente:iso(D(2026,10,28,10)), status:'paid', account:'lbc_test', at:iso(MAINTENANT) } } } });
rows.push({ id:'ebay_orders', data:{ orders:[] } });

function projette(row,select){
  if(!select||select==='*') return row;
  const out={};
  for(const part of select.split(',')){
    const m=/^(?:([^:]+):)?(.+)$/.exec(part.trim()); if(!m) continue;
    const alias=m[1]||m[2].split('->').pop().replace(/^>/,''); const src=m[2];
    if(src==='id'||src==='updated_at'){ out[alias]=row[src]; continue; }
    if(src==='data'){ out[alias]=row.data; continue; }
    if(/^data(->|->>)/.test(src)){ const reste=src.replace(/^data(->>|->)/,''); let v=row.data;
      for(const seg of reste.split(/->>|->/)) v=(v==null?null:v[seg]); out[alias]=(v==null)?null:(/->>[^>]*$/.test(src)&&typeof v!=='object'?String(v):v); continue; }
    out[alias]=row[src];
  }
  return out;
}
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.onnx':'application/octet-stream'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0]; if(f==='/'||!path.extname(f))f='/index.html';
  const p=path.join(DIST,f); if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); r.end(fs.readFileSync(p));});
srv.on('error',(e)=>{ console.log('❌ le port '+PORT+' est pris ('+e.code+') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko=0, ok=0; const dit=(c,m,d)=>{ if(c) ok++; else ko++; console.log((c?'  ✅ ':'  ❌ ')+m+(d!=null&&d!==''?' — '+d:'')); };
const essaie=async(nom,f)=>{ try{ await f(); }catch(e){ dit(false,nom,String(e.message||e).slice(0,200)); } };
const TAILLES=[ { nom:'1512', vp:{width:1512,height:950} }, { nom:'390', vp:{width:390,height:844}, isMobile:true, hasTouch:true } ].filter((t)=>!process.env.BANC_TAILLE || t.nom===process.env.BANC_TAILLE);
async function page(b, T, opts={}){
  const ctx=await b.newContext({viewport:T.vp, isMobile:!!T.isMobile, hasTouch:!!T.hasTouch, colorScheme: opts.sombre ? 'dark' : 'light'});
  const pg=await ctx.newPage();
  await pg.clock.setFixedTime(MAINTENANT);
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript((sombre)=>{try{localStorage.setItem('vrm_acces_direct','1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');}catch(_){}}, !!opts.sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i,(r)=>(['image','media','font'].includes(r.request().resourceType())?r.abort():r.continue()));
  await pg.route('**/rest/v1/**',route=>{
    const u=decodeURIComponent(metaVersData(route.request().url()));
    const j=d=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','content-range':`0-${Math.max(0,d.length-1)}/${d.length}`},body:JSON.stringify(d)});
    if(route.request().method()!=='GET'){
      try{ const corps=JSON.parse(route.request().postData()||'null'); for(const x of [].concat(corps||[])) if(x&&x.id==='main'&&x.data&&typeof x.data==='object') opts.main=x.data; }catch(_){}
      return route.fulfill({status:201,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'[]'}); }
    if(opts.ventesKO && /orders_sold|orders_\*|_orders_/.test(u)) return route.fulfill({status:522,contentType:'text/html',body:'<html>522</html>'});
    if(opts.lbcKO && /lbc_ventes/.test(u)) return route.fulfill({status:522,contentType:'text/html',body:'<html>522</html>'});
    if(opts.ko222 && /harvest_222_orders_sold/.test(u)) return route.fulfill({status:522,contentType:'text/html',body:'<html>522</html>'});
    if(/select=owner/.test(u)) return j([{ owner: process.env.BANC_SESSION_UID || '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S=(/[?&]select=([^&]*)/.exec(u)||[])[1]||null;
    if(/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq=/id=eq\.([^&]*)/.exec(u);
    if(eq&&eq[1]==='main') return j([projette({id:'main',data:opts.main||{}},S)]);
    if(eq) return j((opts.rows||rows).filter(r=>r.id===eq[1]).map(r=>projette(r,S)));
    const dans=/id=in\.\(([^)]*)\)/.exec(u); if(dans){ const ids=dans[1].split(','); return j((opts.rows||rows).filter(r=>ids.includes(r.id)).map(r=>projette(r,S))); }
    const lk=/id=like\.([^&]*)/.exec(u); if(lk){ const re=new RegExp('^'+lk[1].replace(/[.]/g,'\\.').replace(/[*%]/g,'.*')+'$');
      let liste=(opts.rows||rows).filter(r=>re.test(r.id));
      if(opts.ko222) liste=liste.filter(r=>!/harvest_222_orders_sold/.test(r.id));
      return j(liste.map(r=>projette(r,S))); }
    return j([]);
  });
  await pg.route('**/api/**',r2=>r2.fulfill({status:200,contentType:'application/json',body:'{"pret":true,"devices":1}'}));
  return { ctx, pg, errs };
}
const aller=async(pg,tab,repere,ms=1500)=>{
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`,{waitUntil:'domcontentloaded'});
  if(repere) await pg.waitForFunction((r)=>document.querySelector(r)||/pas pu s'afficher/.test(document.body.innerText),repere,{timeout:25000}).catch(()=>{});
  await pg.waitForTimeout(ms);
};
const publier=async(pg)=>{
  await aller(pg,'cat_ventes',null,500);
  await pg.waitForFunction(()=>{ try{ return !!JSON.parse(localStorage.getItem('vrm_stats_ventes')||'null') && !!JSON.parse(localStorage.getItem('vrm_benefice_jours')||'null'); }catch(_){ return false; } },null,{timeout:25000}).catch(()=>{});
  await aller(pg,'vinted_annonces',null,500);
  await pg.waitForFunction(()=>{ try{ return !!JSON.parse(localStorage.getItem('vrm_stats_stock')||'null'); }catch(_){ return false; } },null,{timeout:25000}).catch(()=>{});
  await pg.waitForTimeout(600);
};
// Tout ce que la page dit, en data-*.
const lire=(pg)=>pg.evaluate(()=>{
  const q=(s)=>document.querySelector(s), A=(e,a)=>e?e.getAttribute(a):null;
  const t=(k)=>{ const e=q(`[data-sv-tuile="${k}"]`); if(!e) return null; const o={ texte:e.innerText.replace(/\s+/g,' ') }; for(const a of e.getAttributeNames()) if(a.startsWith('data-sv-')) o[a.slice(8)]=e.getAttribute(a); return o; };
  const lignes=(sel,cle)=>Object.fromEntries([...document.querySelectorAll(sel)].map(e=>[e.getAttribute(cle),{ n:e.getAttribute('data-n'), med:e.getAttribute('data-mediane'), texte:e.innerText.replace(/\s+/g,' ') }]));
  const br=q('[data-sv-barres]');
  const cours=br?[...br.querySelectorAll('.vrm-sv-barre')].filter(x=>x.hasAttribute('data-en-cours')).map(x=>getComputedStyle(x).backgroundColor):[];
  const autres=br?[...br.querySelectorAll('.vrm-sv-barre')].filter(x=>!x.hasAttribute('data-en-cours')).map(x=>getComputedStyle(x).backgroundColor):[];
  const accent=getComputedStyle(document.documentElement).getPropertyValue('--vrm-accent').trim();
  const plus=[...document.querySelectorAll('[data-sv-taille] [data-plus]')].map(x=>x.closest('[data-sv-taille]').getAttribute('data-sv-taille'));
  const boost=q('[data-sv-carte="boost"]');
  return {
    periode:A(q('[data-sv-periode]'),'data-sv-periode'), sous:(q('[data-sv-sous-titre]')||{}).innerText||'',
    vendu:t('vendu'), benef:t('benefice'), delai:t('delai'), enligne:t('enligne'),
    online:(q('[data-dash-stat="online"]')||{}).innerText||'', nOnline:document.querySelectorAll('[data-dash-stat="online"]').length,
    barres:A(br,'data-sv-barres'), barresN:A(br,'data-sv-barres-n'), enCours:A(br,'data-sv-encours'), libs:br?[...br.querySelectorAll('.vrm-sv-barre-lib')].map(x=>x.innerText).join(','):'', cours, autres, accent,
    rapides:[...document.querySelectorAll('[data-sv-rapide]')].map(e=>e.getAttribute('data-mediane')).join(','),
    comptes:lignes('[data-sv-compte]','data-sv-compte'), tailles:lignes('[data-sv-taille]','data-sv-taille'), plus,
    boost:boost?{ etat:boost.getAttribute('data-sv-etat'), b:boost.getAttribute('data-sv-boostees'), nb:boost.getAttribute('data-sv-autres'), vendues:A(q('[data-sv-boost="vendues"]'),'data-v'), delai:A(q('[data-sv-boost="delai"]'),'data-v'), texte:boost.innerText.replace(/\s+/g,' ') }:null,
    deb:document.documentElement.scrollWidth-document.documentElement.clientWidth,
  };
});
const choisir=async(pg,p)=>{ await pg.locator(`[data-sv-choix="${p}"]`).first().click(); await pg.waitForFunction((p)=>{ const e=document.querySelector('[data-sv-periode]'); return e && e.getAttribute('data-sv-periode')===p; },p,{timeout:5000}).catch(()=>{}); await pg.waitForTimeout(300); };
const capture=async(pg,nom)=>{
  if(!CAPT) return;
  fs.mkdirSync(CAPT,{recursive:true});
  const h=await pg.evaluate(()=>{ const v=document.querySelector('.vrm-stats-vitrine'); if(!v) return 0; const r=v.getBoundingClientRect(); return Math.ceil(r.bottom+(document.scrollingElement||document.documentElement).scrollTop); });
  const vp=pg.viewportSize(); await pg.setViewportSize({ width:vp.width, height:Math.max(vp.height, Math.min(4000, h+40)) }); await pg.waitForTimeout(400);
  await pg.screenshot({ path:path.join(CAPT,`${nom}.png`), clip:{ x:0, y:0, width:vp.width, height:Math.min(4000,h+40) } });
  await pg.setViewportSize(vp);
};


// ── LES CHIFFRES ATTENDUS, À LA MAIN (horloge : jeudi 29 octobre 2026, 15 h) ────────────────────
// Vendu (non annulées) : 93001 60 (27/10) · 93002 50 (26/10) · 93003 70 (21/10) · 93004 40 (5/10) ·
// 93005 30 (29/10) · 93007 80 (15/9) · 93008 45 (30/9) · 93009 100 (10/3) · 93010 55 (20/11/2025) ·
// 93011 35 (2/2/2025) · Leboncoin T77 40 (28/10). 93006 annulée : nulle part.
const z=(n)=>Array(n).fill(0);
const jour=z(30); jour[0]=4500; jour[5]=4000; jour[21]=7000; jour[26]=5000; jour[27]=6000; jour[28]=4000; jour[29]=3000;   // 30 sept. → 29 oct.
const VENDU={
  semaine:'0,0,0,0,0,8000,0,4500,4000,0,7000,18000',      // lundis 10/8 → 26/10
  mois:'5500,0,0,0,10000,0,0,0,0,0,12500,29000',          // nov. 2025 → oct. 2026
  jour:jour.join(','),
};
// Ventes par semaine (12 lundis, 10/8 → 26/10) : 93007 (14/9), 93008 (28/9), 93004 (5/10), 93003 (19/10), puis 93001, 93002,
// 93005 et Leboncoin T77 (26/10) — 93006 annulée, nulle part.
const VENTES_SEMAINE='0,0,0,0,0,1,0,1,1,0,1,4';
const VENDU_SANS_LBC={ semaine:'0,0,0,0,0,8000,0,4500,4000,0,7000,14000' };
// Bénéfice brut (vente − achat saisi, ventes FINALISÉES) : 93001 +40 (27/10) · 93003 +40 (21/10) · 93004 +30 (5/10) ·
// 93007 +30 (15/9) · 93009 +60 (10/3) ; 93002, 93008, 93010, 93011 sans prix ⇒ une barre qui n'a QUE celles-là = « — ».
const BRUT={
  semaine:'0,0,0,0,0,3000,0,,3000,0,4000,4000',
  mois:',0,0,0,6000,0,0,0,0,0,3000,11000',
};
// B : tous les prix connus (93002 25 €, 93008 20 €, 93010 30 €, 93011 10 €) et sans Leboncoin.
const OV_B={ ...OV, '93002':{buyPrice:'25'}, '93008':{buyPrice:'20'}, '93010':{buyPrice:'30'}, '93011':{buyPrice:'10'} };
const ROWS_B=rows.filter(r=>r.id!=='lbc_ventes').concat([{ id:'lbc_ventes', data:{ ventes:{} } }]);
// Semaine (B) : 93001 +40, 93002 +25 = 65 € (2 sur 2) ; la précédente jusqu'au jeudi 22 : 93003 +40 ⇒ +63 %.

const lirePano=(pg)=>pg.evaluate(()=>{
  const q=(s)=>document.querySelector(s), A=(e,a)=>e?e.getAttribute(a):null;
  const evo=q('[data-pano-carte="evolution"]'), ev=q('.vrm-pano-evo');
  const tile=(k)=>{ const e=q(`[data-sv-tuile="${k}"]`); if(!e) return null; const o={ texte:e.innerText.replace(/\s+/g,' '), bouton:e.tagName==='BUTTON' };
    for(const a of e.getAttributeNames()) if(a.startsWith('data-')) o[a]=e.getAttribute(a);
    const ec=e.querySelector('[data-pano-ecart]'); o.ecart=ec?ec.getAttribute('data-pano-ecart'):null; o.sens=ec?ec.getAttribute('data-sens'):null; o.couleurEcart=ec?getComputedStyle(ec).color:null;
    const j=e.querySelector('[data-pano-couv]'); o.couv=j?j.getAttribute('data-pano-couv'):null; return o; };
  const cm=q('[data-comparer-ligne="benefice"]');
  let recuPub=null; try{ recuPub=JSON.parse(localStorage.getItem('vinted_urssaf_mois')||'null'); }catch(_){}
  return {
    pano:!!q('[data-pano]'),
    evoEtat:A(evo,'data-pano-etat'), grain:A(ev,'data-pano-grain'), vendu:A(ev,'data-pano-vendu'), recu:A(ev,'data-pano-recu'), brut:A(ev,'data-pano-brut'), ventes:A(ev,'data-pano-ventes'),
    debuts:ev?[...ev.querySelectorAll('[data-pano-col]')].length:0,
    axe:[...document.querySelectorAll('.vrm-pano-axe > span')].map((e)=>e.textContent),
    colonnes:(()=>{ const p=document.querySelector('.vrm-pano-plot'); if(!p) return null; const P=p.getBoundingClientRect(); const c=[...document.querySelectorAll('[data-pano-col]')].map((x)=>x.getBoundingClientRect()); return { dedans:c.every((r)=>r.left>=P.left-0.5 && r.right<=P.right+0.5), chevauche:c.some((r,i)=>i>0 && r.left<c[i-1].right-0.5) }; })(),
    geo:(()=>{ const p=document.querySelector('.vrm-pano-plot'), a=document.querySelector('.vrm-pano-axe'), pts=[...document.querySelectorAll('.vrm-pano-point')]; if(!p||!a) return null; const P=p.getBoundingClientRect(), A2=a.getBoundingClientRect(); return { plotDroite:Math.round(P.right), axeGauche:Math.round(A2.left), pointMax:Math.round(Math.max(0,...pts.map((x)=>x.getBoundingClientRect().right))) }; })(),
    tableau:[...document.querySelectorAll('[data-pano-tableau] tbody tr')].map((tr)=>[...tr.children].map((c)=>c.textContent.trim())),
    lu:(q('.vrm-pano-lu')||{}).innerText||'', choisi:A(q('.vrm-pano-lu'),'data-pano-choisi'),
    enCours:(()=>{ const l=[...document.querySelectorAll('.vrm-pano-libs > span')]; const i=l.findIndex((x)=>x.hasAttribute('data-en-cours')); return i<0?null:String(i); })(),
    repEtat:A(q('[data-pano-carte="repartition"]'),'data-pano-etat'), sitesAttr:A(q('.vrm-pano-rep'),'data-pano-sites'), sitesTotal:A(q('.vrm-pano-rep'),'data-pano-sites-total'),
    sites:[...document.querySelectorAll('[data-pano-site]')].map((e)=>({ k:e.getAttribute('data-pano-site'), eur:e.getAttribute('data-pano-eur'), ecrit:e.getAttribute('data-pano-montant-ecrit'), n:e.getAttribute('data-pano-n'), auMoins:e.getAttribute('data-pano-au-moins'), texte:e.innerText.replace(/\s+/g,' ') })),
    groupes:[...document.querySelectorAll('[data-pano-comptes-site]')].map((e)=>e.getAttribute('data-pano-comptes-site')),
    comptes:[...document.querySelectorAll('[data-pano-compte]')].map((e)=>({ k:e.getAttribute('data-pano-compte'), eur:e.getAttribute('data-pano-eur'), texte:e.innerText.replace(/\s+/g,' ') })),
    tVendu:tile('vendu'), tBenef:tile('benefice'), tEnLigne:tile('enligne'),
    cm:cm?{ a:cm.getAttribute('data-a'), b:cm.getAttribute('data-b'), aP:cm.getAttribute('data-a-partiel'), bP:cm.getAttribute('data-b-partiel') }:null,
    texteRep:((q('[data-pano-carte="repartition"]')||{}).innerText||'').replace(/\s+/g,' '), texteEvo:((evo||{}).innerText||'').replace(/\s+/g,' '),
    textePano:((q('[data-pano]')||{}).innerText||'').replace(/\s+/g,' '),
    recuPub, deb:document.documentElement.scrollWidth-document.documentElement.clientWidth,
    bordsPlot:(()=>{ const p=q('.vrm-pano-plot'), c=q('[data-pano-carte="evolution"]'); if(!p||!c) return null; const a=p.getBoundingClientRect(), b2=c.getBoundingClientRect(); return { dans: a.left>=b2.left-1 && a.right<=b2.right+1, h:Math.round(a.height) }; })(),
  };
});
// Le REÇU attendu d'une barre : la ligne publiée (`recuJours`, jour local AAAA-MM-JJ), de son premier jour à son dernier inclus.
const jourK=(t)=>{ const d=new Date(t); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const bornesGrain=(grain)=>{ const out=[], m0=new Date(MAINTENANT.getFullYear(),MAINTENANT.getMonth(),MAINTENANT.getDate());
  if(grain==='jour') for(let k=29;k>=0;k--){ const de=new Date(m0.getFullYear(),m0.getMonth(),m0.getDate()-k); out.push([de,new Date(de.getFullYear(),de.getMonth(),de.getDate()+1)]); }
  else if(grain==='mois') for(let k=11;k>=0;k--) out.push([new Date(m0.getFullYear(),m0.getMonth()-k,1),new Date(m0.getFullYear(),m0.getMonth()-k+1,1)]);
  else { const lundi=new Date(m0.getFullYear(),m0.getMonth(),m0.getDate()-((m0.getDay()+6)%7)); for(let k=11;k>=0;k--){ const de=new Date(lundi.getFullYear(),lundi.getMonth(),lundi.getDate()-7*k); out.push([de,new Date(de.getFullYear(),de.getMonth(),de.getDate()+7)]); } }
  return out; };
const recuAttendu=(pub,grain)=>{
  if(!pub||!pub.recuJours) return null;
  return bornesGrain(grain).map(([de,a])=>{ const k0=jourK(de), k1=jourK(a.getTime()-1); let c=0; for(const [k,v] of Object.entries(pub.recuJours)) if(k>=k0&&k<=k1) c+=Math.round(Number(v)*100); return String(c); }).join(',');
};
const choisirGrain=async(pg,g)=>{ await pg.locator(`[data-pano-grain-choix="${g}"]`).first().click(); await pg.waitForFunction((g)=>{ const e=document.querySelector('.vrm-pano-evo'); return e && e.getAttribute('data-pano-grain')===g; },g,{timeout:5000}).catch(()=>{}); await pg.waitForTimeout(250); };
const nomFichier=(nom)=>nom;
const captureP=async(pg,nom)=>{
  if(!CAPT) return;
  fs.mkdirSync(CAPT,{recursive:true});
  await pg.evaluate(()=>{ window.scrollTo(0,0); const s=document.scrollingElement||document.documentElement; s.scrollTop=0; document.querySelectorAll('*').forEach((e)=>{ if(e.scrollTop) e.scrollTop=0; }); }); await pg.waitForTimeout(200);
  const h=await pg.evaluate(()=>{ const v=document.querySelector('[data-pano]'); if(!v) return 0; const r=v.getBoundingClientRect(); return Math.ceil(r.bottom+(document.scrollingElement||document.documentElement).scrollTop); });
  const y=await pg.evaluate(()=>{ const v=document.querySelector('.vrm-stats-vitrine'); if(!v) return 0; const r=v.getBoundingClientRect(); return Math.max(0,Math.floor(r.top+(document.scrollingElement||document.documentElement).scrollTop)-12); });
  const vp=pg.viewportSize(); await pg.setViewportSize({ width:vp.width, height:Math.max(vp.height, Math.min(4000, h+40)) }); await pg.waitForTimeout(400);
  await pg.screenshot({ path:path.join(CAPT,`${nomFichier(nom)}.png`), clip:{ x:0, y, width:vp.width, height:Math.min(4000,h+24)-y } });
  await pg.setViewportSize(vp);
};

(async()=>{
  let b;
  try{
    b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--no-sandbox','--no-proxy-server']});
    for(const T of TAILLES){
      console.log(`\n══ ${T.nom} px${T.hasTouch?' (tactile)':''}`);
      for(const sombre of [false,true]){
        const mode=sombre?'sombre':'clair';
        console.log(`── A. Tout lu (${mode}) : Vinted + Leboncoin`);
        await essaie('A'+T.nom+mode,async()=>{
          const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV, vinted_annonce_numeros:FICHES, vinted_dark:!!sombre }, sombre });
          await pg.addInitScript(()=>{ try{ localStorage.setItem('vrm_pano_grain','semaine'); }catch(_){} });
          await publier(pg);
          await aller(pg,'dashboard','[data-pano-carte="evolution"][data-pano-etat="lu"]',3500);
          await pg.waitForFunction(()=>{ const e=document.querySelector('.vrm-pano-evo'); return e && /\d/.test(e.getAttribute('data-pano-brut')||''); },null,{timeout:15000}).catch(()=>{});
          let r=await lirePano(pg);
          dit(r.pano && r.evoEtat==='lu','le panorama est rendu, évolution lue',JSON.stringify({pano:r.pano,etat:r.evoEtat}));
          // ── (17 déc., 3e revue — « les barres de statistiques de merde ») L'Aperçu : sous 4 mois qui ont un montant, une LISTE de rangées
          // (mois · montant, le mois en cours dit « en cours ») ; dès 4, des colonnes SANS grille ni graduation, le montant écrit sur la plus
          // haute et sur le mois en cours seulement. Et aucun filet sur le rail ni les cartes. Jugé sur les attributs et le calculé.
          // Le nouveau design seul porte l'Aperçu : `BANC_DESIGN_V2=defaut node scripts/bancs/stats-visuelles.cjs` (le panorama, lui, est
          // jugé dans le design d'avant, sans la variable).
          if(process.env.BANC_DESIGN_V2){
          await pg.waitForSelector('[data-sa-ca]',{timeout:15000}).catch(()=>{});
          const AP=await pg.evaluate(()=>{
            const vu=(e)=>{ const q=e.getBoundingClientRect(); return q.width>0&&q.height>0; };
            const serie=(sel)=>{ const g=document.querySelector(sel); if(!g) return null;
              const mois=[...g.querySelectorAll('[data-sg-mois]')].map((c)=>({ m:c.getAttribute('data-sg-mois'), v:c.getAttribute('data-sg-v'), cour:c.hasAttribute('data-courant'), t:((c.querySelector('[data-sg-val]')||{}).textContent||'').trim(), enc:!!c.querySelector('[data-sg-encours]') }));
              const reperes=[...g.querySelectorAll('.n-sg-repere')].filter((e)=>!e.hasAttribute('data-zero')).length + [...g.querySelectorAll('.n-sg-repere-v')].filter((e)=>e.textContent.trim()).length;
              return { forme:g.getAttribute('data-sa-forme'), liste:g.tagName==='UL', mois, reperes }; };
            const peint=(c)=>c&&c!=='transparent'&&!/rgba\([^)]*,\s*0\)$/.test(c);
            const filets=(e,pseudo)=>{ const cs=getComputedStyle(e,pseudo); if(pseudo&&(cs.content==='none'||cs.content==='normal')) return []; const o=[];
              for(const k of ['Top','Right','Bottom','Left']) if(parseFloat(cs['border'+k+'Width'])>0&&cs['border'+k+'Style']!=='none'&&peint(cs['border'+k+'Color'])) o.push('border'+k);
              if(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0) o.push('outline'); if(cs.boxShadow&&cs.boxShadow!=='none') o.push('ombre'); return o; };
            const contours=[...document.querySelectorAll('[data-ps] .n-carte, [data-ps] .n-carte-corps, .n-ps-barre, .n-ps-barre .n-segmente')].filter(vu)
              .flatMap((e)=>[null,'::before','::after'].map((ps)=>({ e:String(e.className).split(' ')[0]+(ps||''), b:(e.closest('[data-sa-bloc]')||{getAttribute:()=>''}).getAttribute('data-sa-bloc'), c:filets(e,ps) }))).filter((x)=>x.c.length);
            return { ca:serie('[data-sa-ca]'), benef:serie('[data-sa-benef]'), contours };
          });
          const jugeSerie=(nom,S)=>{ if(!S){ dit(false,`Aperçu · ${nom} : rendu`,''); return; }
            const avec=S.mois.filter((x)=>x.v!==''&&x.v!=='0');
            if(avec.length<4){
              dit(S.forme==='liste'&&S.liste&&S.mois.length>=1&&S.mois.every((x)=>x.v!==''&&/\d/.test(x.t))&&S.mois.filter((x)=>x.cour).every((x)=>x.enc),`Aperçu · ${nom} : ${avec.length} mois au montant ⇒ une liste (mois · montant, « en cours »), pas un graphique`,JSON.stringify(S));
            } else {
              const max=avec.reduce((a,x)=>Math.abs(Number(x.v))>Math.abs(Number(a.v))?x:a,avec[0]);
              const ecrits=S.mois.filter((x)=>x.t).map((x)=>x.m).sort().join(','), attendus=[...new Set([max.m,...S.mois.filter((x)=>x.cour&&x.v!=='').map((x)=>x.m)])].sort().join(',');
              dit(S.forme==='colonnes'&&!S.liste&&S.reperes===0,`Aperçu · ${nom} : ${avec.length} mois ⇒ des colonnes, sans grille ni graduation`,JSON.stringify({forme:S.forme,reperes:S.reperes}));
              dit(ecrits===attendus,`Aperçu · ${nom} : le montant écrit sur la plus haute colonne et le mois en cours seulement`,`${ecrits} ⇐ ${attendus}`);
            } };
          jugeSerie('chiffre d’affaires',AP.ca); jugeSerie('bénéfice',AP.benef);
          dit(!AP.contours.length,'Aperçu : aucun filet sur le rail des rubriques ni sur les cartes (bordure, outline, ombre, ::before/::after)',JSON.stringify(AP.contours.slice(0,6)));
          }
          // ── Le héros : Vendu (mois) et son écart = la tuile
          const v=r.tVendu||{};
          dit(v['data-sv-eur']==='29000' && v['data-sv-n']==='6' && v['data-sv-partiel']==='0','héros Vendu : 290 € (6 ventes, Leboncoin compris), tout lu',JSON.stringify({eur:v['data-sv-eur'],n:v['data-sv-n'],p:v['data-sv-partiel']}));
          dit(v.ecart==='263' && v.ecart===v['data-sv-ecart'] && v.sens==='hausse','écart Vendu en puce = la règle de la tuile : (290 − 80) / 80 ⇒ +263 %, hausse',JSON.stringify({puce:v.ecart,tuile:v['data-sv-ecart'],sens:v.sens}));
          dit(/\+263 %/.test((v.texte||'').replace(/[  ]/g,' ')) && /septembre/.test(v.texte||''),'la puce écrit « +263 % » et contre quoi',v.texte);
          const rgb=(s)=>(String(s||'').match(/\d+(\.\d+)?/g)||[]).map(Number);
          const [cr,cg,cb]=rgb(v.couleurEcart);
          dit(cg>cr+20 && cg>cb,'une hausse est verte (la seule couleur permise pour un écart positif, §7)',v.couleurEcart);
          const bn=r.tBenef||{};
          dit(bn.couv==='3/4' && bn.ecart==null,'Bénéfice du mois : jauge « 3 prix sur 4 », aucun écart (un minimum ne se compare pas)',JSON.stringify({couv:bn.couv,ecart:bn.ecart}));
          dit(r.tEnLigne && r.tEnLigne.bouton && r.tEnLigne['data-pano-vers-dorment']==='','« En ligne » se touche (2 qui dorment ⇒ Paires qui dorment)',JSON.stringify(r.tEnLigne&&{b:r.tEnLigne.bouton,d:r.tEnLigne['data-sv-dort']}));
          // ── L'évolution, grain par grain
          for(const g of ['semaine','mois','jour']){
            if(g!=='semaine') await choisirGrain(pg,g);
            r=await lirePano(pg);
            dit(r.grain===g && r.vendu===VENDU[g],`${g} : vendu par barre = la main (${VENDU[g].split(',').filter((x)=>x!=='0').length} barres non nulles)`,`${r.grain} · ${r.vendu}`);
            const att=recuAttendu(r.recuPub,g);
            dit(att!=null && r.recu===att,`${g} : reçu par barre = la ligne publiée par Ventes (date de versement)`,`${r.recu} ⇐ ${att}`);
            dit(r.axe.length>=2 && r.axe.every((t)=>/^\d[\d\s\u202f\u00a0]*\s?€$/.test(t)) && r.axe[0].startsWith('0'),`${g} : l’axe est gradué en euros depuis 0 (« ${r.axe.join(' · ')} »)`,JSON.stringify(r.axe));
            dit(r.colonnes && r.colonnes.dedans && !r.colonnes.chevauche,`${g} : chaque colonne tient dans le graphique, sans chevaucher sa voisine`,JSON.stringify(r.colonnes));
            dit(r.geo && r.geo.pointMax<=r.geo.axeGauche && r.geo.plotDroite<=r.geo.axeGauche,`${g} : aucun point du graphique ne couvre l’axe`,JSON.stringify(r.geo));
            dit(r.recu!==r.vendu,`${g} : vendu et reçu restent deux séries distinctes`,'');
            if(BRUT[g]) dit(r.brut===BRUT[g],`${g} : bénéfice brut par barre = la main, « — » là où aucun prix n'est connu`,`${r.brut}`);
            const nTab=r.tableau.length, dern=r.tableau[nTab-1]||[];
            dit(nTab===VENDU[g].split(',').length && r.debuts===nTab,`${g} : une colonne et une ligne de tableau par barre (${nTab})`,String(r.debuts));
            const eur=(c)=>c==='' ? '—' : ((Number(c)%100)?(Number(c)/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}):(Number(c)/100).toLocaleString('fr-FR'))+' €';
            const sp=(s)=>String(s||'').replace(/[  ]/g,' ');
            const okTab=r.tableau.every((l,i)=>sp(l[1])===sp(eur(r.vendu.split(',')[i])) && (r.brut.split(',')[i]==='' ? l[3]==='—' : sp(l[3]).startsWith(sp(eur(r.brut.split(',')[i])))));
            dit(okTab,`${g} : le tableau écrit les mêmes montants (« — » pour un bénéfice pas su, jamais 0)`,JSON.stringify(dern));
            dit(r.choisi==='' && !/\d\s*€/.test(sp(r.lu)) && r.enCours===String(nTab-1),`${g} : rien de choisi au départ (la barre en cours redirait la tuile), la dernière barre marquée « en cours »`,`${r.choisi} · ${r.enCours} · ${r.lu}`);
          }
          // Un toucher / un survol sur une barre donne SA valeur exacte.
          await choisirGrain(pg,'semaine');
          const col=pg.locator('[data-pano-col="5"]');
          if(T.hasTouch){ await pg.locator('.vrm-pano-plot').scrollIntoViewIfNeeded(); await pg.evaluate(()=>{ const e=document.querySelector('.vrm-pano-plot'); e.scrollIntoView({block:'center'}); }); await pg.waitForTimeout(250); const bb=await pg.locator('.vrm-pano-plot').boundingBox(); await pg.touchscreen.tap(bb.x+bb.width*(5.5/12), bb.y+bb.height/2); } else await col.hover();
          await pg.waitForTimeout(200);
          r=await lirePano(pg);
          dit(r.choisi==='5' && /80 €/.test(r.lu.replace(/[  ]/g,' ')) && /semaine du 14 septembre/.test(r.lu),`${T.hasTouch?'un toucher':'un survol'} sur la semaine du 14 sept. dit « Vendu 80 € »`,r.lu.replace(/\n/g,' | '));
          await pg.locator('.vrm-pano-plot').focus(); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(150);
          r=await lirePano(pg);
          const cible=await pg.evaluate(()=>{ const p=document.querySelector('.vrm-pano-plot'); const r=p.getBoundingClientRect(); return { role:p.getAttribute('role'), tab:p.tabIndex, vt:p.getAttribute('aria-valuetext'), l:Math.round(r.width), h:Math.round(r.height), boutons:document.querySelectorAll('.vrm-pano-plot button').length }; });
          dit(r.choisi==='6' && /21 septembre/.test(cible.vt||''),'au clavier, → passe à la barre suivante et la lit (aria-valuetext)',`${r.choisi} · ${cible.vt}`);
          dit(cible.role==='slider' && cible.tab===0 && cible.l>=44 && cible.h>=44 && cible.boutons===0,'UNE cible au doigt : le graphique entier (≥ 44 × 44 px), aucun bouton de 23 px par colonne',JSON.stringify(cible));
          // ── La répartition : par site, par compte ; la somme = la tuile
          const S=Object.fromEntries(r.sites.map((s)=>[s.k,s]));
          dit(S.Vinted && S.Vinted.eur==='25000' && S.Vinted.n==='5' && S.Leboncoin && S.Leboncoin.eur==='4000' && S.Leboncoin.n==='1' && r.sites.length===2,'par site : Vinted 250 € (5), Leboncoin 40 € (1)',JSON.stringify(r.sites));
          dit(r.sites.map((s)=>s.k).join(',')==='Vinted,Leboncoin','les sites dans l’ordre fixe (Vinted, Leboncoin, eBay, Vestiaire)',r.sites.map((s)=>s.k).join(','));
          const somSites=r.sites.reduce((t,s)=>t+Number(s.eur||0),0);
          dit(String(somSites)===v['data-sv-eur'] && r.sitesTotal===v['data-sv-eur'],'la somme des sites = la tuile Vendu (290 €)',`${somSites} · ${r.sitesTotal}`);
          dit(/86,2 %/.test(S.Vinted.texte.replace(/[  ]/g,' ')) && /13,8 %/.test(S.Leboncoin.texte.replace(/[  ]/g,' ')),'parts : 86,2 % et 13,8 %',`${S.Vinted.texte} / ${S.Leboncoin.texte}`);
          const C=Object.fromEntries(r.comptes.map((c)=>[c.k,c.eur]));
          dit(C['Vinted|atelier_sneak']==='16000' && C['Vinted|paris_kicks']==='9000' && r.comptes.length===2 && r.comptes.reduce((t,c)=>t+Number(c.eur),0)===Number(S.Vinted.eur),'comptes Vinted : atelier_sneak 160 € + paris_kicks 90 € = la ligne Vinted (250 €)',JSON.stringify(r.comptes));
          dit(r.groupes.join(',')==='Vinted','« par compte » seulement pour un site à plusieurs comptes (Leboncoin seul : sa ligne de site suffit)',r.groupes.join(','));
          const fois=(t,m)=>(t.replace(/[\u00a0\u202f]/g,' ').match(new RegExp('(^|[^\\d,])'+m,'g'))||[]).length;
          dit(fois(r.textePano,'290 €')===1 && fois(r.textePano,'250 €')===1 && fois(r.textePano,'40 €')===1,'un nombre, une fois : 290 € (la tuile), 250 € (Vinted), 40 € (Leboncoin) écrits une seule fois dans le panorama',`${fois(r.textePano,'290 €')} · ${fois(r.textePano,'250 €')} · ${fois(r.textePano,'40 €')}`);
          dit(r.bordsPlot && r.bordsPlot.dans && r.bordsPlot.h>=150,'le graphique tient dans sa carte',JSON.stringify(r.bordsPlot));
          dit(r.deb<=1,'aucun débordement horizontal',`${r.deb}px`);
          dit(!/\bNaN\b|undefined|pano\./.test(r.textePano),'aucun « NaN », « undefined » ni clé de traduction à l’écran',r.textePano.slice(0,100));
          if(CAPT && !sombre){ await choisirGrain(pg,'jour'); await captureP(pg,`stats-${T.nom}-jour`); await choisirGrain(pg,'mois'); await captureP(pg,`stats-${T.nom}-mois`); }
          await choisirGrain(pg,'mois'); await choisirGrain(pg,'semaine');
          await captureP(pg,`stats-${T.nom}${sombre?'-sombre':''}`);
          dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
          await ctx.close();
        });
      }

      console.log('── B. Tous les prix d’achat connus : l’écart du bénéfice');
      await essaie('B'+T.nom,async()=>{
        const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV_B, vinted_annonce_numeros:FICHES }, rows:ROWS_B });
        await publier(pg);
        await aller(pg,'dashboard','[data-pano-carte="evolution"][data-pano-etat="lu"]',3500);
        await pg.waitForFunction(()=>!!document.querySelector('[data-comparer-ligne="benefice"]'),null,{timeout:15000}).catch(()=>{});
        await pg.waitForTimeout(800);
        let r=await lirePano(pg);
        // Mois : l'écart du bénéfice = la ligne « Bénéfice » de « Comparer deux mois » (même règle), ou rien.
        const cm=r.cm||{};
        const bn=r.tBenef||{};
        if(cm.a && cm.b && !cm.aP && !cm.bP && Number(cm.b)>0){
          const att=String(Math.round((Number(cm.a)-Number(cm.b))/Number(cm.b)*100));
          dit(bn['data-benef-valeur']===cm.a && bn.ecart===att,`mois : bénéfice ${Number(cm.a)/100} € = « Comparer deux mois », écart ${att} % = le sien`,JSON.stringify({tuile:bn['data-benef-valeur'],ecart:bn.ecart,cm}));
        } else dit(bn.ecart==null,'mois : « Comparer deux mois » ne compare pas ⇒ aucun écart sur la tuile',JSON.stringify({ecart:bn.ecart,cm}));
        dit(bn.couv==null,'mois : tous les prix connus ⇒ aucune jauge de couverture',String(bn.couv));
        await choisir(pg,'semaine');
        r=await lirePano(pg);
        const bs=r.tBenef||{}, vs=r.tVendu||{};
        dit(bs['data-sv-brut']==='6500' && bs.ecart==='63' && bs.sens==='hausse','semaine : bénéfice brut 65 € (2 sur 2) contre 40 € au même jour ⇒ +63 %',JSON.stringify({brut:bs['data-sv-brut'],ecart:bs.ecart}));
        dit(vs['data-sv-eur']==='14000' && vs.ecart==='100','semaine : Vendu 140 € contre 70 € ⇒ +100 %',JSON.stringify({eur:vs['data-sv-eur'],ecart:vs.ecart}));
        dit(r.vendu===VENDU_SANS_LBC.semaine,'sans Leboncoin, la dernière semaine retombe à 140 €',r.vendu);
        dit(r.sites.length===1 && r.sites[0].k==='Vinted' && r.sites[0].ecrit==='0' && r.sites[0].eur==='14000','un site seul : sa ligne ne redit pas le montant de la tuile',JSON.stringify(r.sites));
        dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });

      console.log('── P. Un compte illisible : « au moins », aucun écart, aucune part');
      await essaie('P'+T.nom,async()=>{
        const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV }, ko222:true });
        await aller(pg,'dashboard','[data-sv-tuile="vendu"]',5000);
        await pg.waitForFunction(()=>{ const e=document.querySelector('[data-sv-tuile="vendu"]'); return e && e.getAttribute('data-sv-etat')==='lu'; },null,{timeout:15000}).catch(()=>{});
        const r=await lirePano(pg); const v=r.tVendu||{};
        dit(v['data-sv-partiel']==='1' && v.ecart==null && /au moins/.test(v.texte||''),'Vendu partiel : « au moins », aucune puce d’écart',JSON.stringify({p:v['data-sv-partiel'],ecart:v.ecart,t:v.texte}));
        const som=r.sites.reduce((t,s)=>t+Number(s.eur||0),0);
        dit(String(som)===v['data-sv-eur'],'la somme des sites = la tuile (partielle elle aussi)',`${som} · ${v['data-sv-eur']}`);
        dit(!/\d %/.test(r.texteRep.replace(/[  ]/g,' ')),'aucune part en % sur un total incomplet',r.texteRep);
        dit(r.vendu && r.vendu.split(',').pop()==='13000','évolution : la semaine en cours ne compte que ce qui est lu (60 + 30 + 40 Leboncoin)',r.vendu);
        // (5 déc., stats sans doublon) Ce que disait « Vendu par semaine » (Santé) : un compte pas lu ⇒ chaque barre est un minimum.
        const pp=await pg.evaluate(()=>({ partiel:document.querySelector('.vrm-pano-evo')?.getAttribute('data-pano-partiel'), note:(document.querySelector('[data-pano-carte="evolution"] [data-pano-notes]')||{}).textContent||'',
          cellules:[...document.querySelectorAll('[data-pano-tableau] tbody tr')].map((tr)=>tr.children[1].textContent.trim()) }));
        dit(pp.partiel==='1' && /paris_kicks/.test(pp.note) && /au moins/.test(pp.note),'évolution : « Sans paris_kicks : vendu au moins » — le manquant nommé',JSON.stringify({p:pp.partiel,n:pp.note}));
        dit(pp.cellules.length===12 && pp.cellules.every((c)=>/^au moins /.test(c)),'évolution : chaque vendu du tableau est « au moins » (un minimum ne se présente pas comme complet)',JSON.stringify(pp.cellules.slice(-3)));
        dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });

      console.log('── L. Leboncoin illisible : sa ligne « — », jamais 0');
      await essaie('L'+T.nom,async()=>{
        const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV }, lbcKO:true });
        await aller(pg,'dashboard','[data-sv-tuile="vendu"][data-sv-etat="lu"]',5000);
        const r=await lirePano(pg); const v=r.tVendu||{};
        const L=r.sites.find((s)=>s.k==='Leboncoin');
        if(v['data-sv-partiel']==='1'){
          dit(L && L.eur==='' && /—/.test(L.texte) && !/0 €/.test(L.texte.replace(/[  ]/g,' ')),'Leboncoin pas lu : « — » et « pas lu », jamais « 0 € »',JSON.stringify(L));
        } else dit(!L || L.eur!=='0','Leboncoin pas lu sans manque nommé : aucune ligne à 0',JSON.stringify(r.sites));
        dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });

      // (5 déc., stats sans doublon) N. L'ÉCRAN DE JULIEN (VRM natif, sous l'Aperçu) : pas de panorama ; l'Évolution vit dans
      // « Plus de chiffres » à la place de « Vendu et reçu », jour et semaine seulement (« Mois » redirait « Chiffre d'affaires »),
      // et AUCUNE autre carte ne redessine le vendu par semaine (« Vendu par semaine » ×2 et « Vendu et reçu » retirés).
      console.log('── N. Sous l’Aperçu natif : une seule Évolution');
      await essaie('N'+T.nom,async()=>{
        const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV, vinted_annonce_numeros:FICHES } });
        await pg.addInitScript(()=>{ try{ sessionStorage.setItem('banc_defaut_v2','1'); localStorage.setItem('vrm_design_v2','1'); localStorage.setItem('vrm_pano_grain','mois'); localStorage.setItem('vrm_stats_replis', JSON.stringify({ 'plus-natif': true })); }catch(_){} });
        await pg.route(/openfreemap/i,(r)=>r.abort());
        await publier(pg);
        await aller(pg,'dashboard','[data-pano-carte="evolution"][data-pano-etat="lu"]',3500);
        const n=await pg.evaluate(()=>({ natif:!document.querySelector('[data-pano]'), seul:document.querySelectorAll('[data-pano-seul] [data-pano-carte="evolution"]').length,
          evo:document.querySelectorAll('[data-pano-carte="evolution"]').length, grain:(document.querySelector('.vrm-pano-evo')||{getAttribute:()=>null}).getAttribute('data-pano-grain'),
          choix:[...document.querySelectorAll('[data-pano-grain-choix]')].map((e)=>e.getAttribute('data-pano-grain-choix')).join(','),
          vendu:(document.querySelector('.vrm-pano-evo')||{getAttribute:()=>null}).getAttribute('data-pano-vendu'),
          anciennes:document.querySelectorAll('[data-sv-carte="barres"],[data-sv-carte="vendu-recu"],[data-stats-carte="semaines-sante"],[data-sv-barres],[data-sp-vr],.vrm-sante').length,
          titres:[...document.querySelectorAll('h2')].map((h)=>h.textContent.trim()).filter((t)=>/^Vendu (par|et reçu)/.test(t)),
          deb:document.documentElement.scrollWidth-document.documentElement.clientWidth }));
        dit(n.natif && n.evo===1 && n.seul===1,'natif : pas de panorama, UNE Évolution, dans « Plus de chiffres »',JSON.stringify({natif:n.natif,evo:n.evo,seul:n.seul}));
        dit(n.choix==='jour,semaine' && n.grain==='semaine','natif : grains Jour et Semaine seulement (« Mois » retenu ⇒ Semaine)',`${n.choix} · ${n.grain}`);
        dit(n.vendu===VENDU.semaine,'natif : le vendu par semaine = la main (la même règle que la tuile)',String(n.vendu));
        dit(n.anciennes===0 && n.titres.length===0,'natif : plus de « Vendu par semaine » ni de « Vendu et reçu » — le vendu par semaine dessiné une fois',JSON.stringify({n:n.anciennes,t:n.titres}));
        dit(n.deb<=1,'natif : aucun débordement horizontal',`${n.deb}px`);
        dit(errs.length===0,'natif : aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });

      // (5 déc., stats sans doublon) D. Ce que disait « Vendu et reçu » : une vente finalisée SANS date de versement (transaction
      // relue à l'état 300) n'est dans aucune barre « reçu », et c'est DIT ; et l'écart d'une semaine finie avec la précédente
      // (« Vendu par semaine » façon Santé) : 5 oct. 40 € contre 28 sept. 45 € ⇒ −11 % ; rien sur la semaine en cours.
      console.log('── D. Vente à dater, écart à la semaine d’avant');
      await essaie('D'+T.nom,async()=>{
        const ROWS_D=rows.map((r)=>r.id==='harvest_111_txn_93001' ? { id:r.id, data:{ capturedAt:iso(MAINTENANT), payload:{ transaction:{ id:93001, item_id:593001, status:300, status_title:'Commande finalisée', status_updated_at:iso(D(2026,10,27,10)) } } } } : r);
        const { ctx, pg, errs }=await page(b,T,{ main:{ vinted_sale_overrides:OV, vinted_annonce_numeros:FICHES }, rows:ROWS_D });
        await pg.addInitScript(()=>{ try{ localStorage.setItem('vrm_pano_grain','semaine'); }catch(_){} });
        await publier(pg);
        await aller(pg,'dashboard','[data-pano-carte="evolution"][data-pano-etat="lu"]',3500);
        const d=await pg.evaluate(()=>{ let pub=null; try{ pub=JSON.parse(localStorage.getItem('vinted_urssaf_mois')||'null'); }catch(_){}
          return { aDater:document.querySelector('.vrm-pano-evo')?.getAttribute('data-pano-a-dater'), pub:pub&&pub.aDater?Number(pub.aDater.n)||0:null, note:(document.querySelector('[data-pano-carte="evolution"] [data-pano-notes]')||{}).textContent||'' }; });
        dit(d.pub===1 && d.aDater==='1' && /1 vente sans date de versement/.test(d.note),'1 vente finalisée sans date de versement (la ligne publiée par Ventes) : dite sous l’évolution, « dans aucune barre »',JSON.stringify(d));
        await pg.locator('.vrm-pano-plot').focus(); await pg.keyboard.press('Home');
        for(let i=0;i<8;i++) await pg.keyboard.press('ArrowRight');
        await pg.waitForTimeout(150);
        const e8=await pg.evaluate(()=>({ c:document.querySelector('[data-pano-choisi]').getAttribute('data-pano-choisi'), e:(document.querySelector('[data-pano-lu-ecart]')||{getAttribute:()=>null}).getAttribute('data-pano-lu-ecart'), t:(document.querySelector('[data-pano-lu="vendu"]')||{}).textContent||'' }));
        dit(e8.c==='8' && e8.e==='-11' && /−11 %/.test(e8.t.replace(/[\u00a0\u202f]/g,' ')) && /semaine d’avant/.test(e8.t),'semaine du 5 oct. (40 €) : « −11 % par rapport à la semaine d’avant » (45 €)',JSON.stringify(e8));
        await pg.keyboard.press('End'); await pg.waitForTimeout(150);
        const e11=await pg.evaluate(()=>({ c:document.querySelector('[data-pano-choisi]').getAttribute('data-pano-choisi'), e:document.querySelectorAll('[data-pano-lu-ecart]').length }));
        dit(e11.c==='11' && e11.e===0,'semaine en cours : aucun écart (elle n’est pas finie ; la tuile compare « au même jour »)',JSON.stringify(e11));
        await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(150);
        const e10=await pg.evaluate(()=>({ c:document.querySelector('[data-pano-choisi]').getAttribute('data-pano-choisi'), e:document.querySelectorAll('[data-pano-lu-ecart]').length }));
        dit(e10.c==='10' && e10.e===0,'semaine du 19 oct. (70 €) après une semaine à 0 € : aucun % inventé',JSON.stringify(e10));
        const ventes=await pg.evaluate(()=>[...document.querySelectorAll('[data-pano-ventes-ligne]')].map((e)=>e.getAttribute('data-pano-ventes-ligne')).join(','));
        dit(ventes===VENTES_SEMAINE,'le tableau dit les ventes de chaque semaine (la colonne du tableau de « Vendu par semaine »)',ventes);
        dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });

      console.log('── C. Ventes illisibles : « — » partout');
      await essaie('C'+T.nom,async()=>{
        const { ctx, pg, errs }=await page(b,T,{ ventesKO:true });
        await aller(pg,'dashboard','[data-sv-tuile="vendu"]',4000);
        const r=await lirePano(pg);
        dit(r.evoEtat==='passu' && r.repEtat==='passu','évolution et répartition : « pas su » (jamais un graphique à zéro)',JSON.stringify({e:r.evoEtat,r:r.repEtat}));
        dit(!r.vendu && r.sites.length===0 && r.comptes.length===0,'aucune barre, aucun site, aucun compte inventés','');
        dit(!/\d+(,\d\d)?\s*€/.test(r.textePano.replace(/[  ]/g,' ')),'aucun montant dans le panorama',r.textePano.slice(0,160));
        dit(errs.length===0,'aucune erreur d’app',errs.join(' | ').slice(0,200));
        await ctx.close();
      });
    }
  }catch(e){ dit(false,'le banc s’exécute',String(e.message||e).slice(0,200)); }
  finally{
    if(b) await b.close(); srv.close();
    console.log(ko?`\n❌ stats-visuelles : ${ko} rouge(s), ${ok} vert(s)`:`\n✅ stats-visuelles : ${ok} verts, 0 rouge`);
    process.exit(ko?1:0);
  }
})();
