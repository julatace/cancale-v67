#!/usr/bin/env node
// AUDIT « L'APP ACCOMPAGNE » (31 déc. 2026, revue critique) — les règles PURES, exécutées, et leurs mutations (--mutation).
//  K  ce qui manque se calcule seul (src/calculs/fond.js) : manquant, périmé, écran fermé hors offre ; aucun texte de ces écrans n'envoie ailleurs ;
//  O  la carte Starter repliée ne montre que des droits OUVERTS (lignesCartes.js × CartesOffres.jsx) ;
//  A  « Allumé sur A, B » : les comptes allumés seulement, jamais sur une lecture ratée (automatisations/regle.js) ;
//  T  chaque clé de accompagne.js existe dans les 5 langues, avec les mêmes variables.
'use strict';
const path = require('path'), fs = require('fs'), esbuild = require('esbuild');
const R = path.join(__dirname, '..'); let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 260) : '')); } };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const charger = async (f, mut = null) => {
  let src = lire(f); if (mut) { if (!src.includes(mut[0])) throw new Error('mutation sans prise : ' + mut[0]); src = src.replace(mut[0], mut[1]); }
  const r = await esbuild.build({ stdin: { contents: src, resolveDir: path.dirname(path.join(R, f)), sourcefile: f, loader: 'jsx' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
};
async function K(mut) {
  const F = await charger('src/calculs/fond.js', mut), H = 3600000, now = 1e12, e = [];
  const c = (x, m) => { if (!x) e.push(m); };
  const base = { vrm_stats_stock: { dort: {}, enVente: {}, at: now - H }, vrm_achats_stats: { L: [], at: now - H }, vrm_colis_aposter: { liste: [], at: now - H } };
  const L = (o) => (k) => ({ ...base, ...o })[k];
  c(F.manquants('dashboard', L({})).length === 0 && F.aRefaire('dashboard', L({}), now).length === 0, 'tout publié et frais ⇒ rien à faire');
  c(F.manquants('dashboard', L({ vrm_stats_stock: { dort: {} } })).join() === 'stock', 'un stock publié sans « en vente » (ancienne forme) manque');
  c(F.manquants('dashboard', L({ vrm_achats_stats: null })).join() === 'achats', 'des achats jamais publiés manquent');
  c(F.manquants('etiquetage', L({ vrm_colis_aposter: { total: 3 } })).join() === 'aposter', 'des colis sans liste manquent');
  const vieux = L({ vrm_stats_stock: { ...base.vrm_stats_stock, at: now - 7 * H } });
  c(!F.manquants('dashboard', vieux).length && F.aRefaire('dashboard', vieux, now).join() === 'stock', 'périmé : refait, sans faire attendre l’écran');
  c(F.manquants('dashboard', () => { throw new Error('x'); }).length === 2, 'une lecture ratée = manquant, jamais « tout va bien »');
  c(F.calculMonte('dashboard', false) === false && F.calculMonte('dashboard', undefined) === false && F.calculMonte('dashboard', true) === true, 'un écran de sommes fermé hors offre ne calcule rien');
  c(F.calculMonte('etiquetage', false) === true && F.calculMonte('annonces', true) === false, 'Étiquetage calcule sans l’offre des sommes ; un autre écran jamais');
  c(!F.ECRANS_CALCULS.has('etiquetage'), 'Étiquetage n’est pas un écran fermé hors offre');
  c(F.ditAbsent('calcul') === 'calcul' && F.ditAbsent('attente') === 'calcul' && F.ditAbsent('fini') === 'echec', 'trois états dits');
  return e;
}
async function O(mut) {
  const co = mut ? lire('src/abonnement/CartesOffres.jsx').replace(mut[0], mut[1]) : lire('src/abonnement/CartesOffres.jsx'), e = [];
  const m = /const COURTES_STARTER = \[([^\]]*)\]/.exec(co); if (!m) return ['pas de lignes propres à Starter'];
  const L = m[1].split(',').map((x) => x.trim().replace(/'/g, '')), C = await charger('src/abonnement/lignesCartes.js'), toutes = C.lignesCarte('extension', { iaEnLigne: false });
  if (!/plan === 'extension' \? COURTES_STARTER/.test(co)) e.push('la carte Starter n’utilise pas ses lignes');
  if (L.length !== 4) e.push('quatre lignes');
  for (const id of L) { const l = toutes.find((x) => x.id === id); if (!l) e.push('ligne inconnue ' + id); else if (!l.ok) e.push('une croix dans la carte repliée : ' + id); }
  if (toutes.length !== C.LIGNES_CARTES.length || !toutes.some((l) => !l.ok)) e.push('« Tout voir » dit toujours ce qui manque');
  return e;
}
async function A(mut) {
  const G = await charger('src/automatisations/regle.js', mut), e = [], comptes = [{ vinted_user_id: '1' }, { vinted_user_id: '2' }, { vinted_user_id: '3' }];
  const fav = G.AUTOMATISMES.find((a) => a.sorte === 'serveur'), simple = G.AUTOMATISMES.find((a) => a.sorte === 'simple');
  if (G.comptesAllumes(fav, { load: () => null, comptes, serveur: { 1: true, 2: false, 3: null } }).join() !== '1') e.push('éteint ou pas lu ⇒ jamais nommé');
  if (G.comptesAllumes(fav, { load: () => null, comptes, serveur: null }).length) e.push('pas lu ⇒ personne');
  if (G.comptesAllumes(simple, { load: () => true, comptes }).length) e.push('un réglage de tous les comptes ne nomme personne');
  if (G.comptesAllumes(fav, { comptes }).length) e.push('sans lecture ⇒ []');
  return e;
}
// C — « Ce que tes chiffres disent » (src/graphes/conclusions.js) : rien de prouvé ⇒ rien ; deux ventes ne concluent pas ; chaque nombre a sa base.
async function CC(mut) {
  const G = await charger('src/graphes/conclusions.js', mut), e = [], c = (b, m) => { if (!b) e.push(m); };
  const J = 864e5, T = Date.UTC(2026, 5, 1);
  const v = (i, marque, eur, achat, jours) => ({ plateforme: 'Vinted', compte: 'a', id: String(i), ts: T + i * J, eur, achat, devise: 'EUR', titre: '', marque, taille: '42', enLigne: T + i * J - jours * J, item: String(i) });
  const tout = (n, m, eur, achat, j) => Array.from({ length: n }, (_, i) => v(i + (m === 'Asics' ? 100 : 0), m, eur, achat, j));
  c(!G.conclusionsStats({}).length && !G.conclusionsStats({ lignes: null, arts: null, dort: null }).length, 'pas lu ⇒ rien');
  c(!G.conclusionsStats({ lignes: tout(2, 'Asics', 50, 20, 4) }).length, 'deux ventes ne concluent pas');
  const R = G.conclusionsStats({ lignes: [...tout(4, 'Asics', 50, 20, 4), ...tout(5, 'Nike', 40, 30, 20)] })[0];
  c(R && R.id === 'racheter' && R.nom === 'Asics' && R.c === 3000 && R.n === 4 && Math.round(R.jours) === 4, 'rapporte et part vite, avec sa base : ' + JSON.stringify(R));
  c(!G.conclusionsStats({ lignes: tout(6, 'Asics', 20, 30, 2) }).length, 'une perte n’est jamais « à racheter »');
  const D = (x) => G.conclusionsStats({ dort: { total: 9, datesConnues: 9, seuils: { 60: x } } })[0];
  c(D({ n: 3, valeur: 90, nCout: 0, cout: 0 }).c === null, 'aucun achat connu ⇒ pas de montant (jamais 0 €)');
  c(D({ n: 3, nCout: 2, cout: 40 }).c === 4000 && D({ n: 3, nCout: 2, cout: 40 }).k === 2, 'le montant dit sa couverture');
  c(!D({ n: 0, nCout: 0, cout: 0 }), 'rien ne dort ⇒ rien à dire');
  const art = (n) => Array.from({ length: n }, () => ({ eur: 100, achat: 50, frais: 5 }));
  c(!G.conclusionsStats({ arts: art(4) }).length && G.conclusionsStats({ arts: art(5) })[0].sur100 === 45, 'ce qu’il reste : cinq ventes connues au moins');
  return e;
}
// V — l'écran vide suit SES sites : un vendeur eBay seul n'est jamais envoyé vers Vinted ni vers l'extension.
async function V(mut) {
  const { etapesVide } = await charger('src/premiersPas/etapesVide.js', mut), k = (r) => etapesVide(r).map((x) => x[0]).join(), e = [];
  if (k({ sites: ['ebay'] }) !== 'ebay,arrive') e.push('eBay seul : ' + k({ sites: ['ebay'] }));
  for (const r of [null, undefined, {}, { sites: [] }, { sites: ['vinted'] }, { sites: ['vinted', 'ebay'] }]) if (k(r) !== 'extension,ouvrir,arrive') e.push('pas su ou Vinted : ' + JSON.stringify(r));
  return e;
}
(async () => {
  for (const [n, f] of [['K', K], ['O', O], ['A', A], ['C', CC], ['V', V]]) { const e = await f(null); dit(!e.length, n + ' ' + e.join(' · ')); }
  const LG = ['fr', 'en', 'es', 'it', 'de'], D = {}; for (const l of LG) D[l] = (await charger(`src/i18n/langues/${l}/accompagne.js`)).default;
  const vars = (v) => [...new Set((typeof v === 'string' ? v : Object.values(v || {}).join(' ')).match(/\{\w+\}/g) || [])].sort().join();
  for (const k of Object.keys(D.fr)) for (const l of LG) dit(D[l][k] != null && vars(D[l][k]) === vars(D.fr[k]), `T ${k} en ${l}`);
  const fr = { ...(await charger('src/i18n/langues/fr/coupDoeil.js')).default, ...(await charger('src/i18n/langues/fr/graphes.js')).default };
  for (const [k, v] of Object.entries(fr)) if (/^(cg\.r\.|gx\.(stock\.)?passu|gx\.benef\.)/.test(k)) dit(!/ouvre (ventes|achats|annonces)/i.test(typeof v === 'string' ? v : Object.values(v).join(' ')), `K ${k} n’envoie pas sur un autre écran`, v);
  if (process.argv.includes('--mutation')) {
    const M = [[K, ['v.dort && typeof v.dort === \'object\' && v.enVente', 'v.dort']], [K, ['catch (_) { return true; } });\n}\n// À refaire', 'catch (_) { return false; } });\n}\n// À refaire']], [K, ['calculsOuverts === true', 'true']], [K, ['maintenant - at > AGE_CALCUL_MS', 'false']],
      [O, ["'republier', 'favoris', 'autos', 'comptes'", "'republier', 'compta', 'autos', 'comptes'"]], [O, ["plan === 'extension' ? COURTES_STARTER : ", '']], [A, ['m[u] === true', 'm[u] !== undefined']],
      [CC, ['if (s && Number(s.n) > 0)', 'if (s)']], [CC, ['c: k ? Math.round(Number(s.cout) * 100) : null', 'c: Math.round(Number(s.cout) * 100)']], [CC, ['C.k >= MIN_RESTE && ', '']], [V, [" && !r.sites.includes('vinted')", '']]];
    for (const [f, m] of M) { let e; try { e = await f(m); } catch (x) { e = []; ko++; console.log('  ❌ ' + x.message); } dit(e.length > 0, 'mutation attrapée : ' + m[1].slice(0, 50)); }
  }
  console.log(`${ko ? '❌' : '✅'} audit-accompagne : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
