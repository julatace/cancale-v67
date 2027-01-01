// BANC de rendu du formulaire « Vendre sur eBay » (EbayPublier), EXÉCUTÉ dans un
// vrai navigateur avec un eBay CONNECTÉ simulé (§4.10). On publie EN CHOISISSANT
// une paire (ses photos captées partent toutes seules — plus AUCUN lien à coller,
// demande de Julien), on choisit le MODE DE LIVRAISON, et eBay vérifie avant de
// publier. La logique d'envoi est couverte par ebay-write.cjs / ebay-api.cjs ;
// ici c'est le RENDU + le flux « comme dans l'app ».
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json' };
const srv = http.createServer((q,r)=>{ let f=q.url.split('?')[0]; if(f==='/'||!path.extname(f))f='/index.html'; const p=path.join(DIST,f); if(!fs.existsSync(p)){r.writeHead(404);return r.end();} r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); r.end(fs.readFileSync(p)); });
const PORT = Number(process.env.PORT) || 4331;
srv.listen(PORT);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=','base64');
// La paire à vendre : sa fiche numéro (localStorage) + ses photos captées (base).
// Deux paires numérotées : la 401 est EN LIGNE, la 402 est VENDUE (annonce
// fermée). Le sélecteur ne doit proposer QUE la 401 (plainte de Julien).
const NUMS = {
  '7000000111': { numero:'401', title:'Nike Air Max 1 Aquatone Bleu Taille 44', photo:'https://img.example/cover.jpg', numberedAt: Date.now() },
  '7000000222': { numero:'402', title:'Adidas Samba OG Blanc Taille 43', photo:'https://img.example/covb.jpg', numberedAt: Date.now() },
};
const DETAILS = { '7000000111': { description:'Basket Nike', photos:['https://img.example/1.jpg','https://img.example/2.jpg','https://img.example/3.jpg'] } };
const ACCOUNTS = [{ vinted_user_id:'900001', login:'moi' }];
// Annonces captées : 111 active (is_closed=false), 222 fermée (vendue).
// Un dressing capté porte TOUJOURS sa date (`storeHarvest` la pose) : sans elle,
// la règle « en ligne » (11 octobre) ne peut pas dire de quand date la lecture,
// et la paire passe « à confirmer » (§6.3 : servir la forme réelle).
const LISTINGS = { data:{ capturedAt: new Date().toISOString(), payload:{ items:[ { id:'7000000111', is_closed:false, nPhotos:9, status:'Neuf sans étiquette', price:{ amount:'87.0', currency_code:'EUR' } }, { id:'7000000222', is_closed:true } ] } } };
// (17 oct.) Le COFFRE de l'annonce : la marque telle que Vinted l'a enregistrée
// (le dressing ne la porte pas — mesuré chez Julien : 0 sur 271).
// (1er janv. 2027) Identifiants CHIFFRÉS (comme les vrais) et lecture par clé (`id=in.(coffre_{uid}_{id})`) : depuis le 27 déc.
//  (vers-ebay, `lireCoffreDe`) l'app ne parcourt plus tout le coffre — l'ancienne forme (`u1`, `like.coffre_`) n'était plus demandée.
const COFFRE = [{ id:'coffre_900001_7000000111', brand:'Nike', etat:'Neuf sans étiquette', size:'44', desc:'' }];
let ko = 0; const dit = (c,m,d)=>{ if(!c)ko++; console.log((c?'✅ ':'❌ ')+m+(d?' — '+d:'')); };
// Ce qui part vers /api/ebay (le corps exact), et l'avertissement servi à la demande.
const envoisEbay = []; let avertir = false;
(async()=>{
  const b = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium', args:['--use-angle=swiftshader','--no-sandbox','--no-proxy-server'] });
  // (11 nov., ebay-rouges) La langue de Julien, posée : depuis la traduction, l'app suit celle du navigateur.
  const pg = await b.newPage({ viewport:{ width:390, height:1500 }, locale:'fr-FR' });
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(([nums]) => { try{ localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['401','402'])); }catch(_){}}, [NUMS]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r)=>{ const t=r.request().resourceType(); if(t==='image') return r.fulfill({status:200,contentType:'image/png',body:PNG}); if(t==='media'||t==='font') return r.abort(); return r.continue(); });
  await pg.route('**/rest/v1/**', route=>{ const u=metaVersData(route.request().url()); const j=d=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(d)});
    if(/select=owner/.test(u)) return route.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"m":1}'});
    if(/\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if(/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(u, DETAILS));
    if(/id=eq\.harvest_900001_listings/.test(u)) return j([LISTINGS]);
    if(/id=(like\.coffre\\?_|in\.\(coffre_)/.test(u)) return j(COFFRE);
    // (11 nov., ebay-rouges) LE REGISTRE DES COMPTES eBAY, dans sa forme réelle
    // (`select=comptes:data->comptes`) : depuis le 8 nov. (plateformes affichées), eBay
    // n'est montré qu'à un vendeur dont le registre PROUVE un compte relié (le compte
    // « implicite » ne prouve rien). Sans lui, le banc décrivait un eBay « connecté »
    // que l'app ne pouvait pas croire : les liens `site=ebay` retombaient sur « Tous ».
    if(/id=eq\.ebay_comptes/.test(u)) return j([{ comptes: [{ principal:true, pseudo:'vendeur_banc', type:'particulier', site:'FR' }] }]);
    return j([]); });
  await pg.route('**/api/**', r2=>r2.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  // IA de rédaction (api/ai) : disponible, et renvoie un titre optimisé.
  await pg.route('**/api/ai**', route=>{ const req=route.request(); const j=d=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)});
    if(req.method()!=='POST') return j({ ok:true, ready:true });
    return j({ ok:true, title:'Nike Air Max 1 Aquatone bleu T44 — très bon état', desc:'Sneakers Nike Air Max 1, coloris Aquatone.', why:'Titre optimisé pour la recherche eBay.' }); });
  // ⚠️ enregistré APRÈS le catch-all → Playwright le prend en PREMIER (§6.6).
  await pg.route('**/api/ebay**', route=>{ const req=route.request(); const j=d=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)});
    if(req.method()!=='POST') return j({ ready:true, canConsent:true });
    let body={}; try{ body=JSON.parse(req.postData()||'{}'); }catch(_){}
    envoisEbay.push(body);
    if(body.action==='status') return j({ ok:true, connected:true });
    // (9 octobre) La vérification à blanc rend les frais par nom, et — quand le
    // banc le demande — un avertissement d'eBay (une catégorie sans offres).
    if(body.action==='pubverify') return j({ ok:true, fees:'0.35', frais:{ total:0.35, parNom:{ ListingFee:0.35 } }, avertissements: avertir ? ['Les offres ne sont pas disponibles dans cette catégorie (message inventé).'] : [] });
    // (11 octobre, revue — tour 3) Publiée AVEC une règle : la route relit le
    // seuil (66 €) mais eBay ne montre pas si les offres sont activées
    // (`verifie:null` AVEC une lecture — la forme réelle de la route).
    if(body.action==='publish') return j({ ok:true, itemId:'110000000001', url:'https://www.ebay.fr/itm/110000000001', sku:'VRM-401', compte:'', avertissements:[],
      ...((body.item && body.item.offre) ? { offre: { envoyee:{ accepte: body.item.offre.accepte, refuse: null }, verifie: null, lecture: { lu:true, offresActives:null, accepte: body.item.offre.accepte, refuse:null, devise:'EUR', prix:74, offresFaites:null, lueA: Date.now() }, range: true } } : {}) });
    if(body.action==='pubinfo'){ const cid = body.categoryId || '15709';
      return j({ ok:true, categorie:{ categoryId:cid, suggeree:{ categoryId:'15709', categoryName:'Baskets' } },
      categories:[{categoryId:'15709',categoryName:'Baskets'},{categoryId:'93427',categoryName:'Chaussures de sport'},{categoryId:'3034',categoryName:'Chaussures ville'}],
      // les états qu'eBay autorise pour CETTE catégorie (Sell Metadata)
      conditions:[{id:'1000',label:'Neuf'},{id:'1500',label:'Neuf sans emballage'},{id:'3000',label:"D'occasion"}],
      // eBay renvoie chaque caractéristique AVEC ses valeurs (la « même interface »).
      attributs:[
        { nom:'Marque', requis:true, mode:'SELECTION_ONLY', valeurs:['Nike','Adidas','New Balance','Salomon','Autry','Puma','Asics','Reebok','Vans','Converse','Jordan','Yeezy','Veja','Hoka','On','Mizuno'] },
        { nom:'Pointure EU', requis:true, mode:'SELECTION_ONLY', valeurs:['42','43','44','45'] },
        { nom:'Couleur', requis:true, mode:'FREE_TEXT', valeurs:[] },
        { nom:'Département', requis:true, mode:'SELECTION_ONLY', valeurs:['Homme','Femme','Enfant'] },
        { nom:'Style', requis:false, mode:'SELECTION_ONLY', valeurs:['Basket','Running','Ville'] },
        { nom:'Matière extérieure', requis:false, mode:'SELECTION_ONLY', valeurs:['Cuir','Textile','Synthétique'] },
      ],
      attributsObligatoires:['Marque','Pointure EU','Couleur','Département'] }); }
    if(body.action==='finances') return j({ ok:false, reason:'scope', error:'x' });
    return j({ ok:true }); });
  await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay`,{waitUntil:'domcontentloaded'});
  // (31 oct.) Attendre que l'espace eBay soit MONTÉ (sa rangée de sections), pas
  //  un délai fixe : la porte de session et le chargement prennent parfois plus
  //  de 2,5 s, et « Ventes », cherché le premier, tombait dans ce trou (§6.5).
  // (31 oct., navigation par tâche) Ventes, Annonces, Messages d'eBay sont les tâches
  //  filtrées sur eBay : on attend l'écran monté (sa rangée de filtres).
  await pg.waitForSelector('[data-tache]', { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1000);
  // ⚠️ 4 octobre — Julien : « il y a deux fois le bouton pour poster les
  //    paires ». Le publieur était monté dans « Annonces » ET dans « Compte
  //    eBay ». On COMPTE les boutons qui portent `data-poster="ebay"` sur les
  //    quatre sous-onglets (jamais un libellé, §6.5) : il en faut UN, dans
  //    « Annonces ». Sur le build d'avant : 2 (et aucun ne portait l'attribut).
  const parOnglet = {};
  // (16 oct.) Les sous-onglets eBay sont devenus Ventes · Annonces · Messages ·
  //  Offres · À traiter · Compte. Un onglet qu'on ne trouve pas laissait le banc
  //  sur « Annonces » : il y comptait le même bouton deux fois (faux rouge).
  //  Un onglet introuvable est maintenant un contrôle rouge, pas un silence.
  // (23 déc., navigation « comme Boursorama ») Offres est un ONGLET de la barre de l'espace eBay, plus un sous-onglet de Ventes.
  const introuvables = [];
  for (const nom of ['Ventes', 'Annonces', 'Messages', 'Offres', 'Compte']) {
    // (31 oct.) Chaque « sous-onglet » d'hier a son adresse : la tâche filtrée sur eBay
    //  (Ventes, Annonces, Messages). (31 oct., soir) Offres : le sous-onglet de Ventes · eBay ;
    //  Compte : le panneau « Comptes eBay » des Paramètres (l'ancien lien y mène).
    const URLS = { Ventes: '?tab=ventes&site=ebay', Annonces: '?tab=annonces&site=ebay', Messages: '?tab=messages&site=ebay', Offres: '?tab=plat_ebay&section=offres', Compte: '?tab=plat_ebay&section=compte' };
    try { await pg.goto(`http://localhost:${PORT}/${URLS[nom]}`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector(nom === 'Offres' ? `[data-barre-espace="ebay"] [data-n-onglet="offres"][aria-current="page"]` : nom === 'Compte' ? `[data-sous-ecran="ebay"]:not([hidden]) [data-ebay-compte-section]` : `[data-tache-site="ebay"]`, { timeout: 15000 }); await pg.waitForTimeout(1500); } catch (e) { introuvables.push(nom + ' (' + String(e && e.message).split('\n')[0].slice(0, 90) + ')'); }
    parOnglet[nom] = { n: (await pg.$$('[data-poster="ebay"]')).length, vendre: (await pg.$$('text=Vendre un article sur eBay')).length,
      titre: await pg.evaluate(() => /Publier sur eBay · connexion/.test(document.body.innerText)) };
  }
  // (11 nov., ebay-rouges) Le 6 nov., l'entrée est devenue UNE ligne « Vendre sur eBay » (elle remplace le
  //  gros bouton « Vendre un article sur eBay » ET « Publier une annonce Vinted sur eBay ») : le banc
  //  comptait un libellé disparu (0 partout). Il compte la RÈGLE, l'attribut `data-poster="ebay"` (§6.4).
  const total = Object.values(parOnglet).reduce((a, x) => a + x.n, 0);
  dit(!introuvables.length, 'le banc trouve chaque sous-onglet eBay', introuvables.join(', '));
  dit(total === 1 && parOnglet['Annonces'].n === 1, 'UN seul bouton pour mettre un article en vente, dans « Annonces »', JSON.stringify(Object.fromEntries(Object.entries(parOnglet).map(([k, v]) => [k, v.n]))));
  dit(parOnglet['Compte'].n === 0 && parOnglet['Compte'].vendre === 0 && !parOnglet['Compte'].titre, '« Compte eBay » ne porte plus ni le bouton ni le titre « Publier sur eBay »');
  try { await pg.goto(`http://localhost:${PORT}/?tab=annonces&site=ebay`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('[data-tache-site="ebay"]', { timeout: 15000 }); await pg.waitForTimeout(1500); } catch (_) {}
  const T = async () => (await pg.evaluate(()=>document.body.innerText));

  const openBtn = await pg.$('[data-poster="ebay"]');
  dit(!!openBtn && /Vendre sur eBay/.test(await openBtn.innerText()), 'l\'entrée unique (data-poster="ebay") dit « Vendre sur eBay »', openBtn ? (await openBtn.innerText()).replace(/\s+/g, ' ') : 'absente');
  if (openBtn) await openBtn.click();
  await pg.waitForTimeout(400);
  let txt = await T();
  dit(/L'article à vendre/i.test(txt), 'le formulaire s\'ouvre sur « L\'article à vendre » (on choisit, on ne colle pas)');

  // ⚠️ Plus AUCUN champ « colle le lien » : c'était la demande de Julien.
  const linkInput = await pg.$('input[placeholder*="Colle le lien"]');
  dit(!linkInput, 'aucun champ « colle un lien de photo » (photos automatiques)');

  // ⚠️ LE CLAVIER NE DOIT PLUS SE FERMER À CHAQUE LETTRE. Cause : un composant
  // défini dans le rendu → remonté à chaque frappe → focus perdu. On tape une
  // lettre et on vérifie que le champ garde le focus (sur iPhone = clavier ouvert).
  // (11 nov., ebay-rouges) L'exemple du titre suit ce que le vendeur vend (« Je vends », lot vendeur-généraliste :
  //  « Nike Air Max… » pour les sneakers seulement) : le champ titre se trouve par SA règle, `maxlength="80"` (eBay).
  const TITRE = 'input[maxlength="80"]';
  await pg.focus(TITRE);
  await pg.keyboard.type('Z');
  const focusGarde = await pg.evaluate(()=>{ const el=document.activeElement; return !!(el && el.tagName==='INPUT' && el.getAttribute('maxlength')==='80'); });
  dit(focusGarde, 'taper dans le titre GARDE le focus (le clavier ne se ferme plus)');
  // ⚠️ Pas de zoom iOS : les champs sont à ≥ 16px.
  const petits = await pg.evaluate(()=>{ const els=[...document.querySelectorAll('.ebf input, .ebf select, .ebf textarea')]; return els.filter(e=>e.type!=='file'&&e.type!=='checkbox'&&e.type!=='range').filter(e=>{ const fs=parseFloat(getComputedStyle(e).fontSize); return fs && fs < 16; }).map(e=>(e.id||e.placeholder||e.className||e.type)+'='+getComputedStyle(e).fontSize); });
  dit(petits.length === 0, 'les champs font ≥ 16px (pas de zoom iOS au focus)', 'sous 16px=' + petits.join(' · '));

  // Choisir la paire N°401 → titre + photos auto
  // (1er janv. 2027) Le sélecteur écrit « N° 401 » (espace insécable) : l'article se trouve par SON attribut
  //  (`data-choix-paire`, §6.4), jamais par un libellé — le contrôle « vendue » ne pouvait plus échouer non plus.
  await pg.waitForSelector('[data-choix-paire]', { timeout: 8000 }).catch(() => {});
  const pairBtn = await pg.$('[data-choix-paire="401"]');
  dit(!!pairBtn, 'la paire EN LIGNE apparaît dans le sélecteur (N°401)');
  // ⚠️ La paire VENDUE (402, annonce fermée) ne doit PAS être proposée.
  const venduBtn = await pg.$('[data-choix-paire="402"]');
  dit(!venduBtn, 'une paire déjà VENDUE (annonce fermée) n\'est PAS proposée');
  if (pairBtn) await pairBtn.click();
  await pg.waitForTimeout(400);
  const titleVal = await pg.$eval(TITRE, el=>el.value).catch(()=>'');
  dit(/nike/i.test(titleVal), 'choisir la paire remplit le titre tout seul', 'titre=' + titleVal.slice(0,40));
  dit(/taille 44/i.test(titleVal) && !/\bT44\b/.test(titleVal), 'le titre écrit « taille 44 », pas « T44 » (demande de Julien)', 'titre=' + titleVal);
  const nImgs = await pg.evaluate(()=>document.querySelectorAll('img[src^="https://img.example/"]').length);
  dit(nImgs >= 3, 'les photos de la paire arrivent toutes seules (≥3 vignettes)', 'images=' + nImgs);
  dit(/couverture/.test(await T()), 'la 1ʳᵉ photo est marquée « couverture »');

  // IA : la rédaction par IA a été ABANDONNÉE le 30 septembre (décision) — le
  // bouton est retiré du formulaire (`{false && aiPret && …}`). Ce banc
  // l'exigeait encore et sortait rouge sur un code conforme à la décision : il
  // vérifie maintenant qu'il ne revient pas, même IA branchée.
  const aiBtn = await pg.$('text=Optimiser le titre avec l\'IA');
  dit(!aiBtn, 'aucun bouton « Optimiser le titre avec l\'IA » (rédaction IA abandonnée le 30 sept.)');

  // (17 oct.) Choisir la paire LANCE l'analyse eBay toute seule (Julien : « la
  //  marque ne s'est pas remplie toute seule ») — plus de second clic.
  await pg.waitForTimeout(1200);
  const auto = envoisEbay.filter(x => x.action === 'pubinfo').length;
  dit(auto >= 1, 'choisir la paire lance l\'analyse eBay sans second clic (pubinfo envoyé)', 'pubinfo=' + auto);
  const btnCat = await pg.$('text=Trouver la catégorie eBay');
  if (btnCat && !auto) { await btnCat.click(); await pg.waitForTimeout(900); }
  // L'ÉTAT Vinted « Neuf sans étiquette » donne l'état eBay 1500 (dans SA liste).
  const condVal = await pg.evaluate(()=>{ const l=[...document.querySelectorAll('label')].find(x=>/^état/i.test(x.textContent.trim())); const s2=l&&l.parentElement&&l.parentElement.querySelector('select'); return s2?s2.value:''; });
  dit(condVal === '1500', 'l\'état Vinted de la paire (Neuf sans étiquette) choisit l\'état eBay 1500', 'état=' + condVal);
  txt = await T();
  dit(/Baskets/.test(txt), 'la catégorie eBay suggérée s\'affiche (Baskets)');
  // eBay propose d'autres catégories : on peut en choisir une autre (comme eBay).
  const autreCat = await pg.$('text=Chaussures de sport');
  dit(!!autreCat, 'les autres catégories proposées par eBay sont offertes au choix');
  if (autreCat) { await autreCat.click(); await pg.waitForTimeout(700);
    dit(/Catégorie eBay\s*:?\s*Chaussures de sport/i.test((await T()).replace(/\s+/g,' ')), 'changer de catégorie met à jour la catégorie retenue'); }
  // (11 déc., lot ebay-publier) « Prix & livraison » est devenu DEUX blocs : « Prix », puis « Livraison » (le mode, SA règle).
  const blocsPL = await pg.evaluate(()=>['prix','livraison'].map(k=>document.querySelectorAll(`[data-ebay-bloc="${k}"]`).length));
  dit(blocsPL.join() === '1,1', 'les blocs « Prix » et « Livraison » sont présents, une fois chacun', blocsPL.join());
  // (16 oct., Julien : « le même prix d'une plateforme à l'autre ») — le prix de
  // l'annonce Vinted EN LIGNE remplit le champ prix (s'il est vide).
  const prixVals = await pg.evaluate(()=>{ const l=[...document.querySelectorAll('label')].find(x=>/^Prix \(€\)/.test(x.textContent.trim())); const i=l&&l.parentElement&&l.parentElement.querySelector('input'); return i?[i.value]:[]; });
  dit(prixVals.includes('87'), 'choisir la paire reprend son prix Vinted (87 €)', JSON.stringify(prixVals));

  // L'ÉTAT vient de la liste d'eBay pour la catégorie (Sell Metadata), pas d'une liste en dur.
  const etats = await pg.evaluate(()=>{ const labs=[...document.querySelectorAll('label')]; const l=labs.find(x=>/^état/i.test(x.textContent.trim())); if(!l)return ''; const s=l.parentElement&&l.parentElement.querySelector('select'); return s?[...s.options].map(o=>o.textContent).join('|'):''; });
  dit(/occasion/i.test(etats) && /Neuf sans emballage/i.test(etats), 'la liste d\'états vient d\'eBay pour la catégorie', etats.slice(0,60));
  // Même interface qu'eBay : les caractéristiques à valeurs sont des LISTES
  // déroulantes portant les valeurs d'eBay, et la pointure de la paire s'y
  // sélectionne (valeur autorisée par eBay).
  const champ = await pg.evaluate(()=>{ const labs=[...document.querySelectorAll('label')]; const l=labs.find(x=>/pointure/i.test(x.textContent)); if(!l)return {}; const box=l.parentElement; const sel=box&&box.querySelector('select'); return { tag: sel?'select':(box&&box.querySelector('input')?'input':''), val: sel?sel.value:'', opts: sel?[...sel.options].map(o=>o.value).join(','):'' }; });
  dit(champ.tag === 'select', 'la caractéristique eBay est une LISTE (comme sur eBay), pas un champ libre', 'tag=' + champ.tag);
  dit(/(^|,)44(,|$)/.test(champ.opts), 'la liste porte les valeurs d\'eBay (…,44,…)', champ.opts);
  dit(champ.val === '44', 'la pointure de la paire est sélectionnée dans la liste eBay (44)', 'val=' + champ.val);
  const plusBtn = await pg.$('text=/Plus de caractéristiques/');
  dit(!!plusBtn, 'les caractéristiques FACULTATIVES sont sous un dépliant (comme eBay)');
  // Plus intelligent : la MARQUE se remplit toute seule depuis le titre, en
  // visant une valeur AUTORISÉE par eBay (Nike), jamais devinée.
  // Marque = liste LONGUE → champ à SUGGESTIONS (datalist), et pré-rempli « Nike ».
  const mq = await pg.evaluate(()=>{ const labs=[...document.querySelectorAll('label')]; const l=labs.find(x=>/marque/i.test(x.textContent)); if(!l)return {}; const box=l.parentElement; const inp=box&&box.querySelector('input[list]'); const dl=inp&&document.getElementById(inp.getAttribute('list')); return { val: inp?inp.value:'', hasList: !!inp, nOpts: dl?dl.options.length:0 }; });
  dit(mq.hasList && mq.nOpts > 12, 'la marque est un champ à SUGGESTIONS (liste longue, comme les sites de marques)', 'options=' + mq.nOpts);
  dit(mq.val === 'Nike', 'la marque se pré-remplit depuis le titre (valeur eBay « Nike »)', 'marque=' + mq.val);
  // Département (Homme/Femme/Enfant) n'apparaît pas dans le titre → laissé VIDE.
  const dep = await pg.evaluate(()=>{ const labs=[...document.querySelectorAll('label')]; const l=labs.find(x=>/département/i.test(x.textContent)); if(!l)return 'x'; const s=l.parentElement&&l.parentElement.querySelector('select'); return s?s.value:'x'; });
  dit(dep === '', 'ce qui ne se prouve pas reste VIDE (Département, mieux vaut un blanc qu\'un faux)', 'dep=' + dep);
  dit(/requis/i.test(await T()), 'un compteur dit combien de champs obligatoires restent');

  // ⚠️ LIVRAISON GÉRÉE PAR eBay (Julien : « c'est pas moi qui choisis le prix,
  // c'est eBay qui me propose »). MESURÉ à blanc : son compte refuse un tarif
  // fixe de l'API. Donc PAS de sélecteur de transporteur ni de champ de prix —
  // un bloc dit qu'eBay gère, et on ne réclame jamais un prix à Julien.
  // (11 déc., lot ebay-publier) Le bloc « Livraison » : le mode choisi (géré par eBay par défaut), ce que l'acheteur verra
  //  (il paie le port), et « Tu ne paies jamais le port » À L'ÉCRAN ; le détail (eBay fixe le montant) sous « Pourquoi ? ».
  const liv = await pg.evaluate(()=>{ const b=document.querySelector('[data-ebay-bloc="livraison"]'); if(!b) return {}; const v=(q)=>{ const e=b.querySelector(q); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g,' ').trim() : ''; };
    return { mode:(b.querySelector('[data-ebay-livraison-choix]')||{getAttribute(){return '';}}).getAttribute('data-ebay-livraison-choix'), cle:(b.querySelector('[data-ebay-liv-acheteur]')||{getAttribute(){return '';}}).getAttribute('data-ebay-liv-acheteur'), acheteur:v('[data-ebay-liv-acheteur]'), jamais:v('[data-ebay-liv-jamais]'), tout:b.innerText }; });
  dit(liv.mode === 'geree', 'la LIVRAISON est gérée par eBay par défaut (il propose le prix)', JSON.stringify(liv).slice(0,160));
  dit(/acheteur.{0,60}paie le port/i.test(liv.acheteur || ''), 'ce qui reste visible dit que l\'acheteur paie le port (§2.8)', liv.acheteur);
  dit(/tu ne paies jamais le port/i.test(liv.jamais || '') && !/gratuit/i.test(liv.tout || ''), 'et que Julien ne paie jamais le port ; « livraison gratuite » jamais proposée', liv.jamais);
  // Aucune saisie de prix de port ne doit être demandée (eBay s'en charge).
  const aChampPort = await pg.evaluate(()=>[...document.querySelectorAll('label')].some(x=>/Frais de port/i.test(x.textContent)));
  dit(!aChampPort, 'aucun champ « frais de port » à remplir — eBay gère le tarif');
  // Photo : Vinted a 9 photos, 3 captées → on le DIT (rouvrir l'annonce).
  dit(/sur 9/i.test(await T()), 'si Vinted a plus de photos que capté, on le dit (3 sur 9 → rouvrir)');
  // La description Vinted est reprise AUTOMATIQUEMENT (le champ apparaît avec la catégorie).
  const descVal = await pg.evaluate(()=>{ const t=document.querySelector('.ebf textarea'); return t?t.value:''; });
  dit(/Basket Nike/i.test(descVal), 'la description de l\'annonce Vinted est reprise automatiquement', 'desc=' + descVal.slice(0,30));

  await pg.fill('input[placeholder="ex. 74"]', '74');
  await pg.waitForTimeout(250);
  txt = await T();
  dit(/74,00\s€/.test(txt), 'l\'aperçu montre le prix formaté (74,00 €)');
  dit(/Vérifier sans publier/.test(txt) && /Publier sur eBay/.test(txt), 'les deux gestes sont là (vérifier à blanc + publier)');
  // ── (9 octobre) LA RÈGLE D'OFFRE À LA CRÉATION ────────────────────────────
  // « Accepter les offres dès » : c'est eBay qui acceptera, au montant fixé.
  // On juge le CORPS EXACT de ce qui part (`item.offre`), jamais un libellé.
  // Les caractéristiques obligatoires laissées vides (Couleur, Département) :
  // on les remplit, sinon rien ne peut partir.
  // ⚠️ Un banc ne meurt pas, il rapporte : sur un build sans le champ, la suite
  //    lèverait (un `fill` sans cible) et tuerait le processus AVANT le bilan.
  try {
  await pg.evaluate(()=>{ const labs=[...document.querySelectorAll('label')];
    const set=(re,v)=>{ const l=labs.find(x=>re.test(x.textContent)); const box=l&&l.parentElement; const el=box&&(box.querySelector('select')||box.querySelector('input')); if(!el)return; const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v); el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
    set(/^couleur/i,'Bleu'); set(/^département/i,'Homme'); });
  await pg.waitForTimeout(300);
  const champOffre = await pg.$('[data-publier-offre-accepte]');
  dit(!!champOffre, 'le champ « Accepter les offres dès » est dans « Prix & livraison »');
  if (!champOffre) throw new Error('pas de champ « Accepter les offres dès » : les contrôles de la règle à la création ne peuvent pas se dérouler');
  const verifs = () => envoisEbay.filter((x) => x.action === 'pubverify');
  const verifier = async () => { const n = verifs().length; await (await pg.$('text=Vérifier sans publier')).click(); await pg.waitForTimeout(700); return verifs().length > n ? verifs()[verifs().length - 1] : null; };
  // (28 déc., v18-ebay2, « 14 photos sur 14 ») 3 photos lues sur 9 : RIEN ne part tant qu'IL n'a pas choisi « Publier avec 3 photos ».
  dit(await verifier() === null, '3 photos sur 9 : rien ne part (pas même la vérification) avant SON choix');
  const avecTrois = await pg.$('[data-ebay-photos-partielles-ok="3"]');
  dit(!!avecTrois, 'le geste « Publier avec 3 photos » est proposé');
  if (avecTrois) { await avecTrois.click(); await pg.waitForTimeout(250); }
  let v = await verifier();
  if (process.env.SHOTS) { await pg.screenshot({ path: path.join(process.env.SHOTS, 'verif.png'), fullPage: false }); console.log('   vu : ' + await pg.evaluate(()=>[...document.querySelectorAll('.ebf-dit,.ebf-res,[data-publier-garde]')].map(e=>e.innerText).join(' | '))); }
  dit(!!v && v.item && !('offre' in v.item), 'sans règle : le corps « pubverify » n\'a AUCUNE clé `offre` (l\'annonce part comme avant)', v ? Object.keys(v.item || {}).join(',') : 'aucun envoi');
  await pg.fill('[data-publier-offre-accepte]', '66'); await pg.waitForTimeout(250);
  v = await verifier();
  dit(!!v && JSON.stringify(v.item.offre) === '{"accepte":66,"refuse":null}', '66 € sur 74 € : `item.offre` = {"accepte":66,"refuse":null}', v ? JSON.stringify(v.item.offre) : 'aucun envoi');
  await pg.fill('[data-publier-offre-accepte]', '80'); await pg.waitForTimeout(250);
  const errOffre = await pg.locator('[data-publier-offre-erreur]').count();
  v = await verifier();
  dit(errOffre === 1 && !v, '80 € (au-dessus du prix) : l\'erreur est dite, et RIEN n\'est envoyé', `erreur ×${errOffre} · ${v ? 'envoyé' : 'rien'}`);
  await pg.fill('[data-publier-offre-accepte]', '30'); await pg.waitForTimeout(250);
  const caseBas = await pg.locator('[data-publier-offre-sous-moitie]').count();
  v = await verifier();
  dit(caseBas === 1 && !v, '30 € (moins de la moitié) : la case « je fixe volontairement » apparaît, rien ne part tant qu\'elle n\'est pas cochée', `case ×${caseBas} · ${v ? 'envoyé' : 'rien'}`);
  await pg.click('[data-publier-offre-sous-moitie] input'); await pg.waitForTimeout(250);
  v = await verifier();
  dit(!!v && JSON.stringify(v.item.offre) === '{"accepte":30,"refuse":null,"sousMoitie":true}', 'case cochée : `"sousMoitie":true` part avec la règle', v ? JSON.stringify(v.item.offre) : 'aucun envoi');
  avertir = true;
  await pg.fill('[data-publier-offre-accepte]', '66'); await pg.waitForTimeout(250);
  v = await verifier();
  dit(await pg.locator('[data-publier-avertissements]').count() === 1, 'un avertissement d\'eBay à la vérification se VOIT (`data-publier-avertissements`)');
  avertir = false;
  // « Publier » avec une règle : une feuille de confirmation, même avec UN seul
  // compte eBay — et « Annuler » n'envoie RIEN.
  const nPub = envoisEbay.filter((x) => x.action === 'publish').length;
  const pubBtn = pg.getByRole('button', { name: /^Publier sur eBay/ }).last();
  const pubActif = await pubBtn.isEnabled().catch(() => false);
  if (pubActif) await pubBtn.click();
  // (11 déc., lot ebay-publier) Le RÉCAPITULATIF remplace la feuille : sa ligne « Proposition d'achat » dit le seuil.
  const feuilleV = await pg.locator('[data-ebay-recap]').waitFor({ timeout: 12000 }).then(() => true).catch(() => false);
  const feuilleT = feuilleV ? await pg.$eval('[data-ebay-recap-ligne="offre"]', (e) => e.innerText).catch(() => '') : '';
  if (feuilleV) { await pg.locator('[data-ebay-recap] .n-feuille-croix').first().click(); await pg.waitForTimeout(600); }
  dit(pubActif && feuilleV && /66,00\s*€/.test(feuilleT) && /vend/i.test(feuilleT), '« Publier » avec une règle : le récapitulatif dit le montant (66,00 €) et qu\'une offre acceptée vend l\'article', `bouton ${pubActif ? 'actif' : 'grisé'} · récap ${feuilleV} · ${feuilleT.replace(/\s+/g, ' ')}`);
  dit(envoisEbay.filter((x) => x.action === 'publish').length === nPub, 'fermer le récapitulatif : AUCUN `publish` envoyé');
  // (11 octobre, revue — tour 3) On publie pour de vrai : la route a RELU le
  // seuil (66 €), eBay ne montre pas si les offres sont activées. La ligne de
  // la règle doit le dire comme la carte (`resultatRegleOffre`, §11) — jamais
  // « pas encore relue » sur un seuil relu.
  if (pubActif) {
    await pubBtn.click();
    await pg.click('[data-ebay-recap-publier="1"]', { timeout: 12000 });
  }
  const po = await pg.waitForSelector('[data-publie-offre]', { timeout: 8000 }).then(() => pg.$eval('[data-publie-offre]', (e) => [e.getAttribute('data-publie-offre'), e.getAttribute('data-publie-offre-issue'), e.innerText])).catch(() => [null, null, '']);
  dit(po[0] === 'warn' && po[1] === 'offres-inconnues' && /66,00\s*€/.test(po[2]) && !/pas encore relue/.test(po[2]),
    'publiée avec une règle, seuil relu sans l\'état des offres : la ligne dit le seuil RELU (66,00 €) et « regarde sur eBay », en ambre — jamais « pas encore relue »', JSON.stringify(po));
  } catch (e) { dit(false, 'la règle d\'offre à la création se déroule', String((e && e.message) || e).split('\n')[0].slice(0, 200)); }
  dit(errs.length === 0, 'aucune erreur d\'app', errs.slice(0,1).join(''));

  console.log(ko ? ('\n'+ko+' contrôle(s) non conforme(s).') : '\nOn publie en CHOISISSANT une paire (photos auto, aucun lien) ; eBay gère la livraison (il propose le prix), comme dans l\'appli eBay.');
  await b.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
