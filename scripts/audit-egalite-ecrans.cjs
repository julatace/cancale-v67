#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UNE NOTION, UNE VALEUR, PARTOUT (1er janv. 2027, v19-vrai-2 — Julien : « Toutes les données doivent être parfaites »)
//  Un vendeur INVENTÉ, une base, trois instants. Chaque notion est demandée à TOUS les endroits qui la montrent, avec leurs VRAIES règles :
//    l'app (Aujourd'hui, Argent, Ventes : `valeurChiffre`, `ventesFaites`, `ventesDeclarables`) · le panneau de l'extension (le fichier LIVRÉ
//    vrm-gestion-regles.js) · le widget de l'iPhone (la route api/widget.js EXÉCUTÉE) · les bilans par e-mail et la notification du lundi
//    (`calculerBilan`) · le robot (Achats). Et à une somme faite ICI, à la main, sans le code de l'app.
//    Deux endroits divergent d'un centime, ou l'un dit 0 quand l'autre dit « — » ⇒ rouge, les deux endroits nommés.
//  Instants : 27 déc. 20 h (tout est lu) · 1er janv. 0 h 30 (rien relu depuis le 31) · 1er janv. 15 h (relu, une vente).
//  `--mutation` : chaque règle affaiblie rougit.   Aucune donnée réelle, aucun réseau.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris'; process.env.SUPABASE_URL = 'https://base.invalide'; process.env.SUPABASE_SERVICE_KEY = 'cle'; process.env.SUPABASE_KEY = 'cle';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..'), esbuild = require('esbuild'), { reglesApp, fabriquer, RACINES } = require('./gestion-extension.cjs');
const { servir } = require('./bancs/_minipgrest.cjs'), { metaVersData } = require('./bancs/_meta.cjs');
// Une seule horloge pour tout le monde.
const Vraie = Date; let T = Vraie.parse('2026-12-27T19:00:00Z');
global.Date = class Date extends Vraie { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
let ko = 0, muet = false;
const dit = (ok, t, d) => { if (!ok) ko++; if (!muet) console.log(`  ${ok ? '✅' : '❌'} ${t}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d)}`); };

// ── LE VENDEUR INVENTÉ ──
const J = 864e5, iso = (t) => new Date(t).toISOString(), P = (s) => Vraie.parse(s + '+01:00'), A1 = '111', A2 = '222', EX = '333';
const PSEUDO = { [A1]: 'boutique_a', [A2]: 'boutique_b', [EX]: 'compte_ecarte' };
// [transaction, compte, vendue le, prix, état, versée le]
const VENTES = [
  ['9001', A1, '2026-11-12T10:00:00', 41.5, 'Commande finalisée', '2026-11-20T09:00:00'], ['9002', A1, '2026-11-30T23:30:00', 19.99, 'Commande finalisée', '2026-12-04T09:00:00'],
  ['9003', A2, '2026-12-01T00:20:00', 62, 'Commande finalisée', '2026-12-09T12:00:00'], ['9004', A1, '2026-12-08T11:00:00', 27.3, 'Commande finalisée', '2026-12-15T18:00:00'],
  ['9005', A1, '2026-12-14T11:00:00', 33, 'Commande annulée', null], ['9006', A2, '2026-12-22T09:00:00', 48.6, 'Commande expédiée et en cours d\'acheminement !', null],
  ['9007', A1, '2026-12-23T21:00:00', 75, 'Bordereau envoyé au vendeur', null], ['9008', A1, '2026-12-27T08:00:00', 12.01, 'Bordereau envoyé au vendeur', null],
  ['9009', EX, '2026-12-24T08:00:00', 500, 'Commande finalisée', '2026-12-26T09:00:00'],
];
const NEUVE = ['9010', A1, '2027-01-01T13:00:00', 38.4, 'Bordereau envoyé au vendeur', null];
const ACHATS = [['8001', '2026-12-02T10:00:00', 1500, 0], ['8002', '2026-12-21T10:00:00', 2050, 0], ['8003', '2026-12-27T09:00:00', 999, 0], ['8004', '2026-12-26T09:00:00', 7000, 1]];
const SOLDES = { [A1]: [123.61, 4.2], [A2]: [48.6, 0], [EX]: [900, 900] };

let R = null;
async function charger(mut) {
  const plug = { name: 'm', setup(b) { if (mut && /^src\//.test(mut.f)) b.onLoad({ filter: new RegExp(mut.f.split('/').pop().replace(/\./g, '\\.') + '$') }, (a) => { if (path.relative(RACINE, a.path) !== mut.f) return undefined; const t = fs.readFileSync(a.path, 'utf8'); if (!mut.de.test(t)) throw new Error('mutation sans prise'); return { contents: t.replace(mut.de, mut.par), loader: 'jsx' }; }); } };
  const App = reglesApp([...new Set([...RACINES, 'ventesFaites', 'ventesDeclarables', 'caDeclarableParMois', 'caLigne', 'bilanLignes', 'resumeVendu', 'rythmeVendu', 'debutPeriode', 'decalerPeriode', 'recuDuMois'])]);
  const entree = `export * from 'app-regles'; export { valeurChiffre } from './src/design/carteChiffres.js'; export { resumePorteMonnaie, porteMonnaieParCompte } from './src/porteMonnaie.js'; export { statsPubliees, publicationMois } from './src/gestionExt/publication.js'; export { quatreCarres } from './src/gestionExt/modele.js'; export { depensesPeriodes } from './src/achats/depensesPeriodes.js'; export { indicateursAchats } from './src/achats/statsAchats.js'; export { moisLu } from './src/periodeLue.js'; export { parJour, listeVendu } from './src/argent/quatre.js';`;
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent', loader: { '.js': 'jsx', '.css': 'empty' }, define: { localStorage: 'undefined' },
    plugins: [plug, { name: 'a', setup(b) { b.onResolve({ filter: /^app-regles$/ }, () => ({ path: 'app-regles', namespace: 'a' })); b.onLoad({ filter: /.*/, namespace: 'a' }, () => ({ contents: App.texte, resolveDir: path.join(RACINE, 'src'), loader: 'jsx' })); } }] });
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require);
  const B = await esbuild.build({ entryPoints: [path.join(RACINE, 'api/_lib/bilan-semaine.js')], bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' }), mb = { exports: {} }; new Function('module', 'exports', 'require', B.outputFiles[0].text)(mb, mb.exports, require);
  const W = await esbuild.build({ entryPoints: [path.join(RACINE, 'api/widget.js')], bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent', define: { 'import.meta.url': '"file:///w.js"' }, external: ['web-push', 'pdfjs-dist', 'pdf-lib', 'sharp'],
    plugins: mut && /^api\//.test(mut.f) ? [{ name: 'w', setup(b) { b.onLoad({ filter: /widget\.js$/ }, (a) => { if (path.relative(RACINE, a.path) !== mut.f) return undefined; const t = fs.readFileSync(a.path, 'utf8'); if (!mut.de.test(t)) throw new Error('mutation sans prise'); return { contents: t.replace(mut.de, mut.par), loader: 'js', resolveDir: path.dirname(a.path) }; }); } }] : [] });
  const mw = { exports: {} }; new Function('module', 'exports', 'require', W.outputFiles[0].text)(mw, mw.exports, require);
  // Le panneau : le fichier LIVRÉ (sauf mutation d'une règle partagée : refabriquée avec elle).
  const G = mut && /^src\//.test(mut.f) ? m.exports : new Function(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-gestion-regles.js'), 'utf8') + ';return __vrmGestionRegles;')();
  R = { A: m.exports, B: mb.exports, widget: mw.exports.default, G };
}

// ── LA BASE À UN INSTANT, ce que l'app publie (les mêmes champs que src/App.jsx et Comptabilite.jsx) ──
function scene({ t, lu, ventes, soldesLus }) {
  const { A } = R, comptes = [A1, A2, EX].map((u) => ({ vinted_user_id: u, login: PSEUDO[u] })), ecartes = [EX];
  const cmd = (v) => ({ transaction_id: Number(v[0]), title: 'Article ' + v[0], date: iso(P(v[2])), price: { amount: v[3].toFixed(2), currency_code: 'EUR' }, status: v[4], transaction_user_status: v[4] === 'Commande finalisée' ? 'completed' : v[4] === 'Commande annulée' ? 'failed' : 'needs_action', conversation_id: 'c' + v[0] });
  const vinted = ventes.map((v) => ({ ...cmd(v), _acc: comptes.find((c) => c.vinted_user_id === v[1]) })), versements = Object.fromEntries(ventes.filter((v) => v[5]).map((v) => [v[0], iso(P(v[5]))]));
  const cachee = (o) => ecartes.includes(String(o._acc.vinted_user_id));
  const V = A.ventesFaites({ vinted, lbc: [], ebay: [], vestiaire: [], cachee, versements }), D = A.ventesDeclarables({ vinted, lbc: [], ebay: [], vestiaire: [], versements, declare: {}, masquee: () => false, exclu: cachee });
  const r2 = (x) => Math.round(x * 100) / 100, recu = {}, mois = Object.values(A.caDeclarableParMois(D.lignes)).map((m) => ({ ym: m.ym, n: m.n, ca: r2(m.ca), par: {} })).sort((a, b) => (a.ym < b.ym ? 1 : -1));
  for (const m of mois) recu[m.ym] = m.ca;
  const luDepuis = A.moisLu(lu), ligne = { mois, aDater: { n: 0, ca: 0, par: {}, parMois: {}, annees: {}, peut: {}, sansDateVente: 0 }, ecartees: 0, sources: { Vinted: 'lu', eBay: 'lu', Leboncoin: 'lu', Vestiaire: 'lu' }, declare: {}, recu, recuJours: {}, nonComptees: { n: 0, par: {} }, luDepuis, at: t };
  const S = { vendu: { lignes: V.lignes, manque: [], enAttente: false, nonComptees: V.nonComptees || [], luAt: lu, lus: { [PSEUDO[A1]]: lu, [PSEUDO[A2]]: lu } }, ligneUrssaf: ligne };
  const billing = [A1, A2, EX].map((u) => ({ id: `harvest_${u}_billing`, cap: iso(soldesLus[u]), balance: { amount: String(SOLDES[u][1]), currency_code: 'EUR' }, pending: { amount: String(SOLDES[u][0]), currency_code: 'EUR' } }));
  const pcs = [A1, A2, EX].map((u) => ({ uid: u, attente: SOLDES[u][0], dispo: SOLDES[u][1], at: soldesLus[u] }));
  const pm = A.resumePorteMonnaie(pcs, (u) => !ecartes.includes(u), 2, t), res = A.resumeVendu(V.lignes, t);
  const d = new Date(t), snap = { ym: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, caMois: Math.round(res.mois.eur), ventesMois: res.mois.n, caMoisNonComptees: 0, luDepuis, enAttente: pm && pm.attente != null ? Math.round(pm.attente) : null, disponible: pm && pm.dispo != null ? Math.round(pm.dispo) : null, updatedAt: iso(t) };
  const main = { vrm_widget_token: 'jeton', vinted_urssaf_mois: ligne, vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_accounts_hidden: ecartes, vinted_pickup_done: {}, vinted_ship_done: {} };
  const s = A.statsPubliees({ L: V.lignes.map((l) => ({ ...l, marque: 'M', taille: '40', pays: 'France' })), top: [] }), pub = { v: 1, at: t, pays: 'FR', pc: {}, fe: null, m: A.publicationMois({ lignes: D.lignes, releve: [], compteDe: () => '', depuis: '2025-01' }) };
  const pubA = { v: 1, owner: 'u', depuis: P('2025-11-01T00:00:00'), at: t, lu, L: ACHATS.map(([, le, c, an]) => [P(le), 'vinted', PSEUDO[A1], c, 'EUR', 'M', an, 1, 0, 'p', 1]).sort((a, b) => b[0] - a[0]) };
  const lignes = [{ id: 'main', data: main }, { id: 'widget_stats', data: snap }, ...[A1, A2, EX].map((u) => ({ id: `harvest_${u}_orders_sold`, data: { capturedAt: iso(lu), payload: { my_orders: ventes.filter((v) => v[1] === u).map(cmd) } } }))];
  const commandes = Object.fromEntries([A1, A2, EX].map((u) => [u, { orders: ventes.filter((v) => v[1] === u).map(cmd), cap: iso(lu) }]));
  return { t, lu, ventes, V, D, S, billing, pcs, pm, main, s, pub, pubA, lignes, comptes, commandes, versements };
}
async function leWidget(X) {
  global.fetch = async (url, o = {}) => { const u = String(url), rep = (b, st = 200, h = {}) => ({ ok: st < 300, status: st, headers: { get: (k) => h[k.toLowerCase()] || null }, json: async () => b, text: async () => JSON.stringify(b) });
    if (o.method && o.method !== 'GET' && o.method !== 'HEAD') return rep([], 201);
    if (/\/vinted_accounts\?/.test(u)) return rep(X.comptes.map((c) => ({ ...c, owner: 'u' })));
    if (!/app_data/.test(u)) return rep([]);
    const r = servir(X.lignes.map((l) => ({ owner: 'u', updated_at: iso(X.t), meta: l.data, ...l })), decodeURIComponent(metaVersData(u)), o.headers || {}); return rep(r.body, 200, { 'content-range': r.range || '0-0/0' }); };
  let corps = null; const res = { setHeader() {}, status() { return res; }, json(j) { corps = j; return res; }, end() { return res; }, send(j) { corps = j; return res; } };
  const err = console.error; console.error = () => {}; try { await R.widget({ method: 'GET', headers: {}, query: { k: 'jeton' }, url: '/api/widget?k=jeton' }, res); } finally { console.error = err; }
  return corps || {};
}

// ── LA COMPARAISON : { endroit: valeur } — la 1re est la vérité comptée à la main ; `null` = « — ». `euro` : un endroit qui arrondit à l'euro. ──
const c = (x) => (x == null ? null : Math.round(Number(x) * 100));
function egal(nom, vrai, endroits, euros = {}) {
  const faux = Object.entries(endroits).filter(([, v]) => (v === undefined ? true : c(v) !== c(vrai))), fe = Object.entries(euros).filter(([, v]) => (v === undefined ? true : vrai == null ? v !== '—' : v !== Math.round(vrai)));
  dit(!faux.length && !fe.length, `${nom} : ${vrai == null ? '« — »' : vrai} (${Object.keys(endroits).concat(Object.keys(euros)).join(' · ')})`, { vrai, differents: Object.fromEntries([...faux, ...fe].map(([k, v]) => [k, v === undefined ? 'absent' : v])) });
}
const main0 = (L, f, k) => L.filter(f).reduce((s, v) => s + Math.round(v[k] * 100), 0) / 100;   // la somme à la main
async function controles() {
  const { A, B, G } = R, regles = { bilanLignes: A.bilanLignes, rythmeVendu: A.rythmeVendu, debutPeriode: A.debutPeriode, decalerPeriode: A.decalerPeriode }, sel = { site: 'toutes', compte: null, periode: null };
  const frais = (t) => ({ [A1]: t - 3600e3, [A2]: t - 2 * J, [EX]: t - 3600e3 });
  const INSTANTS = [
    { nom: '27 déc. 20 h', t: P('2026-12-27T20:00:00'), lu: P('2026-12-27T19:30:00'), ventes: VENTES },
    { nom: '1er janv. 0 h 30, pas relu', t: P('2027-01-01T00:30:00'), lu: P('2026-12-31T12:00:00'), ventes: VENTES },
    { nom: '1er janv. 15 h, relu', t: P('2027-01-01T15:00:00'), lu: P('2027-01-01T14:50:00'), ventes: [...VENTES, NEUVE] },
    { nom: '1er févr. 9 h, relu, rien vendu', t: P('2027-02-01T09:00:00'), lu: P('2027-02-01T08:50:00'), ventes: [...VENTES, NEUVE] },
  ];
  for (const I of INSTANTS) {
    T = I.t; if (!muet) console.log(`── ${I.nom}`);
    const X = scene({ ...I, soldesLus: frais(I.t) }), v = (id, p) => A.valeurChiffre(id, { id, p }, X.S, sel, regles, I.t).valeur, w = await leWidget(X);
    const d = new Date(I.t), ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, an = String(d.getFullYear()), debut = { jour: new Date(d.getFullYear(), d.getMonth(), d.getDate()), semaine: new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)), mois: new Date(d.getFullYear(), d.getMonth(), 1), annee: new Date(d.getFullYear(), 0, 1) };
    const garde = (x) => x[1] !== EX && !/annul/.test(x[4]), su = (val, de) => (val === 0 && I.lu < de.getTime() ? null : val);   // rien de connu, pas relu depuis ⇒ « — »
    const vendu = (de) => su(main0(X.ventes, (x) => garde(x) && P(x[2]) >= de.getTime() && P(x[2]) <= I.t, 3), de), recu = (pre, de) => su(main0(X.ventes, (x) => garde(x) && x[5] && x[5].startsWith(pre), 3), de);
    const bilan = (de, fin) => { const b = B.calculerBilan({ debut: de, fin, maintenant: I.t, seuilCapture: de, comptes: X.comptes.map((k) => ({ uid: k.vinted_user_id, login: k.login })), commandes: X.commandes, masquesTx: new Set(), masquesComptes: new Set([EX]), panneau: {}, regle: null, lbc: [], ebay: [], vestiaire: [], versements: X.versements, mailsVentes: [] }); return b; };
    const q = (p) => G.quatreCarres({ main: X.main, pub: X.pub, ext: null, s: X.s, pm: { lignes: X.billing, comptes: X.comptes.map((k) => ({ uid: k.vinted_user_id, login: k.login })) }, periode: p, maintenant: I.t }), qm = q(ym), qa = q(an), val = (x) => (x ? x.v : null);
    const bm = bilan(debut.mois.getTime(), I.t + 1), bs = bilan(debut.semaine.getTime(), I.t + 1), duBilan = (x) => (x.etat === 'su' ? x.eur : null);
    egal('Vendu ce mois', vendu(debut.mois), { 'app : Aujourd’hui et Argent': v('vendu', 'mois'), 'panneau de l’extension': val(qm.vendu), 'bilan du mois (e-mail)': duBilan(bm.vendu) }, { widget: w.moneyMonth });
    egal('Nombre de ventes du mois', vendu(debut.mois) == null ? null : X.ventes.filter((x) => garde(x) && P(x[2]) >= debut.mois.getTime()).length, { app: v('ventes', 'mois'), panneau: qm.vendu ? qm.vendu.n : null }, { widget: w.salesMonth });
    egal('Vendu cette semaine', vendu(debut.semaine), { 'app : Aujourd’hui et Ma semaine': v('vendu', 'semaine'), 'bilan de la semaine (e-mail, notification)': duBilan(bs.vendu) });
    egal('Vendu aujourd’hui', vendu(debut.jour), { app: v('vendu', 'jour') });
    egal('Vendu cette année', vendu(debut.annee), { 'app : Argent, Année': v('vendu', 'annee'), panneau: val(qa.vendu) });
    egal('Reçu ce mois (CA déclaré)', recu(ym, debut.mois), { 'app : Argent et Déclarer': v('recu', 'mois'), panneau: val(qm.recu), 'bilan du mois (e-mail)': duBilan(bm.recu) }, { widget: w.received });
    // (1er janv. 2027) LE SCRIPT DÉJÀ INSTALLÉ (Scriptable, absent du dépôt) : les écritures courantes ne montrent ni « null » ni un faux 0.
    for (const [k, drap] of [['moneyMonth', 'venduPasSu'], ['salesMonth', 'venduPasSu'], ['received', 'recuPasSu']]) {
      const x = w[k], pasSu = w[drap], lus = [`${x}`, String(x || 0), String(x ?? 0), (x || 0).toLocaleString('fr-FR')];
      dit(typeof pasSu === 'boolean' && (pasSu ? lus.every((q) => q === '—') : typeof x === 'number'), `widget, ancien script : ${k} se lit ${pasSu ? '« — »' : 'en nombre'}, et ${drap} le dit à part`, { x, pasSu, lus });
    }
    egal('Porte-monnaie, en attente', 172.21, { 'app : Aujourd’hui et Argent': X.pm.attente, 'écran Porte-monnaie': A.porteMonnaieParCompte({ billing: X.billing, releves: [], comptes: X.comptes.map((k) => ({ uid: k.vinted_user_id, nom: k.login })), ecarte: (u) => u === EX, maintenant: I.t }).total.attente, panneau: val(qm.attente) }, { widget: w.pending });
    egal('Porte-monnaie, disponible', 4.2, { app: X.pm.dispo, panneau: val(qm.dispo) }, { widget: w.available });
    const dep = A.depensesPeriodes(X.pubA, I.t), ind = A.indicateursAchats(X.pubA, { maintenant: I.t });
    for (const p of ['jour', 'semaine', 'mois']) egal('Dépensé en achats, ' + p, su(ACHATS.filter((a) => !a[3] && P(a[1]) >= debut[p].getTime() && P(a[1]) <= I.t).reduce((s, a) => s + a[2], 0) / 100, debut[p]), { 'app : bande d’Achats': dep[p].total, ...(p === 'jour' ? {} : {}) });
    dit(Object.values(dep).every((x) => x.total != null || x.ecart == null), 'aucune comparaison sous un « — » (« −81 € vs avant »)', Object.fromEntries(Object.entries(dep).map(([k, x]) => [k, [x.total, x.ecart]])));
    const serie = ind.jour && ind.jour.serie ? ind.jour.serie[ind.jour.serie.length - 1] : null, vJ = ACHATS.filter((a) => !a[3] && P(a[1]) >= debut.jour.getTime()).reduce((s, a) => s + a[2], 0) / 100;
    egal('Dépensé aujourd’hui, section Achats d’Aujourd’hui', su(vJ, debut.jour), { app: ind.jour.depense ? ind.jour.depense.valeur : null, 'sa barre du jour': serie ? serie.v : null });
    const cb = A.parJour(A.listeVendu(X.V.lignes, { de: debut.mois.getTime(), a: I.t + 1 }, () => ''), null, ym, I.t, I.lu), jl = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(I.lu));
    dit(cb.every((x) => x.futur || x.v > 0 || x.jour <= jl), 'Argent, courbe : un jour jamais relu est un trou, pas un 0', cb.filter((x) => !x.futur && !x.v && x.jour > jl));
    dit(Math.round((vendu(debut.mois) || 0) * 100) === cb.reduce((s, x) => s + x.v, 0), 'Argent, courbe : la somme des jours = le carré', null);
  }
}
const MUTATIONS = [
  { nom: 'l’app croit le 0 d’un mois pas relu', f: 'src/design/carteChiffres.js', de: /&& zeroPasSu\(\{ valeur: r\.n/, par: '&& false && zeroPasSu({ valeur: r.n' },
  { nom: 'le panneau croit le 0 d’un mois pas relu', f: 'src/gestionExt/modele.js', de: /const v0 = V && !V\.length/, par: 'const v0 = false && !V.length' },
  { nom: 'le panneau : reçu 0 sans lecture', f: 'src/gestionExt/modele.js', de: /const r = r0 === 0 && ligne/, par: 'const r = false && ligne' },
  { nom: 'le widget : 0 € vendu sans lecture', f: 'api/widget.js', de: /const venduPasSu = salesMonth === 0/, par: 'const venduPasSu = false && salesMonth === 0' },
  { nom: 'le widget : null pour l’ancien script', f: 'api/widget.js', de: /export const PAS_SU_WIDGET = '—'/, par: 'export const PAS_SU_WIDGET = null' },
  { nom: 'le widget : 0 € reçu sans lecture', f: 'api/widget.js', de: /if \(recu === 0 && /, par: 'if (false && ' },
  { nom: 'un compte écarté compté dans le porte-monnaie du panneau', f: 'src/gestionExt/modele.js', de: /ecarte: \(u\) => hors\.has\(String\(u\)\)/, par: 'ecarte: () => false' },
  { nom: 'les achats : 0 € sans lecture', f: 'src/achats/depensesPeriodes.js', de: /relu = pasLu\(S\.n, de\)/, par: 'relu = false' },
  { nom: 'la section Achats : 0 € sans lecture', f: 'src/achats/statsAchats.js', de: /if \(zeroPasSu\(\{ valeur: S\.n/, par: 'if (false && zeroPasSu({ valeur: S.n' },
  { nom: 'la courbe : un 0 pour un jour pas relu', f: 'src/argent/quatre.js', de: /const lu = Number\(luAt\) > 0/, par: 'const lu = false' },
  { nom: 'un centime de plus dans le panneau', f: 'src/gestionExt/modele.js', de: /vendu: V && !v0 \? \{ v: V\.reduce\(\(q, l\) => q \+ Math\.round\(l\.eur \* 100\), 0\)/, par: 'vendu: V && !v0 ? { v: V.reduce((q, l) => q + Math.round(l.eur * 100), 1)' },
];
(async () => {
  if (process.argv.includes('--mutation')) {
    muet = true; let tus = 0;
    for (const m of MUTATIONS) { ko = 0; try { await charger(m); await controles(); } catch (e) { if (/sans prise/.test(e.message)) { console.log(`  ❌ « ${m.nom} » : motif absent`); tus++; continue; } ko++; } console.log(`  ${ko ? '✅' : '❌'} mutation « ${m.nom} » : ${ko} rouge(s)`); if (!ko) tus++; }
    process.exit(tus ? 1 : 0);
  }
  dit((await fabriquer()) === fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-gestion-regles.js'), 'utf8'), 'le panneau porte les règles de l’app, à jour');
  { const t = fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'), i = t.indexOf("const memeChose = avant && (avant.luDepuis || '') === luDepuis && JSON.stringify("), j = t.indexOf('if (luDepuis) charge.luDepuis = luDepuis;');
    dit(i > 0 && j > i, 'la ligne publiée n’est réécrite que si elle change (le mois de lecture est comparé à part)'); }
  await charger(null); await controles();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ une notion, une valeur, partout'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e.stack || e)); process.exit(2); });
