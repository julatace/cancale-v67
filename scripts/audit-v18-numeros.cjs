#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE N° DÈS LA CAPTURE, APP FERMÉE (27 déc., Julien : « des annonces captées qui n'ont pas de numéro »)
//  EXÉCUTE le vrai serveur (api/_lib/numeroter-serveur.js) sur une base à état (comparer-et-échanger sur `rev`), la
//  vraie fusion de l'app (src/fusionNuage.js) et le vrai background.js. Tout est inventé (dépôt public).
//    node scripts/audit-v18-numeros.cjs [--racine arbre] [--mutations]
//  Rouge sur le code d'avant (aucun serveur ne numérote) ; chaque mutation doit être attrapée.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();   // M3 : la lecture d'App.jsx rend le texte recollé (Comptabilite vit dans src/ecrans/)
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

  // M — (30 déc. soir, Julien : « les numéros doivent être attribués à chaque article, même si on ne les a pas publiés avec
  //    l'extension et qu'on charge l'extension après ») LE N° DE TOUT ARTICLE, MÊME PUBLIÉ SANS VRM.
  const COUPE = { version: 2, coupure: '2026-10-09T00:00:00.000Z', appliqueLe: '2026-10-11T00:00:00.000Z', archive: 'B' };
  { // (a) publiée sur Vinted depuis le téléphone il y a 5 jours, aucune trace de VRM (ni réservation, ni brouillon, ni article en attente), vue pour la 1re fois maintenant
    const l = { main: mainBase({ vrm_numerotation: COUPE }), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3101, { t: Date.now() - 120 * H })]) };
    const r = await N(base(l)); dit(r.raison === 'fait' && (tout(l)[3101] || {}).numero === '8' && tout(l)[3101].auto === true, 'M1a serveur : publiée SANS VRM (téléphone, il y a 5 jours), lue plus tard ⇒ le prochain N° (8), tout seul', JSON.stringify([r, tout(l)[3101]])); }
  { // (b) cinq d'un coup, un pool à trous et une archive B230 : 8 à 12, consécutifs, aucun doublon, aucun trou repris, jamais 230
    const ids = [3201, 3202, 3203, 3204, 3205];
    const l = { main: mainBase({ vrm_numerotation: COUPE, vinted_annonce_numeros: { 2001: fiche(7), 1999: fiche('B230', { numberedAt: '2026-08-01T00:00:00.000Z' }) }, vinted_used_numeros: [1, 2, 3, 7, 'B230'] }),
      [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(1999), ...ids.map((id, i) => annonce(id, { t: Date.now() - (50 - i) * H }))]) };
    await N(base(l)); const n = ids.map((id) => (tout(l)[id] || {}).numero);
    dit(n.join() === '8,9,10,11,12' && uniques(tout(l)) && !n.some((x) => ['4', '5', '6', '230'].includes(x)) && tout(l)[1999].numero === 'B230', 'M1b serveur : cinq publiées sans VRM, une lecture ⇒ 8 à 12 dans l’ordre de mise en ligne, aucun doublon, aucun trou repris, jamais 230', JSON.stringify(n)); }
  { // (c) une republiée par IDENTITÉ (le brouillon relie l'ancienne 2001) au milieu de deux neuves : elle garde 7, les neuves 8 et 9
    const l = { main: mainBase({ vrm_numerotation: COUPE }), vinted_brouillon_3302: { ancienId: '2001', itemId: '3302' },
      [`harvest_${UID}_listings`]: dressing([annonce(3301, { t: Date.now() - 6 * H }), annonce(3302, { t: Date.now() - 5 * H }), annonce(3303, { t: Date.now() - 4 * H })]) };
    await N(base(l)); const F = tout(l);
    dit((F[3302] || {}).numero === '7' && F[3302].recreeDe === '2001' && (F[3301] || {}).numero === '8' && (F[3303] || {}).numero === '9' && uniques({ 3301: F[3301], 3302: F[3302], 3303: F[3303] }) && !l.main.vinted_used_numeros.includes(10), 'M1c serveur : la republiée (par identité) garde SON 7, les deux neuves 8 et 9 — aucun N° brûlé pour elle', JSON.stringify(F)); }
  { // (d) d'avant la coupure : la fiche « B230 » reste B230 ; une annonce d'août jamais numérotée reçoit un N° NEUF (décision du 14 déc.), jamais 230 ni B230
    const l = { main: mainBase({ vrm_numerotation: COUPE, vinted_annonce_numeros: { 2001: fiche(7), 1999: fiche('B230', { numberedAt: '2026-08-01T00:00:00.000Z' }) }, vinted_used_numeros: [7, 230, 'B230'] }),
      [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(1999, { t: Date.parse('2026-08-01') }), annonce(3401, { t: Date.parse('2026-09-01') })]) };
    await N(base(l)); const F = tout(l);
    dit(F[1999].numero === 'B230' && (F[3401] || {}).numero && !['230', 'B230', '7'].includes(F[3401].numero) && /^\d+$/.test(F[3401].numero) && uniques(F), 'M1d serveur : d’avant le 9 oct. — B230 jamais renuméroté, un ancien N° jamais redonné ; celle d’août sans N° en reçoit un neuf', JSON.stringify(F)); }
  { // (e) vendue (fermée) ou ABSENTE du dressing : rien n'est numéroté par déduction ; la fiche d'une absente ne bouge pas
    const l = { main: mainBase({ vrm_numerotation: COUPE }), [`harvest_${UID}_txn_9009`]: { __meta: { id: '9009', item_id: '3509' } },
      [`harvest_${UID}_listings`]: dressing([annonce(3501), annonce(3502, { is_closed: true, item_closing_action: 'sold' })]) };
    const avant = copie(tout(l)[2001]); await N(base(l)); const F = tout(l);
    dit((F[3501] || {}).numero === '8' && !F[3502] && !F[3509] && JSON.stringify(F[2001]) === JSON.stringify(avant) && JSON.stringify(l.main.vinted_used_numeros) === '[1,2,3,7,8]', 'M1e serveur : vendue ou absente ⇒ aucun N° déduit (seule la présente en reçoit un, la fiche absente intacte)', JSON.stringify(F)); }

  { // (a, l'état MESURÉ chez Julien le 30 déc.) publiée depuis le téléphone il y a 8 h et 30 h, extension chargée après ; une autre annonce du
    //    compte a disparu il y a 2 jours sans empreinte lue ⇒ sur origin/main : « republiée ? » attendait 24 h, et sans fin côté serveur.
    const l = { main: mainBase({ vrm_numerotation: COUPE, vinted_annonce_numeros: { 2001: fiche(7), 2002: fiche(6) }, vinted_used_numeros: [1, 2, 3, 6, 7], vrm_vus_en_ligne: { 2001: new Date().toISOString(), 2002: new Date(Date.now() - 48 * H).toISOString() } }),
      [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3151, { t: Date.now() - 30 * H }), annonce(3152, { t: Date.now() - 8 * H })]) };
    await N(base(l)); const n = [3151, 3152].map((id) => (tout(l)[id] || {}).numero);
    dit(n.join() === '8,9' && uniques({ a: tout(l)[3151], b: tout(l)[3152], c: tout(l)[2001] }), 'M1f serveur : l’état réel (une disparue du compte sans empreinte) — publiées du téléphone il y a 30 h et 8 h ⇒ 8 et 9, jamais le 6 de la disparue', JSON.stringify(n)); }

  // J — (30 déc., décision de Julien, src/numerosAccord.js) VRM PROPOSE le N° neuf ; SON accord le donne.
  const sansAccord = () => { const m = mainBase(); delete m.vrm_numeros_accord; return m; };
  const deux = () => dressing([annonce(2001), annonce(3001, { t: Date.now() - 3 * H }), annonce(3002, { t: Date.now() - 2 * H })]);
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: deux() }, b = base(l), r = await N(b);
    dit(r.raison === 'fait' && (tout(l)[3001] || {}).numero === '8' && (tout(l)[3002] || {}).numero === '9' && !Object.keys(r.propositions || {}).length,
      'J1 PAR DÉFAUT (aucun réglage, décision du 30 déc. soir) : le serveur DONNE 8 et 9 tout seul', JSON.stringify([r, tout(l)])); }
  { const l = { main: mainBase({ vrm_numeros_accord: { v: 1, toujours: false } }), [`harvest_${UID}_listings`]: deux() }, b = base(l), r = await N(b);
    dit(r.raison === 'propose' && r.propositions[3001] === '8' && r.propositions[3002] === '9' && !tout(l)[3001] && !tout(l)[3002] && !b.j.ecritures.length,
      'J1b « Me demander à chaque fois » : VRM PROPOSE 8 et 9, rien n’est écrit (ni main ni réservation)', JSON.stringify([r, b.j.ecritures])); }
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: deux(), vrm_reglages_auto: { cles: { vrm_numeros_accord: { v: 1, toujours: false, acceptes: { 3001: { n: '8', at: 1 } } } } } }, r = await N(base(l));
    dit(r.raison === 'fait' && (tout(l)[3001] || {}).numero === '8' && !tout(l)[3002] && r.propositions[3002] === '9' && l.main.vinted_used_numeros.includes(8) && !l.main.vinted_used_numeros.includes(9),
      'J2 SON « Accepter » de N°8 pour 3001 (ligne du panneau) ⇒ 3001 reçoit 8 ; 3002 reste proposé 9, 9 pas brûlé', JSON.stringify([r, tout(l)])); }
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: deux(), vrm_reglages_auto: { cles: { vrm_numeros_accord: { v: 1, toujours: false, acceptes: { 3001: { n: '12', at: 1 } } } } } }, b = base(l), r = await N(b);
    dit(!tout(l)[3001] && r.propositions[3001] === '8' && !b.j.ecritures.length, 'J3 accepté un AUTRE N° (le prochain libre a changé) ⇒ rien n’est donné, la proposition change', JSON.stringify(r)); }
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: deux(), vrm_reglages_auto: { cles: { vrm_numeros_accord: { v: 1, toujours: true } } } }, r = await N(base(l));
    dit(r.raison === 'fait' && (tout(l)[3001] || {}).numero === '8' && (tout(l)[3002] || {}).numero === '9' && !Object.keys(r.propositions || {}).length, 'J4 « Toujours accepter » (ligne) ⇒ les deux numérotées seules', JSON.stringify(r)); }
  { const l = { main: mainBase({ vrm_numeros_accord: { v: 1, toujours: true } }), [`harvest_${UID}_listings`]: deux(), vrm_reglages_auto: { cles: { vrm_numeros_accord: { v: 1, toujours: false } } } }, b = base(l), r = await N(b);
    dit(!tout(l)[3001] && r.raison === 'propose' && !b.j.ecritures.length, 'J5 la ligne du panneau gagne sur `main` (« Toujours » éteint là-bas ⇒ proposé)', JSON.stringify(r)); }
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: deux(), vrm_reglages_auto: { cles: {} } }, b = base(l, { ko: (q) => q.startsWith('id=eq.vrm_reglages_auto') }), r = await N(b);
    dit(r.status === 503 && !b.j.ecritures.length, 'J6 son accord pas lu ⇒ pas su, rien n’est écrit', JSON.stringify(r)); }
  // L — (30 déc., Julien : « des articles où il n'y a pas de numéro attribué par l'extension, alors que j'ai l'abonnement ») LA CAUSE
  // MESURÉE : une annonce du compte a DISPARU récemment sans empreinte lue (empreintes pas relues depuis le 22 déc.) ⇒ « republiée dans
  // l'app Vinted ? » ATTEND, et la couverture pas lue ⇒ « filigrane pas lu » ATTEND : 24 h après la mise en ligne (72 h pour la marque,
  // bornées à 24 h par les questions) — toute annonce neuve restait un jour sans N°. Maintenant : 6 h au plus.
  //   L1 postée avant la connexion de l'extension (en ligne depuis 30 h), L2 postée du téléphone il y a 7 h, L3 « Toujours » ⇒ rien n'attend
  //   au-delà ; L4 Pro et Elite numérotées, Starter refusé (sa règle des offres) ; L5 aucun N° réutilisé (ni la disparue, ni l'archive).
  const disparue = (x = {}) => mainBase({ vinted_annonce_numeros: { 2001: fiche(7), 2002: fiche(6, { title: 'Disparue' }) }, vinted_used_numeros: [1, 2, 3, 6, 7], vrm_vus_en_ligne: { 2001: new Date().toISOString(), 2002: new Date(Date.now() - 40 * H).toISOString() }, ...x });
  { const l = { main: disparue(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001, { t: Date.now() - 30 * H })]) }, r = await N(base(l));
    dit((tout(l)[3001] || {}).numero === '8', 'L1 postée AVANT la connexion (en ligne depuis 30 h), une disparue sans empreinte sur le compte ⇒ N° neuf 8', JSON.stringify([r, tout(l)[3001]])); }
  { const l = { main: disparue(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3002, { t: Date.now() - 7 * H })]) }, r = await N(base(l));
    dit((tout(l)[3002] || {}).numero === '8', 'L2 postée du téléphone il y a 7 h (aucune empreinte, aucune marque lue) ⇒ N° neuf : 6 h d’attente au plus depuis sa mise en ligne', JSON.stringify([r, tout(l)[3002]])); }
  { const l = { main: disparue(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3002, { t: Date.now() - 2 * H })]) }, b = base(l), r = await N(b);
    dit(!tout(l)[3002] && !b.j.ecritures.length, 'L3 postée il y a 2 h, une disparue pas encore comparée ⇒ elle attend encore (une republication du téléphone garde SON N°)', JSON.stringify(r)); }
  { const ok = []; for (const plan of ['pro', 'illimite', 'extension']) { const l = { main: disparue(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001, { t: Date.now() - 30 * H })]) }; let st = 0, c = null;
      const res = { status(x) { st = x; return this; }, json(x) { c = x; return this; }, setHeader() {} };
      await S.routeNumeroter({ headers: {} }, res, { uid: UID }, { utilisateurDe: async () => ({ id: MOI + Math.random() }), accesDe: async () => ({ obligatoire: true, acces: true }), planDe: async () => ({ plan }), base: () => base(l) });
      ok.push([plan, st, (tout(l)[3001] || {}).numero || '']); }
    dit(ok[0][2] === '8' && ok[1][2] === '8' && ok[2][1] === 403 && !ok[2][2], 'L4 Pro (19,99 €) et Elite (24,99 €) : numérotée ; Starter (9,99 €) : pas de N° de VRM (règle des offres du 23 déc.)', JSON.stringify(ok)); }
  { const l = { main: disparue({ vinted_used_numeros: [1, 2, 3, 6, 7, 'B8'] }), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001, { t: Date.now() - 30 * H }), annonce(3003, { t: Date.now() - 29 * H })]) }; await N(base(l));
    const n = [tout(l)[3001], tout(l)[3003]].map((x) => (x || {}).numero);
    dit(n.join() === '8,9' && uniques(tout(l)), 'L5 deux annonces ⇒ 8 puis 9 : jamais le N° 6 de la disparue, jamais un N° déjà servi', JSON.stringify(n)); }
  { const l = { main: sansAccord(), [`harvest_${UID}_listings`]: dressing([annonce(2001), annonce(3001, { t: Date.now() - 3 * H })]), panel_num_reserves: { rev: 1, items: { 3001: { numero: '5', uid: UID, at: 'x' } } } }, r = await N(base(l));
    dit((tout(l)[3001] || {}).numero === '5' && !Object.keys(r.propositions || {}).length, 'J7 un N° d’IDENTITÉ (réservé à la publication) se pose sans accord : ce n’est pas un N° neuf', JSON.stringify([r, tout(l)])); }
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
  // K — (30 déc.) la proposition gardée pour le panneau, SON « Accepter » rangé dans la ligne (jamais `main`), redemandé aussitôt.
  // M2 — publiées SANS VRM (téléphone, il y a 10 et 9 jours), l'extension chargée APRÈS : la 1re lecture du dressing les dit TOUTES au serveur, d'un appel.
  { const x = monter(() => ({ status: 200, body: { ok: true, raison: 'fait', numeros: { 3601: '8', 3602: '9' } } }), { 2001: fiche(7) });
    const vieille = (id, j) => annonce(id, { photo: { url: `https://images1.vinted.net/t/03_${id}/f800/${id}.jpeg?s=a`, high_resolution: { timestamp: Math.floor((Date.now() - j * 86400e3) / 1000) } } });
    await ranger(x, [it(2001), vieille(3601, 10), vieille(3602, 9)]); await attendre(() => x.store.vrmNumDonnes);
    const p = posts(x), dn = (x.store.vrmNumDonnes || {}).l || [];
    dit(p.length === 1 && p[0].corps.uid === UID && dn.map((d) => d.id + ':' + d.n).join() === '3601:8,3602:9' && !(x.store.vrmNumAttente || {})[UID], 'M2 extension chargée après : les deux publiées sans VRM sont demandées d’UN appel et reçoivent 8 et 9 (rien n’attend)', JSON.stringify([p.map((e) => e.corps), dn])); }
  // H8 — (30 déc. soir) le défaut « tout seul » : le N° donné est celui du SERVEUR (l'île frappait « N° 8 » en dur), le panneau
  //    en garde une ligne discrète (annonce, N°, titre), et ne montre aucune carte à trancher (toujours ≠ false).
  { const x = monter(() => ({ status: 200, body: { ok: true, raison: 'fait', numeros: { 3001: '142' } } }), { 2001: fiche(7) });
    await ranger(x, [it(2001), it(3001)]); await attendre(() => x.store.vrmNumDonnes && x.store.vrmNumNeufs);
    const dn = x.store.vrmNumDonnes || {}, neufs = Object.keys(x.store.vrmNumNeufs || {});
    const lu = await x.ctx.numerosProposes({}, { tab: { id: 7, url: 'https://www.vinted.fr/member/' + UID } });
    dit(neufs.join() === '142' && Array.isArray(dn.l) && dn.l[0].id === '3001' && dn.l[0].n === '142' && dn.l[0].ti === 'Basket blanche' && lu && lu.ok && lu.toujours === true && lu.donnes.length === 1 && lu.donnes[0].n === '142' && !lu.l.length,
      'H8 donné tout seul (défaut) ⇒ la plaque frappe SON N° (142), une ligne discrète « N°142 donné à Basket blanche », aucune carte', JSON.stringify([neufs, dn, lu])); }
  { let accorde = false; const x = monter((e) => (accorde ? { status: 200, body: { ok: true, raison: 'fait', numeros: { 3001: '8' }, propositions: {} } } : { status: 200, body: { ok: true, raison: 'propose', numeros: {}, propositions: { 3001: '8' } } }), { 2001: fiche(7) });
    x.lignes.vrm_reglages_auto = { cles: { vrm_numeros_accord: { v: 1, toujours: false, at: 1, acceptes: {} } } };   // SON « Me demander à chaque fois »
    await ranger(x, [it(2001), it(3001)]); await attendre(() => x.store.vrmNumPropose && x.store.vrmNumPropose[UID]);
    const pr = ((x.store.vrmNumPropose || {})[UID] || {}).l || [];
    dit(pr.length === 1 && pr[0].id === '3001' && pr[0].n === '8' && pr[0].ti === 'Basket blanche' && x.lignes.main.vinted_annonce_numeros[3001] === undefined && (x.store.vrmNumAttente || {})[UID], 'K1 « propose » ⇒ gardé pour le panneau (N°8, son titre), rien d’écrit, l’annonce attend', JSON.stringify([pr, x.store.vrmNumAttente]));
    const snd = { tab: { id: 7, url: 'https://www.vinted.fr/member/' + UID } };
    const lu = await x.ctx.numerosProposes({}, snd);
    dit(lu && lu.ok && lu.toujours === false && lu.l.length === 1, 'K2 « Me demander » : le panneau lit la proposition, « Toujours » éteint', JSON.stringify(lu));
    accorde = true; const n0 = posts(x).length;
    const r = await x.ctx.numerosAccepter({ quoi: 'accepter', ids: ['3001'] }, snd);
    const ligne = x.lignes.vrm_reglages_auto, acc = ligne && ligne.cles && ligne.cles.vrm_numeros_accord;
    dit(r && r.ok && acc && acc.acceptes && acc.acceptes[3001] && acc.acceptes[3001].n === '8' && acc.toujours === false && !x.lignes.main.vrm_numeros_accord, 'K3 « Accepter » ⇒ SON accord (3001 → N°8) rangé dans la ligne des réglages, jamais dans `main`', JSON.stringify([r, ligne]));
    dit(posts(x).length === n0 + 1 && r.donnes === 1 && x.store.vrmNumDonnes, 'K4 redemandé tout de suite ⇒ le N° est donné', JSON.stringify([r, posts(x).length - n0]));
    const r2 = await x.ctx.numerosAccepter({ quoi: 'accepter', ids: ['9999'] }, snd);
    dit(r2 && r2.ok === false && r2.code === 'rien', 'K5 une annonce qui n’est pas proposée ne s’accepte pas', JSON.stringify(r2));
    const r3 = await x.ctx.numerosAccepter({ quoi: 'toujours', valeur: true }, snd), a3 = x.lignes.vrm_reglages_auto.cles.vrm_numeros_accord;
    dit(r3 && r3.ok && a3.toujours === true && a3.acceptes[3001], 'K6 « Toujours accepter » ⇒ allumé, ses acceptations gardées', JSON.stringify([r3, a3])); }
  { const x = monter(() => ({ status: 403, body: { ok: false, raison: 'offre' } })); await ranger(x, [it(3001)]); await attendre(() => x.store.vrmNumPause); await ranger(x, [it(3001), it(3002)]); await new Promise((r) => setTimeout(r, 120)); dit(posts(x).length === 1 && x.store.vrmNumPause > Date.now() + 5 * H, 'H7 pas dans son offre ⇒ une seule demande, puis silence'); }
}

// M3 — LA MÊME RÈGLE DANS L'APP (le passage de Comptabilite.jsx exécuté tel quel, _numerotation-vm.cjs).
async function app() {
  const { charger, passageAvec } = require('./_numerotation-vm.cjs');
  const L = await charger(RACINE);
  if (!L.corps) { dit(false, 'M3 le passage de la numérotation de l’app est lisible'); return; }
  const it = (id, t, x = {}) => ({ id: String(id), title: 'Basket blanche', photo: `https://images1.vinted.net/t/${id}/f800/${id}.jpeg`, t, _acc: { vinted_user_id: UID }, ...x });
  const T = Date.now();
  const base = (items, x = {}) => ({ fiches: { 2001: { numero: '7', accountId: UID, photo: 'https://images1.vinted.net/t/2001/f800/2001.jpeg' } }, pool: [1, 2, 3, 7], items, complets: { [UID]: true }, store: { vrm_etiquetage_depart: { choix: 'oui', at: '2026-11-01T00:00:00.000Z' } }, ...x });
  { const p = passageAvec(L, base([it(2001, T - 900 * H), it(3701, T - 120 * H)]));
    dit(!p.erreur && (p.fiches[3701] || {}).numero === '8', 'M3a app : publiée SANS VRM il y a 5 jours, lue plus tard ⇒ 8, tout seul', JSON.stringify(p.erreur || p.fiches)); }
  { const ids = [3801, 3802, 3803, 3804, 3805];
    const p = passageAvec(L, base([it(2001, T - 900 * H), ...ids.map((id, i) => it(id, T - (50 - i) * H))], { pool: [1, 2, 3, 7, 'B230'] }));
    const n = ids.map((id) => (p.fiches[id] || {}).numero), tous = Object.values(p.fiches).map((e) => String(e.numero));
    dit(!p.erreur && n.join() === '8,9,10,11,12' && new Set(tous).size === tous.length, 'M3b app : cinq d’un coup ⇒ 8 à 12, aucun doublon, aucun trou repris, jamais 230', JSON.stringify(p.erreur || n)); }
  { const p = passageAvec(L, base([it(3901, T - 6 * H), it(3902, T - 5 * H), it(3903, T - 4 * H)], { recrees: { 3902: '2001' } }));
    dit(!p.erreur && (p.fiches[3902] || {}).numero === '7' && (p.fiches[3901] || {}).numero === '8' && (p.fiches[3903] || {}).numero === '9', 'M3c app : la republiée (par identité) garde SON 7, les neuves 8 et 9', JSON.stringify(p.erreur || p.fiches)); }
  { const p = passageAvec(L, base([it(4001, T - 3 * H)], { fiches: { 2001: { numero: '7', accountId: UID }, 1999: { numero: 'B230', accountId: UID } }, pool: [7, 230, 'B230'] }));
    dit(!p.erreur && p.fiches[1999].numero === 'B230' && (p.fiches[4001] || {}).numero && !['230', 'B230', '7'].includes(p.fiches[4001].numero), 'M3d app : B230 (archive, absente) jamais renuméroté ; aucun ancien N° redonné', JSON.stringify(p.erreur || p.fiches)); }
  { // l'état mesuré : une disparue du compte (vue il y a 2 jours) sans empreinte ; publiées du téléphone il y a 30 h et 8 h, empreintes pas lues
    const p = passageAvec(L, base([it(2001, T - 900 * H), it(4201, T - 30 * H), it(4202, T - 8 * H)], { fiches: { 2001: { numero: '7', accountId: UID }, 2002: { numero: '6', accountId: UID } }, pool: [1, 2, 3, 6, 7],
      store: { vrm_etiquetage_depart: { choix: 'oui', at: '2026-11-01T00:00:00.000Z' }, vrm_vus_en_ligne: { 2001: new Date(T).toISOString(), 2002: new Date(T - 48 * H).toISOString() } }, lues: { [UID]: T }, maintenant: T, empreintes: {} }));
    const n = [4201, 4202].map((id) => (p.fiches[id] || {}).numero);
    dit(!p.erreur && n.join() === '8,9', 'M3f app : l’état réel (une disparue sans empreinte) — publiées du téléphone il y a 30 h et 8 h ⇒ 8 et 9 (sur origin/main : 24 h sans N°)', JSON.stringify(p.erreur || [n, p.attente])); }
  { const p = passageAvec(L, base([it(4101, T - 3 * H)], { venduesVinted: ['4102'] }));
    dit(!p.erreur && (p.fiches[4101] || {}).numero === '8' && !p.fiches[4102] && p.fiches[2001].numero === '7', 'M3e app : une vendue jamais vue, une absente ⇒ aucun N° déduit', JSON.stringify(p.erreur || p.fiches)); }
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
    ['accord du panneau ignoré', "const lu = ra[0] && ra[0].a != null ? { ...main, [CLE_ACCORD_NUM]: ra[0].a } : main;", 'const lu = main;'],
    ['accord pas lu passe', "if (!ra) return pasSu('reglages');", ''],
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
    ['proposition pas gardée', 'await poserPropositionsNum(uid, j.propositions, att.l).catch(() => {});', ''],
    ['accepter sans redemander', 'const n = await numeroterCaptees().catch(() => 0);', 'const n = 0;'],
    ['accepter n’importe quoi', "const acc = Object.fromEntries(l.filter((x) => ids.has(String(x.id))).map((x) => [String(x.id), String(x.n)]));", "const acc = Object.fromEntries([...ids].map((x) => [x, '8']));"],
  ],
};
const CH = { serveur: 'api/_lib/numeroter-serveur.js', fusion: 'src/fusionNuage.js', extension: 'vinted-sync-extension/background.js', app: 'src/ecrans/Comptabilite.jsx' };
const JOUE = { serveur, fusion, extension, app };
(async () => {
  for (const k of ['serveur', 'fusion', 'extension', 'app']) { console.log('\n' + k); try { await JOUE[k](f(CH[k])); } catch (e) { dit(false, k + ' : ' + (e && e.message)); } }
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
