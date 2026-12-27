// Banc : aucun écran vide, aucun débordement horizontal, aucune erreur.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { dressingsDuJour } = require('./_instantane.cjs'); // fx/ est une photo datée : la lecture du dressing la plus récente = « il y a 1 min » (règle « en ligne » ≤ 24 h)
const fs=require('fs'), http=require('http'), path=require('path');
// ⚠️⚠️ JAMAIS UN CHEMIN ABSOLU ICI. La méthode de preuve du dossier (§6.1)
// extrait le code d'AVANT dans /tmp/avN, y copie le banc et le lance DEPUIS
// cet arbre. Avec '/home/user/cancale-v67/dist' écrit en dur, le banc servait
// le build COURANT : il mesurait le correctif en croyant mesurer le code
// d'avant, et sortait VERT sur le défaut. Un banc qui ne peut pas échouer est
// pire qu'absent — il rassure (même leçon qu'audit-coherence.cjs, qui sortait
// toujours en 0). Le dist se déduit de l'emplacement DU BANC.
const DIST=require('path').join(__dirname,'..','..','dist'), SC=__dirname;
const FX=f=>JSON.parse(fs.readFileSync(path.join(SC,'fx',f+'.json'),'utf8'));
// ⚠️⚠️ #3 FIXTURES SYNTHÉTIQUES (26 octobre). Les `fx/` sont une copie de SA base,
// gitignorée : ce banc ne tournait que sur sa machine. Hors de là, il mourait en
// ENOENT — le filet anti-régression le plus large du projet, aveugle partout
// ailleurs. Or il n'assert JAMAIS sur le CONTENU des fx (ses contrôles vivent sur
// `LISTV`/`LBCV`/`EBAYO`, déjà synthétiques et inline) : les familles peuvent donc
// être VIDES, et `main`/`accounts` tomber sur un secours synthétique INLINE. Il
// tourne alors partout, sans fixture — et sans aucun risque de faux-vert, puisque
// ce qu'il juge vient de données que le banc contrôle lui-même. Sur SA machine
// (fx/ présent), il lit la vraie base, inchangé.
const FXok=f=>{ try{ return FX(f); }catch(_){ return []; } };
const MAIN_SYNTH=[{ id:'main', data:{ vinted_dark:false } }];
const ACCOUNTS_SYNTH=[
  { vinted_user_id:'111', login:'boutique_test_a', domain:'www.vinted.fr', updated_at:new Date().toISOString(), created_at:new Date(Date.now()-500*3600e3).toISOString() },
  { vinted_user_id:'222', login:'boutique_test_b', domain:'www.vinted.fr', updated_at:new Date().toISOString(), created_at:new Date(Date.now()-500*3600e3).toISOString() },
];
const FX_PRESENT=fs.existsSync(path.join(SC,'fx','accounts.json'));
const main=(()=>{ try{ return FX('main'); }catch(_){ return MAIN_SYNTH; } })();
const accounts=(()=>{ try{ return FX('accounts'); }catch(_){ return ACCOUNTS_SYNTH; } })();
// En mode synthétique (fx/ absent), une vente Vinted FINALISÉE + son versement :
// un revendeur en a toujours, donc leur absence est irréaliste. Sans elle, le CA
// Vinted est nul et la carte « Total finalisé » du tableau de bord (qui exige ≥2
// plateformes avec CA) ne peut jamais s'exercer. La forme est celle, éprouvée, de
// `vendu-recu.cjs` : orders_sold « Commande finalisée » + txn status 450 +
// status_updated_at. La requête versement passe par la branche `transaction->>id`
// (⇒ `txn`), d'où la version aliasée {tx,item,s,su,ss}. Gardé au compte[0], et
// UNIQUEMENT quand fx/ est absent (sinon collision d'id avec sa vraie base).
const ISO=ms=>new Date(Date.now()-ms).toISOString();
function SOLDV(){ const uid=accounts[0]?accounts[0].vinted_user_id:'111';
  return [{ id:`harvest_${uid}_orders_sold`, data:{ capturedAt:ISO(5*60e3), payload:{ my_orders:[
    { transaction_id:'500001', title:'Paire finalisée test', price:{amount:'60',currency_code:'EUR'}, status:'Commande finalisée', date:ISO(5*86400e3) },
  ] } } }]; }
const TXN_SYNTH=[{ tx:'500001', item:'syn_item_500001', s:'450', su:ISO(86400e3), ss:'' }];
// ⚠️ ANNONCES — donnée SYNTHÉTIQUE (aucune vraie photo/acheteur : vit DANS le
// banc, comme EBAYO/LBCV). Les fixtures `listings`/`sold`/`inbox` exportées sont
// VIDES ; sans au moins une annonce captée, l'effet `liveStats` de la coque ne
// pose jamais `ok=true` → `liveStats` reste null → la carte « Argent à virer »
// du Collectif (qui lit `liveStats.walletDispo`) ne peut JAMAIS s'afficher, et
// son contrôle était rouge pour toujours (un contrôle qui ne peut pas réussir
// est pire qu'absent, §6). Une annonce par compte suffit à peupler liveStats ;
// le solde, lui, vient des fixtures `billing`.
function LISTV(){ return accounts.map((a,i)=>({ id:`harvest_${a.vinted_user_id}_listings`, data:{ payload:{ items:[{ id:`syn_${a.vinted_user_id}_${i}`, title:'Paire test '+(i+1), brand_title:'Nike', size_title:'42', price:{amount:'40',currency_code:'EUR'}, is_closed:false, is_hidden:false, is_draft:false, photo:{url:''} }], pagination:null } } })); }
const rows=[...FXok('sold'),...FXok('purch'),...dressingsDuJour(FXok('listings')),...LISTV(),...(FX_PRESENT?[]:SOLDV()),...FXok('inbox'),...FXok('track'),...FXok('bord'),...FXok('label'),...FXok('billing'),...LBCV(),...EBAYO()];
const txnFx=FXok('txn'); const txn=txnFx.length?txnFx:TXN_SYNTH;
// ⚠️ VENTES LEBONCOIN — donnée SYNTHÉTIQUE (aucun acheteur, aucune adresse : elle
// peut donc vivre DANS le banc, dépôt public). Sans elle, l'écran Ventes rend le
// bloc « Ventes Leboncoin » VIDE, et un piège §4.6 (TDZ) ou un mensonge §5 (un
// ACHAT montré comme vente) y passerait inaperçu. On sert une vente PROUVÉE
// (isSeller true), un ACHAT prouvé (Rolex, isSeller false) et une transaction de
// côté inconnu — la vraie forme mesurée le 20 sept.
// ⚠️ La vente PROUVÉE est FINALISÉE (stepStatus 'done' + parcelColor 'finished') :
// depuis que le CA ne compte QUE les ventes finalisées (§ caParPlateforme, 1er oct.),
// une vente « Colis à envoyer » ne nourrit plus le CA. Sans une vente finalisée ici,
// la carte « CA finalisé par plateforme » n'a RIEN à décomposer en conteneur nu
// (fx/ Vinted absent) et les contrôles de décomposition passaient au vert faute de
// pouvoir échouer. Finalisée, `caLbc` est non nul et la carte s'exerce depuis la
// fixture EMBARQUÉE, sans dépendre d'un fx/ gitignoré (§6.1).
function LBCV(){ return [{ id:'lbc_ventes', data:{ ventes:{
  '362201423':{ txId:'362201423', itemId:'3271360255', title:'New Balance 990 gris taille 44', price:7500, isSeller:true, stepStatus:'done', stepLabel:'Terminée', parcelColor:'finished', deliveryLabel:'Mondial Relay', label:{ reference:'71977917', voucherUrl:'https://cdn.leboncoin/label/71977917.pdf' } },
  '900001':{ txId:'900001', title:'Montre Rolex Submariner', price:450000, isSeller:false, stepStatus:'done', stepLabel:'Terminée' },
  '163516245':{ txId:'163516245', title:'transaction en cours', price:1500, stepStatus:'ongoing' },
} } }]; }

// ── VENTES eBay — donnée SYNTHÉTIQUE (aucun acheteur réel, aucune adresse : elle
// vit DANS le banc, dépôt public). Une commande PAYÉE (orderPaymentStatus PAID)
// avec son montant (pricingSummary.total.value). Sans elle, eBay resterait
// « pas encore de vente captée » sur TOUTES les données, et le câblage du CA
// eBay dans le Collectif (§ caEbayPayees) ne serait prouvé par AUCUN banc —
// vert sur le défaut (§6.1). Avec elle, le tableau de bord doit dire « ventes
// payées » et compter eBay dans le CA global.
function EBAYO(){ return [{ id:'ebay_orders', data:{ capturedAt:Date.now(), orders:[
  { orderId:'o-777', orderPaymentStatus:'PAID', orderFulfillmentStatus:'FULFILLED', pricingSummary:{ total:{ value:68, currency:'EUR' } }, lineItems:[{ title:'Nike Air Max 1 eBay' }], buyer:{ username:'acheteur_ebay' } },
  // Une vente PAYÉE mais PAS encore expédiée : elle doit remonter dans « À faire »
  // aujourd'hui, comme un colis Vinted (« tout centralisé », §11).
  { orderId:'o-778', orderPaymentStatus:'PAID', orderFulfillmentStatus:'NOT_STARTED', pricingSummary:{ total:{ value:45, currency:'EUR' } }, lineItems:[{ title:'Adidas Samba eBay' }], buyer:{ username:'acheteur2' } },
] } }]; }

// ── LA PROJECTION `select=` DE POSTGREST, honnêtement appliquée ─────────────
// ⚠️ SANS ÇA, CE BANC MESURE UNE FICTION. Il rendait la ligne BRUTE
// (`{id,data}`) pour une requête qui demande une projection
// (`select=id,filename:data->>filename,…`) : l'app lisait `r.filename` sur un
// objet qui ne l'a pas, TOUS les bordereaux tombaient, et l'écran Colis
// affichait « 0 bordereau prêt à imprimer » alors que dix étaient en base.
// C'est ce qui m'a fait chercher au mauvais endroit pendant plusieurs passes
// (7 septembre). §6.3 : servir toutes les FORMES de requête, pas seulement
// toutes les familles de lignes.
function projette(row,select){
  if(!select || select==='*') return row;
  const out={};
  for(const part of select.split(',')){
    const m=/^(?:([^:]+):)?(.+)$/.exec(part.trim()); if(!m) continue;
    const alias=m[1]||m[2].split('->').pop().replace(/^>/,''); const src=m[2];
    if(src==='id'||src==='updated_at'){ out[alias]=row[src]; continue; }
    if(src==='data'){ out[alias]=row.data; continue; }
    if(/^data(->|->>)/.test(src)){
      const reste=src.replace(/^data(->>|->)/,'');
      let v=row.data;
      for(const seg of reste.split(/->>|->/)) v=(v==null?null:v[seg]);
      out[alias]=(v==null)?null:v; continue;
    }
    out[alias]=row[src];
  }
  return out;
}

const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0]; if(f==='/'||!path.extname(f))f='/index.html';
  const p=path.join(DIST,f); if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); r.end(fs.readFileSync(p));});
const PORT_VV=Number(process.env.BANC_PORT)||4322; srv.listen(PORT_VV);
// ⚠️ TOUS LES ÉCRANS, PAS DIX SUR TREIZE. `vintedaccounts` (« Comptes liés »)
// n'etait rendu par AUCUN banc — et c'est la qu'un bouton « ↻ Actualiser »
// posait sa propre ligne de titre au lieu de passer par le slot `right` de
// `ScreenHead` : il atterrissait PILE SOUS l'ile d'actions, donc invisible.
// Le controle existait, l'ecran n'y passait jamais. `catalog` et `sales`
// (l'ancienne appli) etaient dans le meme angle mort.
const TABS=['journee','administration','extension','connexions','serveur','etiquetage','ventes','annonces','messages','achats','retraits','plat_vinted','plat_leboncoin','plat_ebay','plat_vestiaire','prixmarche','dashboard','compta','cat_annonces','cat_ventes','cat_achats','cat_bord','cat_msg','garage','organisation','communaute','emails','invoices','masques','automatisations','settings','vintedaccounts','catalog','sales','leboncoin','stockvinted','trancher','menu','adistance','parrainage','premierspas','messites','ia'];
(async()=>{
  let ko=0; const dit=(c,m,d)=>{if(!c)ko++;console.log((c?'✅ ':'❌ ')+m+(d?' — '+d:''));};
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--no-sandbox','--no-proxy-server']});
  for(const [W,H,tag] of [[390,844,'390 px'],[1512,950,'1512 px']]){
    const pg=await b.newPage({viewport:{width:W,height:H}});
    const errs=[];
    pg.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!/owner|ERR_|Failed to load|status of 4/.test(m.text()))errs.push('CONSOLE '+m.text().slice(0,140));});
    await pg.addInitScript(()=>{try{localStorage.setItem('vrm_acces_direct','1');}catch(_){}});
    // ⚠️⚠️ UN BANC NE DOIT PAS DÉPENDRE DU CDN DE VINTED. Aucun de ces bancs
    // n'interceptait les images : les photos des fixtures partaient pour de vrai
    // sur le réseau. Tant que l'écran rendu n'en avait pas, ça ne se voyait pas ;
    // le jour où l'écran Leboncoin a eu ses vignettes (12 septembre), la capture
    // `fullPage` a fait charger les 59 — et le banc est mort sur
    // « page.screenshot: Timeout 30000ms exceeded ». Ce n'était pas un défaut de
    // l'app : le banc était à un hoquet de réseau de tomber, depuis toujours.
    // On coupe donc les images EXTERNES (celles de l'app, servies en local,
    // passent). C'est pour le DÉTERMINISME — ces bancs ne mesurent pas la
    // validité d'une URL de photo, qui vient des fixtures.
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r3) => {
      const t3 = r3.request().resourceType();
      if (t3 === 'image' || t3 === 'media' || t3 === 'font') return r3.abort();
      return r3.continue();
    });
    // 11 oct. : quand une photo Vinted ne s'affiche pas, l'app SONDE le CDN
    // (une requête `fetch`, pas une image — src/photosVinted.js). Les fixtures
    // portent de vraies adresses : le CDN de Vinted est coupé en entier.
    await pg.route('**://*.vinted.net/**', (r4) => r4.abort());
    await pg.route('**/rest/v1/**',route=>{const u=metaVersData(route.request().url());
      const j=d=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(d)});
      if(/select=owner/.test(u)) return route.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"m":1}'});
      if(/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
      const sel=(/[?&]select=([^&]*)/.exec(u)||[])[1]; const S=sel?decodeURIComponent(sel):null;
      if(/id=eq\.main/.test(u)) return j(main.map(r=>projette(r,S)));
      if(/transaction->>id/.test(u)) return j(txn);
      const eq=/id=eq\.([^&]*)/.exec(u); if(eq){const k=decodeURIComponent(eq[1]);return j(rows.filter(r=>r.id===k).map(r=>projette(r,S)));}
      const m=/id=like\.([^&]*)/.exec(u); if(m){const pat=decodeURIComponent(m[1]).replace(/[*%]/g,'.*');const re=new RegExp('^'+pat+'$');return j(rows.filter(r=>re.test(r.id)).map(r=>projette(r,S)));}
      return j([]);});
    await pg.route('**/api/**',r2=>r2.fulfill({status:200,contentType:'application/json',body:'{"pret":true,"devices":1}'}));
    const vides=[], deb=[], susp=[], sousIle=[], morts=[]; let venteTxt='', dashTxt='', lbcTxt='', collTxt='', vintedTxt='', heroTxt=null;
    for(const t of TABS){
      await pg.goto('http://localhost:'+PORT_VV+'/?tab='+t,{waitUntil:'domcontentloaded'});
      await pg.waitForTimeout(2200);
      // « À faire » du Collectif (`notifItems`) se calcule APRÈS les lectures (ventes eBay comprises) : 2,2 s ne
      // suffisent pas sous charge (rouge vu chez d'autres agents, vert seul). On attend l'état OBSERVÉ — la ligne
      // eBay —, borné à 12 s : si elle ne vient jamais, le contrôle plus bas reste rouge.
      // (17 oct.) Collectif est retiré : « À faire » vit sur Ma journée.
      if(t==='journee') await pg.waitForFunction(()=>/eBay à expédier/.test(document.body.innerText||''),null,{timeout:12000}).catch(()=>{});
      // `SHOTS=dossier` : une capture par écran et par taille (pour REGARDER, §6.2).
      if(process.env.SHOTS){ try{ fs.mkdirSync(process.env.SHOTS,{recursive:true}); await pg.screenshot({path:require('path').join(process.env.SHOTS,`${t}-${W}.png`),fullPage:true}); }catch(_){} }
      const r=await pg.evaluate(()=>({n:(document.body.innerText||'').length,
        sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth,
        txt:(document.body.innerText||'')}));
      if(t==='cat_ventes') venteTxt=r.txt;
      if(t==='plat_leboncoin') lbcTxt=r.txt;   // le bloc « Ventes Leboncoin » vit ICI maintenant
      if(t==='dashboard') { await pg.waitForFunction(()=>/Finalisé par plateforme/i.test(document.body.innerText||''),null,{timeout:8000}).catch(()=>{}); dashTxt=await pg.evaluate(()=>document.body.innerText||'');
        // La carte héros du « finalisé » porte la notion qu'elle mesure
        // (`data-notion="finalise-vinted"`) : on juge SON texte, pas la page.
        heroTxt=await pg.evaluate(()=>{ const e=document.querySelector('[data-stats-carte="hero"]'); return e ? (e.innerText||'') : null; }); }
      if(t==='journee') collTxt=r.txt;
      // Le résumé est replié au téléphone (`<details>`) : on lit son CONTENU.
      if(t==='plat_vinted') vintedTxt=await pg.evaluate(()=>{ const e=document.querySelector('.vrm-summary-strip'); return e ? (e.textContent||'') : ''; });
      if(r.n<120) vides.push(t+':'+r.n);
      // ⚠️ LE GARDE-FOU D'ÉCRAN PASSAIT TOUS LES CONTRÔLES : « Cet écran n'a pas
      // pu s'afficher » est un vrai texte, sans débordement et sans `pageerror`
      // (React attrape l'exception). Mesuré le 7 septembre : un piège TDZ a tué
      // l'écran Achats et ce banc a répondu « rendu conforme ». C'est la
      // capture qui l'a vu — plus maintenant.
      if(/n'a pas pu s'afficher|Cannot access|is not defined|is not a function/.test(r.txt)) morts.push(t);
      if(r.sw>r.cw+1) deb.push(`${t} ${r.sw}>${r.cw}`);
      if(/undefined|NaN|\[object Object\]|\/\*|\*\//.test(r.txt)) susp.push(t);
      // ⚠️ L'île d'actions flotte en haut à droite : RIEN d'interactif ne doit
      // passer dessous (§ Factures, « ⚙ Réglages » invisible).
      if(W>=1024){
        const sous=await pg.evaluate(()=>{
          const h=document.querySelector('header'); if(!h) return [];
          const b=h.getBoundingClientRect(); const out=[];
          document.querySelectorAll('main button, main a, main input, main select').forEach(el=>{
            const r=el.getBoundingClientRect(); if(r.width<6||r.height<6) return;
            if(r.right>b.left-4 && r.left<b.right+4 && r.bottom>b.top-4 && r.top<b.bottom+4)
              out.push((el.innerText||el.getAttribute('aria-label')||el.tagName).trim().slice(0,28));
          });
          return out;
        });
        if(sous.length) sousIle.push(t+': '+sous.join(' | '));
      }
    }
    console.log(`── ${tag}`);
    dit(vides.length===0,'aucun écran vide',vides.join(', '));
    dit(morts.length===0,"aucun écran n'est tombé sur le garde-fou",morts.join(', '));
    dit(deb.length===0,'aucun débordement horizontal',deb.join(', '));
    dit(susp.length===0,"aucun artefact d'affichage",susp.join(', '));
    dit(sousIle.length===0,"rien ne passe sous l'île d'actions",sousIle.join(' // ')   /* ⚠️ PAS DE PLAFOND : `slice(0,3)` a masqué une 3e trouvaille derrière deux autres — un contrôle qui tronque ses résultats fait croire que le reste va bien. */);
    dit(errs.length===0,"aucune erreur d'app",errs.slice(0,2).join(' | '));
    // ⚠️ §5 : le bloc « Ventes Leboncoin » vit dans l'ESPACE LEBONCOIN (plus dans
    // les ventes Vinted, Julien 25 sept.). Il n'affiche comme vente que ce que
    // Leboncoin CONFIRME (isSeller true) : un ACHAT prouvé (Rolex) ne doit JAMAIS
    // y figurer, le compte ne porte que les ventes prouvées (1), et le côté pas
    // encore su est DIT. ⚠️ Et l'AUTRE sens : il ne doit PLUS être dans les
    // ventes Vinted (sinon on n'a fait que le dupliquer).
    // ⚠️ 13 oct. : la compaction mobile (#500) a renommé l'en-tête « Ventes
    //    Leboncoin (N) » → résumé « CA FINALISÉ · N » et « À confirmer (N) » →
    //    « Transactions à confirmer (N) ». La vente PROUVÉE s'affiche toujours
    //    (vérifié au rendu) ; ces contrôles suivent le VRAI invariant (la vente
    //    est montrée, 1 finalisée, le côté « à confirmer » est dit), pas l'ancien
    //    libellé — sinon ils criaient au loup sur un écran qui marche.
    dit(/New Balance 990/.test(lbcTxt),'la vente Leboncoin PROUVÉE est affichée dans l\'espace Leboncoin',lbcTxt?'':'espace Leboncoin non lu');
    dit(!/Ventes Leboncoin/.test(venteTxt),'les ventes Leboncoin ne sont PLUS dans les ventes Vinted (§11)');
    dit(!/Rolex/i.test(lbcTxt),'un ACHAT prouvé (Rolex) n\'est JAMAIS montré comme une vente (§5)');
    // Le compteur « CA FINALISÉ · 1 » est REPLIÉ sur téléphone (#500, « Fold
    // platform figures on phones ») : on ne le juge qu'au bureau, où il est
    // visible. Sur téléphone, « seule la vente prouvée compte » est déjà couvert
    // par « la vente est affichée » + « Rolex (achat) jamais montré » + « à
    // confirmer (N) » ci-dessus/dessous.
    // ⚠️ 17 oct. : le résumé « CA FINALISÉ · N » a laissé la place aux trois cases
    //    des ventes (KpiVentes, « Finalisées » puis son nombre) : on juge la case.
    if (W >= 1024) dit(/CA FINALIS[^\n]*\b1\b/i.test(lbcTxt) || /\bFINALIS[EÉ]ES\s*\n\s*1\b/i.test(lbcTxt),'le compte ne porte QUE les ventes prouvées (1)',(lbcTxt.match(/CA FINALIS[^\n]*|Finalis[ée]es\s*\n[^\n]*/i)||[''])[0]);
    dit(/à confirmer \(\d/i.test(lbcTxt),'le côté pas encore su est DIT (« à confirmer (N) »), pas compté comme vente');
    // ── §6 CA PAR PLATEFORME + PAR COMPTE (tableau de bord) ─────────────────
    // Julien : « un CA global, un CA par application, et décomposer par compte ».
    // La décomposition vit sur la MÊME source que le total (§11) — donc chaque
    // chiffre est vérifiable. §7/§5 : une plateforme SANS vente captée dit
    // « pas encore de vente captée », JAMAIS « 0 € » (un zéro inventé).
    dit(/Finalisé par plateforme/i.test(dashTxt),'le CA se décompose par plateforme',dashTxt?'':'tableau de bord non lu');
    dit(/CA Vinted par compte/i.test(dashTxt),'le CA Vinted se décompose par compte');
    // (2 nov.) Depuis l'audit des données E0c (f8f5be86), Vestiaire suit ses vraies
    // règles : sans vente finalisée, la ligne dit « pas encore de vente finalisée ».
    dit(/pas encore de vente (captée|finalisée)/.test(dashTxt),'une plateforme sans vente dit « pas encore de vente … », pas « 0 € »');
    // ── eBay câblé dans le CA (§ caEbayPayees) : une commande PAYÉE captée doit
    // apparaître dans la décomposition, avec sa note « ventes payées ». Sur le
    // code d'avant `caParPlateforme` ignorait les commandes eBay → eBay restait
    // « pas encore de vente captée » → ce contrôle échoue (§6.1).
    dit(/ventes payées/.test(dashTxt),'le CA eBay des commandes PAYÉES entre dans le total (§11)',dashTxt?'':'tableau de bord non lu');
    // ── §11 : le CA finalisé du Tableau de bord ne doit pas se contredire avec le
    // Collectif. Le headline « CA finalisé » est VINTED (scope explicite dans le
    // sous-titre), et la carte « par plateforme » porte un « Total toutes
    // plateformes » = le global du Collectif. Sur le code d'avant : ni le scope,
    // ni le total (§6.1).
    dit(/Total finalisé/i.test(dashTxt),'la carte « par plateforme » porte le Total (= global du Collectif, §11)',dashTxt?'':'tableau de bord non lu');
    // ⚠️ (17 oct.) On juge la PORTÉE, pas l'orthographe : le titre est devenu
    //    « Finalisé sur Vinted · depuis le début » et sa note « Vinted seul (tous
    //    comptes) ». Ce qui doit rester vrai, dans la carte du chiffre elle-même :
    //    elle dit qu'il s'agit de VINTED SEUL (pas « toutes plateformes »), de TOUS
    //    ses comptes, et DEPUIS LE DÉBUT — et elle ne se dit pas « encaissé ».
    {
      const h = heroTxt || '';
      const portee = { vinted: /\bVinted\b/.test(h) && /(Vinted seul|sur Vinted|seulement Vinted|Vinted uniquement)/i.test(h),
        comptes: /tous (tes |les )?comptes/i.test(h), debut: /depuis le d[ée]but/i.test(h),
        pasGlobal: !/toutes plateformes/i.test(h), pasEncaisse: !/encaiss/i.test(h) };
      dit(!!heroTxt && Object.values(portee).every(Boolean),
        'le chiffre « finalisé » dit sa portée : Vinted seul, tous comptes, depuis le début (pas un total partiel présenté comme complet, §5)',
        heroTxt==null ? 'carte héros introuvable' : Object.entries(portee).filter(([,v])=>!v).map(([k])=>k).join(', ') || '');
    }
    // ── eBay dans « À faire aujourd'hui » : une vente eBay payée non expédiée
    // est un colis à envoyer, exactement comme une vente Vinted (« tout
    // centralisé », §11). Sur le code d'avant, notifItems ignorait eBay →
    // cette ligne n'existe pas (§6.1).
    dit(/eBay à expédier/.test(collTxt),'une vente eBay payée non expédiée remonte dans « À faire » (Ma journée)',collTxt?'':'Ma journée non lue');
    // ── Argent à virer sur le Collectif : le chiffre qui compte pour un
    // revendeur (ce qu'il peut sortir), publié par liveStats (§11). Sur le
    // code d'avant, la carte n'existait pas (§6.1).
    // (17 oct.) Collectif retiré : le solde vit dans le résumé de l'onglet Vinted.
    dit(/Disponible\s*[\d—]/i.test(vintedTxt),'le solde Vinted « disponible » est dans le résumé de l’onglet Vinted',vintedTxt||'résumé Vinted introuvable');
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(ko?`\n${ko} contrôle(s) non conforme(s).`:'\nRendu conforme sur les deux tailles.');
  process.exit(ko?1:0);
})();
