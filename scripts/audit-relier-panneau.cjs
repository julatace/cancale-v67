#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » DANS LE PANNEAU DE L'EXTENSION (31 déc., v18-relier-ext, `relierpanneau`)
//  Julien : « relier les achats aux ventes aussi dans l'extension » ; « il n'y a que les articles du compte ».
//  On EXÉCUTE le vrai code : le bloc du fond (background.js, de <relier-deltas> à `relierPoser`), le vrai panneau (vrm-relier.js)
//  et la vraie reprise de l'app (src/relierExt/deltas.js). Base inventée, en mémoire (le dépôt est public).
//   P1 la copie <relier-deltas> du fond = src/relierExt/deltas.js
//   P2 choisir un achat puis un article n'envoie RIEN ; seul « Oui » écrit, UN lien, par identité (cible + n° de transaction)
//   P3 la ligne s'écrit en comparer-et-échanger (rev + 1), jamais `main`
//   P4 l'app reprend : buyFromId posé sur la fiche de CET article, aucun prix (le reçu le pose ensuite)
//   P5 « Annuler » : le lien d'avant revient (rien ⇒ plus de lien ; un autre achat ⇒ cet achat)
//   P6 une lecture ratée (main, la ligne, les achats) n'écrit rien
//   P7 un article de lot est relié SEUL : l'autre article du même lot n'est pas touché ; prix « à saisir »
//   P8 seulement le compte de l'onglet : aucun achat ni article d'un autre compte dans les colonnes ; geste refusé dessus
//   P9 « Délier » retire CE lien seulement
//  --mutation : chaque règle réaffaiblie ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..'), EXT = path.join(RACINE, 'vinted-sync-extension');
const MUTATIONS = {
  choisirEcrit: ['vrm-relier.js', "S.confirmer = !!(S.achat && S.art); peindre(); }\n  function choisirArticle", "S.confirmer = !!(S.achat && S.art); peindre(); if (S.confirmer) oui(); }\n  function choisirArticle"],
  lectureLigne: ['background.js', "!Array.isArray(ext) || ", '!Array.isArray(ext = ext || []) || '],
  autreCompteAchats: ['background.js', "(carte.groupes || []).find((x) => x && x.ici && String(x.id) === uid) || null", '{ ...(carte.groupes || [])[0], achats: (carte.groupes || []).flatMap((x) => x.achats || []) }'],
  autreComptePrep: ['background.js', "String(f.compte || '') === uid && ", ''],
  annulerFaux: ['vrm-relier.js', "const m = d.avant ? { geste: 'annuler', op: 'relier', cible: d.cible, achat: d.avant } :", "const m = false ? 0 :"],
  lotPrix: ['src/relierExt/deltas.js', "...(x.lot ? { lot: true, aSaisir: true } : {})", '...(x.lot ? {} : {})'],
  horsTableau: ['background.js', "const a = t.achats.find((x) => x.tx === achat), art = [...t.ventes, ...t.enligne, ...t.preparees].find((x) => x.cle === cible);", "const a = t.achats.find((x) => x.tx === achat) || { tx: achat, compte: t.compte.id, titre: '' }, art = [...t.ventes, ...t.enligne, ...t.preparees].find((x) => x.cle === cible) || { cle: cible, compte: t.compte.id, titre: '' };"],
};
const ARG = process.argv.slice(2);
if (ARG.includes('--mutation')) {
  const { spawnSync } = require('child_process'); let ko = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUTATION: m }, encoding: 'utf8' }); const rouge = r.status === 1 && /❌/.test(r.stdout); if (!rouge) ko++; console.log(`  ${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'reste vert'}`); }
  console.log(ko ? `\n❌ ${ko} mutation(s) restée(s) verte(s)` : '\n✅ chaque mutation rend l’audit rouge'); process.exit(ko ? 1 : 0);
}
const lireF = (rel) => { const p = rel.includes('/') ? path.join(RACINE, rel) : path.join(EXT, rel); let t = fs.readFileSync(p, 'utf8'); const M = MUTATIONS[process.env.MUTATION]; if (M && M[0] === rel) { if (t.split(M[1]).length !== 2) { console.log('❌ mutation introuvable : ' + process.env.MUTATION); process.exit(2); } t = t.replace(M[1], () => M[2]); } return t; };
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
const copie = (x) => JSON.parse(JSON.stringify(x));
// La règle de l'app (src/relierExt/deltas.js), telle quelle (mutée si demandé), en CommonJS.
const srcD = lireF('src/relierExt/deltas.js');
const D = (() => { const noms = [...srcD.matchAll(/^export (?:const|function) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]).concat(['CLE_LIENS_LU', 'LIENS_EXT_MAX']); return new Function(srcD.replace(/^export /gm, '') + `;return { ${[...new Set(noms)].join(', ')} };`)(); })();
// P1
{ const { verifier } = require('./relier-extension.cjs'); ok(verifier().ok, 'P1 la copie <relier-deltas> du fond est celle de src/relierExt/deltas.js'); }
// Le bloc du fond, exécuté (quand la règle est mutée, c'est la copie refabriquée qui voyage).
const BG = lireF('background.js');
const i0 = BG.indexOf('// <relier-deltas>'), i1 = BG.indexOf('// Un achat Kops, pour la carte');
let bloc = BG.slice(i0, i1);
if (process.env.MUTATION && MUTATIONS[process.env.MUTATION][0] === 'src/relierExt/deltas.js') bloc = bloc.replace(/(\/\/ <relier-deltas>[^\n]*\n)[\s\S]*?(\/\/ <\/relier-deltas>)/, (_, a, c) => a + `const RELIER_DELTAS = (() => {\n${srcD.replace(/^export /gm, '')}return Object.freeze({ ${Object.keys(D).join(', ')} });\n})();\n` + c);
// LA BASE INVENTÉE : compte de l'onglet 111 (shop_test), un autre compte 222.
function base() {
  return {
    main: { vinted_annonce_numeros: { 7001: { numero: '12', accountId: '111', title: 'Basket A' }, 7002: { numero: '13', accountId: '111', title: 'Basket B' }, 7003: { numero: '14', accountId: '111', title: 'Basket C', buyFromId: '5000000009', buyFrom: { title: 'Ancien achat', price: null } }, 8001: { numero: '30', accountId: '222', title: 'Autre compte' } },
      vinted_sale_overrides: {}, vrm_fiches_neuves: { f1: { id: 'f1', origine: 'en-attente', numero: '40', compte: '111', title: 'Préparée ici' }, f2: { id: 'f2', origine: 'en-attente', numero: '41', compte: '222', title: 'Préparée autre compte' } }, vrm_liens_ext_lu: 0 },
    ligne: null, rev: null,
    listings: { 111: [{ id: 7001, title: 'Basket A' }, { id: 7002, title: 'Basket B' }, { id: 7003, title: 'Basket C' }], 222: [{ id: 8001, title: 'Autre compte' }] },
    vendus: { 111: [{ transaction_id: 9100000001, item_id: 7004, title: 'Vendue ici', status: 'Commande finalisée' }], 222: [{ transaction_id: 9200000001, item_id: 8002, title: 'Vendue autre', status: 'Commande finalisée' }] },
    groupes: [{ id: '111', nom: 'shop_test', ici: true, achats: [{ tx: '5000000001', titre: 'Lot de 2 baskets', etat: 'livre', date: Date.now() - 86400000 }, { tx: '5000000002', titre: 'Basket seule', etat: 'livre' }, { tx: '5000000009', titre: 'Ancien achat', etat: 'livre' }] },
      { id: '222', nom: 'autre', ici: false, achats: [{ tx: '6000000001', titre: 'Achat autre compte', etat: 'livre' }] }],
    rate: {}, ecritures: 0, ecritMain: 0,
  };
}
function fond(B) {
  const ctx = {
    console, Date, JSON, Object, Array, String, Number, Promise, Math, Set, Map, RegExp, URL,
    loadSession: async () => ({ user_id: 'u-vrm', access_token: 't' }),
    ongletCarte: () => ({ url: 'https://www.vinted.fr/member/111', fenetre: false }), plateformeDe: () => 'vinted', compteConnecte: async () => '111',
    lireMain: async (cles) => (B.rate.main ? null : Object.fromEntries(cles.map((k) => [k, copie(B.main[k] === undefined ? null : B.main[k])]))),
    sbGet: async (q) => {
      if (/id=eq\.vrm_liens_ext&/.test(q)) return B.rate.ligne ? null : B.ligne ? [{ data: copie(B.ligne) }] : [];
      let m = /harvest_(\d+)_listings/.exec(q); if (m) return [{ items: copie(B.listings[m[1]] || []) }];
      m = /harvest_(\d+)_orders_sold/.exec(q); if (m) return [{ o: copie(B.vendus[m[1]] || []) }];
      return null;
    },
    carteAchats: async () => (B.rate.achats ? { ok: false } : { ok: true, groupes: copie(B.groupes) }),
    // Comparer-et-échanger comme `modifierLigneCas` : relue, puis écrite seulement si `rev` n'a pas bougé ; lecture ratée ⇒ null.
    modifierLigneCas: async (id, f) => { if (id === 'main') { B.ecritMain++; return null; } if (B.rate.ligne) return null; const d = B.ligne ? copie(B.ligne) : null; const n = await f(d); if (n === undefined) return false; B.ligne = { ...n, rev: (B.rev || 0) + 1 }; B.rev = B.ligne.rev; B.ecritures++; return true; },
    achatTxt: (v, n) => String(v == null ? '' : v).trim().slice(0, n), cleNum: (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1'),
  };
  vm.createContext(ctx);
  vm.runInContext(bloc + '\n;globalThis.__f = { relierTableau, relierPoser, RELIER_DELTAS };', ctx);
  return ctx.__f;
}
// L'app reprend la ligne (la vraie règle, src/relierExt/deltas.js, appliquée comme `ecrireOps` : `champs` sur une fiche, `cle` sinon).
function reprendre(B) {
  const r = D.liensARependre({ lu: B.main.vrm_liens_ext_lu, fiches: B.main.vinted_annonce_numeros, ventes: B.main.vinted_sale_overrides, neuves: B.main.vrm_fiches_neuves }, B.ligne);
  for (const o of r.ops) { const m = B.main[o.k]; if (o.type === 'champs') { const n = { ...m[o.id] }; for (const [c, v] of Object.entries(o.apres)) { if (v === undefined) delete n[c]; else n[c] = v; } m[o.id] = n; } else if (o.apres === undefined) delete m[o.id]; else m[o.id] = o.apres; }
  if (r.at > B.main.vrm_liens_ext_lu) B.main.vrm_liens_ext_lu = r.at; return r;
}
// Le panneau (vrm-relier.js) sur un faux DOM minimal : on compte ce qu'il envoie au fond.
function panneau(F, B) {
  const env = [];
  const el = () => ({ addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, replaceWith() {}, appendChild() {}, remove() {}, set innerHTML(v) { this._h = v; }, get firstElementChild() { return el(); } });
  const MOTS = {};
  const ctx = { console, Date, JSON, Object, Array, String, Number, Promise, Math, setTimeout, encodeURIComponent,
    document: { createElement: el }, VRM_UI: { MOTS, T: (k, x) => (MOTS[k] ? MOTS[k].fr : k).replace(/\{(\w+)\}/g, (_, n) => (x && x[n] != null ? x[n] : '')), esc: (s) => String(s), langue: () => 'fr' } };
  ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(lireF('vrm-relier.js'), ctx);
  const P = ctx.VRM_RELIER;
  P.lier({ querySelector: () => null, querySelectorAll: () => [], appendChild() {} }, { onglet: 'ventes', envoyer: (m, cb) => { env.push(copie(m)); (m.action === 'relierTableau' ? F.relierTableau(m, {}) : F.relierPoser(m, {})).then(cb, () => cb(null)); } });
  return { P, env, S: () => P._etat() };
}
(async () => {
  // P2–P4 : choisir puis « Oui »
  { const B = base(), F = fond(B), { P, env, S } = panneau(F, B);
    await P.ouvrir('a:7001');
    const t = S().d;
    ok(t && t.ok && t.compte && t.compte.id === '111', 'le tableau : le compte de l’onglet (111)', t && t.compte);
    P._choisirAchat('5000000002'); await new Promise((r) => setTimeout(r, 20));
    const poses0 = env.filter((m) => m.action === 'relierPoser').length;
    ok(poses0 === 0 && S().confirmer === true && B.ecritures === 0, 'P2 choisir un achat puis un article : rien n’est envoyé, la question « Oui » est posée', { poses0, ecritures: B.ecritures });
    await P._oui();
    const poses = env.filter((m) => m.action === 'relierPoser');
    const l = B.ligne && B.ligne.l ? B.ligne.l : {};
    ok(poses.length === 1 && poses[0].geste === 'oui' && B.ecritures === 1 && Object.keys(l).length === 1 && l['a:7001'] && l['a:7001'].achat === '5000000002' && l['a:7001'].op === 'relier' && l['a:7001'].compte === '111',
      'P2 « Oui » écrit UN lien : a:7001 → 5000000002, au nom du compte 111', { poses, l });
    ok(B.rev === 1 && B.ecritMain === 0 && !JSON.stringify(poses).includes('Basket'), 'P3 la ligne vrm_liens_ext en comparer-et-échanger (rev 1), jamais main ; aucun titre envoyé comme identité', { rev: B.rev });
    reprendre(B); const f = B.main.vinted_annonce_numeros['7001'];
    ok(f.buyFromId === '5000000002' && (f.buyPrice == null || f.buyPrice === '') && f.buyFrom && f.buyFrom.price === null && B.main.vinted_annonce_numeros['7002'].buyFromId == null, 'P4 l’app reprend : buyFromId sur la fiche de CET article, aucun prix posé', f);
    ok((S().d.enligne.find((x) => x.cle === 'a:7001') || {}).lien && S().d.enligne.find((x) => x.cle === 'a:7001').lien.achat === '5000000002', '  la ligne montre « Relié · <achat> » après la relecture');
    // P5 : Annuler (pas de lien avant ⇒ plus de lien)
    await P._annuler(); reprendre(B);
    ok(B.main.vinted_annonce_numeros['7001'].buyFromId == null, 'P5 « Annuler » : plus aucun lien (il n’y en avait pas avant)', B.main.vinted_annonce_numeros['7001']);
  }
  // P5 bis : un article déjà relié à un autre achat ⇒ « Annuler » remet CET achat
  { const B = base(), F = fond(B), { P, S } = panneau(F, B);
    await P.ouvrir('a:7003'); P._choisirAchat('5000000002'); await P._oui(); reprendre(B);
    ok(B.main.vinted_annonce_numeros['7003'].buyFromId === '5000000002', '  changer l’achat d’un article déjà relié');
    await P._annuler(); reprendre(B);
    ok(B.main.vinted_annonce_numeros['7003'].buyFromId === '5000000009', 'P5 « Annuler » remet l’achat d’avant (5000000009)', B.main.vinted_annonce_numeros['7003']);
    // P9 Délier
    await P._delier('a:7003'); reprendre(B);
    ok(B.main.vinted_annonce_numeros['7003'].buyFromId == null && B.main.vinted_annonce_numeros['7001'].buyFromId == null, 'P9 « Délier » retire CE lien seulement', B.main.vinted_annonce_numeros['7003']);
    void S;
  }
  // P6 : une lecture ratée n'écrit rien
  for (const k of ['main', 'ligne', 'achats']) { const B = base(), F = fond(B); B.rate[k] = true; const r = await F.relierPoser({ geste: 'oui', cible: 'a:7001', achat: '5000000002' }, {});
    ok(!r.ok && B.ecritures === 0 && B.ligne === null, `P6 lecture ratée (${k}) : rien n’est écrit`, { r, e: B.ecritures }); }
  // P7 : un lot, article par article
  { const B = base(), F = fond(B);
    const r1 = await F.relierPoser({ geste: 'oui', cible: 'a:7001', achat: '5000000001' }, {}); reprendre(B);
    const a = B.main.vinted_annonce_numeros['7001'], b = B.main.vinted_annonce_numeros['7002'];
    ok(r1.ok && a.buyFromId === '5000000001' && b.buyFromId == null && a.buyFrom.aSaisir === true && a.buyFrom.lot === true && (a.buyPrice == null || a.buyPrice === ''), 'P7 un article de lot est relié SEUL, son prix « à saisir », jamais divisé', { a, b });
    const r2 = await F.relierPoser({ geste: 'oui', cible: 'a:7002', achat: '5000000001' }, {}); reprendre(B);
    ok(r2.ok && B.main.vinted_annonce_numeros['7002'].buyFromId === '5000000001' && B.main.vinted_annonce_numeros['7001'].buyFromId === '5000000001', '  l’autre article du lot : sa propre ligne, son propre « Oui »'); }
  // P8 : le compte de l'onglet seul
  { const B = base(), F = fond(B), t = await F.relierTableau({}, {});
    const cles = [...t.ventes, ...t.enligne, ...t.preparees].map((x) => x.cle), txs = t.achats.map((a) => a.tx);
    ok(t.ok && !txs.includes('6000000001') && txs.length === 3 && !cles.includes('a:8001') && !cles.includes('v:9200000001') && !cles.includes('ea:f2') && cles.includes('ea:f1') && cles.includes('v:9100000001') && [...t.achats, ...t.ventes, ...t.enligne, ...t.preparees].every((x) => x.compte === '111'),
      'P8 colonnes : seulement le compte de l’onglet (aucun achat, vente, annonce ou fiche préparée d’un autre compte)', { txs, cles });
    const r = await F.relierPoser({ geste: 'oui', cible: 'ea:f2', achat: '5000000002' }, {}), r2 = await F.relierPoser({ geste: 'oui', cible: 'a:7001', achat: '6000000001' }, {});
    ok(!r.ok && !r2.ok && B.ecritures === 0, 'P8 un article ou un achat d’un autre compte : refusé, rien écrit', { r, r2 });
    // Le tableau trafiqué (un article d'un autre compte glissé dans la liste) : la reprise de l'app ne le touche pas.
    B.ligne = D.ligneAvecLien(null, { cible: 'a:8001', op: 'relier', achat: '5000000002', compte: '111', achatVu: { titre: 'x' } }); reprendre(B);
    ok(B.main.vinted_annonce_numeros['8001'].buyFromId == null, 'P8 la reprise de l’app ne touche jamais un article d’un autre compte');
  }
  // Compte de l'onglet inconnu : le tableau le dit, rien n'est relié
  { const B = base(); const F = fond(B); const t = await F.relierTableau({}, {}, { compteIci: async () => '' }); const r = await F.relierPoser({ geste: 'oui', cible: 'a:7001', achat: '5000000002' }, {}, { compteIci: async () => '' });
    ok(t.ok && t.compte === null && !r.ok && r.code === 'compte' && B.ecritures === 0, 'compte de l’onglet inconnu : aucune colonne, rien relié', { t, r }); }
  // Le panneau sans le fond (lecture ratée) : aucune colonne, aucune écriture possible
  { const B = base(); B.rate.main = true; const F = fond(B), { P, S, env } = panneau(F, B); await P.ouvrir('a:7001'); P._choisirAchat('5000000002'); await P._oui();
    ok(S().d && S().d.ok === false && !env.some((m) => m.action === 'relierPoser'), '  le tableau pas lu : rien à choisir, rien envoyé'); }
  console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ relier dans le panneau : tout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
