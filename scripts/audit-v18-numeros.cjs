#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE N° DÈS LA CAPTURE, APP FERMÉE (27 déc., Julien : « des annonces captées qui n'ont pas de numéro »)
//  EXÉCUTE le vrai serveur (api/_lib/numeroter-serveur.js) sur une base à état (comparer-et-échanger sur `rev`), la
//  vraie fusion de l'app (src/fusionNuage.js) et le vrai background.js. Tout est inventé (dépôt public).
//    node scripts/audit-v18-numeros.cjs [--racine arbre] [--mutations]
//  Rouge sur le code d'avant (aucun serveur ne numérote) ; chaque mutation doit être attrapée.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const RACINE = path.resolve(arg('--racine') || path.join(__dirname, '..'));
const f = (p) => path.join(RACINE, p);
const UID = '111', MOI = 'vendeur-invente', H = 3600e3;
const hexDe = (g) => { let s = g * 7919 + 13, h = ''; for (let i = 0; i < 96; i++) { s = (s * 1103515245 + 12345) % 2147483648; h += (s >> 8 & 15).toString(16); } return h; };
const copie = (x) => JSON.parse(JSON.stringify(x));
let muet = false, rouges = [], verts = 0;
const dit = (ok, nom, plus = '') => { if (ok) verts++; else rouges.push(nom); if (!muet) console.log((ok ? '  ✓ ' : '  ✗ ') + nom + (ok ? '' : '  → ' + String(plus).slice(0, 300))); };

const annonce = (id, x = {}) => ({ id, title: 'Basket blanche', price: { amount: '40.0', currency_code: 'EUR' }, size: '42', brand: 'Marque', photo: { url: `https://images1.vinted.net/t/03_${id}/800/${id}.jpeg?s=a`, high_resolution: { timestamp: Math.floor((x.t || Date.now() - H) / 1000) } }, url: `https://www.vinted.fr/items/${id}`, ...x });
const dressing = (items, total = items.length) => ({ payload: { items, pagination: { total_entries: total } }, capturedAt: new Date().toISOString() });
const fiche = (n, x = {}) => ({ numero: String(n), accountId: UID, auto: true, numberedAt: '2026-12-01T00:00:00.000Z', ...x });
const mainBase = (x = {}) => ({ rev: 5, vinted_accounts: [{ vinted_user_id: UID }], vinted_annonce_numeros: { 2001: fiche(7) }, vinted_used_numeros: [1, 2, 3, 7], vinted_sale_overrides: {}, vrm_etiquetage_depart: { choix: 'oui', at: '2026-11-01T00:00:00.000Z' }, vrm_numeros_accord: { v: 1, toujours: true, at: 1 }, autre_reglage: { garde: true }, ...x });

// LA BASE : ce que PostgREST rendrait pour les requêtes du serveur, un tour d'horloge au hasard entre chaque geste.
function base(lignes, { ko = () => false, hasard = false, surEchange = null } = {}) {
  const j = { ecritures: [], lectures: [] };
  const tour = () => new Promise((r) => (hasard ? setTimeout(r, Math.random() * 4) : setImmediate(r)));
  const val = (row, expr) => { const texte = expr.includes('->>'); let v = row; for (const p of expr.split(/->>?/)) v = v == null ? undefined : v[p.replace(/^"|"$/g, '')]; return v === undefined ? null : texte && v != null && typeof v !== 'string' ? JSON.stringify(v) : copie(v); };
  const lire = async (q) => {
    await tour(); j.lectures.push(q); if (ko(q)) return undefined;
    const P = q.split('&'), sel = P.find((p) => p.startsWith('select=')).slice(7);
    let R = Object.entries(lignes).map(([id, data]) => ({ id, data, meta: data && data.__meta }));
    for (const p of P) {
      let m;
      if ((m = /^id=eq\.(.+)$/.exec(p))) R = R.filter((r) => r.id === m[1]);
      else if ((m = /^id=in\.\((.*)\)$/.exec(p))) R = R.filter((r) => m[1].split(',').includes(r.id));
      else if ((m = /^id=like\.(.+)$/.exec(p))) { const re = new RegExp('^' + m[1].replace(/\*/g, '.*') + '$'); R = R.filter((r) => re.test(r.id)); }
      else if ((m = /^((?:data|meta)->>\w+)=in\.\((.*)\)$/.exec(p))) R = R.filter((r) => m[2].split(',').includes(String(val(r, m[1]))));
      else if ((m = /^((?:data|meta)->>\w+)=not\.is\.null$/.exec(p))) R = R.filter((r) => val(r, m[1]) != null);
    }
    return R.map((r) => Object.fromEntries(sel.split(',').map((c) => { const m = /^(?:([A-Za-z]\w*):)?(.+)$/.exec(c); return [m[1] || m[2], val(r, m[2])]; })));
  };
  const echanger = async (id, rev, data) => { await tour(); if (ko('ECRIRE ' + id)) return undefined; if (surEchange) surEchange(id, lignes); const d = lignes[id]; const r0 = d && Number.isSafeInteger(d.rev) ? d.rev : null; if (!d || r0 !== rev) return false; lignes[id] = copie(data); j.ecritures.push(id); return true; };
  const inserer = async (id, data) => { await tour(); if (ko('ECRIRE ' + id)) return undefined; if (lignes[id]) return false; lignes[id] = copie(data); j.ecritures.push(id); return true; };
  return { lire, echanger, inserer, j, lignes };
}
const tout = (l) => l.main.vinted_annonce_numeros;
const uniques = (F) => { const n = Object.values(F).map((e) => String(e.numero)).filter(Boolean); return new Set(n).size === n.length; };
const couvs = (ids) => Object.fromEntries(ids.map((id) => [id, { marque: { etat: 'rien' }, hex: hexDe(Number(id) % 9973) }]));

async function serveur(chemin) {
  let S = null; try { S = await import('file://' + chemin); } catch (e) { if (!/ERR_MODULE_NOT_FOUND|Cannot find/.test(String(e && (e.code || e)))) console.log(e); }
  if (!S) { dit(false, 'A le serveur sait donner un N° (absent du code d’avant)'); return; }
  const N = (b, o) => S.numeroterCompte(b, UID, o);
  { const l = { main: mainBase(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001, { t: Date.now() - 3 * H }), annonce(3002, { t: Date.now() - 2 * H }), annonce(3003, { is_closed: true, item_closing_action: 'sold' }), annonce(3004, { is_draft: true })]) };
    const avant = copie(l.main), r = await N(base(l)), F = tout(l);
    dit(r.raison === 'fait' && F[3001].numero === '8' && F[3002].numero === '9', 'A1 app fermée : les deux annonces captées reçoivent 8 puis 9 (ordre de mise en ligne, après le plus haut, jamais le trou 4)', JSON.stringify([r, F]));
    dit(!F[3003] && !F[3004] && JSON.stringify(F[2001]) === JSON.stringify(avant.vinted_annonce_numeros[2001]), 'A2 ni la vendue ni le brouillon ; la fiche déjà numérotée est identique');
    dit(JSON.stringify(l.main.vinted_used_numeros) === '[1,2,3,7,8,9]' && l.main.autre_reglage.garde && l.main.rev === 6, 'A3 pool en ajout seul, le reste de la ligne intact, révision +1', JSON.stringify(l.main));
    dit(F[3001].poseParServeur && F[3001].relie && F[3001].relie.par === 'neuf' && F[3001].auto === true && F[3001].accountId === UID, 'A4 la fiche a la forme de l’app');
    dit(l.panel_num_reserves.items[3001].numero === '8', 'A5 le N° est réservé pour CETTE annonce (la ligne que l’app et l’extension lisent)');
    const b2 = base(l), r2 = await N(b2); dit(r2.raison === 'complet' && !b2.j.ecritures.length, 'A6 rejoué : rien n’est réécrit'); }
  { const l = { main: mainBase({ vinted_sale_overrides: { 9: { numero: '20' } }, vinted_garage_grid: { a: ['31'] }, vrm_fiches_neuves: { x: { id: 'x', numero: '42' } }, vrm_vc_numeros: { p: { n: '50', numero: '50' } }, vrm_stock_importe: [{ numero: '61' }] }), panel_num_reserves: { rev: 2, attente: { 70: { at: new Date().toISOString() } }, items: { 4444: { numero: '75' } } }, [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001)]) };
    await N(base(l)); const n = Number((tout(l)[3001] || {}).numero);
    dit(n === 76, 'B1 après le plus haut de TOUT ce qui est servi : ventes, garage, réservés, fiches en attente, autres sites, stock importé', n);
    dit(l.panel_num_reserves.attente[70] && l.panel_num_reserves.items[4444].numero === '75', 'B2 les réservations d’avant sont gardées'); }
  { const l = { main: mainBase({ vrm_modele_numeros: { id: 'lettre', lettre: 'C', prefixe: 'C', choisi: true, at: '2026-12-01T00:00:00.000Z' }, vrm_num_prefixe: 'C' }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l)); dit(/^C\d+$/.test((tout(l)[3001] || {}).numero || ''), 'B3 son modèle à lettre est suivi', JSON.stringify(tout(l)[3001])); }
  { const l = { main: mainBase({ vrm_numerotation: { version: 2, coupure: '2026-10-09T00:00:00.000Z', archive: 'B' }, vinted_annonce_numeros: { 2001: fiche('B900') }, vinted_used_numeros: [7, 'B900'] }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l)); dit((tout(l)[3001] || {}).numero === '8', 'B4 la série d’archive (coupure du 11 octobre) ne compte pas et ne se redonne pas', JSON.stringify(tout(l)[3001])); }

  // Pannes : CHAQUE lecture et CHAQUE écriture, une par une.
  { const pose = () => ({ main: mainBase(), panel_num_reserves: { rev: 1, attente: {}, items: {} }, [`harvest_${UID}_listings`]: dressing([annonce(3001, { t: Date.now() - 48 * H }), annonce(3002)]) });
    const b0 = base(pose()); await N(b0); const quoi = [...new Set(b0.j.lectures.map((q) => q.slice(0, 34)))]; let ok = quoi.length >= 9, faute = String(quoi.length);
    for (const q of [...quoi, 'ECRIRE main', 'ECRIRE panel_num_reserves']) { const l = pose(), av = JSON.stringify(l.main); const r = await N(base(l, { ko: (x) => x.startsWith(q) })); if (r.ok || r.status !== 503 || JSON.stringify(l.main) !== av) { ok = false; faute = q + JSON.stringify(r); } }
    dit(ok, 'C1 une seule lecture ou écriture ratée ⇒ aucun N° écrit, 503 (pas su ≠ rien)', faute); }
  { const l = { main: mainBase(), [`harvest_${UID}_listings`]: dressing([annonce(3001)], 40) }; await N(base(l)); dit(!tout(l)[3001], 'C2 dressing lu à moitié ⇒ rien (24 h au plus)'); }

  // CONCURRENCE.
  { let faux = 0, dit1 = '';
    for (let tour = 0; tour < 25; tour++) {
      const ids = Array.from({ length: 6 }, (_, i) => 5000 + i), l = { main: mainBase(), panel_num_reserves: { rev: 1, attente: {}, items: {} }, [`harvest_${UID}_listings`]: dressing(ids.map((i) => annonce(i))) };
      const donnes = {};
      // L'APP au même moment : elle donne le même N° à une annonce d'un autre compte, comparer-et-échanger comme `cloudPush`.
      const app = async () => { const b = base(l, { hasard: true }); for (let e = 0; e < 8; e++) { const m = (await b.lire('id=eq.main&select=data'))[0].data; const h = Math.max(...m.vinted_used_numeros) + 1; m.vinted_annonce_numeros[8000 + tour] = fiche(h, { accountId: '222' }); m.vinted_used_numeros.push(h); if (await b.echanger('main', m.rev, { ...m, rev: m.rev + 1 })) return; } };
      // L'EXTENSION au même moment : un N° réservé à côté de « Publier ».
      const ext = async () => { const b = base(l, { hasard: true }); for (let e = 0; e < 8; e++) { const m = (await b.lire('id=eq.main&select=data'))[0].data, r = (await b.lire('id=eq.panel_num_reserves&select=data'))[0].data; const h = Math.max(...m.vinted_used_numeros, ...Object.keys(r.attente).map(Number), ...Object.values(r.items).map((x) => Number(x.numero))) + 1; r.attente[h] = { at: 'x' }; if (await b.echanger('panel_num_reserves', r.rev, { ...r, rev: r.rev + 1 })) { donnes.ext = String(h); return; } } };
      const rs = await Promise.all([N(base(l, { hasard: true })), N(base(l, { hasard: true })), N(base(l, { hasard: true })), app(), ext()]);
      let r = rs[0]; for (let e = 0; e < 5 && ids.some((i) => !tout(l)[i]); e++) r = await N(base(l));
      const F = tout(l);
      if (!uniques(F) || ids.some((i) => !F[i]) || ids.some((i) => F[i].numero === donnes.ext)) { faux++; dit1 = JSON.stringify([donnes, Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.numero]))]); }
      void r;
    }
    dit(faux === 0, 'D1 25 tours : 3 serveurs + l’app + une réservation EN MÊME TEMPS ⇒ chaque annonce un N°, aucun N° à deux, le serveur ne reprend jamais un N° réservé', faux + ' ' + dit1); }
  { const l = { main: mainBase(), panel_num_reserves: { rev: 1, attente: {}, items: {} }, [`harvest_${UID}_listings`]: dressing([annonce(3001)]) }; let fait = false;
    const b = base(l, { surEchange: (id, L) => { if (id === 'main' && !fait) { fait = true; L.main = { ...L.main, rev: L.main.rev + 1, vinted_annonce_numeros: { ...L.main.vinted_annonce_numeros, 3001: fiche(8) }, vinted_used_numeros: [1, 2, 3, 7, 8] }; } } });
    const r = await N(b); dit(tout(l)[3001].numero === '8' && !tout(l)[3001].poseParServeur && l.main.rev === 6 && r.raison === 'complet', 'D2 l’app a numéroté CETTE annonce juste avant l’écriture ⇒ devancé, relu, son N° reste', JSON.stringify([r, tout(l)])); }

  // REPRISES et doutes.
  { const l = { main: mainBase(), vinted_brouillon_3001: { ancienId: '2001', itemId: '3001' }, [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l)); dit((tout(l)[3001] || {}).numero === '7' && tout(l)[3001].recreeDe === '2001' && !l.main.vinted_used_numeros.includes(8), 'E1 annonce REPUBLIÉE (lien de l’extension) ⇒ le N° de l’ancienne, aucun N° brûlé', JSON.stringify(tout(l)[3001])); }
  const eaFiche = (x = {}) => ({ id: 'ea1', origine: 'en-attente', numero: '5', creeAt: new Date(Date.now() - 30 * H).toISOString(), marquees: true, marqueId: 4321, empreintes: [hexDe(1)], ...x });
  { const l = { main: mainBase({ vrm_fiches_neuves: { ea1: eaFiche() } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    const b = base(l), r = await N(b); dit(r.raison === 'attente' && !tout(l)[3001] && !b.j.ecritures.length, 'E2 un article filigrané attend, couverture PAS lue ⇒ rien n’est posé (jamais un N° faux)', JSON.stringify(r));
    await N(base(l), { couvertures: { 3001: { marque: { etat: 'lu', id: 4321 }, hex: hexDe(5) } } }); dit((tout(l)[3001] || {}).numero === '5', 'E3 sa marque lue ⇒ le N° de CET article en attente', JSON.stringify(tout(l)[3001])); }
  { const l = { main: mainBase({ vrm_fiches_neuves: { ea1: eaFiche() } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l), { couvertures: couvs(['3001']) }); dit((tout(l)[3001] || {}).numero === '8', 'E4 couverture sans marque et différente ⇒ N° neuf TOUT DE SUITE (la cause du 27 déc.)', JSON.stringify(tout(l)[3001]));
    const l2 = { main: mainBase({ vrm_fiches_neuves: { ea1: eaFiche() } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l2), { couvertures: { 3001: { marque: { etat: 'rien' }, hex: hexDe(1) } } }); dit(!tout(l2)[3001], 'E5 la même photo que l’article en attente, sans marque lue ⇒ on attend');
    const l3 = { main: mainBase({ vrm_fiches_neuves: { ea1: eaFiche() } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l3), { couvertures: { 3001: { marque: { etat: 'pirate' }, hex: 'zz' } } }); dit(!tout(l3)[3001], 'E6 une couverture de forme inconnue ne dit rien'); }
  { const l = { main: mainBase({ vinted_sale_overrides: { 777: { numero: '4' } } }), [`harvest_${UID}_txn_777`]: { __meta: { id: '777', item_id: '3001' } }, [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l)); dit((tout(l)[3001] || {}).numero === '4', 'E7 une vente annulée de CETTE annonce portait le N°4 ⇒ elle le garde', JSON.stringify(tout(l)[3001])); }
  { const vus = {}; vus[2001] = new Date(Date.now() - 5 * H).toISOString();
    const mk = () => ({ main: mainBase({ vrm_vus_en_ligne: vus, vrm_empreintes_fiches: { 2001: { n: '7', h: [hexDe(1)], uid: UID, at: new Date().toISOString() } } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) });
    const l = mk(); await N(base(l), { couvertures: { 3001: { marque: { etat: 'rien' }, hex: hexDe(1) } } }); dit(!tout(l)[3001], 'E8 la même photo qu’une annonce disparue ⇒ « republiée ? », rien n’est posé');
    const l2 = mk(); await N(base(l2), { couvertures: couvs(['3001']) }); dit((tout(l2)[3001] || {}).numero === '8', 'E9 une photo différente de toutes les disparues ⇒ N° neuf'); }
  { const l = { main: mainBase({ vinted_annonce_numeros: { 2001: fiche(7), 6001: fiche(5, { accountId: '222' }) }, vrm_fiches_neuves: { ea1: eaFiche() } }), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) };
    await N(base(l), { couvertures: { 3001: { marque: { etat: 'lu', id: 4321 }, hex: hexDe(5) } } }); dit(!tout(l)[3001] || tout(l)[3001].numero !== '5', 'E10 le N° repris est déjà sur une fiche d’un AUTRE compte (pas relu ici) ⇒ l’app décide'); }

  // RÉGLAGES et OFFRE.
  for (const [x, nom] of [[{ vinted_autonum: false }, 'numérotation éteinte'], [{ vrm_numero_ecrit: { actif: true, depuis: '2026-11-01T00:00:00.000Z' } }, 'il numérote lui-même'], [{ vinted_accounts: [] }, 'compte pas à lui'], [{ vrm_annonces_retirees: { [UID]: 1 } }, 'compte retiré']]) {
    const l = { main: mainBase(x), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) }; await N(base(l)); dit(!tout(l)[3001], 'F1 ' + nom + ' ⇒ aucun N°'); }
  const route = async (plan, acc = { obligatoire: true, acces: true }, corps = { uid: UID }) => { const l = { main: mainBase(), [`harvest_${UID}_listings`]: dressing([annonce(3001)]) }; let st = 0, c = null; const res = { status(s) { st = s; return this; }, json(x) { c = x; return this; }, setHeader() {} };
    await S.routeNumeroter({ headers: {} }, res, corps, { utilisateurDe: async () => ({ id: MOI + Math.random() }), accesDe: async () => acc, planDe: async () => ({ plan }), base: () => base(l) }); return { st, c, donne: !!tout(l)[3001] }; };
  for (const p of ['gratuit', 'extension']) { const r = await route(p, p === 'gratuit' ? { obligatoire: true, acces: false } : undefined); dit(r.st === 403 && !r.donne, `F2 offre ${p} ⇒ pas de numérotation VRM`, JSON.stringify(r)); }
  { const r = await route('extension'); dit(r.st === 403 && !r.donne && r.c.raison === 'offre', 'F3 9,99 € avec accès ⇒ refusé par la règle des offres', JSON.stringify(r)); }
  { const r = await route('pro'); dit(r.st === 200 && r.donne && r.c.numeros[3001] === '8', 'F4 Tout VRM ⇒ numérotée', JSON.stringify(r)); }
  { const r = await route(null), r2 = await route('pro', undefined, { uid: '1 or 1' }); dit(r.st === 503 && !r.donne && r2.st === 400, 'F5 offre pas sue ⇒ 503 ; compte de forme inconnue ⇒ 400', JSON.stringify([r, r2])); }
}

async function fusion(chemin) {
  const M = await import('file://' + chemin); const cle = (v) => String(v == null ? '' : v).trim().toUpperCase();
  const sv = (n, x = {}) => fiche(n, { poseParServeur: '2026-12-27T20:00:00.000Z', ...x });
  const F = (b, l, n) => M.fusionnerLigne({ cles: ['vinted_annonce_numeros', 'vinted_used_numeros'], base: { vinted_annonce_numeros: b, vinted_used_numeros: [7] }, local: { vinted_annonce_numeros: l, vinted_used_numeros: [7, ...Object.values(l).map((e) => Number(e.numero)).filter((x) => x !== 7)] }, nuage: { vinted_annonce_numeros: n, vinted_used_numeros: [7, ...Object.values(n).map((e) => Number(e.numero)).filter((x) => x !== 7)] }, cleNum: cle });
  const b = { 2001: fiche(7) };
  let r = F(b, { ...b, 3001: fiche(9) }, { ...b, 3001: sv(8) });
  dit(!r.conflit && r.data.vinted_annonce_numeros[3001].numero === '8' && r.data.vinted_used_numeros.includes(9), 'G1 l’app et le serveur ont numéroté la MÊME annonce ⇒ le N° du serveur, l’autre brûlé, jamais « Recharger »', JSON.stringify(r));
  r = F(b, { ...b, 3002: fiche(8) }, { ...b, 3001: sv(8) });
  dit(!r.conflit && r.data.vinted_annonce_numeros[3001].numero === '8' && !r.data.vinted_annonce_numeros[3002], 'G2 le MÊME N° à deux annonces ⇒ celle de l’appareil le rend et repasse', JSON.stringify(r));
  r = F(b, { ...b, 3002: fiche(8, { auto: false, manuelAt: '2026-12-27T19:00:00.000Z' }) }, { ...b, 3001: sv(8) });
  dit(!!r.conflit, 'G3 un N° posé À LA MAIN ne cède jamais : le conflit se dit, comme avant');
  r = F(b, { ...b, 3002: fiche(8) }, { ...b, 3001: fiche(8) });
  dit(!!r.conflit, 'G4 deux appareils (sans le serveur) : la règle d’avant est intacte');
  r = F(b, { 2001: fiche(12) }, { ...b, 3001: sv(12) });
  dit(!!r.conflit || r.data.vinted_annonce_numeros[2001].numero === '12', 'G5 une fiche que la base connaît déjà n’est jamais vidée');
}

async function extension(src) {
  const { faireFond } = require('./_fond-vm.cjs');
  const attendre = async (ok, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (ok()) return true; await new Promise((r) => setTimeout(r, 15)); } return false; };
  const monter = (rep, F = {}) => { const fnd = faireFond({ src, connecte: UID, lignes: { main: { vinted_annonce_numeros: F, vinted_accounts: [{ vinted_user_id: UID }] } }, vrm: (e) => (/mode=numeroter/.test(e.url) ? rep(e) : { status: 200, body: { ok: true } }) });
    fnd.images = 0; fnd.ctx.gardeImageCdn = async () => null; fnd.ctx.imageMarque = async () => { fnd.images++; return { ok: true, http: 200, blob: {} }; }; fnd.ctx.marqueDeBlob = async () => ({ code: '', lecture: { etat: 'rien' } }); fnd.ctx.empreinteDeBlob = async () => hexDe(3); return fnd; };
  const posts = (x) => x.j.vrmApi.filter((e) => /mode=numeroter/.test(e.url));
  const ranger = (x, items) => x.ctx.storeHarvestRow(UID, 'listings', { items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } }, 'www.vinted.fr', { complet: true });
  const it = (id) => annonce(id, { photo: { url: `https://images1.vinted.net/t/03_${id}/f800/${id}.jpeg?s=a`, high_resolution: { timestamp: Math.floor(Date.now() / 1000) - 600 } } });
  { const x = monter((e) => ({ status: 200, body: { ok: true, raison: 'fait', numeros: { 3001: '8' } } }), { 2001: fiche(7) });
    await ranger(x, [it(2001), it(3001)]); const v = await attendre(() => x.store.vrmNumDonnes);
    const p = posts(x); dit(v && p.length === 1 && p[0].corps.uid === UID && Object.keys(p[0].corps.couvertures).join() === '3001' && p[0].corps.couvertures[3001].marque.etat === 'rien', 'H1 un dressing rangé ⇒ UN appel au serveur, avec la couverture de la seule annonce sans N°', JSON.stringify(p.map((e) => e.corps)));
    dit(x.j.vinted.length === 0, 'H2 aucune requête Vinted de plus', x.j.vinted.length);
    dit(!(x.store.vrmNumAttente || {})[UID] && x.lignes.main.vinted_annonce_numeros[3001] === undefined, 'H3 l’extension n’écrit jamais `main`, plus rien n’attend', JSON.stringify(x.store.vrmNumAttente));
    await ranger(x, [it(2001), it(3001)]); await new Promise((r) => setTimeout(r, 120)); dit(posts(x).length === 1, 'H4 relue pareille ⇒ aucun appel de plus (la base est ménagée)'); }
  { const x = monter(() => ({ status: 503, body: { ok: false } })); await ranger(x, [it(3001)]); await attendre(() => posts(x).length && x.store.vrmNumAttente && x.store.vrmNumAttente[UID].prochain > Date.now());
    const a = (x.store.vrmNumAttente || {})[UID] || {}; await x.ctx.numeroterCaptees(); dit(posts(x).length === 1 && a.l && a.l.length === 1 && a.prochain > Date.now() + 4 * 60000, 'H5 base en panne ⇒ l’annonce reste en attente, nouvel essai dans 5 min (jamais en boucle)', JSON.stringify(a));
    x.store.vrmNumAttente[UID].prochain = 0; await x.ctx.numeroterCaptees(); dit(posts(x).length === 2 && x.images === 1 && x.store.vrmNumAttente[UID].prochain > Date.now() + 9 * 60000, 'H6 le second échec double le délai, l’image n’est pas relue'); }
  { const x = monter(() => ({ status: 403, body: { ok: false, raison: 'offre' } })); await ranger(x, [it(3001)]); await attendre(() => x.store.vrmNumPause); await ranger(x, [it(3001), it(3002)]); await new Promise((r) => setTimeout(r, 120)); dit(posts(x).length === 1 && x.store.vrmNumPause > Date.now() + 5 * H, 'H7 pas dans son offre ⇒ une seule demande, puis silence'); }
}

const MUT = {
  serveur: [
    ['devancé pris pour écrit', "if (e === true) return { ok: true, status: 200, raison: 'fait'", "if (e !== undefined) return { ok: true, status: 200, raison: 'fait'"],
    ['sans réservation', 'if (d.neufs.length) {', 'if (false) {'],
    ['réservation devancée ignorée', "if (e === false) continue;   // quelqu'un", "if (false) continue;   // quelqu'un"],
    ['une lecture ratée passe', "if (![res, br, co, tx, ma, em, da, ve].every(Array.isArray)) return pasSu('identites');", 'void 0;'],
    ['réservés pas comptés', 'reservesNum: regles.numerosReserves(lu.reserves)', 'reservesNum: regles.numerosReserves(null)'],
    ['dressing toujours complet', 'const complet = Number.isFinite(res.lu) &&', 'const complet = true ||'],
    ['offre ignorée', "if (!attributionPermise(p.plan)) return rendre(403", 'if (false) return rendre(403'],
    ['republication ignorée', 'recreesNum: regles.tableRecrees(lu.brouillons || [], lu.coffres || [])', 'recreesNum: {}'],
    ['couverture ignorée', 'eaCouv: couverturesLues(lu.couvertures, charger(CLE_FICHES, {}))', 'eaCouv: {}'],
    ['autres comptes ignorés', '...dressing.listings.aConfirmer, ...ailleurs]', '...dressing.listings.aConfirmer]'],
    ['éteint ignoré', "if (main.vinted_autonum === false) return 'eteint';", ''],
    ['transaction ignorée', 'txnItem[String(t.tx)] = String(t.item);', ';'],
  ],
  fusion: [
    ['le serveur ne gagne pas', "const Lk = k === 'vinted_annonce_numeros' ? cederAuServeur(B[k], L[k], N[k], cleNum) : L[k];", 'const Lk = L[k];'],
    ['une saisie à la main cède', '&& e.auto === true && !e.manuelAt', ''],
    ['porteur pas rejoint', 'for (const id of serveur) if (!numDe(out[id], cleNum)) out[id] = N[id];', ''],
  ],
  extension: [
    ['capture muette', "if (ecritRow !== false && type === 'listings') sansRejet(prevoirNumeros(", 'if (false) sansRejet(prevoirNumeros('],
    ['redemandé sans fin', 'const reste = l.filter((x) => !sus.has(x.id));', 'const reste = l;'],
    ['aucun recul', 'prochain: Date.now() + Math.min(NUM_DELAI_MAX_MS', 'prochain: 0 * Math.min(NUM_DELAI_MAX_MS'],
    ['offre pas retenue', "[NUM_PAUSE]: Date.now() + (code === 403 ? 6 : 1) * 3600e3", '[NUM_PAUSE]: 0'],
  ],
};
const CH = { serveur: 'api/_lib/numeroter-serveur.js', fusion: 'src/fusionNuage.js', extension: 'vinted-sync-extension/background.js' };
const JOUE = { serveur, fusion, extension };
(async () => {
  for (const k of ['serveur', 'fusion', 'extension']) { console.log('\n' + k); try { await JOUE[k](f(CH[k])); } catch (e) { dit(false, k + ' : ' + (e && e.message)); } }
  { let ok = false; try { ok = require(f('scripts/recopie-numerotation-serveur.cjs')).fabriquer() === fs.readFileSync(f('api/_lib/numerotation-passage.js'), 'utf8'); } catch (_) {} dit(ok, 'I1 la règle du serveur est celle de l’app, texte pour texte (copie fabriquée)'); }
  { let s = ''; try { s = fs.readFileSync(f('src/ecrans/Comptabilite.jsx'), 'utf8'); } catch (_) {} dit(/if \(reservesNum !== null\) \{ essaisReserves/.test(s), 'I2 une lecture ratée des N° réservés est réessayée (elle bloquait la numérotation de toute la visite)'); }
  const r0 = rouges.length; console.log(`\n${verts} verts, ${r0} rouge(s)`);
  let ratees = 0;
  if (process.argv.includes('--mutations')) for (const [k, L] of Object.entries(MUT)) for (const [nom, a, b] of L) {
    const src = fs.readFileSync(f(CH[k]), 'utf8'); if (src.split(a).length !== 2) { console.log('  ✗ ancre périmée : ' + nom); ratees++; continue; }
    const tmp = path.join(path.dirname(f(CH[k])), `.mut-${process.pid}-${Math.random().toString(36).slice(2)}.js`); rouges = []; muet = true;
    try { fs.writeFileSync(tmp, src.replace(a, () => b)); try { await JOUE[k](tmp); } catch (e) { rouges.push('lève ' + e.message); } } finally { fs.rmSync(tmp, { force: true }); }
    muet = false; if (!rouges.length) ratees++; console.log((rouges.length ? '  ✓ attrapée : ' : '  ✗ PASSE : ') + k + ' · ' + nom + (rouges.length ? '  (' + rouges[0].slice(0, 60) + ')' : ''));
  }
  process.exit(r0 || ratees ? 1 : 0);
})();
