// Le RETRAIT d'un colis, rendu sur les vraies données (copie du 6 septembre).
// Ce que ça prouve, qu'aucun audit statique ne peut voir :
//   • chaque colis à retirer porte un lien, et ce lien mène à SA conversation
//     (l'identifiant de la commande, pas un titre) ;
//   • les colis « non réclamés » sont affichés avec leur montant ;
//   • rien ne les annonce comme une perte.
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
const sc=require('./_scenario-colis.cjs');
const FX=f=>JSON.parse(fs.readFileSync(path.join(SC,'fx',f+'.json'),'utf8'));
const FXok=f=>{try{return FX(f);}catch(_){return [];}};
const present=sc.present(SC);
// ⚠️ fx/ absent : 3 colis au relais (MÊME compte, aucun code en base → le compte
// doit être nommé UNE fois, §7) + 2 commandes finalisées que le préparateur de
// ce banc transforme en « non réclamées ». conversation_id en UUID (le lien doit
// y mener, entier — §6.3), prix et date portés (chaque carte les montre).
const purchSc = present ? [] : [
  sc.lignePurch(sc.UID[0], [
    sc.ordre({tx:9001, conv:sc.uuid(11), titre:'Nike Air Max 1',  prix:55, statut:sc.STATUT_RELAIS}),
    sc.ordre({tx:9002, conv:sc.uuid(12), titre:'New Balance 550', prix:70, statut:sc.STATUT_RELAIS}),
    sc.ordre({tx:9003, conv:sc.uuid(13), titre:'Asics Gel 1130',  prix:48, statut:sc.STATUT_RELAIS}),
    sc.ordre({tx:9101, conv:sc.uuid(14), titre:'Puma Suede',      prix:30, statut:sc.STATUT_FINAL, dateMs:sc.NOW-20*86400e3}),
  ]),
  sc.lignePurch(sc.UID[1], [
    sc.ordre({tx:9102, conv:sc.uuid(15), titre:'Reebok Club C',   prix:35, statut:sc.STATUT_FINAL, dateMs:sc.NOW-22*86400e3}),
  ]),
];
const main=present?FX('main'):sc.ligneMain(), accounts=present?FX('accounts'):sc.comptes(), txn=present?FX('txn'):[]; const purch=present?FX('purch'):purchSc;
const rows=[...FXok('sold'),...purch,...dressingsDuJour(FXok('listings')),...FXok('inbox')];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0]; if(f==='/'||!path.extname(f))f='/index.html';
  const p=path.join(DIST,f); if(!fs.existsSync(p)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); r.end(fs.readFileSync(p));});
const PORT_BANC = Number(process.env.BANC_PORT) || 4383;
srv.listen(PORT_BANC);
// Ce que la VRAIE base contient, calculé ici pour comparer à l'écran.
const AT=(s)=>/d[ée]pos[ée]/i.test(s||'')&&/point\s+relais|bureau\s+de\s+poste/i.test(s||'');
// ⚠️ LE COMPTE VIENT DE L'IDENTIFIANT DE LIGNE, PAS DE LA COMMANDE. Mesuré :
// une commande Vinted moissonnée ne porte AUCUN champ de compte — c'est
// `harvest_{uid}_orders_purchased` qui le dit. Mon premier jet lisait
// `o.account || o.uid` : toujours vide, donc un Set de [''] de taille 1 — le
// banc annonçait « sur 1 compte(s) » en ne mesurant rien du tout. §6 : vérifier
// le NOM et la FORME du champ avant de conclure.
const uidDe=(id)=>(/^harvest_([^_]+)_/.exec(id||'')||[])[1]||'';
// ── CE QUE JULIEN A DÉJÀ TRANCHÉ, ET QUE LA BASE PORTE ────────────────────
// ⚠️ Mesuré sur la copie du 5 octobre : 5 achats « déposé en point relais »,
// l'app en montre 3 — et elle a raison. Les deux autres sont des décisions
// RANGÉES dans la base : l'un est coché « récupéré » par lui
// (`vinted_pickup_done`, depuis juillet), l'autre est sur un compte qui n'est
// plus lié (aucune ligne `vinted_accounts`, le compte supprimé — « ne plus lui
// en parler », §5). Un compte masqué ne compte plus nulle part non plus
// (`buysBase`). Le banc comptait ces cinq comme « à retirer » et réclamait une
// porte pour des colis que l'app ne doit PAS lui montrer : un faux rouge, qui
// à force fait cesser de lire les vrais. On compte donc ce qu'il a encore à
// faire — la porte reste exigée pour CHACUN de ceux-là.
const M0=((main.find(r=>r.id==='main')||{}).data)||{};
const comptesLies=new Set(accounts.map(a=>String(a.vinted_user_id||'')).filter(Boolean));
const comptesMasques=new Set((M0.vinted_accounts_hidden||[]).map(String));
const dejaRetires=M0.vinted_pickup_done||{};
const visible=(o)=>comptesLies.has(o.__uid)&&!comptesMasques.has(o.__uid);
// ── LES COLIS « NON RÉCLAMÉS », PRÉPARÉS EN MÉMOIRE ──────────────────────
// ⚠️ LA VRAIE BASE N'EN PORTE PLUS. Le 6 septembre elle en avait trois
// (84,94 €) ; sur la copie du 5 octobre, 0 achat dans cet état (le seul
// « non réclamée » restant est une VENTE, sur un compte masqué). Le bloc
// « N colis sont repartis » ne se rendait donc pas, et les contrôles 3)
// mesuraient l'ABSENCE de la situation, pas la règle.
// On la PRÉPARE ici, en mémoire (aucun fichier écrit, aucune donnée inventée) :
// l'achat finalisé le plus récent de chacun de ses comptes liés et visibles,
// les trois plus récents, passés au texte EXACT que Vinted écrit (relu dans
// la base quand elle le porte encore). Ni un transfert entre ses comptes
// (transaction aussi vendue, titre « nXXX ») — l'app les écarte des achats.
// Si une copie future en porte de vrais, on les prend tels quels.
const NR_RE=/non r[ée]clam/i;
const ordresDe=(r)=>(((r.data||{}).payload||{}).my_orders||[]);
const STATUT_NR=(()=>{ for(const r of rows) for(const o of ordresDe(r)) if(NR_RE.test(o.status||'')) return o.status;
  return "Commande non réclamée - Retournée à l'expéditeur.rice"; })();
const venduesTx=new Set(); rows.filter(r=>/_orders_sold$/.test(r.id)).forEach(r=>ordresDe(r).forEach(o=>venduesTx.add(String(o.transaction_id))));
let nrPrepares=0;
if(!purch.some(r=>visible({__uid:uidDe(r.id)})&&ordresDe(r).some(o=>NR_RE.test(o.status||'')))){
  const parCompte=new Map();
  purch.forEach(r=>{ const uid=uidDe(r.id); if(!visible({__uid:uid})) return;
    ordresDe(r).forEach(o=>{ if(!/finalis/i.test(o.status||'')||!o.conversation_id) return;
      if(venduesTx.has(String(o.transaction_id))||/\bn\s?\d{3,4}\b/i.test(o.title||'')) return;
      const b=parCompte.get(uid); if(!b||new Date(o.date)>new Date(b.date)) parCompte.set(uid,o); }); });
  [...parCompte.values()].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,3)
    .forEach(o=>{ o.status=STATUT_NR; nrPrepares++; });   // mute la ligne SERVIE (même objet)
}
const cmds=[]; purch.forEach(r=>{ const uid=uidDe(r.id);
  ordresDe(r).forEach(o=>cmds.push(Object.assign({__uid:uid}, o))); });
const aRetirer=cmds.filter(o=>AT(o.status)&&visible(o)&&!dejaRetires[String(o.transaction_id)]);
const nonRecl=cmds.filter(o=>NR_RE.test(o.status||'')&&visible(o));
// Les codes DEJA en base (panel_colis_relais) : un colis qui en a un n'attend
// plus rien, donc il n'appelle aucune consigne de connexion.
let codes={}; try { const pr=main.find(r=>r.id==='panel_colis_relais'); const d=(pr&&pr.data)||{};
  for(const k in d) if(d[k]&&d[k].code) codes[k]=1; } catch(_){}
const totNR=nonRecl.reduce((t,o)=>t+parseFloat(String((o.price&&o.price.amount)||0)||0),0);
let ko=0; const dit=(c,m,d)=>{if(!c)ko++;console.log((c?'OK  ':'KO  ')+m+(d?' — '+d:''));};
(async()=>{
  console.log('base servie : '+aRetirer.length+' colis a retirer · '+nonRecl.length+' non reclames ('+totNR.toFixed(2)+' EUR'+(nrPrepares?', prepares en memoire':'')+')');
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--no-sandbox','--no-proxy-server']});
  const pg=await b.newPage({viewport:{width:1512,height:950}});
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('vrm_acces_direct','1');}catch(_){}});
  await pg.route('**/rest/v1/**',route=>{const u=metaVersData(route.request().url());
    const j=d=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(d)});
    if(route.request().method()!=='GET') return j([]);
    if(/select=owner/.test(u)) return route.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"m":1}'});
    if(/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    if(/id=eq\.main/.test(u)) return j(main);
    if(/transaction->>id/.test(u)) return j(txn);
    const eq=/id=eq\.([^&]*)/.exec(u); if(eq){const k=decodeURIComponent(eq[1]);return j(rows.filter(r=>r.id===k));}
    const m=/id=like\.([^&]*)/.exec(u); if(m){const pat=decodeURIComponent(m[1]).replace(/[*%]/g,'.*');const re=new RegExp('^'+pat+'$');return j(rows.filter(r=>re.test(r.id)));}
    return j([]);});
  await pg.route('**/api/**',r2=>r2.fulfill({status:200,contentType:'application/json',body:'{"pret":true,"devices":1}'}));
  await pg.goto('http://localhost:'+PORT_BANC+'/?tab=cat_achats',{waitUntil:'domcontentloaded'});
  await pg.waitForTimeout(4000);
  await pg.screenshot({path:SC+'/z-retrait.png',fullPage:true});
  // ⚠️ (17 oct.) Le prix et la date de chaque colis vivent dans un repli
  //    « Détails de l'achat » (refonte du 16 octobre) : fermé, il est absent
  //    d'`innerText`. On OUVRE chaque repli avant de lire — exactement le geste
  //    de Julien — et le contrôle 5 ter reste le même (une ligne prix+date par
  //    carte, jamais un 0 inventé).
  await pg.evaluate(()=>{ document.querySelectorAll('details.vrm-pickup-details').forEach(d=>{ d.open=true; }); });
  await pg.waitForTimeout(300);
  const v=await pg.evaluate(()=>{
    const liens=[...document.querySelectorAll('a[href*="/inbox/"]')].map(a=>({h:a.getAttribute('href'),t:(a.innerText||'').trim()}));
    return {liens, txt:document.body.innerText||''};
  });
  // 1) une porte par colis a retirer
  // ⚠️ On reconnaît le lien par ce qu'il FAIT (ouvrir la conversation), pas par
  // une formule exacte : le libellé a changé pour dire ce que ça rapporte
  // (« le code revient ici »), et le banc mesurait alors 3 liens sur 6.
  // ⚠️ ET CHAQUE COLIS A LA SIENNE — on ne compte plus les liens en vrac. Le
  // bloc « non réclamés » porte lui aussi des « Ouvrir la conversation » : un
  // total `liens >= colis` passait au vert avec les portes des colis REPARTIS,
  // même si celles des colis à retirer avaient disparu. On exige, colis par
  // colis, un lien vers SA conversation (son identifiant, jamais un titre).
  const idDuLien=(h)=>decodeURIComponent(String((/inbox\/([^/?#]+)/.exec(h||'')||[])[1]));
  const codeLiens=v.liens.filter(l=>/conversation|code de retrait/i.test(l.t));
  const portes=new Set(codeLiens.map(l=>idDuLien(l.h)));
  const sansPorte=aRetirer.filter(o=>!portes.has(String(o.conversation_id)));
  dit(sansPorte.length===0,
    'chaque colis a retirer offre une porte vers son code',
    (aRetirer.length-sansPorte.length)+' colis sur '+aRetirer.length+' ont un lien vers leur conversation'
      +(sansPorte.length?' — sans porte : '+sansPorte.map(o=>String(o.title||'').slice(0,20)).join(', '):''));
  // 2) chaque lien porte un VRAI identifiant de conversation de la base
  const convs=new Set(aRetirer.concat(nonRecl).map(o=>String(o.conversation_id)));
  // ⚠️ L'IDENTIFIANT ENTIER, PAS SES PREMIERS CHIFFRES. Mesuré sur la copie du
  // 5 octobre : 232 des 236 achats finalisés portent un `conversation_id` en
  // UUID (forme « xxxxxxxx-xxxx-… »). `/inbox\/(\d+)/` n'en lisait que les premiers chiffres et
  // aurait déclaré « inventée » la vraie conversation (§6.3 : le banc lit la
  // FORME réelle). On compare l'identifiant complet, chiffres ou UUID.
  const inconnus=v.liens.filter(l=>!convs.has(idDuLien(l.h)));
  dit(inconnus.length===0, 'aucun lien ne pointe vers une conversation inventee',
    inconnus.slice(0,2).map(x=>x.h).join(' '));
  // 3) les colis non reclames sont dits, avec leur montant
  const attendu=totNR.toFixed(2).replace('.',',')+' €';
  dit(v.txt.includes(attendu), 'le montant des colis non reclames est affiche', attendu);
  dit(new RegExp(nonRecl.length+' colis (sont repartis|est reparti)').test(v.txt),
    'ils sont annonces par leur nombre', nonRecl.length+'');
  nonRecl.forEach(o=>dit(v.txt.includes(String(o.title||'').slice(0,20)),
    'la paire « '+String(o.title||'').slice(0,26)+' » est nommee'));
  // 4) on n'annonce pas une perte qu'on ne sait pas prouver
  dit(!/perdu|perte/i.test(v.txt), "aucun ecran n'annonce une perte non prouvee");
  dit(/a verifier|à vérifier/i.test(v.txt), 'le montant est presente « a verifier »');
  dit(errs.length===0, "aucune erreur d'app", errs.slice(0,2).join(' | '));

  // ── 5. MA JOURNÉE DIT SUR QUEL COMPTE SE CONNECTER ────────────────────────
  // L'extension va chercher les codes toute seule (`capterRetraits`), mais
  // seulement pour le compte connecte dans l'onglet. « Passe sur Vinted avec le
  // bon compte » sans dire lequel est une consigne qu'on ne peut pas suivre :
  // il en a NEUF. Rendu avec les vraies donnees (§26 : un bloc conditionnel ne
  // compte que RENDU).
  await pg.goto('http://localhost:'+PORT_BANC+'/?tab=journee',{waitUntil:'domcontentloaded'});
  await pg.waitForTimeout(4000);
  await pg.screenshot({path:SC+'/z-retrait-journee.png',fullPage:true});
  // ⚠️ (17 oct.) Ma journée ne déroule plus « Retirer N colis — … » : la barre
  //    du quotidien porte une tuile `data-tuile="retirer"` dont `data-n` est le
  //    nombre et le TITRE (l'infobulle) la phrase que l'app calcule
  //    (`tuiles.retirer.sub`, la même qu'avant). On lit les deux, rien n'est
  //    déduit ; « — » (pas su) donne `data-n` vide, donc aucun nombre.
  const tuileRetirer=async(p)=>p.evaluate(()=>{ const t=document.querySelector('[data-tuile="retirer"]');
    if(!t) return null; const n=t.getAttribute('data-n'); return { n: n===''||n==null ? null : Number(n), sub: t.getAttribute('title')||'' }; });
  const tj=await tuileRetirer(pg);
  const j2=await pg.evaluate(()=>document.body.innerText||'');
  // ⚠️ LE CONTROLE SE DECLENCHE SUR LA DONNEE, PAS SUR LA FORMULE. Premiere
  // version : « si la phrase parle d'attendre un code, alors elle doit nommer un
  // compte ». Sur le code d'AVANT, la phrase etait autre — la condition tombait
  // a faux et le banc annoncait « rien a nommer », donc VERT sur le defaut
  // qu'il devait attraper. C'est la base qui decide : s'il existe un colis sans
  // code, la ligne DOIT nommer un compte, quelle que soit la formulation.
  const logins=[...new Set(accounts.map(a=>String(a.login||'')).filter(Boolean))];
  const ligne=(tj&&tj.sub)||'';
  const sansCode=aRetirer.filter(o=>!codes[String(o.transaction_id||'')]);
  console.log('base servie : '+sansCode.length+' colis sans code, sur '
    +[...new Set(sansCode.map(o=>o.__uid).filter(Boolean))].length+' compte(s)');
  if(sansCode.length===0){ console.log('--  (aucun colis sans code dans ces fixtures)'); }
  else {
    dit(!!(tj && tj.n > 0), 'Ma journee annonce les colis a retirer', tj ? 'tuile « À retirer » : '+(tj.n==null?'—':tj.n) : 'aucune tuile « À retirer »');
    dit(!/Ouvre la conversation UNE fois/.test(j2),
      "et ne reclame plus d'ouvrir chaque conversation",
      "l'extension va les chercher toute seule depuis le 27 aout");
    dit(logins.some(l=>ligne.includes(l)),
      'elle NOMME le compte sur lequel se connecter',
      ligne.replace(/\n/g,' · ').slice(0,120));
  }

  // ── 5 bis. LE COMPTE EST NOMMÉ UNE FOIS, PAS SUR CHAQUE LIGNE ────────────
  // Il a NEUF comptes et l'extension ne travaille que pour celui qui est
  // connecté dans l'onglet : savoir lequel est indispensable, et ça ne se perd
  // jamais. Mais vu en capture le 8 septembre, sur l'écran Achats :
  // « compte vendeurx_c » écrit CINQ fois, sous cinq titres différents,
  // alors que les cinq colis sont sur ce compte-là. C'est §7 mot pour mot.
  //
  // ⚠️ LA BASE DÉCLENCHE, PAS LA FORMULATION. Deux exigences, et elles
  // s'opposent — c'est ce qui rend le contrôle utile :
  //   • le compte doit apparaître AU MOINS une fois (jamais perdu) ;
  //   • et pas une fois par colis quand ils sont tous sur le même.
  // Un contrôle qui n'aurait que la première serait vert sur le défaut.
  {
    const comptes = [...new Set(sansCode.map(o => o.__uid).filter(Boolean))];
    // ⚠️ LA FENÊTRE S'ARRÊTE À LA FIN DU BLOC. Premier jet : 1 400 caractères à
    // partir de « Point relais » — ça débordait sur le bandeau voisin « 2
    // comptes Vinted ne reçoivent aucun email — vendeurx_a, vendeurx_k », et le
    // banc y trouvait un login qui n'a rien à voir avec ce groupe.
    // ⚠️ ET L'ANCRE « Point relais » NE SE TROUVAIT PLUS : l'étiquette du
    // groupe est en `text-transform: uppercase`, et `innerText` rend
    // « POINT RELAIS ». Le bloc était VIDE, le banc imprimait « 0 colis » et
    // sautait les deux exigences : un contrôle qui ne pouvait plus échouer.
    // Mêmes bornes qu'au 5 ter, qui avait déjà payé ce piège : l'en-tête
    // « colis à retirer » et le pied « Coche ✓ quand tu l… ».
    const dep = v.txt.indexOf('colis à retirer');
    const suite = dep < 0 ? -1 : v.txt.indexOf('Coche \u2713 quand tu l', dep);
    const bloc = dep < 0 ? '' : v.txt.slice(dep, suite > 0 ? suite : dep + 1400);
    // ⚠️ ET C'EST LE GROUPE QUI COMPTE, PAS L'ENSEMBLE. Mesuré : les 6 colis
    // sans code sont sur DEUX comptes, mais la liste se groupe par point
    // relais — et le groupe « Point relais à confirmer » en porte 5, tous sur
    // le même. Poser la condition sur l'ensemble ne l'aurait jamais déclenchée.
    // On lit donc ce que le bloc RENDU contient.
    const vus = {};
    for (const a of accounts) { const l = String(a.login || ''); if (!l) continue;
      const n = bloc.split(l).length - 1; if (n > 0) vus[l] = n; }
    const noms = Object.keys(vus);
    // ⚠️ ON COMPTE LES FICHES PAR CE QU'ELLES OFFRENT (une porte vers le code),
    // pas par une formule exacte : le libellé est passé de « Ouvrir la
    // conversation » à « Voir mon code de retrait » pour qu'un novice sache ce
    // qu'il obtient (§6.5). Un ancre figé aurait rendu ce contrôle INERTE.
    const CTA = /Ouvrir la conversation|Voir (?:mon code|le QR) de retrait/g;
    const nColis = (bloc.match(CTA) || []).length;
    console.log(`    bloc « point relais » : ${nColis} colis · comptes nommés ${noms.length ? noms.map(l => `${l}\u00d7${vus[l]}`).join(', ') : '(aucun)'}`);
    if (nColis > 1) {
      dit(noms.length >= 1, "l'écran Achats nomme le compte sur lequel se connecter",
        "il en a neuf, et l'extension ne travaille que pour celui de l'onglet");
      // Groupe uniforme (un seul compte nommé) ⇒ la phrase est celle du GROUPE :
      // une fois. Groupe mixte ⇒ chaque ligne distingue, la répétition est due.
      if (noms.length === 1) dit(vus[noms[0]] === 1,
        "et il ne le répète pas sur chaque colis du même compte",
        `« ${noms[0]} » écrit ${vus[noms[0]]} fois pour ${nColis} colis, tous sur ce compte`);
    }
  }

  // ── 5 ter. CHAQUE COLIS À RETIRER PORTE SON PRIX ET SA DATE ───────────────
  // « Il manque des infos utiles » (Julien, 23 sept.) : la commande Vinted
  // PORTE le prix et la date (§5 retrait : transaction_id, date, titre, prix,
  // statut), et les cartes « à retirer » n'en montraient AUCUN. Même source et
  // même format que le bloc « repartis chez leurs vendeurs » (§11 :
  // montantCommande + o.date). La BASE déclenche : s'il y a des cartes à
  // retirer, chacune porte son prix et sa date — jamais un 0 inventé (la ligne
  // s'omet quand le prix manque). On lit le bloc RENDU, jamais une formule
  // (§6.5). Le « € » et « commandé le » n'existent nulle part ailleurs dans ce
  // bloc, donc les compter, c'est compter les cartes enrichies.
  // ⚠️ On borne la section « à retirer » par deux marqueurs FIABLES — l'en-tête
  // « colis à retirer » et le pied « Coche ✓ quand tu l… » — et non par
  // « Point relais » : le groupe s'affiche « à retirer en point relais » (p
  // minuscule) quand la conversation ne donne pas de nom, donc un indexOf
  // sensible à la casse rendait le bloc VIDE et le contrôle ne pouvait jamais
  // échouer (le piège du DIST absolu, en petit). Le bloc « repartis » est APRÈS
  // ce pied, donc son « commandé il y a » ne compte pas ici.
  {
    const dep2 = v.txt.indexOf('colis à retirer');
    const suite2 = dep2 < 0 ? -1 : v.txt.indexOf('Coche ✓ quand tu l', dep2);
    const bloc2 = dep2 < 0 ? '' : v.txt.slice(dep2, suite2 > 0 ? suite2 : dep2 + 1600);
    // Même ancre stable qu'au 5bis : une porte vers le code par fiche.
    const nCartes = (bloc2.match(/Ouvrir la conversation|Voir (?:mon code|le QR) de retrait/g) || []).length;
    // « <prix> € · commandé le <date> » : la forme EXACTE de la ligne ajoutée,
    // portée par montantCommande + o.date (§11). Unique à ce bloc.
    const nPrixDate = (bloc2.match(/€ · command[ée] le /g) || []).length;
    console.log(`    bloc « à retirer » : ${nCartes} carte(s) · ${nPrixDate} prix+date`);
    if (nCartes > 0) {
      dit(nPrixDate === nCartes,
        'chaque colis à retirer porte son prix ET sa date de commande',
        nPrixDate + ' prix+date pour ' + nCartes + ' carte(s)');
    }
  }

  // ── 6. LES TROIS ÉCRANS DISENT LE MÊME NOMBRE ─────────────────────────────
  // Mesuré le 7 septembre : le tableau de bord annonçait « 1 colis à retirer »
  // pendant que Ma journée en comptait 5. Cause : le centre de notifications
  // RECALCULAIT la règle et sa version ne voyait que les colis venus d'un email
  // transporteur — les colis « déposés en point relais » vus côté Vinted
  // n'apparaissaient nulle part sur cet écran (§5.43 : un colis caché est un
  // colis perdu). `pickupUnion` publie maintenant, le tableau de bord consomme.
  const nombres = {};
  // ⚠️ (17 oct.) Le tableau de bord (`?tab=dashboard`) est devenu l'écran
  //    Statistiques et ne déroule plus aucune action ; la cloche ne s'ouvre
  //    plus. L'écran qui rend `notifItems` (la règle publiée par `pickupUnion`)
  //    est le COLLECTIF, sa liste « À faire ». On y lit le nombre que la ligne
  //    PORTE (`data-n`, le total) — sa phrase peut commencer par les colis
  //    « avec code » seulement. Ma journée : la tuile, `data-n`.
  // (17 oct.) Collectif retiré : Achats et Ma journée sont les deux voix.
  const ECRANS = ['cat_achats','journee'];
  for (const t of ECRANS) {
    await pg.goto('http://localhost:'+PORT_BANC+'/?tab='+t,{waitUntil:'domcontentloaded'});
    await pg.waitForTimeout(5000);
    if (t === 'journee') { const x = await tuileRetirer(pg); if (x && x.n != null && x.n > 0) nombres[t] = x.n; continue; }
    if (t === 'collectif') {
      const n = await pg.evaluate(()=>{ const b=[...document.querySelectorAll('[data-action-tab="cat_achats"]')].find(e=>/colis à retirer/.test(e.innerText||''));
        return b ? Number(b.getAttribute('data-action-n')) : null; });
      if (Number.isFinite(n) && n > 0) nombres[t] = n; continue;
    }
    // (2 nov., colis clair) Colis → « À retirer » porte son nombre sur le sélecteur.
    const nSel = await pg.evaluate(()=>{ const e=document.querySelector('[data-colis-onglet-choix="retirer"]'); return e ? Number(e.getAttribute('data-colis-onglet-n')) : null; });
    if (Number.isFinite(nSel) && nSel > 0) { nombres[t] = nSel; continue; }
    const txt = await pg.evaluate(()=>document.body.innerText||'');
    const m = /(\d+)\s+colis à retirer/.exec(txt) || /Retirer\s+(\d+)\s+colis/.exec(txt);
    if (m) nombres[t] = Number(m[1]);
  }
  // ⚠️ ET LES TROIS DOIVENT PARLER. Premier jet : « tous ceux qui annoncent un
  // nombre disent le meme » — sur le code d'avant le tableau de bord n'affichait
  // AUCUNE ligne, la comparaison portait sur deux ecrans et passait au VERT sur
  // le defaut a attraper. Un ecran muet sur un colis, c'est justement le
  // probleme (§5.43). C'est la BASE qui declenche, comme au point 5.
  const vus = Object.values(nombres);
  const detail = ECRANS.map(k=>k+'='+(k in nombres?nombres[k]:'(muet)')).join(' · ');
  if (aRetirer.length === 0) { console.log('--  (aucun colis a retirer dans ces fixtures)'); }
  else {
    dit(vus.length === ECRANS.length, 'les DEUX ecrans annoncent le colis a retirer', detail);
    dit(new Set(vus).size === 1,
      'et ils annoncent le MEME nombre', detail);
  }

  await b.close(); srv.close();
  console.log(ko?('\n'+ko+' controle(s) non conforme(s).'):'\nLe retrait a toujours une porte, et rien ne repart en silence.');
  process.exit(ko?1:0);
})();
