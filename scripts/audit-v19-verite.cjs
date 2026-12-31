#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE DONNÉE AFFICHÉE EST VRAIE (31 déc., Julien : « Tu dois regarder chaque donnée, si ce qu'elle affiche est vrai »)
//  Les écarts trouvés en comparant l'app aux lignes brutes (docs/passation/2026-12-31-verite.md), chacun sur un jeu INVENTÉ dont la réponse
//  est comptée à la main ici. Les VRAIES règles sont exécutées. `--mutation` : chaque correction affaiblie doit rougir.
//  RACINE=<arbre> : juge un autre arbre (rouge sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [RACINE, path.join(__dirname, '..')] }));
let ko = 0, muet = false;
const dit = (ok, t, d) => { if (!ok) ko++; if (!muet) console.log(`  ${ok ? '✅' : '❌'} ${t}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
// Un module du dépôt, exécuté tel quel (ses imports compris) ; `mut` remplace un morceau du fichier nommé.
async function charger(fichier, mut, aussi) {
  let pris = !mut || mut.f !== fichier;
  const entree = aussi ? { stdin: { contents: `export * from './${path.basename(fichier)}';\n${aussi}`, resolveDir: path.join(RACINE, path.dirname(fichier)), loader: 'js' } } : { entryPoints: [path.join(RACINE, fichier)] };
  const r = await esbuild.build({ ...entree, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent', loader: { '.js': 'jsx', '.css': 'empty' },
    plugins: mut ? [{ name: 'm', setup(b) { b.onLoad({ filter: new RegExp(mut.f.split('/').pop().replace('.', '\\.') + '$') }, (a) => { if (path.relative(RACINE, a.path) !== mut.f) return undefined; const t = fs.readFileSync(a.path, 'utf8'); if (!mut.de.test(t)) throw new Error('mutation sans prise : ' + mut.f); pris = true; return { contents: t.replace(mut.de, mut.par), loader: 'jsx' }; }); } }] : [] });
  if (!pris) throw new Error('mutation sans prise');
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}

// ── 1. « CETTE NUIT » (29 déc. 10 h 50 : « 4 codes de retrait arrivés la veille en journée, pas la nuit ») ──
const T = Date.parse('2026-12-29T07:10:00Z');   // 8 h 10 à Paris ; heures calmes 22 h → 8 h
const calme = { calme: { actif: true, debut: '22:00', fin: '08:00' } };
const ent = (seq, famille, su, fait) => ({ seq, famille, cat: famille, at: su, etat: 'calme', titre: 't' + seq, texte: '', url: '/', ...(fait ? { fait: Date.parse(fait) } : {}) });
const reveil = (R, entrees) => R.resumeReveil({ prefs: calme, journal: { n: 9, entrees }, lu: { luJusqua: 0, lus: [] }, dejaJour: null, dejaSeq: 0, maintenant: T });
async function nuit(mut) {
  const R = await charger('api/_lib/reveil-calme.js', mut);
  // Quatre colis arrivés le 28 en journée, appris du transporteur à 23 h : rien n'est arrivé cette nuit.
  const a = reveil(R, [1, 2, 3, 4].map((i) => ent(i, 'arrives', '2026-12-28T22:1' + i + ':00Z', '2026-12-28T1' + i + ':00:00Z')));
  dit(a.envoyer && a.n === 4 && !/nuit/i.test(a.title), 'quatre colis arrivés hier en journée : le titre ne dit pas « cette nuit »', a);
  dit(/4 codes? de retrait \(hier\)/.test(a.body), 'et le texte dit « hier »', a.body);
  const b = reveil(R, [ent(1, 'ventes', '2026-12-28T23:00:00Z', '2026-12-28T23:00:00Z'), ent(2, 'ventes', '2026-12-29T02:00:00Z')]);
  dit(b.title === 'Cette nuit : 2 notifications' && b.body === '2 ventes', 'deux ventes de la nuit : « Cette nuit », sans rien ajouter', b);
  const c = reveil(R, [ent(1, 'ventes', '2026-12-28T23:00:00Z'), ent(2, 'arrives', '2026-12-28T23:30:00Z', '2026-12-28T13:00:00Z'), ent(3, 'arrives', '2026-12-29T01:00:00Z', '2026-12-29T00:50:00Z')]);
  dit(!/nuit/i.test(c.title) && c.body === '1 vente · 2 codes de retrait (1 hier)', 'un mélange : seul le colis d’hier est daté', c);
  const d = reveil(R, [ent(1, 'arrives', '2026-12-28T22:30:00Z', '2026-12-26T10:00:00Z'), ent(2, 'arrives', '2026-12-28T22:31:00Z', '2026-12-28T10:00:00Z')]);
  dit(/avant cette nuit/.test(d.body) && !/hier/.test(d.body), 'l’un d’avant-hier : jamais « hier » pour les deux', d.body);
  // Le fait suit la notification jusqu'au journal, et jamais dans l'avenir.
  const J = await charger('api/_lib/journal-notifs.js', mut && mut.f === 'api/_lib/journal-notifs.js' ? mut : null);
  const r = J.ajouterEntree({}, { cat: 'colis', titre: 'x', texte: '', url: '/', etat: 'calme', fait: T - 9 * 3600e3 }, T).entree, f = J.ajouterEntree({}, { cat: 'colis', titre: 'x', etat: 'calme', fait: T + 3600e3 }, T).entree;
  dit(r.fait === T - 9 * 3600e3 && f.fait === undefined, 'le journal garde l’heure du fait (jamais une heure à venir)', [r.fait, f.fait]);
}


// ── 2. STATISTIQUES : la période se dit telle qu'elle est ; « À retirer » coûte SES colis ; « En livraison » = l'onglet d'Achats ──
const AUJ = Date.parse('2026-12-27T20:00:00Z'), J = 864e5;
async function statistiques(mut) {
  const S = await charger('src/statsVentes.js'), P = await charger('src/titrePeriodeStats.js', mut, `export { ajouterTextes } from './i18n/index.js'; export { default as TEXTES } from './i18n/langues/fr/journeeStats.js';`);
  P.ajouterTextes({ fr: P.TEXTES });   // la table française de l'écran, chargée avec lui dans l'app
  const t30 = P.titrePeriodeStats(S.bornesPeriode('j30', AUJ)), tM = P.titrePeriodeStats(S.bornesPeriode('mois', AUJ));
  dit(/30/.test(t30) && !/novembre|octobre/i.test(t30), 'une fenêtre de 30 jours ne s’appelle pas « Novembre »', t30);
  dit(/^Décembre · comparé à novembre$/.test(tM), 'un mois se dit par son nom', tM);
  const C = await charger('src/coupDoeil.js', mut);
  const L = (jours, c, etat) => [AUJ - jours * J, 'vinted', 'alice', c, 'EUR', '', 0, 0, 0, etat, 1];
  // Trois colis à retirer de 10, 20,50 et 30 € ; l'étape Vinted n'en connaît que deux (« livrée » pour le troisième), plus un achat à 99 € déjà retiré.
  const colis = [10, 20.5, 30].map((p, i) => ['', 0, '', 'c' + i, 0, '', '', '', 0, ['1', 'tx' + i, p, '']]);
  const base = { achats: { depuis: 0, L: [L(3, 1000, 'p'), L(3, 2050, 'p'), L(3, 3000, 'a'), L(4, 9900, 'p'), L(2, 1500, 'r'), L(1, 700, 'y'), L(9, 100, 'a')] }, aVenir: null, stock: null, de: AUJ - 30 * J, a: AUJ + 1, comptes: [{ uid: '1', login: 'alice', site: 'vinted' }] };
  const de = (retirer) => Object.fromEntries(C.coupDoeil({ ...base, retirer }).tuiles.map((x) => [x.cle, x]));
  const x = de({ total: 3, colis });
  dit(x.retirer.n === 3 && x.retirer.c === 6050 && x.retirer.k === 3 && !x.retirer.auMoins, 'à retirer : 3 colis, 60,50 €, 3 prix sur 3 (les prix de CES colis)', x.retirer);
  dit(x.retirer.parts && x.retirer.parts.reduce((t, p) => t + p.c, 0) === 6050 && x.retirer.parts[0].compte === 'alice', 'la part de chaque compte fait le total', x.retirer.parts);
  const y = de({ total: 2 });
  dit(y.retirer.n === 2 && y.retirer.c == null, 'sans le détail, trois achats « à retirer » ne donnent pas le coût de 2 colis', y.retirer);
  const z = de({ total: 3, colis: [colis[0], colis[1], [...colis[2].slice(0, 9), 0]] });
  dit(z.retirer.c === 3050 && z.retirer.auMoins && z.retirer.k === 2 && z.retirer.sansAchat === 1, 'un colis sans achat relié : « au moins », 2 prix sur 3', z.retirer);
  dit(x.route.n === 2 && x.route.c === 2200, 'en livraison : payés et expédiés, comme l’onglet d’Achats', x.route);
  const pub = C.publicationCoupDoeil({ ...base, retirer: { total: 3, colis } });
  dit(Object.fromEntries(C.coupDoeil({ ...pub, de: base.de, a: base.a }).tuiles.map((q) => [q.cle, q])).retirer.c === 6050, 'le panneau de l’extension compte le même coût');
  dit(!JSON.stringify(pub.retirer).includes('tx0'), 'et ne reçoit que le compte et le prix', pub.retirer);
}

// ── 3. LE NOMBRE SOUS UN MONTANT VIENT DE LA MÊME SOURCE (« 1 746,40 € · 18 ventes » : 33 ventes) ──
async function nombre(mut) {
  const Q = await charger('src/argent/quatre.js', mut), l = [{ c: 5000 }, { c: 2500 }];
  dit(Q.nombreSousMontant && Q.nombreSousMontant(l, 75, 9) === 2, 'la liste fait le montant : son nombre', null);
  dit(Q.nombreSousMontant && Q.nombreSousMontant(l, 100, 3) === 3, 'le montant publié est plus complet : SON nombre', null);
  dit(Q.nombreSousMontant && Q.nombreSousMontant(l, 100, null) === null && Q.nombreSousMontant(l, null, 3) === null, 'rien de sûr : pas de nombre', null);
}

// ── 4. L'ARRIVÉE ÉCRITE D'UN COLIS : jamais la date d'un rappel ──
async function arrivee(mut) {
  const A = await charger('api/_lib/arrivee-colis.js', mut), f = A.arriveeLueColis || (() => 'absente');
  const rappel = { status: 'available', subject: 'Rappel : récupère ton colis avant le 28/12/2026 #X', receivedAt: '2026-12-24T10:02:00Z' }, tr = { etat: 'disponible', etatAt: '2026-12-22T09:48:00Z' };
  dit(f(rappel, tr) === Date.parse(tr.etatAt), 'un rappel du 24, arrivé le 22 d’après le transporteur : le 22', f(rappel, tr));
  dit(f(rappel, null) === null, 'un rappel seul ne donne pas de date d’arrivée', f(rappel, null));
  dit(f({ status: 'available', subject: 'Votre colis est arrivé en consigne Pickup', receivedAt: '2026-12-26T11:42:00Z' }, null) === Date.parse('2026-12-26T11:42:00Z'), 'l’e-mail d’arrivée la donne', null);
  dit(f(rappel, { etat: 'disponible', etatAt: '2026-12-26T09:00:00Z' }) === null, 'une arrivée APRÈS le rappel (autre point) n’est pas crue', null);
}

// ── 5. LE WIDGET N'AJOUTE QU'UN COLIS PROUVÉ (« au moins 8 » pour 6 dans l'app) ; toute la route : audit-serveur-7dec S7 ──
async function widget(mut) {
  const W = await charger('api/_lib/retrait-vinted-depuis.js', mut), R = await charger('api/_lib/retrait-colis.js');
  const juger = (q) => R.etatRetrait(q, AUJ, '2026-12-27'), v = (l, o = {}) => W.colisVintedCompte(l, { cap: AUJ - 36e5, juger, ...o });
  const au = (j, code = 'available_for_pickup') => ({ code, at: new Date(AUJ - j * J).toISOString() });
  dit(v({ suivi: 'XW1', transporteur: 'Chronopost', etapes: [au(1)] }) === 'compte', 'arrivé hier : compté');
  dit(v({ suivi: 'XW1', transporteur: 'Chronopost', etapes: [au(9)] }) === 'non', 'au point depuis 9 jours, garde de 4 : pas compté');
  dit(v({ suivi: '', etapes: [] }) === 'passu' && v(undefined) === 'passu', 'sans n° de suivi, ou ligne pas lue : pas su');
  dit(v({ suivi: 'XW1', transporteur: 'Chronopost', etapes: [au(1), au(0.1, 'delivered')] }) === 'non', 'remis d’après SA dernière étape : pas compté');
  dit(v({ suivi: 'XW1', transporteur: 'Chronopost', etapes: [au(1)] }, { fini: (k) => k === 'XW1' }) === 'non', 'le transporteur dit CE n° retiré : pas compté');
}

// ── 6. LE PORTE-MONNAIE (« 3 102 € · Solde lu il y a 43 j », « — Disponible ») : les comptes lus depuis moins de 7 jours, la couverture dite ──
async function porteMonnaie(mut) {
  const P = await charger('src/porteMonnaie.js', mut), T0 = AUJ;
  const c = (uid, attente, dispo, j) => ({ uid, attente, dispo, at: T0 - j * J, jours: j });
  const r = (l, sur = null, garde = null) => P.resumePorteMonnaie(l, garde, sur, T0);
  const a = r([c('1', 2213.8, 12.4, 1), c('2', 32, 0, 3), c('3', 40, 0, 43)], 4);   // trois lus, un jamais lu
  dit(a.attente === 2245.8 && a.dispo === 12.4, 'le compte de 43 jours n’entre pas dans le total', a);
  dit(a.n === 2 && a.m === 4 && a.partiel === true && a.jours === 3, 'couverture 2 sur 4, l’âge est celui des comptes comptés', [a.n, a.m, a.jours]);
  dit((a.anciens || []).join() === '3' && a.parCompte.length === 3, 'l’ancien reste dans le détail, nommé');
  const b = r([c('1', 0, 0, 1), c('2', 5, 0, 43)], 2);
  dit(b.dispo === null && b.attente === null, 'zéro lu sur un compte sur deux : « — », jamais LE solde', b);
  const z = r([c('1', 7, 0, 1), c('2', 5, 0, 2)], 2);
  dit(z.dispo === 0 && z.attente === 12 && !z.partiel && z.jours === 2, 'tout est récent : 0 € disponible est un fait', z);
  const v = r([c('1', 50, 9, 30), c('2', 5, 1, 12)], 2);
  dit(v && v.attente === null && v.dispo === null && v.n === 0 && v.jours === 12, 'rien de récent : « — », la dernière lecture datée', v);
  const billing = [['1', '2213.80', '0.0', 1], ['3', '40.0', '3.0', 43]].map(([u, e, d, j]) => ({ id: `harvest_${u}_billing`, cap: new Date(T0 - j * J).toISOString(), balance: { amount: d, currency_code: 'EUR' }, pending: { amount: e, currency_code: 'EUR' } }));
  const D = P.porteMonnaieParCompte({ billing, releves: [], comptes: [{ uid: '1', nom: 'a' }, { uid: '3', nom: 'b' }], maintenant: T0 });
  dit(D.total.attente === 2213.8 && D.total.lus === 1 && D.total.sur === 2 && (D.total.anciens || []).join() === 'b', 'l’écran Porte-monnaie dit la même somme', D.total);
  dit(D.lignes.find((l) => l.uid === '3').attente === 40 && D.lignes.find((l) => l.uid === '3').ancien === true, 'et montre l’ancien solde avec sa date, hors total');
}

const PARTIES = [nuit, statistiques, nombre, arrivee, widget, porteMonnaie];
const MUTATIONS = [
  { nom: 'un solde de 43 jours compté', partie: porteMonnaie, f: 'src/porteMonnaie.js', de: /PM_ANCIEN_J = 7/, par: 'PM_ANCIEN_J = 400' },
  { nom: 'la couverture oubliée', partie: porteMonnaie, f: 'src/porteMonnaie.js', de: /partiel = m != null && R\.length < m/, par: 'partiel = false' },
  { nom: 'un 0 partiel dit comme LE solde', partie: porteMonnaie, f: 'src/porteMonnaie.js', de: /v === 0 && partiel \? null : v/, par: 'v' },
  { nom: '« cette nuit » écrit sans regarder l’heure du fait', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /avantNuit\.size \? 'À ton réveil' : /, par: '' },
  { nom: 'l’heure du fait ignorée', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /Number\.isSafeInteger\(e\.fait\) \? e\.fait : at/, par: 'at' },
  { nom: '« hier » pour tout ce qui précède la nuit', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /v\.hier && jourParis\(fait\) === veille/, par: 'true' },
  { nom: 'la fenêtre de 30 jours nommée par son premier mois', partie: statistiques, f: 'src/titrePeriodeStats.js', de: /if \(b\.jours\) return [^\n]+/, par: '' },
  { nom: 'le coût « à retirer » pris sur les achats de l’étape Vinted', partie: statistiques, f: 'src/coupDoeil.js', de: /const R0 = colis \? agreger\(colis\) : /, par: 'const R0 = ' },
  { nom: 'un ensemble plus grand que le nombre donne quand même un coût', partie: statistiques, f: 'src/coupDoeil.js', de: /R0 && R0\.m > nRet \? null : R0/, par: 'R0' },
  { nom: '« en livraison » sans les achats payés', partie: statistiques, f: 'src/coupDoeil.js', de: / \|\| l\.etat === 'y'/, par: '' },
  { nom: 'le nombre de la liste sous un montant publié', partie: nombre, f: 'src/argent/quatre.js', de: /if \(Math\.round\(Number\(valeur\) \* 100\) === sommeC\(L\)\) /, par: '' },
  { nom: 'la date du rappel écrite comme l’arrivée', partie: arrivee, f: 'api/_lib/arrivee-colis.js', de: /if \(a && a\.sur === 'oui'\) return a\.ms;/, par: 'if (a) return a.ms;' },
  { nom: 'l’arrivée datée au moment de la capture', partie: widget, f: 'api/_lib/retrait-vinted-depuis.js', de: /a \? a\.ms : cap/, par: 'cap' },
  { nom: 'un achat sans n° compté', partie: widget, f: 'api/_lib/retrait-vinted-depuis.js', de: /if \(!k\) return 'passu';/, par: '' },
  { nom: 'une remise ignorée', partie: widget, f: 'api/_lib/retrait-vinted-depuis.js', de: /if \(E\.length && FINI[^\n]+/, par: '' },
];
(async () => {
  if (!process.argv.includes('--mutation')) { for (const p of PARTIES) { console.log('\n' + p.name); try { await p(null); } catch (e) { dit(false, p.name + ' : ' + String(e.message).slice(0, 200)); } } console.log(ko ? `\n${ko} rouge(s)` : '\ntout est vert'); process.exit(ko ? 1 : 0); }
  muet = true; let survit = 0;
  for (const m of MUTATIONS) { ko = 0; let sans = ''; try { await m.partie(m); } catch (e) { if (/sans prise/.test(e.message)) sans = e.message; else ko++; } const tue = !sans && ko > 0; if (!tue) survit++; console.log(`  ${tue ? '✅ rougit' : '❌ SURVIT'} : ${m.nom}${sans ? ' (' + sans + ')' : ''}`); }
  process.exit(survit ? 1 : 0);
})();
