// La saisie EN SÉRIE des prix d'achat : ouverture, suggestions, un tap relie.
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
const DIST=process.env.BANC_DIST||require('path').join(__dirname,'..','..','dist'), SC=__dirname;
const sc=require('./_scenario-colis.cjs');
const FX=f=>JSON.parse(fs.readFileSync(path.join(SC,'fx',f+'.json'),'utf8'));
const FXok=f=>{try{return FX(f);}catch(_){return [];}};
const present=sc.present(SC);
// ⚠️ fx/ absent : 60 paires numérotées sans prix d'achat + leurs achats (18 au
// titre identique → « C'est ça », 42 marque+taille → « à vérifier »), dont 20
// aussi vendues pour que l'écran Ventes ait sa case « Bénéfice ». Le moteur de
// suggestion (§5.23) est réellement exercé — aucune donnée réelle.
const S=present?null:sc.achatsScenario();
const accounts=present?FX('accounts'):S.accounts, main=present?FX('main'):S.main, txn=present?FX('txn'):[];
const rows=[...(present?FX('sold'):S.sold),...(present?FX('purch'):S.purch),...dressingsDuJour(present?FX('listings'):S.listings),...FXok('inbox')];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0]; if(f==='/'||!path.extname(f))f='/index.html';
  const p=path.join(DIST,f); if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); r.end(fs.readFileSync(p));});
const PORT_BANC=Number(process.env.BANC_PORT||process.env.PORT)||4341;
srv.listen(PORT_BANC);
const ecrits=[];
let ko=0; const dit=(c,m,d)=>{if(!c)ko++;console.log((c?'OK  ':'KO  ')+m+(d?' — '+d:''));};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--no-sandbox','--no-proxy-server']});
  const pg=await b.newPage({viewport:{width:1512,height:950}});
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('vrm_acces_direct','1');}catch(_){}});
  await pg.route('**/rest/v1/**',route=>{const u=metaVersData(route.request().url()); const req=route.request();
    const j=d=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(d)});
    if(req.method()!=='GET'){ try{ecrits.push(req.postData());}catch(_){}; return j([]); }
    if(/select=owner/.test(u)) return route.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"m":1}'});
    if(/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    if(/id=eq\.main/.test(u)) return j(main);
    if(/transaction->>id/.test(u)) return j(txn);
    const eq=/id=eq\.([^&]*)/.exec(u); if(eq){const k=decodeURIComponent(eq[1]);return j(rows.filter(r=>r.id===k));}
    const m=/id=like\.([^&]*)/.exec(u); if(m){const pat=decodeURIComponent(m[1]).replace(/[*%]/g,'.*');const re=new RegExp('^'+pat+'$');return j(rows.filter(r=>re.test(r.id)));}
    return j([]);});
  await pg.route('**/api/**',r2=>r2.fulfill({status:200,contentType:'application/json',body:'{"pret":true,"devices":1}'}));
  await pg.goto(`http://localhost:${PORT_BANC}/?tab=ventes`,{waitUntil:'domcontentloaded'});
  await pg.waitForTimeout(4000);
  // (1er janv.) La porte de l'écran Ventes natif : la rangée « Coût d'achat · N/M renseignés » (`data-saisie-serie-ouvrir`).
  // L'ancienne case « Coût d'achat / Bénéfice » d'« Analyse de tes ventes » n'est plus rendue : ce banc la cherchait encore et
  // s'arrêtait là, sans plus rien juger de la feuille. On reconnaît la porte à ce qu'elle FAIT, VISIBLE, jamais à son libellé.
  const PORTE='[data-saisie-serie-ouvrir="ventes"]';
  const vues=()=>pg.evaluate((s)=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('.v2-cache,[hidden]');}).length,PORTE);
  let n=0; for(let i=0;i<100&&!n;i++){ n=await vues(); if(!n) await pg.waitForTimeout(200); }
  dit(n>0, 'la rangée qui ouvre la saisie des prix d\'achat est visible sur l\'écran Ventes', n+' trouvée(s)');
  if(!n){ await pg.screenshot({path:SC+'/s-ventes.png'}); await b.close(); srv.close(); process.exit(1); }
  const t0=Date.now();
  await pg.locator(PORTE).first().click();
  for(let i=0;i<300;i++){ const ok=await pg.evaluate(()=>/Prix d'achat à compléter|prix d'achat/i.test(document.body.innerText||'')&&document.querySelectorAll('input').length>20); if(ok) break; await pg.waitForTimeout(20); }
  // ⚠️ PLANCHER MESURÉ. Avant `prepAchat`, la modale comparait 288 paires ×
  // 544 achats en ré-épluchant le titre à chaque fois — **3 530 ms** pour
  // s'ouvrir, sur l'écran qu'il doit utiliser 320 fois. Après : ~300 ms, à
  // barème identique (26 suggestions dans les deux cas).
  { const ms = Date.now()-t0;
    dit(ms < 1200, 'la modale s\'ouvre sous 1,2 s', ms + ' ms'); }
  await pg.waitForTimeout(2500);
  await pg.screenshot({path:SC+'/s-serie.png'});
  const info=await pg.evaluate(()=>{
    const t=document.body.innerText||'';
    const i=t.indexOf('rix d\'achat');
    return {lignes:document.querySelectorAll('input[inputmode="decimal"]').length,
            entete:t.slice(Math.max(0,i-60), i+260).replace(/\n+/g,' | ')};
  });
  dit(info.lignes>50, 'les paires sans prix sont listées', info.lignes+' champs');
  // ⚠️ LE NOMBRE DE SUGGESTIONS EST LA PREUVE QU'UNE OPTIMISATION NE CHANGE
  // RIEN. Le barème est un jugement métier (§5.23) : il doit rendre EXACTEMENT
  // les mêmes achats, quelle que soit la façon dont on l'exécute.
  // ⚠️ L'EN-TÊTE A CHANGÉ EXPRÈS. Il disait « N achats retrouvés » quand la
  // modale ne gardait que LA suggestion sûre (>= SEUIL_SUGGERE) par paire. Depuis
  // que chaque paire montre aussi ses pistes « à vérifier » (>= SEUIL_CANDIDAT,
  // jusqu'à 3 — voir `fillBuySugg` et le banc `prixachat.cjs` : 111 sûres → 236
  // avec une piste), l'en-tête compte les PAIRES : « N paires avec une piste ».
  // Chercher l'ancienne phrase rendait `null` sur une app intacte.
  // On juge la même règle sur la forme actuelle, et on la serre : le nombre
  // annoncé doit être celui des lignes qui portent VRAIMENT une piste rendue
  // (§5 : la phrase qui explique un chiffre vient de la même source que lui).
  // Et on attend la fin de « recherche de tes achats… » : l'en-tête ne dit le
  // nombre qu'une fois les achats lus.
  for(let i=0;i<80;i++){ const enCours=await pg.evaluate(()=>/recherche de tes achats/i.test(document.body.innerText||'')); if(!enCours) break; await pg.waitForTimeout(100); }
  const sugInfo=await pg.evaluate(()=>{
    const t=document.body.innerText||'';
    const m=/(\d+)\s+(?:paires?|articles?)\s+avec\s+une\s+piste/.exec(t);
    // une ligne = le plus haut ancêtre du champ qui ne contient QUE ce champ
    const ligne=inp=>{ let n=inp; while(n.parentElement && n.parentElement.querySelectorAll('[data-fillbuy]').length===1) n=n.parentElement; return n; };
    const rendues=[...document.querySelectorAll('[data-fillbuy]')].map(ligne)
      // (30 oct.) Les pistes « à vérifier » sont repliées derrière « N pistes à vérifier »
      // (`data-pistes-a-verifier`) : une ligne qui en a une la MONTRE toujours (le repli est visible).
      .filter(n=>[...n.querySelectorAll('button')].some(b=>/C'est [çc]a|à v[ée]rifier/i.test(b.innerText||'')) || !!n.querySelector('[data-pistes-a-verifier]')).length;
    return {annonce:m?+m[1]:null, rendues};
  });
  const sug=sugInfo.annonce;
  dit(sug!=null && sug>0, 'des achats sont retrouvés', sug+' paires avec une piste');
  dit(sug!=null && sug===sugInfo.rendues, 'le nombre de paires « avec une piste » est celui des lignes qui en montrent une',
    `${sug} annoncées · ${sugInfo.rendues} rendues`);
  console.log('    >>> SUGGESTIONS : '+sug);
  // ⚠️ L'EN-TÊTE COMPTAIT 320 PAIRES, LA LISTE EN RENDAIT 300 (plafond en dur) :
  // vingt paires n'étaient atteignables nulle part, et la chaîne « Entrée » —
  // qui passe à la suivante — s'arrêtait net à la 300ᵉ. Le compte annoncé doit
  // être celui qu'on peut vraiment saisir.
  const cmp=await pg.evaluate(()=>{
    const t=document.body.innerText||'';
    const m=/(\d+)\s+(?:paires?|articles?)\s+sans\s+co[ûu]t/.exec(t);
    return {annonce:m?+m[1]:null, rendus:document.querySelectorAll('[data-fillbuy]').length};
  });
  dit(cmp.annonce!=null && cmp.annonce===cmp.rendus,
    'toutes les paires annoncées sont vraiment saisissables',
    `${cmp.annonce} annoncées · ${cmp.rendus} rendues`);
  console.log('    ' + info.entete);
  // un tap sur une suggestion
  const avant=ecrits.length;
  const sugg=await pg.evaluate(()=>{
    // ⚠️ (20 oct.) Chercher « un bouton avec € et une marque » sur toute la page attrapait la LIGNE DE VENTE repliée
    //    de l'écran derrière la modale (« N°25 · adidas spezial… 54 € ⋯ », 5cdffcb) : le banc cliquait une vente, pas
    //    une suggestion. On ne prend qu'un bouton « C'est ça » rendu DANS une ligne de la saisie en série.
    const ligne=inp=>{ let n=inp; while(n.parentElement && n.parentElement.querySelectorAll('[data-fillbuy]').length===1) n=n.parentElement; return n; };
    const b=[...document.querySelectorAll('[data-fillbuy]')].map(ligne).flatMap(n=>[...n.querySelectorAll('button')]).filter(x=>/C'est [çc]a/i.test(x.innerText||''));
    // La ligne touchée : son texte à elle (l'article), sans celui de la suggestion — pour juger que LE MÊME article est désigné ensuite.
    if(!b.length) return null; const t=b[0].textContent.trim().slice(0,70), L=b[0].closest('[data-fillbuy-feuille]')?ligne([...document.querySelectorAll('[data-fillbuy]')].find(x=>ligne(x).contains(b[0]))):null;
    window.__article=L?(L.innerText||'').replace(b[0].innerText||'','').replace(/\s+/g,' ').trim():''; b[0].click(); return t;
  });
  dit(!!sugg, 'une suggestion d\'achat est proposée et cliquable', sugg||'aucune');
  // (1er janv.) Depuis le 30 déc. (v18-relier-unique), une proposition touchée n'écrit plus rien seule : elle ouvre LE tableau
  // « Relier un achat », l'achat déjà choisi à gauche, SON article désigné en face ; il touche l'article puis « Oui ». Les quatre
  // temps sont jugés : rien d'écrit avant son « Oui », le bon article désigné, la question sur CE couple, puis l'achat sur CETTE fiche.
  const lie=()=>pg.evaluate(()=>{ try{const n=JSON.parse(localStorage.getItem('vinted_annonce_numeros')||'{}');
    return Object.keys(n).filter(k=>n[k]&&n[k].buyFromId).map(k=>({k,achat:String(n[k].buyFromId),prix:String(n[k].buyPrice||''),titre:n[k].title||''})); }catch(_){return [];} });
  const attends=async(f,a)=>{ for(let i=0;i<75;i++){ const v=await pg.evaluate(f,a).catch(()=>null); if(v) return v; await pg.waitForTimeout(200); } return null; };
  const face=await attends(()=>{ const l=document.querySelector('[data-glisser-focus="1"] [data-glisser-ici]'); return l?{cle:l.getAttribute('data-glisser-ici'),texte:(l.innerText||'').replace(/\s+/g,' ').slice(0,80)}:null; });
  dit(!!face, '« C\'est ça » ouvre le tableau, l\'article désigné en face de l\'achat choisi', face?face.cle+' · '+face.texte:'aucun');
  const touche=await pg.evaluate(()=>window.__article||''), numT=(/N°\s?(\w+)/.exec(touche)||[])[1]||'', numF=(/N°\s?(\d+)/.exec(face?face.texte:'')||[])[1]||'';
  dit(!!numT && numT===numF, 'c\'est le MÊME article que la ligne touchée (par son N°)', `touché N°${numT||'?'} · désigné N°${numF||'?'}`);
  dit((await lie()).length===0, 'rien n\'est encore écrit avant son « Oui »');
  if(face) await pg.locator(`[data-glisser-ici="${face.cle}"]`).first().click({timeout:8000}).catch(()=>{});
  const q=await attends(()=>{ const e=document.querySelector('[data-glisser-question]'); return e&&e.getAttribute('data-glisser-question'); });
  dit(!!q && !!face && q.endsWith('>'+face.cle), 'la question porte sur CET achat et CET article', q||'aucune question');
  if(q) await pg.locator('[data-glisser-oui]').first().click({timeout:8000}).catch(()=>{});
  let ecrit=[]; for(let i=0;i<50&&!ecrit.length;i++){ ecrit=await lie(); if(!ecrit.length) await pg.waitForTimeout(200); }
  const e0=ecrit[0];
  dit(ecrit.length===1 && !!q && q===e0.achat+'>a:'+e0.k && parseFloat(e0.prix.replace(',','.'))>0, 'le prix d\'achat est écrit sur la paire, et sur elle seule', e0?`${e0.k} (${e0.titre}) ← ${e0.achat} · ${e0.prix} €`:'rien écrit');
  // ⚠️ PLUS DE CONTRÔLE « poussé dans le cloud » ICI. Depuis le durcissement du
  //    4 octobre, `cloudPush` sort d'emblée sans une VRAIE session cloisonnée
  //    (`if (!owner || !AUTH.session?.access_token || !CLOISONNE) return`). Ce
  //    banc rend l'app en ACCÈS DIRECT (`vrm_acces_direct`, sans session) : le
  //    push y est désactivé PAR CONCEPTION. Exiger un POST ici ne mesurerait plus
  //    l'app, mais l'absence de session du banc — un contrôle qui ne peut JAMAIS
  //    passer est aussi trompeur qu'un qui ne peut jamais échouer. Le prix est
  //    bien écrit (contrôle au-dessus) ; la synchro cloud, gardée par la session,
  //    est prouvée par `demarrage.cjs` (qui en simule une). §6.3 dans l'autre sens.
  console.log('    (synchro cloud gardée par la session — hors accès direct ; voir demarrage.cjs)');
  dit(errs.length===0, 'aucune erreur d\'app', errs.slice(0,2).join(' | '));
  await b.close(); srv.close();
  console.log(ko?('\n'+ko+' controle(s) non conforme(s).'):'\nLa saisie en serie fonctionne.');
  process.exit(ko?1:0);
})();
