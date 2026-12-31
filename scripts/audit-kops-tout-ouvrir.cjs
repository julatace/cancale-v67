#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-tout-ouvrir — KOPS : TOUT CAPTÉ EN OUVRANT UNE PAGE, SANS NAVIGUER (30 déc., ext. `kopstout2`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (30 déc.) : « Kops, je veux que ça capte toutes les annonces, tous les achats, tout sur tout de Kops, mais sans avoir
// besoin de naviguer dans Kops, juste en ouvrant la page. »
// Le VRAI background.js (scripts/_fond-vm.cjs), le VRAI tiers-forme.js (monde de la page) et le VRAI tiers-relais.js, sur un
// FAUX Kops servi en mémoire. ⚠️ Toutes les valeurs sont INVENTÉES (dépôt public) ; les NOMS des champs et des listes sont ceux
// MESURÉS dans sa ligne de forme (`/api/buying/orders/scroll` items[] { id uuid, transaction_id, title, price_amount,
// price_currency, account_name, account_vinted_user_id, shipping { tracking_code, point_name } }, `/api/buying/accounts`,
// `/api/buying/inbox/scroll`). L'adresse de DÉTAIL d'une commande n'a jamais été vue chez lui : ici elle est SUPPOSÉE
// (`/api/buying/orders/{id}`) et VRM ne la connaît que parce que la PAGE l'a demandée une fois (modèle appris).
//   A  une page de Kops qui n'est PAS « Achats » (/home), une seule lecture de la page à son API : VRM lit SEUL, sans un clic ni
//      une navigation, les 3 pages de commandes (curseur), les 2 pages de conversations et ses comptes d'achat ; la liste est
//      dite complète ; « Ajouté à VRM » le dit ; deux commandes au MÊME titre et au même prix restent DEUX achats
//   B  la page ouvre UNE commande (détail) : le MODÈLE est appris (identifiant de l'outil ⇒ « VRMID »), gardé par le fond ;
//      à la page suivante, chaque commande sans n° de suivi ni point (ni livrée, ni annulée) est redemandée UNE fois par ce
//      modèle et complétée par SON n° de transaction — jamais celle de sa jumelle au même titre
//   C  un 429 au milieu : tout s'arrête (plus aucune demande), la liste est PARTIELLE (`refus-429`), rien n'est retiré ni effacé
//   D  une lecture partielle (« il en reste » sans moyen sûr de demander la suite) n'écrase rien d'une lecture complète : les
//      champs lus avant restent, aucun achat ne disparaît, la liste n'est jamais dite complète
//   E  aucune écriture : chaque demande de VRM est un GET, sur les seules listes mesurées et le détail appris ; aucun jeton gardé
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.   `--src dossier` : un autre arbre (preuve sur le code d'avant).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-6666-4444-8666-977788889999';
const L = (c) => `harvest_${OWNER}_achats_tiers_${c}`;
const LM = (c) => `harvest_${OWNER}_messages_tiers_${c}`;
const lire = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const attendre = (ms = 5) => new Promise((r) => setTimeout(r, ms));

// ── Le faux Kops ───────────────────────────────────────────────────────────────────────────────────
const uuid = (i) => `0000000${i}-aaaa-4bbb-8ccc-00000000000${i}`.slice(-36);
const TWIN = 'Chaussure banc jumelle';
// 6 commandes sur 3 pages. 3 et 4 : MÊME titre, MÊME prix, deux identités (jumelles). 1, 3, 4 sans suivi (en cours) ; 2 livrée sans suivi ; 6 annulée.
const CMD = [
  { i: 1, titre: 'Banc article un', prix: '30.00', suivi: '', compte: 'kops_a' },
  { i: 2, titre: 'Banc article deux', prix: '31.00', suivi: '', compte: 'kops_a', livree: true },
  { i: 3, titre: TWIN, prix: '40.00', suivi: '', compte: 'kops_a' },
  { i: 4, titre: TWIN, prix: '40.00', suivi: '', compte: 'kops_b' },
  { i: 5, titre: 'Banc article cinq', prix: '33.00', suivi: '99000000005', point: 'RELAIS BANC CINQ', compte: 'kops_b' },
  { i: 6, titre: 'Banc article six', prix: '34.00', suivi: '', compte: 'kops_b', annulee: true },
];
const TX = (i) => String(9710000000 + i);
const cmd = (c, detail = false) => ({
  id: uuid(c.i), transaction_id: Number(TX(c.i)), item_id: 8710000000 + c.i, title: c.titre, price_amount: c.prix, price_currency: 'EUR',
  account_name: c.compte, account_vinted_user_id: c.compte === 'kops_a' ? '71000001' : '71000002', status_title: c.annulee ? 'Commande annulée' : c.livree ? 'Commande livrée' : 'Colis en route',
  ...(c.livree ? { delivered_at: '2026-12-20T10:00:00Z' } : {}), ...(c.annulee ? { cancelled_at: '2026-12-20T10:00:00Z' } : {}),
  shipping: detail ? { carrier_code: 'mondial_relay', tracking_code: '9800000000' + c.i, point_name: 'RELAIS DETAIL ' + c.i, point_address: '1 RUE DU BANC, 75001 PARIS' }
    : (c.suivi ? { carrier_code: 'mondial_relay', tracking_code: c.suivi, point_name: c.point } : { carrier_code: 'mondial_relay' }),
});
function kops(etat) {
  return (u) => {
    const p = u.pathname;
    etat.demandes.push({ m: etat.methode, u: p + u.search });
    if (p === '/api/user/abc') return { id: 'abc', plan: 'x' };
    if (p === '/api/buying/accounts') return [
      { id: uuid(7), vinted_user_id: '71000001', username: 'kops_a', email: 'kops_a@banc.invalid', credit_cards: [{ brand: 'visa', last4: '4242' }], address_city: 'Paris' },
      { id: uuid(8), vinted_user_id: '71000002', username: 'kops_b', is_active: true },
      { id: uuid(9), vinted_user_id: '71000003', username: 'kops_c_sans_achat', is_active: true }];   // vu SEULEMENT dans la liste des comptes
    if (p === '/api/buying/inbox/scroll') {
      const c = u.searchParams.get('cursor');
      const conv = (n, compte) => ({ id: 5710000000 + n, account_username: compte, description: 'Banc message ' + n, unread: false, updated_at: '2026-12-29T10:00:00Z', opposite_user: { id: 4000 + n, login: 'vendeur_banc_' + n } });
      if (!c) return { items: [conv(1, 'kops_a'), conv(2, 'kops_b')], has_more: true, next_cursor: 'm-2' };
      if (c === 'm-2') return { items: [conv(3, 'kops_a')], has_more: false, next_cursor: null };
      return { items: [] };
    }
    if (p === '/api/buying/orders/scroll') {
      const c = Number(u.searchParams.get('cursor') || '0');
      if (etat.refus429 && c === 1) return { refus: 429 };
      if (etat.partiel) return { items: [cmd(CMD[0]), { ...cmd(CMD[4]), shipping: { carrier_code: 'mondial_relay' } }], has_more: true };   // « il en reste », sans curseur
      const l = CMD.slice(c * 2, c * 2 + 2).map((x) => cmd(x));
      return { items: l, has_more: c < 2, next_cursor: c < 2 ? String(c + 1) : null, counts: { all: 6 } };
    }
    const m = /^\/api\/buying\/orders\/([0-9a-f-]{36})$/.exec(p);
    if (m) { const c = CMD.find((x) => uuid(x.i) === m[1]); return c ? cmd(c, true) : { refus: 404 }; }
    return { refus: 404 };
  };
}

function pageKops(dir, F, chemin, etat) {
  const posts = [], ecoutes = [];
  const repondre = (url, init) => {
    const u = new URL(url);
    etat.methode = String((init && init.method) || 'GET').toUpperCase();
    if (etat.methode !== 'GET') etat.ecritures.push(u.pathname);
    const corps = kops(etat)(u);
    if (corps && corps.refus) return { ok: false, status: corps.refus, url, headers: { get: () => 'application/json' }, text: async () => '{}', clone() { return this; } };
    const texte = JSON.stringify(corps);
    const o = { ok: true, status: 200, url, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte };
    o.clone = () => ({ ...o }); return o;
  };
  const vite = (f, ms) => setTimeout(f, ms >= 60000 ? 2147483647 : 0);
  const loc = new URL(`https://kops.gg${chemin}`);
  const win = { location: loc, fetch: async (u, init) => repondre(String(u), init),
    postMessage: (d) => { posts.push(JSON.parse(JSON.stringify(d))); for (const e of ecoutes) e.f({ source: e.monde === 'page' ? interne : win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push({ f, monde }); } };
  // Sous vm, `window` vu DANS le monde de la page n'est pas l'objet vu d'ici : chaque écouteur reçoit le `window` de SON monde.
  let monde = 'page', interne = null;
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout: vite, clearTimeout, btoa, encodeURIComponent, decodeURIComponent, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  interne = vm.runInContext('window', ctx); monde = 'relais';
  // Le relais parle au VRAI fond (rangement, adresses apprises) : chaque envoi est attendu avant de juger.
  const enVol = [];
  const sender = { id: 'x', tab: { id: 51, url: loc.href }, frameId: 0, url: loc.href };
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { const p = F.envoyer(JSON.parse(JSON.stringify(m)), sender).then((r) => { if (cb) cb(r); }, () => { if (cb) cb(null); }); enVol.push(p); } } }, location: loc, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  const calme = async () => {
    let stable = 0, n = -1;
    for (let i = 0; i < 6000 && stable < 8; i++) { await attendre(2); await Promise.all(enVol.splice(0)); const l = win.__vrmTiersLecture ? win.__vrmTiersLecture() : { file: 0 }; if (l.file === 0 && posts.length === n) stable++; else stable = 0; n = posts.length; }
    await Promise.all(enVol.splice(0)); await attendre(20);
  };
  return { win, posts, calme, loc };
}
async function fond(dir, plus = {}) {
  const store = { ...plus, vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 }, vrmAppareilId: '0123456789abcdef', vrmTiersMode: 'ouverture' };
  const vrm = (e) => (e.mode !== 'permis' ? null : { status: 200, body: { ok: true, plan: 'pro', quota: null } });
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: () => true, store, vrm, notifications: true, onglets: [{ id: 51, url: 'https://kops.gg/home', status: 'complete' }] });
  const enr = [];
  F.ctx.chrome.tabs.query = async () => [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.length = 0; enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => { enr.length = 0; };
  F.ctx.chrome.scripting.executeScript = async () => [];
  const bilans = [];
  const envoiAvant = F.ctx.chrome.tabs.sendMessage;
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'bilan') bilans.push(JSON.parse(JSON.stringify(m.bilan))); return envoiAvant(id, m, cb); };
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok), bilans });
}
const neufEtat = (o = {}) => ({ demandes: [], ecritures: [], methode: 'GET', ...o });
const dernierBilan = (F) => [...F.bilans].reverse().find((b) => b.source === 't3') || null;
const RE_PERMIS = /^\/api\/buying\/(?:orders\/scroll\?|accounts$|inbox\/scroll\?|orders\/[0-9a-f-]{36}$)/;

async function juger(ext, src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());
  const F = await fond(ext);
  ok(F.allume, 'la lecture de Kops ne s’allume pas');

  // ── A : une page qui n'est pas « Achats », une seule lecture de la page ──────────────────────────────
  const eA = neufEtat();
  const A = pageKops(ext, F, '/home', eA);
  await A.win.fetch('https://api.kops.gg/api/user/abc');   // la page lit son profil, rien d'autre
  await A.calme();
  const la = F.lignes[L('t3')] || {};
  const ach = la.achats || {};
  ok(Object.keys(ach).length === 6, 'A · en ouvrant /home, les 3 pages de commandes pas toutes lues : ' + Object.keys(ach).length + '/6 ' + JSON.stringify(eA.demandes.map((d) => d.u)));
  ok(ach['tx:' + TX(3)] && ach['tx:' + TX(4)] && ach['tx:' + TX(3)].compte === 'kops_a' && ach['tx:' + TX(4)].compte === 'kops_b', 'A · les deux commandes au même titre ne sont pas DEUX achats, chacun son compte : ' + JSON.stringify([ach['tx:' + TX(3)], ach['tx:' + TX(4)]]));
  const comptes = Object.values(la.comptes || {});
  ok(['71000001', '71000002', '71000003'].every((id) => comptes.some((c) => String(c.id) === id)), 'A · ses comptes d’achat (`/api/buying/accounts`) pas lus sans naviguer : ' + JSON.stringify(comptes));
  ok(!JSON.stringify(la).includes('4242') && !JSON.stringify(la).includes('Paris'), 'A · la carte ou l’adresse d’un compte rangée');
  const lmA = (F.lignes[LM('t3')] || {}).conversations || {};
  ok(['5710000001', '5710000002', '5710000003'].every((k) => lmA[k]), 'A · les 2 pages de conversations (`/api/buying/inbox/scroll`) pas lues sans naviguer : ' + JSON.stringify(Object.keys(lmA)));
  const lecA = A.win.__vrmTiersLecture();
  ok((lecA.listes || []).some((x) => /orders\/scroll/.test(x.chemin) && x.etat === 'complete' && x.pages === 3), 'A · la liste des commandes n’est pas dite complète : ' + JSON.stringify(lecA.listes));
  const bA = dernierBilan(F);
  ok(bA && bA.complet === true, '« Ajouté à VRM » ne dit pas la lecture complète : ' + JSON.stringify(bA && { complet: bA.complet, anomalies: bA.anomalies }));
  ok(String(A.win.location.href) === 'https://kops.gg/home', 'A · la page a navigué');
  ok(eA.demandes.filter((d) => /orders\/[0-9a-f-]{36}$/.test(d.u)).length === 0, 'A · un détail demandé sans modèle appris (deviné) : ' + JSON.stringify(eA.demandes));

  // ── B : la page ouvre UNE commande ⇒ modèle appris ; page suivante ⇒ les commandes à compléter, une fois ───
  await A.win.fetch('https://api.kops.gg/api/buying/orders/' + uuid(5));
  await A.calme();
  const appr = ((await F.ctx.chrome.storage.local.get('vrmTiersAdresses')).vrmTiersAdresses || {})['kops.gg'] || [];
  ok(appr.some((a) => a.d === 'ido' && /\/api\/buying\/orders\/VRMID$/.test(a.u)), 'B · le modèle de détail (identifiant de l’outil ⇒ VRMID) pas gardé par le fond : ' + JSON.stringify(appr));
  ok(!appr.some((a) => /[0-9a-f]{8}-aaaa/.test(a.u)), 'B · un identifiant réel gardé dans une adresse apprise');
  // Appris sur CETTE page : les commandes à compléter déjà lues sont redemandées tout de suite.
  const detA = eA.demandes.filter((d) => /orders\/[0-9a-f-]{36}$/.test(d.u)).map((d) => d.u.split('/').pop());
  ok(detA.length === 4 && [1, 3, 4, 5].every((i) => detA.includes(uuid(i))), 'B · appris sur la page, le détail des commandes à compléter (1, 3, 4) pas demandé une fois chacune (5 = la page) : ' + JSON.stringify(detA));
  const achA2 = (F.lignes[L('t3')] || {}).achats || {};
  ok([1, 3, 4].every((i) => achA2['tx:' + TX(i)] && achA2['tx:' + TX(i)].suivi === '9800000000' + i), 'B · le détail pas posé sur SA commande (page qui l’a appris) : ' + JSON.stringify([1, 3, 4].map((i) => achA2['tx:' + TX(i)] && achA2['tx:' + TX(i)].suivi)));
  // Un AUTRE jour (le même appareil, une base vide) : le modèle gardé par le fond sert dès l'ouverture de n'importe quelle page.
  const F2 = await fond(ext, { vrmTiersAdresses: (await F.ctx.chrome.storage.local.get('vrmTiersAdresses')).vrmTiersAdresses });
  const eB = neufEtat();
  const B = pageKops(ext, F2, '/dashboard', eB);
  await B.win.fetch('https://api.kops.gg/api/user/abc');
  await B.calme();
  const det = eB.demandes.filter((d) => /orders\/[0-9a-f-]{36}$/.test(d.u)).map((d) => d.u.split('/').pop());
  ok(det.length === 3 && [1, 3, 4].every((i) => det.includes(uuid(i))), 'B · le détail pas redemandé pour CHAQUE commande à compléter (1, 3, 4), une fois : ' + JSON.stringify(det));
  ok(![2, 5, 6].some((i) => det.includes(uuid(i))), 'B · un détail demandé pour une commande livrée, annulée ou déjà complète : ' + JSON.stringify(det));
  const achB = (F2.lignes[L('t3')] || {}).achats || {};
  ok([1, 3, 4].every((i) => achB['tx:' + TX(i)] && achB['tx:' + TX(i)].suivi === '9800000000' + i), 'B · le n° de suivi du détail pas posé sur SA commande : ' + JSON.stringify([1, 3, 4].map((i) => achB['tx:' + TX(i)] && achB['tx:' + TX(i)].suivi)));
  ok(achB['tx:' + TX(5)] && achB['tx:' + TX(5)].suivi === '99000000005', 'B · la commande déjà suivie a changé : ' + JSON.stringify(achB['tx:' + TX(5)]));
  ok(Object.keys(achB).length === 6, 'B · un achat ajouté ou perdu par le détail : ' + Object.keys(achB).length);

  // ── C : un 429 au milieu ─────────────────────────────────────────────────────────────────────────
  const avantC = JSON.stringify((F.lignes[L('t3')] || {}).achats);
  const eC = neufEtat({ refus429: true });
  const C = pageKops(ext, F, '/purchases', eC);
  await C.win.fetch('https://api.kops.gg/api/user/abc');
  await C.calme();
  const i429 = eC.demandes.findIndex((d) => /orders\/scroll\?.*cursor=1/.test(d.u));
  ok(i429 >= 0 && eC.demandes.length === i429 + 1, 'C · des demandes après le 429 : ' + JSON.stringify(eC.demandes.slice(i429)));
  const lecC = C.win.__vrmTiersLecture();
  ok(lecC.arret === 'refus-429' && (lecC.listes || []).some((x) => /orders\/scroll/.test(x.chemin) && x.etat === 'partielle' && x.raison === 'refus-429') && !(lecC.listes || []).some((x) => /orders\/scroll/.test(x.chemin) && x.etat === 'complete'), 'C · le 429 ne rend pas la liste PARTIELLE (refus-429) : ' + JSON.stringify(lecC));
  const achC = (F.lignes[L('t3')] || {}).achats || {};
  ok(Object.keys(achC).length === 6 && [1, 3, 4].every((i) => achC['tx:' + TX(i)].suivi === '9800000000' + i), 'C · le 429 a retiré ou effacé : ' + Object.keys(achC).length);
  ok(JSON.stringify(achC) === avantC || Object.keys(achC).every((k) => JSON.parse(avantC)[k]), 'C · un achat apparu après un refus');

  // ── D : une lecture partielle n'écrase pas une lecture complète ──────────────────────────────────────
  const avD = JSON.parse(JSON.stringify(((F.lignes[L('t3')] || {}).achats || {})['tx:' + TX(5)] || {}));
  const eD = neufEtat({ partiel: true });
  const D = pageKops(ext, F, '/purchases', eD);
  await D.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50');
  await D.calme();
  const achD = (F.lignes[L('t3')] || {}).achats || {};
  ok(Object.keys(achD).length === 6, 'D · une lecture partielle a retiré des achats : ' + Object.keys(achD).length);
  ok(avD.suivi && avD.point && achD['tx:' + TX(5)] && achD['tx:' + TX(5)].suivi === avD.suivi && achD['tx:' + TX(5)].point === avD.point, 'D · la lecture partielle (sans livraison) a effacé le suivi ou le point lus avant : ' + JSON.stringify(achD['tx:' + TX(5)]));
  const lecD = D.win.__vrmTiersLecture();
  ok(!(lecD.listes || []).some((x) => /orders\/scroll/.test(x.chemin) && x.etat === 'complete'), 'D · une lecture partielle dite complète : ' + JSON.stringify(lecD.listes));
  const bD = dernierBilan(F);
  ok(bD && bD.complet !== true, 'D · « Ajouté à VRM » dit complète une lecture partielle : ' + JSON.stringify(bD && bD.complet));

  // ── Côté app : les jumelles restent deux, chacune SON suivi ────────────────────────────────────────────
  const kc = await imp('kopsCapte.js');
  const unis = kc.achatsDeLignesTiers([{ id: L('t3'), ...(F.lignes[L('t3')] || {}) }]) || {};
  ok(unis['tx:' + TX(3)] && unis['tx:' + TX(4)] && Object.keys(unis).length === 6, 'app · les deux commandes au même titre ne sont pas deux achats : ' + JSON.stringify(Object.keys(unis)));

  // ── E : aucune écriture, rien hors des listes mesurées et du détail appris ───────────────────────────
  const toutes = [eA, eB, eC, eD].flatMap((e) => e.demandes);
  ok(![eA, eB, eC, eD].some((e) => e.ecritures.length), 'E · une écriture envoyée à Kops : ' + JSON.stringify([eA, eB, eC, eD].map((e) => e.ecritures)));
  ok(toutes.filter((d) => d.u !== '/api/user/abc').every((d) => RE_PERMIS.test(d.u)), 'E · une demande hors des listes mesurées : ' + JSON.stringify(toutes.filter((d) => d.u !== '/api/user/abc' && !RE_PERMIS.test(d.u))));
  ok(!JSON.stringify(F.lignes).includes('jeton') && !JSON.stringify(await F.ctx.chrome.storage.local.get('vrmTiersAdresses')).includes('Bearer'), 'E · un jeton gardé');
  return ko;
}

const MUTATIONS = [
  ['les autres listes mesurées retirées', 'tiers-forme.js', "    aussi: ['/api/buying/accounts', '/api/buying/inbox/scroll?limit=50'] } };", '    aussi: [] } };'],
  ['le détail jamais redemandé', 'tiers-forme.js', '        if (!modeleDetail || !dernierEspace) { if (aCompleter.size < 500) aCompleter.set(r.tx, r); continue; }', '        continue;'],
  ['le détail redemandé pour toutes', 'tiers-forme.js', '        if (!r || !r.tx || (r.suivi && r.point) || r.livree || r.annuleeLe) { if (r && r.tx) aCompleter.delete(r.tx); continue; }', '        if (!r || !r.tx) continue;'],
  ['le modèle pas gardé par le fond', 'background.js', "    return ['simple', 'jeton', 'xhr'].includes(a.s) && ['include', 'same-origin', 'omit'].includes(a.c) ? { u: u.href, s: a.s, c: a.c, ...d } : null;", "    return ['simple', 'jeton', 'xhr'].includes(a.s) && ['include', 'same-origin', 'omit'].includes(a.c) ? { u: u.href, s: a.s, c: a.c } : null;"],
  ['le modèle d’une page précédente ignoré', 'tiers-forme.js', '    if (LM) { const m = l.find((a) => a.d && /VRMID/.test(a.u) && LM.espace.test(new URL(a.u).pathname)); if (m && !modeleDetail) { modeleDetail = { u: m.u, d: m.d }; demanderDetails([...aCompleter.values()]); } return; }', '    if (LM) return;'],
  ['un refus n’arrête plus', 'tiers-forme.js', "        if (!rep || !rep.ok) { arreter('refus-' + (rep ? rep.status : 0), rep); break; }", '        if (!rep || !rep.ok) continue;'],
  ['la fusion remplace tout', 'background.js', 'function tiersFusion(ancien, neuf) {\n  if (!ancien) return { ...neuf };', 'function tiersFusion(ancien, neuf) {\n  return { ...neuf };'],
  ['une liste partielle dite complète', 'tiers-forme.js', "        if (!adr) ch = finir(s, 'partielle', plusDit ? 'nom-inconnu' : 'pas-su');", "        if (!adr) ch = finir(s, 'complete');"],
];

function copierArbre(ext, src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kopsouvrir-'));
  const de = path.join(d, 'ext'), ds = path.join(d, 'src');
  fs.cpSync(ext, de, { recursive: true, filter: (f) => !/\.(?:zip|png|woff2)$/.test(f) && !/pdf-lib/.test(f) });
  fs.cpSync(src, ds, { recursive: true, filter: (f) => !/\.(?:png|jpe?g|webp|mp4|woff2?)$/.test(f) });
  fs.cpSync(path.join(path.dirname(src), 'api'), path.join(d, 'api'), { recursive: true });
  return { d, de, ds };
}
async function main() {
  const i = process.argv.indexOf('--src');
  const base = i > 0 ? path.resolve(process.argv[i + 1]) : RACINE;
  const ext = path.join(base, 'vinted-sync-extension'), src = path.join(base, 'src');
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, fichier, avant, apres] of MUTATIONS) {
      const { d, de, ds } = copierArbre(ext, src);
      const cible = path.join(de, fichier);
      const s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(avant)) { console.log(`  ? mutation « ${nom} » : ancre introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(cible, s.replace(avant, apres));
      let ko;
      try { ko = await juger(de, ds); } catch (e) { ko = ['exception : ' + (e && e.message)]; }
      fs.rmSync(d, { recursive: true, force: true });
      if (ko.length) { rouges++; console.log(`  ✓ mutation « ${nom} » ⇒ rouge (${String(ko[0]).slice(0, 140)})`); }
      else console.log(`  ✗ mutation « ${nom} » reste VERTE`);
    }
    console.log(`${rouges === MUTATIONS.length ? '✓' : '✗'} ${rouges}/${MUTATIONS.length} mutations rouges`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  let ko;
  try { ko = await juger(ext, src); } catch (e) { ko = ['exception : ' + (e && e.stack)]; }
  if (ko.length) { console.log('✗ audit-kops-tout-ouvrir'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-kops-tout-ouvrir : une page de Kops ouverte ⇒ commandes (3 pages), conversations (2 pages) et comptes lus seuls, sans naviguer ; détail appris de la page puis redemandé pour les seules commandes à compléter ; 429 ⇒ tout s’arrête, partielle, rien d’effacé ; une lecture partielle n’écrase rien ; jumelles au même titre = deux achats ; GET seulement');
  process.exit(0);
}
if (process.env.KOPS_DBG) module.exports = { fond, pageKops, neufEtat, uuid }; else main();
