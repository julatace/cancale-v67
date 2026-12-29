#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT · LES CHIFFRES D'ARGENT DISENT VRAI (27 déc. 2026, audit critique « chiffres »)
// ═══════════════════════════════════════════════════════════════════════════
// Dix défauts mesurés sur une copie réelle, un contrôle (au moins) par défaut. Données INVENTÉES, VRAIES fonctions du dépôt.
//   1  Un compte lu « Vinted Pro » n'efface plus son passé : détail pas lu ⇒ comptée au prix de la liste, « à vérifier », jamais exclue.
//   2  Une page, une source : un calcul frais, entier et différent fait refaire la ligne publiée ; le second nombre attend.
//   3  « Mon stock grossit ? » compte les ventes FAITES du mois, pas les seules finalisées.
//   4  « N pas encore finalisées » : parmi les ventes VENDUES ce mois-ci.
//   5  « Pas relié » n'est pas « pas vendu » (Tes meilleures sources).
//   6  Une Factur-X numérotée est au registre : jamais « Aucune facture émise ».
//   7  « En ligne » sans les masquées ; elles ont leur segment et restent dans « Toutes ».
//   8  Stock : « Articles » = le même total au téléphone et à l'ordinateur.
//   9  Aucun « meilleur mois » tant que des ventes de l'année ne sont pas datées.
//   10 La tuile du plus fort jour s'appelle « Meilleur jour », pas « Par jour ».
// Lancer : node scripts/audit-chiffres-vrais.cjs   ·   `--mutation` : chaque règle réaffaiblie doit ROUGIR   ·   `--avant <commit>` :
// l'arbre de ce commit doit être ROUGE sur les dix défauts (cc3c9dcabc = l'arbre d'avant ces corrections).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync, execFileSync } = require('child_process');
const DEPOT = path.join(__dirname, '..');
const RACINE = process.env.CV_RACINE || DEPOT;
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const code = (f) => lire(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
const J = 86400000, iso = (y, m, j, h = 12) => new Date(Date.UTC(y, m - 1, j, h)).toISOString();
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

async function controles() {
  const res = [];
  const ok = (d, nom, cond, vu) => res.push({ d, nom, ok: !!cond, vu });
  const bloc = async (d, f) => { try { await f(); } catch (e) { ok(d, 'le contrôle s’exécute', false, String((e && e.message) || e).slice(0, 160)); } };

  await bloc(1, async () => {
    const V = await imp('src/vintedPro.js'), R = await imp('api/_lib/ventes-regle.js');
    const vente = (tx, prix, date = iso(2026, 11, 3)) => ({ transaction_id: tx, price: { amount: prix, currency_code: 'EUR' }, status: 'Commande finalisée', transaction_user_status: 'completed', date, title: 'Article inventé', _acc: { vinted_user_id: '77' } });
    const L = [vente('1', '40.00'), vente('2', '31.48'), vente('3', '20.00'), vente('4', '55.50'), vente('5', '33.00')];
    // 2 : détail lu, deux prix à 0,48 € ⇒ article ; 5 : 2,50 € d'écart ⇒ à part, comme avant ; 1 : égal ; 3 et 4 : détail PAS LU.
    const txns = new Map([['1', { prix: '40.0', devise: 'EUR' }], ['2', { prix: '31.0', devise: 'EUR' }], ['5', { prix: '30.5', devise: 'EUR' }]]);
    const vers = Object.fromEntries(L.map((o) => [o.transaction_id, iso(2026, 11, 14)]));
    const calc = (items, declare = {}) => R.ventesDeclarables({ vinted: items, versements: vers, declare });
    const cts = (d) => d.lignes.reduce((t, l) => t + Math.round(l.eur * 100), 0);
    const d = calc(V.appliquerPrixPro(L, { pro: true, txns }));
    ok(1, 'compte devenu Pro : les ventes au détail pas lu restent dans le CA (40 + 31 + 20 + 55,50 = 146,50 €)', cts(d) === 14650 && d.lignes.length === 4, `${cts(d)} c · ${d.lignes.length}`);
    ok(1, 'elles sont comptées et dites « à vérifier » : 2, ni plus ni moins', typeof V.aVerifierPro === 'function' && V.aVerifierPro(d.lignes) === 2 && d.lignes.filter((l) => l.proAVerif).map((l) => l.id).join() === 'vinted:3,vinted:4');
    ok(1, 'détail LU : la règle d’avant tient (0,48 € ⇒ prix de l’article ; 2,50 € ⇒ à part, nommée)', d.lignes.some((l) => l.id === 'vinted:2' && l.eur === 31 && l.ecartC === 48) && d.ecartees.length === 1 && d.ecartees[0].id === 'vinted:5');
    const p = calc(V.appliquerPrixPro(L, { pro: true, txns: null }));
    ok(1, 'détails illisibles (lecture ratée) : aucune vente perdue, les 5 comptées et à vérifier', p.lignes.length === 5 && V.aVerifierPro && V.aVerifierPro(p.lignes) === 5, p.lignes.length);
    const av = V.appliquerPrixPro([vente('5', '33.00', iso(2026, 9, 1)), vente('3', '20.00', iso(2026, 9, 1))], { pro: true, txns, depuis: Date.parse(iso(2026, 10, 1)) });
    const dv = calc(av);
    ok(1, 'vendue AVANT le passage en Pro (date lue) : prix de la liste, sans réserve', dv.lignes.length === 2 && cts(dv) === 5300 && !dv.lignes.some((l) => l.proAVerif || l.ecartC));
    const f = R.ventesFaites({ vinted: V.appliquerPrixPro(L, { pro: true, txns }) });
    ok(1, '« Vendu » ne contient aucune vente que le CA déclaré ignore sans la nommer', f.lignes.every((l) => d.lignes.some((x) => x.id === 'vinted:' + l.tx) || d.ecartees.some((x) => x.id === 'vinted:' + l.tx)));
    // (29 déc.) Déclarer pose aussi « N en lecture » (ventes estimées, 99091234e0) dans la même couverture : « à vérifier » y reste, à côté du montant.
    const app = code('src/App.jsx'), cb = code('src/ecrans/Comptabilite.jsx'), cp = code('src/ecrans/Compta.jsx');
    ok(1, 'l’app et la copie serveur portent la marque, la ligne publiée en porte le nombre par mois, Déclarer le dit à côté du montant',
      (app.match(/proAVerif: true/g) || []).length === 2 && /nVerif: k/.test(cb) && /aVerifierPro\(lignes, \(l\) => l\.ym === m\.ym\)/.test(cb) && /couverture: \[couverture, (?:enLectureV \? [^\n\]]*?: '', )?nVerif \? tr\('nc\.verif', \{ n: nVerif \}\)/.test(cp));
    ok(1, 'le registre « J’ai déclaré » garde ses ventes et son mois', calc(V.appliquerPrixPro(L, { pro: true, txns }), { '2026-10': { ids: ['vinted:5'], ca: 33 } }).lignes.some((l) => l.id === 'vinted:5' && l.ym === '2026-10'));
  });

  await bloc(2, async () => {
    const S = await imp('src/argent/sourceUnique.js');
    const ym = (t) => new Date(t).toISOString().slice(0, 7);
    const frais = S.recuParMois([{ ts: Date.parse(iso(2026, 11, 3)), eur: 10.1 }, { ts: Date.parse(iso(2026, 11, 9)), eur: 20.2 }, { ts: null, eur: 99 }], ym);
    ok(2, 'le reçu frais, par mois, au centime ; une vente sans date dans aucun mois', JSON.stringify(frais) === '{"2026-11":30.3}', JSON.stringify(frais));
    ok(2, 'même reçu ⇒ rien ; un mois différent ou absent ⇒ différent ; pas de ligne ⇒ rien à comparer', !S.recuDiffere(frais, { '2026-11': 30.3 }) && S.recuDiffere(frais, { '2026-11': 31 }) && S.recuDiffere(frais, { '2026-11': 30.3, '2026-10': 5 }) && !S.recuDiffere(frais, null));
    const src = lire('src/App.jsx'), i = src.indexOf('let _argentPerime = false'), k = src.indexOf('const calculArgentDu =', i);
    const fab = new Function('window', 'CALCUL_ARGENT_REPOS_MS', 'Event', src.slice(i, k) + '; return { signalerArgentPerime, prendre: () => { _argentPerime = "pris"; }, finir: () => { _argentPerime = false; } };');
    let monte = false; const w = { dispatchEvent: () => { if (monte) A.prendre(); } };
    const A = fab(w, 900000, class { constructor(t) { this.type = t; } });
    ok(2, 'aucun calcul monté pour refaire la ligne ⇒ rien n’attend (jamais un « … » sans fin)', A.signalerArgentPerime() === false);
    monte = true; const B = fab({ dispatchEvent: () => B.prendre() }, 900000, class {});
    ok(2, 'un calcul monté prend la demande ⇒ le second nombre attend ; ensuite, une demande par quart d’heure au plus', B.signalerArgentPerime() === true && (B.finir(), B.signalerArgentPerime() === false));
    const cp = code('src/ecrans/Compta.jsx'), cb = code('src/ecrans/Comptabilite.jsx');
    ok(2, 'le livre des recettes compare à la ligne publiée (calcul entier, SES déclarations comprises comme elle) et attend ; même inchangée, la ligne est réécrite, ce qui libère l’écran ; le calcul seul peut alors remplacer une ligne fraîche',
      /calc\.entier && !calc\.attente && versements && calc\.declCompare \? recuParMois\(calc\.declCompare\.lignes/.test(cp) && /declarablesCompta\(\{ \.\.\.entree, declare: regDecl \}\)/.test(cp) && /!fraiche \|\| argentPerime\(\)\) save\('vinted_urssaf_mois'/.test(cb) && /recuDiffere\(frais, lignePub\.recu\) && signalerArgentPerime\(\)/.test(cp) && /if \(refait\) return undefined;/.test(cp) && /only === 'calculs' && !argentPerime\(\)/.test(cb));
  });

  await bloc(3, async () => {
    const C = await imp('src/argent/constatsDecisions.js');
    const NOW = Date.parse(iso(2026, 12, 24)), t = (j) => Date.parse(iso(2026, 12, j));
    const arts = [{ plateforme: 'Vinted', ts: t(3), eur: 40, achat: 15 }];   // UNE seule finalisée
    const venduLignes = [3, 10, 12, 18, 22].map((j) => ({ plateforme: 'Vinted', ts: t(j), eur: 40 }));
    const vendus = C.instantsVendus ? C.instantsVendus(venduLignes, [{ plateforme: 'Vinted', ts: t(23) }, { ts: null }]) : null;
    const pub = { v: 1, L: [1, 2, 4].map((j) => [t(j), 'vinted', 'a', 1000, 'EUR', '', 0, 0, 0]) };
    const F = C.fluxStock({ arts, pubAchats: pub, vendus, maintenant: NOW }), m = F[F.length - 1];
    ok(3, 'décembre : 3 achetés, 6 vendus (dont 1 au prix pas lu) ⇒ −3 ; un seul prix d’achat connu, 5 manquants nommés', m.entrees === 3 && m.sorties === 6 && m.solde === -3 && m.sortiesEur === 15 && m.sortiesSans === 5, JSON.stringify(m));
    const n = C.fluxStock({ arts, pubAchats: pub, vendus: null, maintenant: NOW }).pop();
    ok(3, 'ventes pas lues ⇒ sorties et solde « pas su », jamais les seules finalisées', n.sorties === null && n.solde === null, JSON.stringify(n));
    ok(3, 'point mort : « Déjà 6 », comme Vendu', C.pointMort({ arts, vendus, fixesMois: 0, maintenant: NOW }).faites === 6);
    ok(3, 'l’écran donne LES lignes de « Vendu » aux constats', /<ConstatsArgent [^>]*vendu=\{vendu\}/.test(code('src/argent/AnalysesArgent.jsx')) && /constatsDecisions\(\{ arts, vendus,/.test(code('src/argent/ConstatsArgent.jsx')));
  });

  await bloc(4, async () => {
    const S = await imp('src/argent/sourceUnique.js');
    const pub = { jours: { '2026-11-30': [9, 1], '2026-12-02': [3, 1], '2026-12-20': [1, 1] }, versees: { '2026-12-05': [18, 1] } };
    ok(4, '4 finalisées parmi les vendues de décembre (pas les 18 reçues en décembre)', S.finaliseesDuMoisVendu(pub, '2026-12') === 4 && S.finaliseesDuMoisVendu(null, '2026-12') === null);
    ok(4, 'Argent retire CE nombre-là du vendu', /const nFin = finaliseesDuMoisVendu\(pubG, ymSel\);/.test(code('src/ecrans/Compta.jsx')));
  });

  await bloc(5, async () => {
    const M = await imp('src/meilleuresSources.js');
    const s = { pasRevendus: 1906, attenteMoyenne: 379, plusVieux: 1222, revendus: 18, articles: 1924, nBenef: 18, sansPrix: 0 };
    // Le français des écrans est chargé à part : sans navigateur, `tr` rend la clé — on lit SON texte dans le dictionnaire.
    const D = (await imp('src/i18n/langues/fr/achats.js')).default, dit = (k, v) => String(D[k] || k).replace(/\{(\w+)\}/g, (x, n) => (v[n] == null ? x : v[n]));
    const T = dit(M.texteAttente(s), { n: s.pasRevendus });
    ok(5, 'des ventes sans achat relié : « 1906 sans vente reliée », ni « pas revendus », ni 379 j, ni 1222 j', /1.?906/.test(T) && /reliée/.test(T) && !/revendu|379|1.?222/.test(T), T);
    ok(5, 'la couverture dit « reliés à une vente », pas « revendus »', /reli/.test(M.texteCouvertureSource(s)) && !/revendu/.test(M.texteCouvertureSource(s)), M.texteCouvertureSource(s));
    ok(5, 'tout relié (prouvé) : l’attente reste dite', M.toutRelieDe && M.toutRelieDe({ sources: [], sansAchat: 0, achatPasLu: 0, vintedLus: true }) && !M.toutRelieDe({ sansAchat: 1 }) && /^achats\.ms\.attente\.n(?!1)|379/.test(M.texteAttente(s, { toutRelie: true })) && /\{j\} j/.test(D['achats.ms.attente.n']));
  });

  await bloc(6, async () => {
    const F = await imp('src/argent/facturesFx.js');
    const c = { facturx: { parVente: { 'vinted:9': { numero: 'FX-2026-0001', emiseLe: Date.parse(iso(2026, 11, 10)) }, 'vinted:8': { numero: 'FX-2026-0002', emiseLe: Date.parse(iso(2026, 12, 1)) } } } };
    const L = F.facturesFx(c, { l: [['Vinted', 'a', '9', 1, 42.5]] });
    ok(6, 'les deux Factur-X sortent, la plus récente d’abord, le montant de LA vente (pas trouvée ⇒ null, jamais 0)', L.length === 2 && L[0].numero === 'FX-2026-0002' && L[0].ttc === null && L[1].ttc === 4250, JSON.stringify(L));
    ok(6, 'la page Factures les reçoit et les ajoute aux factures Pro', /fx: fxEmises/.test(code('src/ecrans/Compta.jsx')) && /\[\.\.\.pro, \.\.\.L\]/.test(code('src/FacturePro.jsx')));
  });

  await bloc(7, async () => {
    const M = await imp('src/articles/modele.js');
    const art = (cle, ...etats) => ({ cle, titre: cle, annonces: etats.map((etat, i) => ({ site: i ? 'leboncoin' : 'vinted', id: cle + i, etat, compte: 'a' })) });
    const A = [art('a', 'enligne'), art('b', 'enligne'), art('c', 'masquee'), art('d', 'pause'), art('e', 'masquee', 'enligne'), art('f', 'brouillon'), art('g', 'aconfirmer')];
    const n = M.compterArticles(A).tous;
    ok(7, '« En ligne » : 3 (la masquée et la pause n’y sont pas) ; à part : 2 ; « Toutes » : les 7, aucune perdue', n.enligne === 3 && n.masquees === 2 && n.toutes === 7, JSON.stringify(n));
    ok(7, 'une masquée n’est jamais « à publier »', M.filtrerArticles([art('h', 'masquee', 'brouillon')], { etat: 'apublier' }).length === 0);
  });

  await bloc(8, async () => {
    const c = code('src/stockV2/StockV4.jsx'), m = /const nTotal = ([^;]+);/.exec(c);
    const f = m && new Function('nAffiche', 's', 'return ' + m[1]);
    ok(8, 'le téléphone écrit le total de l’étagère (95), comme l’ordinateur ; annonces pas lues ⇒ « — »', !!f && f(84, { lignes: Array(95) }) === 95 && f(null, { lignes: Array(11) }) === null && /data-v4st-paires=\{memeNombre \|\| nTotal != null \? String\(nTotal\)/.test(c) && /nTotal == null \? '—' : nombre\(nTotal\)/.test(c));
    ok(8, '« En ligne » reste nommé dessous quand il diffère', /nAffiche !== nTotal \? <span[^>]*data-v4st-en-ligne/.test(c));
  });

  await bloc(9, async () => {
    const c = code('src/ClotureVue.jsx'), m = /export const anneeComplete = (\(e\) => [^;]+);/.exec(c);
    const f = m && new Function('return ' + m[1])();
    ok(9, 'année à trous ⇒ aucun « meilleur mois » ; année entière ⇒ il est dit', !!f && !f({ partiel: true }) && !f({ partiel: false, aDaterSur: { n: 844 } }) && f({ partiel: false, aDaterSur: null }) && /iMax >= 0 && complet \?/.test(c) && /complet=\{anneeComplete\(e\)\}/.test(c));
  });

  await bloc(10, async () => {
    const T = {}; for (const l of LANGUES) T[l] = (await imp(`src/i18n/langues/${l}/graphes.js`)).default['gx.n.jours'];
    ok(10, 'la tuile du plus fort jour dit « Meilleur jour » dans les 5 langues', T.fr === 'Meilleur jour' && T.en === 'Best day' && T.es === 'Mejor día' && T.it === 'Giorno migliore' && T.de === 'Bester Tag', JSON.stringify(T));
    const V = await Promise.all(LANGUES.map(async (l) => (await imp(`src/i18n/langues/${l}/argentMieux.js`)).default['nc.verif']));
    ok(1, 'le nombre « à vérifier » existe dans les 5 langues, 8 mots au plus', V.every((v) => v && v.one && v.other && v.other.split(/\s+/).length <= 8));
  });
  return res;
}

const MUTATIONS = [
  [1, 'src/vintedPro.js', "if (!txn) return { compter: true, code: 'pro-a-verifier', aVerifier: true };", "if (!txn) return { compter: false, code: 'pro-pas-lu', raison: RAISON_PRO_PAS_LU };"],
  [1, 'src/vintedPro.js', "if (!txn) return { compter: true, code: 'pro-a-verifier', aVerifier: true };", "if (!txn) return { compter: true };"],
  [1, 'src/vintedPro.js', 'tVente < depuis)', 'false)'],
  [2, 'src/argent/sourceUnique.js', '> 1) return true;', '> 1e12) return true;'],
  [2, 'src/ecrans/Compta.jsx', '    if (refait) return undefined;\n', ''],
  [3, 'src/argent/constatsDecisions.js', 'const nS = vendusEntre(vendus, m.de, m.a);', 'const nS = S.length;'],
  [4, 'src/argent/sourceUnique.js', 'Object.entries(pub.jours)', 'Object.entries(pub.versees)'],
  [5, 'src/meilleuresSources.js', "  if (!toutRelie) return tr('achats.ms.attente.sansVente', { n: s.pasRevendus });\n", ''],
  [6, 'src/FacturePro.jsx', '[...pro, ...L]', '[...pro]'],
  [7, 'src/articles/modele.js', "enligne: ['enligne', 'verification'], masquees", "enligne: ['enligne', 'verification', 'masquee', 'pause'], masquees"],
  [8, 'src/stockV2/StockV4.jsx', 'Math.max(nAffiche, s.lignes.length)', 'nAffiche'],
  [9, 'src/ClotureVue.jsx', '&& !(e.aDaterSur && Number(e.aDaterSur.n) > 0)', ''],
  [10, 'src/i18n/langues/fr/graphes.js', '"Meilleur jour"', '"Par jour"'],
];
const seul = (racine) => { const r = spawnSync(process.execPath, [__filename, '--json'], { env: { ...process.env, CV_RACINE: racine }, encoding: 'utf8', timeout: 120000, maxBuffer: 1 << 26 }); try { return JSON.parse(r.stdout.slice(r.stdout.indexOf('['))); } catch (_) { return null; } };

(async () => {
  const arg = process.argv.slice(2);
  if (arg.includes('--json')) { console.log(JSON.stringify(await controles())); process.exit(0); }
  if (arg.includes('--avant')) {
    const ref = arg[arg.indexOf('--avant') + 1] || 'HEAD', d = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-avant-'));
    try {
      execFileSync('bash', ['-c', `git -C "${DEPOT}" archive ${/^[\w./-]+$/.test(ref) ? ref : 'HEAD'} src api/_lib package.json | tar -x -C "${d}"`]);
      const r = seul(d) || [], rouges = new Set(r.filter((x) => !x.ok).map((x) => x.d));
      for (let k = 1; k <= 10; k += 1) console.log(`${rouges.has(k) ? 'OK  rouge' : 'KO  VERT'} défaut ${k} sur ${ref}`);
      process.exit(rouges.size === 10 ? 0 : 1);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  const r = await controles(); let ko = 0;
  for (const x of r) { if (!x.ok) ko += 1; console.log(`${x.ok ? '✅' : '❌'} ${x.d}. ${x.nom}${x.ok || x.vu === undefined ? '' : ' — vu : ' + x.vu}`); }
  console.log(`\n${ko ? '❌' : '✅'} audit-chiffres-vrais : ${r.length - ko} vert(s), ${ko} rouge(s)`);
  if (ko || !arg.includes('--mutation')) process.exit(ko ? 1 : 0);
  // Une copie de travail (src et api/_lib), chaque mutation posée puis retirée.
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-mut-')); let rates = 0;
  try {
    for (const x of ['src', 'api/_lib']) fs.cpSync(path.join(DEPOT, x), path.join(d, x), { recursive: true });
    fs.copyFileSync(path.join(DEPOT, 'package.json'), path.join(d, 'package.json'));
    for (const [n, f, a, b] of MUTATIONS) {
      const p = path.join(d, f), brut = fs.readFileSync(p, 'utf8');
      if (!brut.includes(a)) { console.log(`KO  mutation introuvable (défaut ${n}) : ${f}`); rates += 1; continue; }
      fs.writeFileSync(p, brut.replace(a, b));
      const m = seul(d), rouge = !!m && m.some((x) => !x.ok && x.d === n);
      fs.writeFileSync(p, brut);
      console.log(`${rouge ? 'OK  rouge' : 'KO  VERT'} · défaut ${n} · ${f}`); if (!rouge) rates += 1;
    }
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
  console.log(rates ? `❌ ${rates} mutation(s) pas attrapée(s)` : `✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations attrapées`);
  process.exit(rates ? 1 : 0);
})();
