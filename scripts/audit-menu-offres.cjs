// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'OFFRE SUR AUJOURD'HUI, LE MENU, FAVORIS, LE PREMIER BRANCHEMENT, LE CLASSEMENT (31 déc. 2026, claude/v19-menu)
//  Julien : « voir comme Gratuit : je vois mon chiffre d'affaires, mes bénéfices, absolument tout ».
//    A  la porte des sommes d'Aujourd'hui, EXÉCUTÉE pour chaque offre (droits de `droitsDuPlan`), propriétaire, pas lue, retenue ;
//    B  « Voir comme » : ni copie d'écran, ni offre rangée du propriétaire (les vrais modules, un faux localStorage) ;
//    C  Aujourd'hui : hors offre, aucune somme n'est passée à l'écran (le branchement, lu) ;
//    D  Favoris : le nombre lu de chaque site, « pas lu » n'est jamais 0 ;
//    E  le tuto : seulement avant le premier compte, à la bonne étape ;
//    F  le classement : l'écart avec la place du dessus, seulement entre deux valeurs entières et lues ;
//    G  « Brancher VRM » n'est dans aucun menu, et chaque écran du menu d'avant reste joint.
//    H  communauté, parrainage, affiliation : la feuille de confirmation de VRM, jamais la boîte du navigateur.
//  `--mutation` : chaque règle réaffaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansComm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const magasin = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
const UID = '11111111-2222-3333-4444-555555555555';

async function juger({ K, boites, V, C, I, H, F, T, L, P, branche, app }) {
  const ko = [], ok = []; const dit = (c, m, d) => (c ? ok : ko).push(m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d)));
  // A
  const rep = (plan) => ({ ok: true, plan, droits: P.droitsDuPlan(plan) });
  dit(V.calculsVite(rep('gratuit')) === false && V.calculsVite(rep('extension')) === false, 'A Gratuit et Starter : sommes fermées');
  dit(V.calculsVite(rep('pro')) === true && V.calculsVite(rep('illimite')) === true, 'A Pro et Elite : sommes ouvertes');
  dit(V.calculsVite({ ok: true, plan: 'illimite', proprietaire: true }) === true, 'A le propriétaire : ouvert');
  dit(V.calculsVite(undefined) === undefined && V.calculsVite(null) === undefined, 'A pas lu : ni ouvert ni fermé');
  dit(V.calculsVite(undefined, true) === true && V.calculsVite(rep('gratuit'), true) === false, 'A la dernière offre lue ouvre en attendant, jamais contre une réponse');
  // B
  global.localStorage = magasin();
  localStorage.setItem('vrm_session', JSON.stringify({ user: { id: UID } }));
  const maintenant = Date.now();
  const snap = { ...I.enTeteInstantane('journee', UID, maintenant, 390), chiffre: '1' };
  dit(I.ecrireInstantaneEcran('journee', snap) && !!I.lireInstantaneEcran('journee', UID), 'B sans vue : la copie est prise et rendue');
  H.noterAbonnement(localStorage, UID, { ok: true, proprietaire: true, plan: 'illimite', droits: P.droitsDuPlan('illimite') });
  localStorage.setItem('vrm_voir_comme', JSON.stringify({ vue: 'gratuit', uid: UID, jusqua: maintenant + 3600e3 }));
  dit(I.lireInstantaneEcran('journee', UID) === null && I.ecrireInstantaneEcran('journee', snap) === false, 'B pendant la vue : la copie du propriétaire n’est ni montrée ni refaite');
  dit(Object.keys(C.lireIndexCopies(UID)).length === 0, 'B pendant la vue : l’index des copies ne dit rien');
  H.noterAbonnement(localStorage, UID, { ok: true, voirComme: 'gratuit', plan: 'gratuit', droits: P.droitsDuPlan('gratuit') });
  dit(JSON.parse(localStorage.getItem(H.cleAboDernier(UID))).x.plan === 'illimite', 'B la vue n’écrit pas l’offre de ce compte pour le hors ligne');
  localStorage.removeItem('vrm_voir_comme');
  dit(!!I.lireInstantaneEcran('journee', UID), 'B vue quittée : sa copie est encore là');
  H.noterAbonnement(localStorage, UID, rep('pro'));
  dit(V.calculsVite(JSON.parse(localStorage.getItem(H.cleAboDernier(UID))).x) === true, 'B hors ligne, un abonné Pro garde ses sommes');
  dit(V.effacerCopiesSiFerme(UID, rep('gratuit')) === true && !I.lireInstantaneEcran('journee', UID), 'B l’offre se ferme : les copies prises avant partent');
  dit(V.effacerCopiesSiFerme(UID, rep('gratuit')) === false, 'B … une seule fois');
  // C
  dit(/if \(calculs !== true\) \{[\s\S]{0,900}courbe: null, comptes: null, objectif: null, aVenir: null, stats2: \{ stock: \{ enLigne \} \} \}/.test(branche) && branche.indexOf('if (calculs !== true)') < branche.indexOf('cartesEnPlus(P'), 'C hors offre, rien n’est calculé ni passé à l’écran');
  dit(/porteMonnaie=\{calculs === true \|\|/.test(branche), 'C le porte-monnaie suit l’offre');
  // D
  const f = F.favorisParSite({ parSite: { vinted: { n: 3, favoris: { total: 12, n: 3 } }, ebay: { n: 4, favoris: { total: 5, n: 2 } } } });
  dit(f.vinted.n === 12 && !f.vinted.partiel && f.ebay.n === 5 && f.ebay.partiel, 'D le nombre lu de chaque site, « au moins » si une partie', f);
  const g = F.favorisParSite({ parSite: { vinted: { n: 3, favoris: { total: null, n: 0 } } } });
  dit(g.vinted === null && g.ebay === null && F.favorisParSite(null).vinted === null, 'D pas lu : null, jamais 0', g);
  // E
  const et = (i, c, co, comptes = [], code = 'afaire') => ({ etapes: [{ cle: 'installer', etat: i }, { cle: 'connecter', etat: c }, { cle: 'comptes', etat: co }], comptes, global: { code } });
  dit(T.pasDuTuto(et('afaire', 'afaire', 'afaire')) === 1 && T.pasDuTuto(et('fait', 'afaire', 'afaire')) === 1 && T.pasDuTuto(et('fait', 'fait', 'afaire')) === 2 && T.pasDuTuto(et('fait', 'passu', 'afaire')) === 1, 'E l’étape en cours suit les états prouvés');
  dit(T.tutoMontre(et('afaire', 'afaire', 'afaire')) && !T.tutoMontre(et('afaire', 'afaire', 'afaire', [{ id: 1 }])) && !T.tutoMontre(et('fait', 'fait', 'fait', [], 'pret')) && !T.tutoMontre(et('afaire', 'afaire', 'afaire', [], 'lecture')), 'E montré seulement avant le premier compte');
  // F
  const l = [{ pseudo: 'a', rang: 1, valeur: 20, manque: 0 }, { pseudo: 'b', rang: 2, valeur: 14, manque: 0 }, { pseudo: 'c', rang: 3, valeur: 9, manque: 0, moi: true }];
  const e = L.versLaPlaceDuDessus(l, l[2]);
  dit(e && e.pseudo === 'b' && e.ecart === 5, 'F l’écart est celui de la place juste au-dessus', e);
  dit(L.versLaPlaceDuDessus(l, { ...l[2], manque: 2 }) === null && L.versLaPlaceDuDessus([l[0], { ...l[1], manque: 1 }, l[2]], l[2]) === null && L.versLaPlaceDuDessus(l, { ...l[0], moi: true }) === null && L.versLaPlaceDuDessus(l, { ...l[2], valeur: null }) === null, 'F une valeur partielle ou pas lue : aucun écart annoncé');
  // G
  const menu = app.slice(app.indexOf('function groupesMenu('), app.indexOf('function BarreCoqueMenu('));
  dit(menu.length > 5000 && !/[\[,]\s*ext\s*[,\]]/.test(menu) && !/ligneNav\('extension'\)/.test(app), 'G « Brancher VRM » n’est dans aucun menu');
  dit(['photosMenuV4', 'publications', 'favoris', "tuile('garage')", "tuile('emails')", 'scannerColis.onChoisir', 'scannerFiligrane.onChoisir', 'automatisations-ext', 'journalIa', 'dist', 'mesSites', "'question'", "tuile('communaute')"].every((x) => menu.slice(menu.indexOf('const v4 = [') - 1600).includes(x)), 'G chaque écran du menu d’avant est encore joint');
  // H — la communauté, le parrainage et l'affiliation demandent avec la feuille de VRM, jamais la boîte du navigateur
  dit(boites.length === 0, 'H aucune boîte du navigateur (confirm, alert, prompt)', boites);
  const c1 = K.couperQuestion('Fermer « X » ? Plus personne ne pourra y entrer.'), c2 = K.couperQuestion('Les membres verront tes ventes. Continuer ?');
  dit(c1.title === 'Fermer « X » ?' && c1.desc === 'Plus personne ne pourra y entrer.' && c2.title === 'Continuer ?' && c2.desc === 'Les membres verront tes ventes.', 'H la question en titre, ce que ça change dessous', { c1, c2 });
  let vu = null; K.poserConfirmation((o) => { vu = o; return Promise.resolve(false); });
  const non = await K.confirmer('Quitter ? Fini.', { ok: 'Quitter', danger: true }); K.poserConfirmation(() => Promise.resolve(true)); const oui = await K.confirmer('Quitter ?'); K.poserConfirmation(() => Promise.resolve(undefined)); const ferme = await K.confirmer('Quitter ?'); K.poserConfirmation(null);
  dit(non === false && oui === true && ferme === false && vu.ok === 'Quitter' && vu.danger === true, 'H seul un « oui » agit ; fermer la feuille = non', { non, oui, ferme });
  return { ok, ko };
}

async function monter(muter = null) {
  // Une copie des seuls dossiers utiles, pour pouvoir réaffaiblir une règle sans toucher au dépôt.
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-menu-offres-'));
  fs.cpSync(path.join(R, 'src'), path.join(D, 'src'), { recursive: true }); fs.mkdirSync(path.join(D, 'api')); fs.cpSync(path.join(R, 'api/_lib'), path.join(D, 'api/_lib'), { recursive: true });
  fs.copyFileSync(path.join(R, 'package.json'), path.join(D, 'package.json')); fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(D, 'node_modules'));
  if (muter) { const f = path.join(D, muter[0]); const s = fs.readFileSync(f, 'utf8'); if (!s.includes(muter[1])) throw new Error('mutation introuvable : ' + muter[1]); fs.writeFileSync(f, s.replace(muter[1], muter[2])); }
  const im = (f) => import(path.join(D, f));
  try {
    global.localStorage = magasin();
    const [K, V, C, I, H, F, T, L, P] = await Promise.all(['src/confirmer.js', 'src/abonnement/calculsVite.js', 'src/copieEcran.js', 'src/instantaneEcran.js', 'src/porteHorsLigne.js', 'src/navigation/favorisSites.js', 'src/brancher/tutoRegle.js', 'src/communaute/ecartRang.js', 'api/_lib/plan-regle.js'].map(im));
    const boites = []; for (const d of ['communaute', 'affiliation', 'parrainage']) for (const f of fs.readdirSync(path.join(D, 'src', d))) if (/\.jsx?$/.test(f) && /(?:window\.|[^.\w])(?:confirm|alert|prompt)\(/.test(sansComm(fs.readFileSync(path.join(D, 'src', d, f), 'utf8')))) boites.push(d + '/' + f);
    return await juger({ K, boites, V, C, I, H, F, T, L, P, branche: sansComm(fs.readFileSync(path.join(D, 'src/aujourdhui/Branche.jsx'), 'utf8')), app: sansComm(fs.readFileSync(path.join(D, 'src/App.jsx'), 'utf8')) });
  } finally { fs.rmSync(D, { recursive: true, force: true }); }
}
const MUTATIONS = [
  ['la porte ouvre au Gratuit', 'src/abonnement/calculsVite.js', "e === 'non' ? false", "e === 'non' ? true"],
  ['pas lu vaut ouvert', 'src/abonnement/calculsVite.js', 'retenuOuvert ? true : undefined', 'true'],
  ['la copie du propriétaire se montre dans la vue', 'src/instantaneEcran.js', "if (!uid || !ls || !PREFIXES_INSTANTANE[ecran] || vueSansCopie()) return null;", "if (!uid || !ls || !PREFIXES_INSTANTANE[ecran]) return null;"],
  ['la vue s’écrit comme l’offre du compte', 'src/porteHorsLigne.js', " || x.voirComme) return false;", ") return false;"],
  ['le plan n’est plus rangé pour le hors ligne', 'src/porteHorsLigne.js', "'plan', 'droits', ", ''],
  ['les sommes repassent à l’écran', 'src/aujourdhui/Branche.jsx', 'if (calculs !== true) {', 'if (false) {'],
  ['pas lu devient 0', 'src/navigation/favorisSites.js', 'return null;', 'return { n: 0, partiel: false };'],
  ['le tuto reste après le premier compte', 'src/brancher/tutoRegle.js', 'etat.comptes.length === 0', 'true'],
  ['un écart entre deux valeurs partielles', 'src/communaute/ecartRang.js', 'devant.manque > 0', 'false'],
  ['quitter un groupe rouvre la boîte du navigateur', 'src/communaute/Accompagnement.jsx', '(await confirmer(', '(window.confirm('],
  ['fermer la feuille vaut oui', 'src/confirmer.js', ' === true;', ' !== false;'],
  ['« Brancher VRM » revient au menu', 'src/App.jsx', 'tuiles: [mesSites,', 'tuiles: [mesSites, ext,'],
];
(async () => {
  const r = await monter();
  r.ok.forEach((m) => console.log('  ✅ ' + m)); r.ko.forEach((m) => console.log('  ❌ ' + m));
  let rouges = 0;
  if (process.argv.includes('--mutation')) for (const [nom, ...m] of MUTATIONS) {
    const x = await monter(m).catch((e) => ({ ko: [], err: String(e && e.message) }));
    const rouge = x.ko.length > 0; if (rouge) rouges++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge (' + x.ko.length + ')' : 'VERTE ' + (x.err || '')}`);
    if (!rouge) r.ko.push('mutation ' + nom);
  }
  console.log(`${r.ko.length ? '❌' : '✅'} audit-menu-offres : ${r.ok.length} ✅ · ${r.ko.length} ❌${process.argv.includes('--mutation') ? ' · mutations rouges ' + rouges + '/' + MUTATIONS.length : ''}`);
  process.exit(r.ko.length ? 1 : 0);
})();
