#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : SEULEMENT CE QUI EST EN LIGNE (<repub-en-ligne-regle>, 31 déc., audit du panneau #3)
//
//  Constat : « Statut · Tout », tout coché, « Republier » ⇒ l'atelier prenait aussi le vendu, le réservé, le masqué et les brouillons ;
//  le fond n'écartait que les 404/410 — une annonce RÉSERVÉE pouvait être supprimée puis recréée (l'acheteur perdait sa réservation).
//  Jugé sur le VRAI background.js (scripts/_fond-vm.cjs, faux Vinted, données inventées — le dépôt est public) :
//   E1  relue réservée / brouillon juste avant : AUCUNE écriture pour elle (ni brouillon, ni suppression), écartée avec SA raison, la
//       série continue ; relue VENDUE : jamais supprimée (<ancienne-a-retirer-regle>, la copie se fait — un retour revenu se republie)
//   E2  la vérification avant « Lancer » (`verifierRepub`) la marque « absente » ⇒ elle ne part pas
//   E4  le panneau (vrm-pilule.js `trier`) : réservée, vendue, brouillon, masquée écartées et DITES ; « revenue » gardée
//  `AUDIT_BG=<background.js>` : le code d'avant (rouge). `--prouve` : chaque mutation rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const BG0 = process.env.AUDIT_BG || path.join(EXT, 'background.js');
const PIL0 = process.env.AUDIT_PIL || path.join(EXT, 'vrm-pilule.js');
const MUTATIONS = {
  'sans-garde': ["if (x && msg.dupliquer !== true) {", 'if (false) {'],
  'sans-reserve': ["  if (it.is_reserved === true) return 'reservee';\n", ''],
  'serie-arretee': ["if (!fait && r && /^indispo-/.test(String(r.code || '')) && a2.etat === 'cours') {", 'if (false) {'],
  'verif-muette': ["if (appris && appris.indispo) { noterDiag('repub_verif_indispo_'", "if (false) { noterDiag('repub_verif_indispo_'"],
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
  BG = path.join(os.tmpdir(), `repub-enligne-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s.split(a).join(b));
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
  // <fermee-revenue-regle> (31 déc., release) : les transactions de CE compte (forme de la base : `data.payload.transaction`).
  for (const [tx, t] of Object.entries(o.txs || {})) lignes[`harvest_${UID}_txn_${tx}`] = { capturedAt: new Date().toISOString(), payload: { transaction: { id: Number(tx), item_id: Number(t.item), status: t.status || 0, status_title: t.titre } } };
  if (o.partage) lignes.discretion_partagee = o.partage;
  let n = 500, d = 88000;
  const f = faireFond({ src: BG, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr' }], store: { __repubRequetes: true, ...(o.store || {}) }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const r0 = vintedBase(e); const mm = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && mm && (o.flags || {})[mm[1]] && r0 && r0.body && r0.body.item) Object.assign(r0.body.item, o.flags[mm[1]]);
      return r0;
    } });
  function vintedBase(e) {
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
  }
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
const ecritsPour = (f, id) => f.j.vinted.filter((v) => v.methode !== 'GET' && (v.chemin.includes('/' + id + '/') || v.chemin.endsWith('/' + id) || String(v.corps || '').includes('"BD inventée ' + id + '"'))).map((v) => v.methode + ' ' + v.chemin);
const supprs = (f) => f.j.vinted.filter((v) => v.methode !== 'GET' && /\/delete$/.test(v.chemin)).map((v) => v.chemin.replace(/.*items\/(\d+).*/, '$1'));
async function finir(f) { for (let k = 0; k < IDS.length + 2; k++) { const a = lireA(f); if (!a || a.etat !== 'cours') break; await avancer(f); for (let q = 0; q < 200 && f.ctx._atelierEnVol; q++) await new Promise((o) => setTimeout(o, 20)); } }
const FLAGS = { 9102: { is_reserved: true }, 9103: { is_closed: true, item_closing_action: 'sold' }, 9104: { is_draft: true } };
const ECARTEES = ['9102', '9104'];
(async () => {
  console.log('E · le fond relit juste avant');
  // (31 déc., release — <fermee-revenue-regle>) « un retour revenu se republie » : la vendue 9103 est REVENUE, prouvé par SA transaction.
  //    Vendue pour de vrai (aucun retour lu) : E3 ci-dessous.
  const RETOUR_9103 = { 7103: { item: 9103, titre: 'Retour confirmé, remboursement effectué', status: 440 } };
  { const f = monter({ flags: FLAGS, txs: RETOUR_9103 }); await lancer(f, { mode: 'fixe', min: 3, max: 3 }); await finir(f);
    const a = lireA(f), P = (id) => (a.paires || {})[id] || {};
    const sup = supprs(f);
    dit(!sup.includes('9102') && !sup.includes('9103') && !sup.includes('9104'), 'E1 réservée, vendue, brouillon : aucune suppression', JSON.stringify(sup));
    dit(brouillons(f) === 4, 'E1 quatre brouillons (les 3 en ligne + la copie de la vendue), aucun pour la réservée ni le brouillon', brouillons(f));
    dit(ECARTEES.every((id) => P(id).ecartee === true && /^indispo-/.test(P(id).code || '') && /Rien n'a été touché/.test(P(id).raison || '')), 'E1 la réservée et le brouillon écartés, avec SA raison', JSON.stringify(ECARTEES.map(P)));
    dit(/réservée/.test(P('9102').raison || '') && /brouillon/.test(P('9104').raison || ''), 'E1 la raison dit pourquoi (réservée · brouillon)', JSON.stringify([P('9102').raison, P('9104').raison]));
    dit(['9101', '9103', '9105', '9106'].every((id) => ['fait', 'planifiee'].includes(P(id).etape)) && a.etat !== 'arretee', 'E1 la série continue : les en ligne et la copie de la vendue faites, la série n’est pas arrêtée', JSON.stringify({ etat: a.etat, p: IDS.map((id) => P(id).etape) })); }
  console.log('E3 · relue vendue POUR DE VRAI (aucun retour lu) : écartée, « vendue entre-temps », la série continue');
  { const f = monter({ flags: FLAGS }); await lancer(f, { mode: 'fixe', min: 3, max: 3 }); await finir(f);
    const a = lireA(f), P = (id) => (a.paires || {})[id] || {};
    dit(ecritsPour(f, '9103').length === 0 && brouillons(f) === 3, 'E3 la vendue : aucune écriture (ni brouillon, ni suppression, ni mise en ligne) ; 3 brouillons pour les 3 en ligne', JSON.stringify({ w: ecritsPour(f, '9103'), b: brouillons(f) }));
    dit(P('9103').ecartee === true && P('9103').code === 'indispo-vendue' && /[Vv]endue entre-temps/.test(P('9103').raison || ''), 'E3 écartée (mise de côté) avec « vendue entre-temps »', JSON.stringify(P('9103')));
    dit(['9101', '9105', '9106'].every((id) => ['fait', 'planifiee'].includes(P(id).etape)) && a.etat !== 'arretee', 'E3 la série continue', JSON.stringify({ etat: a.etat, p: IDS.map((id) => P(id).etape) })); }
  { const f = monter({ flags: FLAGS });
    const r = await f.ctx.verifierRepub({ uid: UID, ids: IDS.slice() });
    const m = new Map(((r && r.paires) || []).map((p) => [p.id, p]));
    dit(ECARTEES.every((id) => m.get(id) && m.get(id).etat === 'absente') && m.get('9101') && m.get('9101').etat !== 'absente', 'E2 vérification avant « Lancer » : réservée et brouillon marqués « absente » (ils ne partiront pas)', JSON.stringify(r && r.paires)); }
  console.log('E4 · le panneau trie avant l’atelier');
  { const ctx = { console, setTimeout, clearTimeout, Intl, Date, Math, navigator: { language: 'fr-FR' }, chrome: { runtime: { sendMessage() {}, lastError: null }, storage: { local: { get() {} }, onChanged: { addListener() {} } } }, document: { getElementById: () => null } };
    ctx.globalThis = ctx;
    vm.runInNewContext(fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), ctx);
    if (fs.existsSync(PIL0)) vm.runInNewContext(fs.readFileSync(PIL0, 'utf8'), ctx);
    const P = ctx.VRM_PILULE;
    const toutes = [['1', 'en_vente'], ['2', 'reserve'], ['3', 'vendu'], ['4', 'brouillon'], ['5', 'masque'], ['6', 'a_confirmer'], ['7', 'vendu', true]].map(([id, statut, revenue]) => ({ id, statut, ...(revenue ? { revenue: 'en_retour' } : {}) }));
    let dit2 = '';
    const g = P && P.trier(['1', '2', '3', '4', '5', '6', '7'], { annonces: { toutes } }, (t) => { dit2 = t; });
    dit(g && g.join(',') === '1,6,7', 'E4 gardées : en vente, à confirmer, et la vendue revenue', JSON.stringify(g));
    const av = P && P.avant({ ids: g || [], mode: 'fixe', min: 3, max: 3, opt: {} });
    dit(/4 écartés : réservée, vendue, brouillon, masquée/.test(String(av || '')), 'E4 c’est DIT : « 4 écartés : réservée, vendue, brouillon, masquée »', av);
    const g2 = P && P.trier(['2'], { annonces: { toutes } }, (t) => { dit2 = t; });
    dit(g2 && !g2.length && /Rien à republier : réservée/.test(dit2), 'E4 tout écarté ⇒ « Rien à republier : réservée », rien ne s’ouvre', dit2); }
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-en-ligne : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('  ❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
