#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA LISTE DES STATISTIQUES DIT CE QU'EST SON NOMBRE (29 déc., chiffres — « Meilleur mois 49 384 € » était le TOTAL de la période).
//  Le VRAI src/graphes/Graphes.jsx est rendu (react-dom/server) sur une base INVENTÉE, pour les quatre périodes (Mois, Année, Depuis le
//  début, une plage « du … au … ») et une base « à égalité ». Chaque ligne de la liste (son nom ET sa valeur, `data-gx-choix-val`) est
//  comparée à un calcul REFAIT ICI, sans src/graphes/calculs.js :
//    colonnes  « Meilleur mois · <mois> » = le vendu de CE mois (case unique en tête ; égalité ⇒ « — ») ;
//    annees    « Meilleure année · <an> » = le vendu de CETTE année ;           comparer « 2025 / 2026 » = l'écart au même jour ;
//    prix      « … moyen » = la moyenne des prix ;  delai « … médian » = la médiane (vente − première mise en ligne), en jours ;
//    taille    la taille seule en tête (égalité ⇒ « — ») ;  entonnoir « Annonces … » = annonces mises en favori / annonces lues ;
//    marque, pays « Vendu · … connu(e) » = le vendu des ventes dont la clé est lue.
//  node scripts/audit-stats-liste.cjs [--racine <arbre>]   (l'arbre d'avant : `git archive origin/main | tar -x -C <d>`)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path');
const ia = process.argv.indexOf('--racine');
const RACINE = ia > 0 ? path.resolve(process.argv[ia + 1]) : path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [path.join(__dirname, '..')] }));
const NOW = new Date(2026, 11, 20, 15, 0, 0).getTime(), J = 864e5;
Date.now = () => NOW;
const errOrig = console.error; console.error = (...a) => { if (!/useLayoutEffect does nothing on the server/.test(String(a[0]))) errOrig(...a); };
let ko = 0, ok = 0;
const dit = (c, t, d) => { if (c) ok++; else ko++; console.log(`  ${c ? '✅' : '❌'} ${t}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };

const STUB_APP = `export const datePremiereMiseEnLigneMs = (it) => (it && Number.isFinite(it.enLigneMs) ? it.enLigneMs : null);
export const enTeteSession = () => ({}); export const load = (k, d) => d; export const PhotoVinted = () => null;
export const SUPABASE_URL = ''; export const sbAuth = () => null; export const AUTH = {};`;
async function charger() {
  const entree = `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server';
import { ajouterSourceApp } from './src/i18n/index.js'; import fr from './src/i18n/langues/fr.js';
import Graphes from './src/graphes/Graphes.jsx'; ajouterSourceApp(fr);
export const rendre = (p) => renderToStaticMarkup(React.createElement(Graphes, p));`;
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx', '.jsx': 'jsx' }, logLevel: 'silent',
    nodePaths: [path.join(__dirname, '..', 'node_modules')],
    plugins: [{ name: 'stubs', setup(b) {
      b.onResolve({ filter: /\.css$/ }, () => ({ path: 'css', namespace: 'vide' }));
      b.onResolve({ filter: /(^|\/)App\.jsx$/ }, () => ({ path: 'app', namespace: 'app' }));
      b.onResolve({ filter: /argent\/releveStats\.js$/ }, () => ({ path: 'releve', namespace: 'releve' }));
      b.onResolve({ filter: /CascadeVente\.jsx$/ }, () => ({ path: 'cascade', namespace: 'cascade' }));
      b.onResolve({ filter: /categoriesLecture\.js$/ }, () => ({ path: 'cat', namespace: 'cat' }));
      b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: '', loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'app' }, () => ({ contents: STUB_APP, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'releve' }, () => ({ contents: 'export const useReleveStats = () => globalThis.__RELEVE;', loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'cascade' }, () => ({ contents: 'export const useValeurStock = () => null;', loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'cat' }, () => ({ contents: 'export const lireCategoriesFiches = async () => ({}); export const lireTableTailles = async () => null; export const lireTableFamilles = () => Promise.resolve(null);', loader: 'js' }));
    } }] });
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}

// ── LA BASE INVENTÉE ──
function base() {
  let g = 17; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  const V = [], txn = {}, items = {}, TA = ['40', '41', '42', '42', '43', '44', '45'], MQ = ['Nike', 'Adidas', 'New Balance', 'Asics', '', 'Puma', 'Vans'], CC = ['FR', 'FR', 'BE', 'IT', '', 'ES'];
  let tx = 70000000000;
  for (let t = new Date(2024, 4, 6).getTime(); t < NOW - 3600e3; t += J) for (let k = Math.floor(al() * 2.4); k > 0; k--) {
    const ts = t + Math.floor(al() * 14 * 3600e3) + 7 * 3600e3; if (ts >= NOW) continue;
    const id = ++tx, item = 'it' + id, eur = Math.round((12 + al() * al() * 170) * 100) / 100;
    V.push({ ts, eur, plateforme: al() < 0.15 ? 'eBay' : 'Vinted', compte: 'c1', heureLue: true, tx: String(id) });
    txn[String(id)] = { item, cc: CC[Math.floor(al() * CC.length)] };
    const enLigne = al() < 0.1 ? null : ts - Math.floor(al() * al() * 60 * J) - 3600e3;
    items[item] = { id: item, uid: '1', brand: MQ[Math.floor(al() * MQ.length)], size: TA[Math.floor(al() * TA.length)], favourites: Math.floor(al() * 4), createdTs: enLigne == null ? ts - 5 * J : enLigne, enLigneMs: enLigne };
  }
  for (let k = 0; k < 80; k++) { const c = NOW - Math.floor(al() * 700 * J); items['seul' + k] = { id: 'seul' + k, uid: '1', brand: 'Nike', size: '42', favourites: al() < 0.5 ? 0 : 2, createdTs: c, enLigneMs: c }; }
  return { V, extras: { txn, items, dates: null } };
}
// Deux années, deux mois, trois tailles à ÉGALITÉ exacte : aucune ligne ne doit désigner un gagnant.
function egalite() {
  const V = [], txn = {}, items = {}; let k = 0;
  const pose = (d, eur, size) => { const id = String(++k), item = 'e' + id; V.push({ ts: d, eur, plateforme: 'Vinted', compte: 'c1', heureLue: true, tx: id }); txn[id] = { item, cc: 'FR' }; items[item] = { id: item, uid: '1', brand: 'Nike', size, favourites: 1, createdTs: d - 3 * J, enLigneMs: d - 3 * J }; };
  for (const [y, m] of [[2025, 2], [2026, 2]]) for (const s of ['41', '42', '43']) pose(new Date(y, m, 10, 12).getTime(), 50, s);
  return { V, extras: { txn, items, dates: null } };
}

// ── LE RENDU : la liste, nom et valeur de chaque ligne ──
const html = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function lignes(h) {
  const L = {}; const re = /<button[^>]*data-gx-choix="([^"]+)"[^>]*data-gx-choix-etat="([^"]*)"[^>]*data-gx-choix-val="([^"]*)"[^>]*>(.*?)<\/button>/g; let m;
  while ((m = re.exec(h))) { const n = /class="gx-ligne-nom">(.*?)<\/span>/.exec(m[4]); L[m[1]] = { etat: m[2], val: html(m[3]).replace(/[\u00a0\u202f]/g, ' '), nom: n ? html(n[1].replace(/<small[^>]*>/g, ' · ').replace(/<[^>]+>/g, '')).replace(/[\u00a0\u202f]/g, ' ') : '' }; }
  return L;
}
const cents = (s) => { if (!s || s === '—') return null; const t = s.replace(/[^\d,−-]/g, ''); return Math.round(Number(t.replace('−', '-').replace(',', '.')) * 100); };
const c = (e) => Math.round(Number(e) * 100);
const fr = (y, m) => new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

// ── LE CALCUL REFAIT ICI ──
function bornes(P, V) {
  if (P.type === 'mois') return [new Date(P.annee, P.mois, 1).getTime(), new Date(P.annee, P.mois + 1, 1).getTime()];
  if (P.type === 'annee') return [new Date(P.annee, 0, 1).getTime(), new Date(P.annee + 1, 0, 1).getTime()];
  if (P.type === 'plage') return [P.de, P.a];
  const p = Math.min(...V.map((l) => l.ts)), d = new Date(p); return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), Infinity];
}
function attendu(P, B) {
  const { V, extras } = B, [de, a] = bornes(P, V), Vp = V.filter((l) => l.ts >= de && l.ts < a), E = {};
  const jour = P.type === 'mois' || (P.type === 'plage' && P.a - P.de <= 62 * J);
  // colonnes
  const cases = new Map(); for (const l of Vp) { const d = new Date(l.ts), k = jour ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : `${d.getFullYear()}-${d.getMonth()}`; const q = cases.get(k) || { d, c: 0 }; q.c += c(l.eur); cases.set(k, q); }
  const T = [...cases.values()].sort((x, y) => y.c - x.c), f = T.length >= 2 && T[0].c > T[1].c ? T[0] : null;
  E.colonnes = { val: f ? f.c : null, nomA: f ? (jour ? String(f.d.getDate()) : fr(f.d.getFullYear(), f.d.getMonth())) : null };
  // annees (Depuis le début seulement)
  if (P.type === 'tout') { const Y = new Map(); for (const l of V) { const y = new Date(l.ts).getFullYear(); Y.set(y, (Y.get(y) || 0) + c(l.eur)); } const A = [...Y.entries()].sort((x, y) => y[1] - x[1]), seul = !A[1] || A[0][1] > A[1][1]; E.annees = { val: seul ? A[0][1] : null, nomA: seul ? String(A[0][0]) : null }; }
  // comparer : l'année de la période (Depuis le début : la dernière), contre la précédente au même jour
  const an = P.type === 'tout' ? new Date(NOW).getFullYear() : P.type === 'plage' ? new Date(P.a - 1).getFullYear() : P.annee, enCours = an === new Date(NOW).getFullYear(), n = new Date(NOW);
  const fin1 = enCours ? NOW + 1 : new Date(an + 1, 0, 1).getTime(), fin0 = enCours ? new Date(an - 1, n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds()).getTime() + 1 : new Date(an, 0, 1).getTime();
  const s = (x, y) => V.filter((l) => l.ts >= x && l.ts < y).reduce((t, l) => t + c(l.eur), 0), c1 = s(new Date(an, 0, 1).getTime(), fin1), c0 = s(new Date(an - 1, 0, 1).getTime(), fin0);
  const entiere = Math.min(...V.map((l) => l.ts)) < new Date(an - 1, 1, 1).getTime(), avant = V.some((l) => new Date(l.ts).getFullYear() === an - 1);
  E.comparer = { pct: entiere && c0 > 0 ? Math.round(((c1 - c0) / c0) * 100) : null, avant };
  // prix moyen
  E.prix = Vp.length ? Math.round(Vp.reduce((t, l) => t + c(l.eur), 0) / Vp.length) : null;
  // les articles de la période, par SA transaction Vinted → SON annonce (une vente eBay n'a ici ni marque, ni taille, ni date de mise en ligne)
  const Ar = Vp.map((l) => { const t = l.plateforme === 'Vinted' ? extras.txn[l.tx] : null, it = t && extras.items[t.item]; return { ts: l.ts, eur: l.eur, marque: (it && it.brand) || '', taille: (it && it.size) || '', pays: (t && t.cc) || '', enLigne: it ? it.enLigneMs : null }; });
  const js = Ar.filter((x) => x.enLigne != null && x.enLigne > 0 && x.ts >= x.enLigne).map((x) => (x.ts - x.enLigne) / J).sort((x, y) => x - y);
  const med = js.length ? (js.length % 2 ? js[(js.length - 1) / 2] : (js[js.length / 2 - 1] + js[js.length / 2]) / 2) : null;
  E.delai = js.length >= 5 ? Math.round(Math.round(med * 10) / 10) : null;
  const tl = new Map(); let sansT = 0; for (const x of Ar) { if (!x.taille) { sansT++; continue; } tl.set(x.taille, (tl.get(x.taille) || 0) + 1); }
  const TL = [...tl.entries()].sort((x, y) => y[1] - x[1]); E.taille = Ar.length - sansT >= 5 && TL.length && (TL.length === 1 || TL[0][1] > TL[1][1]) ? TL[0][0] : null;
  E.marque = Ar.filter((x) => x.marque).reduce((t, x) => t + c(x.eur), 0);
  E.pays = Ar.filter((x) => x.pays).reduce((t, x) => t + c(x.eur), 0);
  // entonnoir : les annonces lues de la période (créées dans la période, sauf Depuis le début), mises en favori
  const vendus = new Set(V.map((l) => extras.txn[l.tx] && extras.txn[l.tx].item).filter(Boolean)); void vendus;
  const I = Object.values(extras.items).filter((it) => P.type === 'tout' || (it.createdTs >= de && it.createdTs < a)), fav = I.filter((it) => it.favourites > 0).length;
  E.entonnoir = I.length ? Math.round((fav / I.length) * 100) : null;
  return E;
}

(async () => {
  const M = await charger();
  const juge = (titre, P, B) => {
    console.log('── ' + titre);
    globalThis.__RELEVE = { lignes: [], extras: B.extras, stock: null };
    const L = lignes(M.rendre({ V: B.V, periode: P, owner: 'x' })), E = attendu(P, B), val = (id) => (L[id] ? L[id].val : undefined), nom = (id) => (L[id] ? L[id].nom : '');
    dit(Object.keys(L).length >= 10, `${titre} : la liste est rendue (${Object.keys(L).length} lignes)`, Object.keys(L));
    const v = val('colonnes');
    dit(E.colonnes.val == null ? v === '—' : cents(v) === E.colonnes.val, `${titre} · « ${nom('colonnes')} » ${v} = le vendu du meilleur ${P.type === 'mois' ? 'jour' : 'mois'} (${E.colonnes.val == null ? '—' : E.colonnes.val + ' c'}), jamais le total de la période`, [v, E.colonnes]);
    dit(E.colonnes.nomA == null || nom('colonnes').includes(E.colonnes.nomA), `${titre} · le nom dit QUEL ${P.type === 'mois' ? 'jour' : 'mois'} (${E.colonnes.nomA || '—'})`, nom('colonnes'));
    if (E.annees) { const w = val('annees'); dit(E.annees.val == null ? w === '—' : cents(w) === E.annees.val, `${titre} · « ${nom('annees')} » ${w} = le vendu de la meilleure année`, [w, E.annees]); dit(E.annees.nomA == null || nom('annees').includes(E.annees.nomA), `${titre} · le nom dit QUELLE année (${E.annees.nomA || '—'})`, nom('annees')); }
    const w = val('comparer'), pct = w && /%/.test(w) ? Number(w.replace(/[^\d−+-]/g, '').replace('−', '-')) : null;
    dit(E.comparer.avant ? (E.comparer.pct == null ? w === '—' : pct === E.comparer.pct) : true, `${titre} · « ${nom('comparer')} » ${w} = l'écart au même jour (${E.comparer.pct == null ? '—' : E.comparer.pct + ' %'})`, [w, E.comparer]);
    dit(cents(val('prix')) === E.prix && /moyen/i.test(nom('prix')), `${titre} · « ${nom('prix')} » ${val('prix')} = la MOYENNE des prix (${E.prix} c), et le nom le dit`, [nom('prix'), val('prix'), E.prix]);
    const dj = val('delai'), dn = dj && dj !== '—' ? (/^</.test(dj) ? 0 : Number(dj.replace(/\D/g, ''))) : null;
    dit(dn === E.delai && /médian/i.test(nom('delai')), `${titre} · « ${nom('delai')} » ${dj} = la MÉDIANE vente − première mise en ligne (${E.delai} j), et le nom le dit`, [nom('delai'), dj, E.delai]);
    dit(E.taille == null ? val('taille') === '—' : val('taille') === E.taille, `${titre} · « ${nom('taille')} » ${val('taille')} = la taille seule en tête (${E.taille || '—'})`, [val('taille'), E.taille]);
    if (E.entonnoir != null) dit(Number(String(val('entonnoir')).replace(/\D/g, '')) === E.entonnoir && /annonce/i.test(nom('entonnoir')), `${titre} · « ${nom('entonnoir')} » ${val('entonnoir')} = annonces en favori / annonces lues (${E.entonnoir} %)`, [nom('entonnoir'), val('entonnoir'), E.entonnoir]);
    for (const id of ['marque', 'pays']) dit(cents(val(id)) === E[id] && /connu/i.test(nom(id)), `${titre} · « ${nom(id)} » ${val(id)} = le vendu des ventes à ${id} lu(e) (${E[id]} c), et le nom le dit`, [nom(id), val(id), E[id]]);
  };
  const B = base(), d = new Date(NOW);
  juge('Mois', { type: 'mois', annee: d.getFullYear(), mois: d.getMonth() - 1 }, B);
  juge('Année', { type: 'annee', annee: 2025 }, B);
  juge('Depuis le début', { type: 'tout' }, B);
  juge('Plage 1er juin → 30 sept. 2025', { type: 'plage', de: new Date(2025, 5, 1).getTime(), a: new Date(2025, 9, 1).getTime() }, B);
  juge('Égalités, Depuis le début', { type: 'tout' }, egalite());
  console.log(ko ? `\n❌ audit-stats-liste : ${ok} verts, ${ko} rouges` : `\n✅ audit-stats-liste : ${ok} verts, 0 rouge`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-stats-liste n’a pas fini : ' + (e && e.stack || e).toString().slice(0, 800)); process.exit(1); });
