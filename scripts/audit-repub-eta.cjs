#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : LE TEMPS QUE ÇA VA PRENDRE ET L'INTERVALLE CHANGÉ EN ROUTE (<repub-eta-regle>, <repub-intervalle-regle>, 31 déc.)
//
//  Julien, 31 déc. : « montrer le temps que tout va prendre … si j'ai mis 10 republications, le temps que ça va prendre environ »,
//  puis « pouvoir baisser le temps après avoir sélectionné toutes les republications … modifier en temps réel ».
//  Jugé sur le VRAI background.js (scripts/_fond-vm.cjs, faux Vinted, données inventées — le dépôt est public) :
//   T1  10 articles, 8 min d'écart fixe ⇒ 9 écarts (72 min) + 10 fois les étapes + la mise en ligne du dernier (2 min par défaut)
//   T2  le plafond du jour coupe la série (22 déjà faites sur 30 ⇒ « 8 aujourd'hui, 2 demain »), par `atelierEstimer` (le panneau)
//   T3  pendant la série, l'estimation se refait depuis le vrai avancement : elle RÉTRÉCIT à chaque article
//   T4  le plafond de l'heure (50 actions/h − 5 de réserve, 3 gestes par republication) : jamais plus vite que 4 min par article
//   I1  15 → 5 min en route : le suivant part à la fin du dernier + 5 min ; celui en cours n'est jamais touché
//   I2  l'heure déjà passée ⇒ 20 à 60 s au hasard, jamais 0
//   I3  l'estimation rétrécit aussitôt ; I4 plus vite que 2 min ⇒ SA confirmation ; I5 les gardes tiennent (50/h plein ⇒ rien ne part)
//   I6  rangé dans `vrmAtelierRepub` (relu après un rechargement du panneau)
//  `AUDIT_BG=<background.js>` : le code d'avant (rouge). `--prouve` : chaque mutation rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const BG0 = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'sans-ecart': ['return e && e.mode === \'aleatoire\' && mx > mn ? ((mn + mx) / 2) * 60000 + 29500 : mn * 60000;', 'return 0;'],
  'sans-jour': ["const auj = Math.min(n, dispo), dem = n - auj;", 'const auj = n, dem = 0;'],
  'sans-heure': ['pas = Math.max(etapes + ecart, Math.ceil(3600000 / parH));', 'pas = etapes + ecart;'],
  'delai-partout': ['const fin = depart + (auj - 1) * pas + etapes + Math.max(0, Number(x.delaiMs) || 0);', 'const fin = depart + (auj - 1) * (pas + Math.max(0, Number(x.delaiMs) || 0)) + etapes + Math.max(0, Number(x.delaiMs) || 0);'],
  'fige': ["const reste = a.ids.slice(Math.max(0, Number(a.i) || 0)).filter((id) => !['fait', 'planifiee'].includes(P(id) && P(id).etape));", 'const reste = a.ids.slice(0);'],
  'rafale': ['return p > maintenant ? p : maintenant + Math.round(20000 + hasard() * 40000);', 'return p > maintenant ? p : maintenant;'],
  'prochain-garde': ['const p = prochainApresEcart(cur, t); if (p) cur.prochain = p;', ''],
  'sans-confirmer': ["if (mn < INTERVALLE_SANS_CONFIRMER && msg.confirme !== true) return { ok: false, code: 'confirmer', min: mn };", ''],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let BG = BG0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(BG0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(os.tmpdir(), `repub-eta-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s.split(a).join(b));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const MIN = 60000, UID = '111';
const JETON = 'jeton-page-banc-0123456789';
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg'];
const IDS = ['9101', '9102', '9103', '9104', '9105', '9106'];
function monter(o = {}) {
  const lignes = { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, vinted_item_details: {} };
  for (const id of IDS) lignes[`coffre_${UID}_${id}`] = { id, title: 'BD inventée ' + id, price: 12, desc: 'Album en très bon état.', photos: PHOTOS };
  if (o.partage) lignes.discretion_partagee = o.partage;
  let n = 500, d = 88000;
  const f = faireFond({ src: BG, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr' }], store: { __repubRequetes: true, ...(o.store || {}) }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && m && IDS.includes(m[1])) return { status: 200, body: { item: { id: Number(m[1]), title: 'BD inventée ' + m[1], description: 'Album en très bon état.', price: '12.0', currency: 'EUR', catalog_id: 2320, package_size_id: 1, color_ids: [], isbn: '9999999999', item_attributes: [{ code: 'condition', ids: [3] }] } } };
      if (e.methode === 'GET' && m) return { status: 200, body: { item: { id: Number(m[1]), is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0 } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { d++; return { status: 200, body: { draft: { id: d } } }; }
      if (e.methode === 'POST' && /completion$/.test(e.chemin)) return { status: 200, body: { item: { id: d } } };
      if (e.methode === 'POST' && /\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const brouillons = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /item_upload\/drafts$/.test(v.chemin)).length;
// « Lancer » tel que le panneau l'envoie : la VRAIE pose de la série (`atelierDemarrer`, appelée par `atelierLancer`), qui lance
//    elle-même le premier tour ; on attend que ce tour finisse (`_atelierEnVol`), sans jamais avancer l'horloge.
async function lancer(f, espacement) {
  const r = await f.ctx.atelierDemarrer(UID, { ids: IDS.slice(), espacement, photo: null, options: {}, reponses: {} });
  if (!(r && r.ok)) throw new Error('atelierDemarrer : ' + JSON.stringify(r));
  for (let k = 0; k < 400; k++) { const t = await f.ctx.atelierRepubTick(Date.now()); if (t && t.etat !== 'en-vol') return t; await new Promise((ok) => setTimeout(ok, 20)); }
  throw new Error('le premier tour ne finit pas');
}
const lireA = (f) => JSON.parse(JSON.stringify(f.store.vrmAtelierRepub || null));
async function avancer(f) { const x = lireA(f); x.prochain = Date.now() - 1; await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: x }); return f.ctx.atelierRepubTick(Date.now()); }
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' }, frameId: 0 };
const fn = (f, nom) => (typeof f.ctx[nom] === 'function' ? f.ctx[nom] : null);
const mn = (ms) => Math.round(ms / 6000) / 10;
(async () => {
  console.log('T · l’estimation');
  { const f = monter(); const E = fn(f, 'etaRepub'), ET = E ? E({ n: 1, maintenant: 1e12, depart: 1e12 }).resteMs : 0;   // les étapes d'UN article (`ETAPES_REPUB_MS`)
    const r = E && E({ n: 10, ecartMs: f.ctx.ecartMoyenMs({ mode: 'fixe', min: 8, max: 8 }), delaiMs: f.ctx.delaiMoyenMs({}), etapesMs: ET, maintenant: 1e12, depart: 1e12, parHeure: 15 });
    const attendu = 72 * MIN + 10 * ET + 2 * MIN;
    dit(r && ET > 10000 && ET < 120000 && Math.abs(r.resteMs - attendu) < 1000, `T1 10 articles à 8 min ⇒ 72 min + 10 × étapes (${mn(ET)} min) + 2 min de mise en ligne = ${r ? mn(r.resteMs) : '?'} min`, JSON.stringify({ r, ET, attendu }));
    const r2 = E && E({ n: 10, ecartMs: 8 * MIN, delaiMs: 0, etapesMs: ET, maintenant: 1e12, depart: 1e12, parHeure: 15 });
    dit(r && r2 && Math.abs(r.resteMs - r2.resteMs - 2 * MIN) < 1000, 'T1 la mise en ligne (en parallèle) ne compte qu’une fois, pour le dernier', JSON.stringify([r && r.resteMs, r2 && r2.resteMs]));
    const r3 = E && E({ n: 10, ecartMs: f.ctx.ecartMoyenMs({ mode: 'fixe', min: 1, max: 1 }), delaiMs: 0, etapesMs: ET, maintenant: 1e12, depart: 1e12, parHeure: 15 });
    dit(r3 && r3.pasMs >= 4 * MIN && r3.resteMs >= 9 * 4 * MIN, 'T4 le plafond de l’heure (15 republications/h) : 1 min d’écart ⇒ 4 min par article au moins', JSON.stringify(r3)); }
  { const t = Date.now(), jour = Array.from({ length: 22 }, (_, k) => t - (k + 1) * 30 * MIN);
    const f = monter({ store: { vrmRepubJour: { [UID]: jour } } });
    const r = fn(f, 'atelierEstimer') && await f.ctx.atelierEstimer({ n: 10, espacement: { mode: 'fixe', min: 8, max: 8 }, delai: 2 }, ONGLET);
    const e = r && r.eta, ET1 = f.ctx.etaRepub({ n: 1, maintenant: 1e12, depart: 1e12 }).resteMs;
    dit(e && e.aujourdhui === 8 && e.demain === 2 && e.plafond === 30 && e.deja === 22, 'T2 22 faites sur 30 aujourd’hui ⇒ « 8 aujourd’hui, 2 demain »', JSON.stringify(r));
    dit(e && Math.abs(e.resteMs - (7 * (8 * MIN + ET1) + ET1 + 2 * MIN)) < 5000, 'T2 la fin dite est celle des 8 d’aujourd’hui', JSON.stringify(e)); }
  { const f = monter(); await lancer(f, { mode: 'fixe', min: 8, max: 8 });
    const e1 = await f.ctx.etaAtelier(lireA(f)); await avancer(f); for (let k = 0; k < 200 && f.ctx._atelierEnVol; k++) await new Promise((o) => setTimeout(o, 20));
    const e2 = await f.ctx.etaAtelier(lireA(f)); await avancer(f); const e3 = await f.ctx.etaAtelier(lireA(f));
    dit(e1 && e2 && e3 && e1.n === 5 && e2.n === 4 && e3.n === 3 && e1.resteMs > e2.resteMs && e2.resteMs > e3.resteMs, `T3 l’estimation rétrécit avec l’avancement : ${[e1, e2, e3].map((e) => e ? e.n + ' · ' + mn(e.resteMs) + ' min' : '?').join(' → ')}`, JSON.stringify([e1, e2, e3]));
    const L = await f.ctx.carteListes({ plateforme: 'vinted' }, ONGLET).catch((x) => ({ err: String(x) }));
    dit(L && L.atelier && L.atelier.eta && L.atelier.eta.n === 3, 'T3 le panneau la lit dans `carteListes.atelier.eta`', JSON.stringify(L && (L.atelier ? L.atelier.eta : L)).slice(0, 300)); }
  console.log('I · l’intervalle changé en route');
  { const f = monter(); await lancer(f, { mode: 'fixe', min: 15, max: 15 });
    const a0 = lireA(f), der = Number(a0.paires[IDS[0]].at), avant = await f.ctx.etaAtelier(a0);
    dit(Math.abs(a0.prochain - der - 15 * MIN) < 2000, 'I1 avant : le suivant à la fin du 1er + 15 min', mn(a0.prochain - der));
    const r = fn(f, 'atelierIntervalle') && await f.ctx.atelierIntervalle({ espacement: { mode: 'fixe', min: 5, max: 5 } });
    const a1 = lireA(f);
    dit(r && r.ok && a1.espacement.min === 5 && Math.abs(a1.prochain - der - 5 * MIN) < 2000, 'I1 15 → 5 min : le suivant part à la fin du dernier + 5 min', JSON.stringify({ r: r && r.code, d: mn(a1.prochain - der) }));
    dit(r && r.atelier && r.atelier.eta && avant && r.atelier.eta.resteMs < avant.resteMs - 30 * MIN, `I3 l’estimation rétrécit aussitôt : ${avant ? mn(avant.resteMs) : '?'} → ${r && r.atelier && r.atelier.eta ? mn(r.atelier.eta.resteMs) : '?'} min`, JSON.stringify(r && r.atelier && r.atelier.eta));
    dit(f.store.vrmAtelierRepub && f.store.vrmAtelierRepub.espacement.min === 5 && Number(f.store.vrmAtelierRepub.espacementLe) > 0, 'I6 rangé dans `vrmAtelierRepub` (un panneau rechargé le relit)');
    const x = lireA(f); x.paires[IDS[0]].at = Date.now() - 20 * MIN; if (x.dernier) x.dernier.at = Date.now() - 20 * MIN; await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: x });
    const ds = [];
    for (let k = 0; k < 6; k++) { const t = Date.now(); await f.ctx.atelierIntervalle({ espacement: { mode: 'fixe', min: 3 + (k % 2), max: 3 + (k % 2) } }); ds.push(lireA(f).prochain - t); }
    dit(ds.every((d) => d >= 19000 && d <= 61000) && new Set(ds.map((d) => Math.round(d / 1000))).size > 1, `I2 l’heure déjà passée ⇒ 20 à 60 s au hasard, jamais 0 (${ds.map((d) => Math.round(d / 1000) + ' s').join(', ')})`, JSON.stringify(ds));
    const q = await f.ctx.atelierIntervalle({ espacement: { mode: 'fixe', min: 1, max: 1 } });
    dit(q && q.ok === false && q.code === 'confirmer' && lireA(f).espacement.min !== 1, 'I4 1 min (plus vite que 2 min) ⇒ SA confirmation d’abord, rien changé', JSON.stringify(q));
    const q2 = await f.ctx.atelierIntervalle({ espacement: { mode: 'fixe', min: 1, max: 1 }, confirme: true });
    dit(q2 && q2.ok && lireA(f).espacement.min === 1, 'I4 confirmé ⇒ 1 min', JSON.stringify(q2 && q2.code));
    const b = await f.ctx.atelierIntervalle({ espacement: { mode: 'fixe', min: 0, max: 0 }, confirme: true });
    dit(b && b.ok === false && b.code === 'espacement', 'I4 mêmes bornes que l’atelier (1–120 min)', JSON.stringify(b));
    // I5 : l'heure pleine (50 gestes cette heure) ⇒ le suivant ne part pas, même à 1 min
    const t = Date.now(); await f.ctx.chrome.storage.local.set({ vrmActions: { [UID]: Array.from({ length: 50 }, (_, k) => t - (k + 1) * 60000) } });
    const n0 = brouillons(f); const r5 = await avancer(f);
    dit(brouillons(f) === n0 && r5 && r5.fait !== true, 'I5 50 actions déjà cette heure ⇒ aucun brouillon ne part (la garde de l’heure tient)', JSON.stringify({ r5, n: brouillons(f) - n0 }));
    const fil = (f.store.vrmActions || {})[UID] || [];
    dit(fil.filter((x) => x > Date.now() - 3600000).length <= 50, 'I5 jamais plus de 50 actions dans l’heure', fil.length); }
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-eta : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('  ❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
