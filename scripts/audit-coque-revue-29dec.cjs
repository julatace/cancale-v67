// ════════════════════════════════════════════════════════════════════════════
// AUDIT DE LA REVUE « COQUE » DU 29 DÉC. — les défauts vérifiés de la coque (src/App.jsx et ses voisins), chacun ROUGE sur le code
// d'avant (prouvé en lançant l'audit dans une copie de origin/main : `RACINE=<copie> node scripts/audit-coque-revue-29dec.cjs`).
// Les textes (aperçu, liaison, adresse, photos, file réseau, inventaire, pastilles) sont tenus par audit-traduction (MIGRES, F1) ;
// la connexion forcée par un faux lien de récupération par scripts/tests/lien-email-session.test.mjs.
//   K1 Achats : des achats au point relais qu'aucune identité ne relie (`enVerification`) ⇒ un point, jamais le nombre nu.
//   K2 `vrm_colis_retirer` est republiée au moins toutes les heures (la coque n'y croit que 12 h).
//   K3 un élément du journal d'un AUTRE site n'entre dans aucun genre de l'espace Vinted.
//   K4 le menu du profil et le sélecteur reçoivent les pastilles STABLES (une source par pastille).
//   K5 la ligne « Messages » d'un site ne porte que SA part (Vinted : les non lus Vinted).
//   K6 un compte dont les conversations n'ont pas été lues ⇒ Messages « au moins » (un point), jamais un nombre nu.
//   K7 le retour du navigateur rend le site demandé exprès (`vrmVue` ⇒ `setVueSite`).
//   K8 une feuille native ouverte (dans `[data-n-portail]`) est vue par le garde des écrans.
//   K9 le robot reçoit cloche et comptes EN PROPS (un écran gardé ne garde pas l'ancienne cloche).
//   K10 le « ⋯ » d'Annonces, Ventes, Achats porte le nom de ce qu'il ouvre (les actions de l'écran).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
const LIRE = (f) => (f === 'src/App.jsx' ? require(path.join(RACINE, 'scripts', '_source-app.cjs')).sourceAppCode(RACINE) : fs.readFileSync(path.join(RACINE, f), 'utf8'));
let rouges = 0, verts = 0;
const dit = (ok, nom, detail) => { if (ok) { verts++; console.log('✅ ' + nom); } else { rouges++; console.log('❌ ' + nom + (detail ? '  → ' + detail : '')); } };
const mod = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());
const tranche = (src, debut, fin) => { const i = src.indexOf(debut); if (i < 0) return ''; const j = src.indexOf(fin, i + debut.length); return j < 0 ? '' : src.slice(i, j); };

(async () => {
  const app = LIRE('src/App.jsx');
  const now = Date.now();
  // ── K1 : la vraie ligne `lireRetraitsBadge` de la coque, exécutée ──
  {
    const l = app.split('\n').find((x) => /const lireRetraitsBadge=/.test(x)) || '';
    const { invariantsColisRetirer } = await mod('src/design/carteChiffres.js');
    let badgeRetraits = () => { throw new Error('absent'); };
    try { ({ badgeRetraits } = await mod('src/coque/pastilles.js')); } catch (_) {}
    const jouer = (pub) => { const c = vm.createContext({ load: () => pub, Date, Number, badgeRetraits, invariantsColisRetirer }); try { vm.runInContext(l + ';globalThis.r=lireRetraitsBadge();', c); return c.r; } catch (e) { return 'erreur ' + e.message; } };
    const base = { total: 2, prets: 0, sansCode: 0, aVerifier: 0, urgents: 0, colis: [['a'], ['b']], at: now };
    const partiel = jouer({ ...base, enVerification: 1 });
    dit(!!l && partiel === true, 'K1 Achats : 2 à retirer + 1 au point relais non relié ⇒ un point (« au moins »), jamais « 2 »', JSON.stringify(partiel));
    const complet = jouer({ ...base, enVerification: 0 });
    dit(complet === 2, 'K1b Achats : publication complète ⇒ le nombre', JSON.stringify(complet));
    const vieille = jouer({ ...base, enVerification: 0, at: now - 13 * 3600000 });
    dit(vieille == null, 'K1c Achats : publication de plus de 12 h ⇒ rien (pas su)', JSON.stringify(vieille));
  }
  // ── K2 ──
  {
    const compta = LIRE('src/ecrans/Comptabilite.jsx');
    const m = tranche(compta, "const avant = load('vrm_colis_retirer', null);", 'if (!memeChose)');
    dit(!!m && /Date\.now\(\)\s*-\s*\(Number\(avant\.at\)\s*\|\|\s*0\)\s*<\s*3600000/.test(m), 'K2 `vrm_colis_retirer` : republiée au moins toutes les heures (comme `vrm_colis_aposter`)', m ? 'memeChose ignore `at`' : 'tranche introuvable');
  }
  // ── K3 ──
  {
    const N = await mod('src/vu/nouveaute.js');
    const g = (e) => N.genreDuJournal({ c: '1', id: 'x1234', t: now, ...e });
    const autres = [['leboncoin', 'messages'], ['leboncoin', 'offres'], ['vestiaire', 'achats'], ['vestiaire', 'codes'], ['leboncoin', 'annonces'], ['ebay', 'ventes'], ['vestiaire', 'bordereaux']]
      .filter(([p, s]) => { const x = g({ p, s }); return x && Object.values(N.GENRES_ESPACE.vinted).flat().includes(x); });
    dit(!autres.length, 'K3 un élément du journal d’un autre site n’entre dans aucun genre de l’espace Vinted', autres.map((x) => x.join(':')).join(', '));
    dit(g({ p: 'vinted', s: 'messages' }) === 'messages' && g({ p: 'vinted', s: 'ventes' }) === 'ventes' && g({ p: 'leboncoin', s: 'ventes' }) === 'leboncoin',
      'K3b Vinted garde ses genres, une vente Leboncoin le sien');
  }
  {
    const v = LIRE('src/natif/ecrans/Ventes.jsx');
    const l = v.split('\n').find((x) => /useNouveautes\('ventes'/.test(x)) || '';
    dit(/\.filter\(\(r\) => \(r\.site \|\| 'vinted'\) === 'vinted'\)/.test(l), 'K3c Ventes publie au genre `ventes` (espace Vinted) ses ventes VINTED seulement', l.trim().slice(0, 140));
  }
  // ── K4 ──
  {
    const menus = (app.match(/<MenuProfilCoque\b[^>]*>/g) || []).concat(app.match(/<SelecteurPaires\b[^>]*>/g) || []);
    const nav = menus.filter((x) => /badges=\{badgesNav\}/.test(x));
    dit(menus.length >= 3 && !nav.length, 'K4 menu du profil et sélecteur : les pastilles stables (`badgesStables`), plus `badgesNav` (« Annonces 7 puis 5 »)', `${nav.length} sur ${menus.length}`);
  }
  // ── K5 ──
  {
    const lat = tranche(app, 'const groupesRefonte = (() => {', 'const reste = groupes.map');
    // (31 déc., v19) La bulle du haut est retirée : le nombre à lire est posé PAR SITE (`poserMessagesALire`), lu par la ligne Messages de CE site (`DiodeEspace`).
    dit(!!lat && !/messagesLu\.pastille/.test(lat) && /nouveaux:\s*<DiodeEspace site=\{site\} onglet=\{o\.id\}/.test(lat) && /poserMessagesALire\(\{ vinted: msgPartiel \? null : vintedMsgVivant, ebay: ebayMsgLu \}\)/.test(app),
      'K5 la ligne « Messages » d’un site ne porte que SA part ; un compte pas lu ⇒ jamais un nombre nu');
    const nv = fs.readFileSync(path.join(RACINE, 'src/vu/Nouveaute.jsx'), 'utf8');
    const f = tranche(nv, 'let aLire = {};', 'export function DiodeEspace').replace(/export function/g, 'function'), lu = (/const lire = (onglet === 'messages'[^;]+);/.exec(nv) || [])[1];
    let ok = false; try { const c = vm.createContext({ signaler() {} }); vm.runInContext(`${f};globalThis.p=(o,site)=>{ poserMessagesALire(o); const onglet='messages'; return ${lu}; };`, c);
      ok = c.p({ vinted: 2, ebay: null }, 'vinted') === 2 && c.p({ vinted: 2, ebay: null }, 'ebay') === null && c.p({ vinted: null, ebay: 3 }, 'vinted') === null; } catch (_) {}
    dit(ok, 'K5b Vinted ⇒ 2 (ses non lus), un autre site ⇒ rien');
  }
  // ── K6 ──
  {
    let P = null; try { P = await mod('src/coque/pastilles.js'); } catch (_) {}
    dit(!!P && P.pastilleMessagesPartielle(1, true) === true && P.pastilleMessagesPartielle(0, true) === 0 && P.pastilleMessagesPartielle(3, false) === 3, 'K6 Messages partiels : un point s’il y a déjà à lire, rien sinon ; complet ⇒ le nombre');
    const lecture = tranche(app, 'const unreadConvs=[];', 'setLiveStats({');
    dit(/unreadKO\.push\(/.test(lecture) && /unreadKO,/.test(app.slice(app.indexOf('setLiveStats({caMois'), app.indexOf('setLiveStats({caMois') + 600)), 'K6b une boîte pas lue est notée (`unreadKO`) et publiée avec les non lus');
    const n = app.split('\n').find((x) => /const nMessagesPastille=/.test(x)) || '';
    dit(/msgPartiel/.test(n), 'K6c la pastille Messages suit « au moins »', n.trim().slice(0, 160));
  }
  // ── K7 ──
  {
    const pop = tranche(app, 'const onPop=(e)=>{', "window.addEventListener('popstate',onPop);");
    dit(!!pop && /setVueSite\(/.test(pop) && /st\.vrmVue/.test(pop), 'K7 le retour du navigateur rend le site demandé exprès (`vrmVue`)');
    const pousser = tranche(app, 'const pousser=()=>{', 'h.minuteur=setTimeout(pousser,0);');
    const etats = pousser.match(/history\.(push|replace)State\(\{[^}]*\}/g) || [];
    dit(etats.length >= 4 && etats.every((x) => /vrmVue/.test(x)), 'K7b chaque entrée empilée ou remplacée porte `vrmVue`', `${etats.filter((x) => !/vrmVue/.test(x)).length} sans`);
  }
  // ── K8 : la vraie `feuilleOuverte`, sur un faux DOM ──
  {
    const g = LIRE('src/ecransGardes.jsx');
    const f = tranche(g, 'function feuilleOuverte(conteneur) {', '\n// Premier enfant de `Vivant`');
    const conteneur = { nom: 'conteneur' };
    const fibre = { tag: 5, return: { tag: 4, stateNode: { containerInfo: conteneur }, return: null } };
    const elem = (attrs, enfants = [], fib = null) => { const n = { id: '', hidden: false, children: enfants, contains: () => false, hasAttribute: (a) => a in attrs }; if (fib) n.__reactFiber$x = fib; return n; };
    const feuille = elem({}, [], fibre);
    const portail = elem({ 'data-n-portail': '' }, [feuille]);
    const doc = { body: { children: [portail] }, querySelector: () => null };
    let r = 'erreur';
    try { const c = vm.createContext({ document: doc, Object }); vm.runInContext(f + ';globalThis.r=feuilleOuverte(conteneur);', Object.assign(c, { conteneur })); r = c.r; } catch (e) { r = 'erreur ' + e.message; }
    dit(r === true, 'K8 une Feuille native ouverte dans `[data-n-portail]` est vue (l’écran n’est pas gelé derrière elle)', String(r));
  }
  // ── K9 ──
  {
    const l = app.split('\n').find((x) => /<RobotIci\b/.test(x)) || '';
    const robot = (l.match(/<RobotIci\b[^>]*>/) || [''])[0];
    const enfant = tranche(l, '<RobotConseilLazy', '/>');
    dit(/notifs=\{/.test(robot) && /comptes=\{/.test(robot) && !/notifItems|liveStatsVus/.test(enfant), 'K9 cloche et comptes passent en props de RobotIci (plus capturés par l’enfant-fonction)', enfant.slice(0, 160));
    const intel = tranche(app, '<IntelligenceLazy', '</Suspense>');
    dit(/cleEcarte=\{/.test(intel), 'K9b IntelligenceLazy : la clé de `ecarte` en prop (comptes et panneau)');
  }
  // ── K10 ──
  {
    const r = tranche(app, 'const rondMenu = <Natif.BoutonIcone', '/>;');
    const avant = app.slice(Math.max(0, app.indexOf('const rondMenu = <Natif.BoutonIcone') - 800), app.indexOf('const rondMenu = <Natif.BoutonIcone'));
    dit(!/libelle=\{tr\('menu\.ouvrirCompte'\)/.test(r) && /cq\.tete\.actions\./.test(avant), 'K10 le « ⋯ » d’Annonces, Ventes, Achats se nomme « Actions de … » (plus « Menu et compte »)');
  }
  // ── K11 : le total des comptes publié sur CET appareil, contredit par les comptes Vinted lus ──
  {
    const { phraseComptesLaterale } = await mod('src/aDistance/comptesTotal.js');
    const t = (k, v) => k + ':' + v.n;
    const p = phraseComptesLaterale({ n: 5, sites: 3 }, 6, t);
    dit(p === 'lat.comptes:6', 'K11 « 5 comptes » publié, 6 comptes Vinted lus ⇒ le nombre lu (le total périmé ne parle plus)', p);
    dit(phraseComptesLaterale({ n: 7, sites: 3 }, 6, t) === 'lat.comptesTous:7 · lat.sites:3', 'K11b total cohérent ⇒ « 7 comptes · 3 sites »');
  }
  // ── K12 : « Toutes les ventes » hors espace — un rond de retour vers le Menu, la grille retirée (3 ronds au plus) ──
  {
    const h = tranche(app, 'const horsPlace = ', ';');
    const grille = app.split('\n').find((x) => /\? rondGrille : null\}/.test(x)) || '';
    dit(!!h && /horsPlace \? <Natif\.BoutonIcone[^\n]*retourMenu/.test(app) && /!horsPlace/.test(grille), 'K12 Ventes, Achats, Annonces hors espace et hors barre : rond de retour vers le Menu, plus de grille en 4e rond', grille.trim().slice(0, 120));
  }
  // ── K13 : une demande d'écran annulée retire l'entrée posée à son toucher ──
  {
    const d = tranche(app, 'function demanderEcran(tab, faire, site = \'\') {', 'apresLImage(');
    dit(/NAV_TACHE\.annulerTot\(tab\)/.test(d) && /NAV_TACHE\.annulerTot=\(v\)=>/.test(app), 'K13 une demande annulée par une autre retire son entrée d’historique (`annulerTot`)');
  }
  console.log(`\n${rouges ? '❌' : '✅'} audit-coque-revue-29dec : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
