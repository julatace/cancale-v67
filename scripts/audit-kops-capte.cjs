#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-capte — l'extension capte TOUT sur l'outil de ses comptes d'achat (kops.gg), par IDENTITÉ (7 déc., ext. 5.577)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « l'extension doit absolument tout capter sur Kops … les comptes connectés à Kops et qui ne le sont
// pas avec l'extension … leurs achats, absolument tout » ; « sans être sur Vinted avec l'extension » ; « ça doit tout
// lire, même visuellement » ; « Tout lire » qui clique partout SAUF ce qui écrit. Récit : docs/passation/2026-12-07-kops-tout-capter.md
//
// Le VRAI background.js (scripts/_fond-vm.cjs), le VRAI tiers-forme.js + tiers-relais.js (fausse page kops.gg servie
// en réponses de forme Vinted), puis UN navigateur (fausse kops.gg : Comptes, Achats, Messages) avec le VRAI
// tiers-parcours.js. Toutes les valeurs sont INVENTÉES (le dépôt est public).
//   A  rien sans identité : un achat sans n° de transaction ni id d'article n'est jamais rangé ; vente et autre devise écartées
//   B  aucun doublon : un achat vu deux fois (réponse, page affichée) = UN achat, le prix sûr gardé ; un compte vu par son
//      pseudo puis par son identifiant = UN compte ; un complément ne crée jamais d'achat
//   C  aucun e-mail, jeton, mot de passe, carte, message rangé (base ET stockage)
//   D  lecture de la ligne ratée ⇒ RIEN écrit ; la suivante range tout
//   E  sans onglet Vinted ni compte Vinted : rangé quand même (compte VRM = la session), aucune requête à Vinted
//   F  côté app : « via Kops », fusion par n° de transaction avec l'import, un compte = une rangée (même identifiant)
//   G  import CSV de son export (« ; », virgule décimale, heure de Paris, signe moins, BOM) sans aucune extension ;
//      un .xlsx est refusé (« CSV brut ») ; une ligne sans ID de transaction est écartée et dite
//   H  navigateur : « Tout lire » ne clique JAMAIS un bouton interdit (acheter, ajouter, supprimer, ↻, exporter, envoyer,
//      accepter, gérer les groupes, paramètres d'achat auto) ; la page affichée (rangées, fenêtre d'une commande, comptes)
//      range par identité ; une rangée sans identité est comptée « à relier » ; la reprise repart où il s'est arrêté ;
//      une commande finie déjà complète n'est pas rouverte
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.  `--sans-navigateur` : A–G seulement.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-2222-4333-8444-955566667777';
const LIGNE = `harvest_${OWNER}_achats_tiers_t3`;
// Valeurs inventées, de la même FORME que les vraies (n° de transaction 10 chiffres, article 10 chiffres, suivi Mondial Relay…).
// 7 déc. (Julien : « si email pour dire quoi est relier a quoi ») : l'e-mail DU COMPTE (le sien) est gardé ; celui d'un vendeur, jamais.
const SECRETS = ['vendeur@banc.invalid', 'TOKENBANC123', 'MOTDEPASSEBANC', '4970123412341234', 'Bonjour secret banc', 'jeton.banc.kops', 'Jean Banc'];
const ACC1 = { id: 501, username: 'un@banc.invalid', login: 'acheteur_banc_un', vinted_user_id: 41000001, email: 'un@banc.invalid', password: 'MOTDEPASSEBANC', access_token: 'TOKENBANC123', status: 'Actif', card: { number: '4970123412341234' } };
const ACC2 = { id: 502, login: 'acheteur_banc_deux', vinted_user_id: 41000002, email: 'deux@banc.invalid', session: { token: 'jeton.banc.kops' }, status: 'Quarantaine' };
const P1 = { transaction_id: 9100000001, item_id: 8100000001, title: 'Paire banc A', price: { amount: '25.63', currency_code: 'EUR' }, status: 'À retirer', role: 'buyer',
  carrier: 'Mondial Relay', tracking_number: 'MR00000001', pickup_point: { name: 'Relais banc', address: '1 rue du Banc 75000 Paris' }, pickup_deadline: '2026-12-10T18:00:00Z',
  account: { login: 'acheteur_banc_un', vinted_user_id: 41000001, email: 'un@banc.invalid', token: 'TOKENBANC123' }, seller: { login: 'vendeur_banc', name: 'Jean Banc', email: 'vendeur@banc.invalid' }, created_at: '2026-12-01T10:00:00Z' };
const P1_DETAIL = { order: { ...P1, status: 'À retirer', pickup_code: 'AB12CD', messages: [{ body: 'Bonjour secret banc' }] } };
const P3_SANS_ID = { title: 'Paire sans identité', price: { amount: '12.00', currency_code: 'EUR' }, tracking_number: 'MR00000003', status: 'En livraison', role: 'buyer' };
const P4_VENTE = { transaction_id: 9100000004, item_id: 8100000004, title: 'Une VENTE', price: { amount: '40.00', currency_code: 'EUR' }, role: 'seller' };
const P5_GBP = { transaction_id: 9100000005, item_id: 8100000005, title: 'Paire en livres', price: { amount: '30.00', currency_code: 'GBP' }, role: 'buyer' };
const P6 = { transaction_id: 9100000006, item_id: 8100000006, title: 'Paire banc finie', price: { amount: '18.40', currency_code: 'EUR' }, status: 'Terminée', role: 'buyer',
  carrier: 'Mondial Relay', tracking_number: 'MR00000006', account: { login: 'acheteur_banc_deux', vinted_user_id: 41000002 } };
const P7 = { transaction_id: 9100000007, item_id: 8100000007, title: 'Paire page deux', price: { amount: '33.10', currency_code: 'EUR' }, status: 'À valider', role: 'buyer' };
const REPONSES = (u) => {
  if (/\/v1\/accounts/.test(u)) return { accounts: [ACC1, ACC2] };
  if (/\/v1\/purchases\/9100000001/.test(u)) return P1_DETAIL;
  if (/\/v1\/purchases\?page=2/.test(u)) return { purchases: [P7], page: 2 };
  if (/\/v1\/purchases/.test(u)) return { purchases: [P1, P3_SANS_ID, P4_VENTE, P5_GBP, P6], page: 1, next: 2 };
  if (/\/v1\/inbox/.test(u)) return { conversations: [{ id: 7100000001, transaction_id: 9100000001, messages: [{ body: 'Bonjour secret banc' }], opposite_user: { login: 'vendeur_banc' } }] };
  if (/cdn\.autre-banc\.net/.test(u)) return { ok: 1 };
  return {};
};

function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));

// La fausse page de l'outil, sans navigateur (vm) : fetch de la PAGE servis ici ; le relais (monde isolé) à côté.
function pageOutil(dir, { hote = 'kops.gg', chemin = '/purchases' } = {}) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repOf = (url) => { const texte = JSON.stringify(REPONSES(url));
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  const win = {
    location: new URL(`https://${hote}${chemin}`),
    fetch: async (u) => repOf(String(u)),
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); },
  };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, envoisRelais };
}

// Ce que _fond-vm n'imite pas : notifications, réveils, fermeture d'onglet, recherche d'onglets par adresse.
function equiper(F, onglets) {
  const x = { notifs: [], alarmes: [], fermes: [], ouverts: onglets };
  F.ctx.chrome.notifications = { create: (id, o, cb) => { x.notifs.push(id); if (cb) cb(id); }, clear() {}, onClicked: { addListener() {} } };
  F.ctx.chrome.alarms = { create: (n, o) => { x.alarmes.push({ n, o }); }, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
  const get0 = F.ctx.chrome.tabs.get;
  F.ctx.chrome.tabs.get = async (id) => { if (x.fermes.includes(id)) throw new Error('No tab with id: ' + id); return get0(id); };
  F.ctx.chrome.tabs.remove = async (id) => { x.fermes.push(id); };
  F.ctx.chrome.tabs.query = async (q) => (q && q.url ? x.ouverts.filter((t) => /kops\.gg/.test(t.url) && !x.fermes.includes(t.id)) : x.ouverts);
  x.badges = []; x.popups = [];
  F.ctx.chrome.action = Object.assign({}, F.ctx.chrome.action, { setBadgeText: (o, cb) => { x.badges.push(o); if (cb) cb(); }, setPopup: (o, cb) => { x.popups.push(o); if (cb) cb(); }, setTitle: (o, cb) => { if (cb) cb(); }, setBadgeBackgroundColor: (o, cb) => { if (cb) cb(); } });
  return x;
}
const SESSION = () => ({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } });
// Le fond, allumé (droit accordé, « Autoriser » de tiers.html), SANS onglet Vinted ni compte Vinted.
async function fondAllume(dir, { lectureKO = () => false } = {}) {
  const store = SESSION();
  const onglets = [{ id: 41, url: 'https://kops.gg/purchases', status: 'complete' }];
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: true, store, onglets, lectureKO });
  F.x = equiper(F, onglets);
  const enr = [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok), enr });
}
const SENDER = { id: 'x', tab: { id: 41, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' };
async function transmettre(F, P, depuis = 0) { for (const m of P.envoisRelais.slice(depuis)) if (m.action === 'achats' || m.action === 'ailleurs') await F.envoyer(m, SENDER); return P.envoisRelais.length; }

async function juger(ext, src, { navigateur = true } = {}) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const fuite = (t) => SECRETS.filter((v) => t.includes(v));

  // ── A, B, C, E : la capture par les réponses de la page ─────────────────────
  const F = await fondAllume(ext);
  ok(F.allume, 'E · l’outil ne s’allume pas sans onglet Vinted');
  const P = pageOutil(ext);
  if (typeof P.win.fetch !== 'function') { ko.push('A · tiers-forme.js absent'); return ko; }
  // Un compte d'abord vu par son PSEUDO seul (page affichée), puis la liste des comptes (identifiant Vinted).
  await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [], complements: [], comptes: [{ pseudo: 'acheteur_banc_deux', id: '', etat: 'Quarantaine' }], ecartes: {}, inconnue: '' }, SENDER);
  for (const u of ['https://api.kops.gg/v1/accounts', 'https://api.kops.gg/v1/purchases?page=1', 'https://api.kops.gg/v1/purchases/9100000001', 'https://api.kops.gg/v1/inbox/conversations?account=1', 'https://cdn.autre-banc.net/x.json']) await P.win.fetch(u);
  await attendre(40);
  let n = await transmettre(F, P);
  // La PAGE elle-même ne prend jamais une adresse pour un pseudo (le relais et le fond la rejettent aussi : chaque étage est jugé).
  const pseudosPage = P.posts.flatMap((p) => (p.d && Array.isArray(p.d.comptes) ? p.d.comptes : [])).map((c) => String((c && c.pseudo) || ''));
  ok(pseudosPage.length > 0 && !pseudosPage.some((x) => /@/.test(x)), 'C · la page prend une adresse pour un pseudo : ' + JSON.stringify(pseudosPage));
  const L = F.lignes[LIGNE];
  ok(L && L.type === 'achats_tiers', 'E · aucune ligne harvest_{compte VRM}_achats_tiers_t3 rangée (sans onglet Vinted) : ' + JSON.stringify(Object.keys(F.lignes)));
  if (!L) return ko;
  const A = L.achats || {};
  ok(JSON.stringify(Object.keys(A).sort()) === JSON.stringify(['tx:9100000001', 'tx:9100000006']), 'A · achats rangés ≠ les deux à identité (sans identité, vente, autre devise écartés) : ' + JSON.stringify(Object.keys(A)));
  const a1 = A['tx:9100000001'] || {};
  ok(a1.prixC === 2563 && !a1.montantIncertain && (a1.items || []).join() === '8100000001', 'A · prix sûr ou article perdu : ' + JSON.stringify(a1));
  ok(a1.suivi === 'MR00000001' && a1.point === 'Relais banc' && a1.codeRetrait === 'AB12CD' && a1.conv === '7100000001', 'A · suivi, point, code ou conversation perdus : ' + JSON.stringify(a1));
  ok(a1.compte === 'acheteur_banc_un' && a1.compteId === '41000001' && /retirer/.test(a1.statut || ''), 'A · compte d’achat ou statut perdus : ' + JSON.stringify(a1));
  ok(L.ecartes && L.ecartes.vente === 1 && L.ecartes['autre-devise'] === 1, 'A · vente / autre devise pas comptées : ' + JSON.stringify(L.ecartes));
  const C = L.comptes || {};
  ok(JSON.stringify(Object.keys(C).sort()) === JSON.stringify(['id:41000001', 'id:41000002']), 'B · comptes ≠ un par identifiant (pseudo seul rejoint) : ' + JSON.stringify(C));
  ok(C['id:41000002'] && C['id:41000002'].etat === 'Quarantaine' && C['id:41000002'].pseudo === 'acheteur_banc_deux', 'B · état du compte perdu : ' + JSON.stringify(C['id:41000002']));
  ok(C['id:41000001'] && C['id:41000001'].email === 'un@banc.invalid' && C['id:41000002'] && C['id:41000002'].email === 'deux@banc.invalid', 'C · l’e-mail DU COMPTE pas gardé : ' + JSON.stringify(C));
  ok((L.ailleurs || []).includes('cdn.autre-banc.net') && !(L.ailleurs || []).some((h) => /kops\.gg$/.test(h)), 'A · hôtes d’ailleurs mal notés : ' + JSON.stringify(L.ailleurs));
  ok(F.j.vinted.length === 0 && !F.j.ailleurs.some((x) => /kops|vinted/.test(x.url)), 'E · une requête à Vinted ou à l’outil : ' + JSON.stringify([F.j.vinted.length, F.j.ailleurs]));
  // B : le même achat relu par la PAGE affichée (prix incertain) ; un complément pour un achat inconnu ; un pseudo seul.
  await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000001', tx: '9100000001', items: ['8100000001'], source: 'page', prixC: 2600, montantIncertain: true, devise: 'EUR', nb: 1, statut: 'En livraison' }, { titre: 'Sans identité forgé', prixC: 999, devise: 'EUR' }],
    complements: [{ cle: 'tx:9199999999', codeRetrait: 'ZZ99' }, { cle: 'item:8100000006', photo: 'https://images.banc.invalid/p6.jpg' }], comptes: [{ pseudo: 'acheteur_banc_un', id: '', etat: '' }], ecartes: { 'sans-identite': 2 }, inconnue: '' }, SENDER);
  const L2 = F.lignes[LIGNE] || {};
  ok(Object.keys(L2.achats || {}).length === 2, 'B · un achat en double, ou créé par un complément : ' + JSON.stringify(Object.keys(L2.achats || {})));
  const b1 = (L2.achats || {})['tx:9100000001'] || {};
  // 7 déc. (Julien : « que tout soit parfait ») : l'état le plus FRAIS gagne — la page relue après dit « En livraison ».
  ok(b1.prixC === 2563 && !b1.montantIncertain && b1.statut === 'En livraison' && !b1.codeStatut && b1.etatLuLe, 'B · le prix sûr remplacé par la page, ou l’état le plus frais n’a pas gagné : ' + JSON.stringify(b1));
  ok(((L2.achats || {})['tx:9100000006'] || {}).photo === 'https://images.banc.invalid/p6.jpg', 'B · le complément par id d’article exact n’a pas complété');
  ok(Object.keys(L2.comptes || {}).length === 2 && L2.ecartes && L2.ecartes['sans-identite'] === 2, 'B · compte dédoublé par le pseudo, ou « à relier » pas compté : ' + JSON.stringify([L2.comptes, L2.ecartes]));
  // C : aucun secret, nulle part.
  ok(fuite(JSON.stringify(F.lignes) + JSON.stringify(F.store)).length === 0, 'C · un secret rangé : ' + fuite(JSON.stringify(F.lignes) + JSON.stringify(F.store)).join(', '));
  ok(fuite(JSON.stringify(P.posts)).length === 0, 'C · un secret posté par la page : ' + fuite(JSON.stringify(P.posts)).join(', '));
  ok(fuite(JSON.stringify(P.envoisRelais)).length === 0, 'C · un secret sorti du relais : ' + fuite(JSON.stringify(P.envoisRelais)).join(', '));
  // Origine : un onglet Vinted ou une autre extension ne range rien.
  const avant = JSON.stringify(F.lignes[LIGNE]);
  const r1 = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ tx: '9100000099', items: ['8100000099'], devise: 'EUR' }], complements: [], comptes: [], ecartes: {} }, { id: 'x', tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 });
  const r2 = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ tx: '9100000099', items: ['8100000099'], devise: 'EUR' }], complements: [], comptes: [], ecartes: {} }, { id: 'autre', tab: SENDER.tab, frameId: 0 });
  ok(r1 && r1.ok === false && r2 && r2.ok === false && JSON.stringify(F.lignes[LIGNE]) === avant, 'E · rangé depuis un autre site ou une autre extension : ' + JSON.stringify([r1, r2]));

  // ── D : lecture ratée ⇒ rien écrit ───────────────────────────────────────────
  let ko2 = true;
  const F2 = await fondAllume(ext, { lectureKO: (u) => ko2 && /achats_tiers/.test(u) });
  F2.lignes[LIGNE] = { type: 'achats_tiers', achats: { 'tx:9100000042': { cle: 'tx:9100000042', tx: '9100000042', items: ['8100000042'], titre: 'Rangé par un autre appareil' } }, comptes: {} };
  const d0 = JSON.stringify(F2.lignes[LIGNE]);   // (7 déc.) la ligne du tour `kops_lecteur`, elle, est écrite : c'est la ligne des achats qui compte
  const P2 = pageOutil(ext);
  await P2.win.fetch('https://api.kops.gg/v1/purchases?page=1'); await attendre(40);
  let n2 = await transmettre(F2, P2);
  ok(JSON.stringify(F2.lignes[LIGNE]) === d0, 'D · lecture ratée : la base a été écrite');
  ko2 = false;
  await P2.win.fetch('https://api.kops.gg/v1/purchases?page=2'); await attendre(40);
  await transmettre(F2, P2, n2);
  const L3 = F2.lignes[LIGNE] || {};
  ok(['tx:9100000042', 'tx:9100000001', 'tx:9100000007'].every((k) => (L3.achats || {})[k]), 'D · après la lecture revenue, l’autre appareil ou la page d’avant perdus : ' + JSON.stringify(Object.keys(L3.achats || {})));

  // ── F, G : côté app (modules purs, sans extension) ────────────────────────────
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());
  const kc = await imp('kopsCapte.js'), ia = await imp('importAchatsCsv.js'), ca = await imp('comptesAjoutes.js');
  const lignesApp = [{ id: LIGNE, achats: { ...L2.achats, 'x:sans': { titre: 'sans identité', prixC: 100 } }, comptes: L2.comptes, ecartes: L2.ecartes, capturedAt: L2.capturedAt }];
  const captes = kc.achatsDeLignesTiers(lignesApp);
  ok(captes && Object.keys(captes).length === 2 && Object.values(captes).every((r) => r.via === 'kops'), 'F · achats captés côté app ≠ 2 « via Kops » (identité exigée) : ' + JSON.stringify(captes && Object.keys(captes)));
  ok(kc.achatsDeLignesTiers(null) === null, 'F · « pas su » rendu comme « aucun »');
  // (10 déc., revue de logique) Un montant capté à 0 est un « on ne sait pas » : jamais posé, montré « à vérifier ».
  const z = kc.recCapte({ tx: '9100000077', prixC: 0, totalC: 0 }, 'kops');
  ok(!!z && z.prixC == null && z.totalC == null && z.montantIncertain === true, 'F · un montant capté à 0 posé comme payé (au lieu de « à vérifier ») : ' + JSON.stringify(z));
  // G : son export CSV (valeurs inventées, même forme).
  const CSV = '﻿ID de transaction;Compte;ID du compte;Article;ID des articles;Prix;Devise;Statut;Transporteur;Numéro de suivi;Point relais;Adresse du point relais;Commandée le\n'
    + '9100000001;acheteur_banc_un;41000001;Paire banc A;8100000001;25,63;EUR;À retirer;Mondial Relay;MR00000001;Relais banc;1 rue du Banc 75000 Paris;30/10/2026 15:04\n'
    + '9100000008;acheteur_banc_deux;41000002;Paire banc remboursée;8100000008;-12,50;EUR;Annulée;;;;;02/11/2026 09:30\n'
    + ';acheteur_banc_un;41000001;Ligne sans identité;;9,99;EUR;Terminée;;;;;01/11/2026 10:00\n';
  const octets = Buffer.from(CSV, 'utf8');
  const rows = ia.lireCsvAchats(ia.decoderCsv(new Uint8Array(octets)));
  const ap = ia.apercuImportCsv({ rows });
  const g1 = ap.recs.find((r) => r.tx === '9100000001') || {}, g8 = ap.recs.find((r) => r.tx === '9100000008') || {};
  ok(ap.recs.length === 2 && ap.ecartees && ap.ecartees['sans-identite'] === 1, 'G · CSV : 2 achats et 1 ligne sans identité écartée attendus : ' + JSON.stringify([ap.recs.length, ap.ecartees]));
  ok(g1.prixC === 2563 && g8.prixC === 1250 && g1.compte === 'acheteur_banc_un' && String(g1.compteId || '') === '41000001', 'G · CSV : virgule décimale, signe moins ou compte mal lus : ' + JSON.stringify([g1.prixC, g8.prixC, g1.compte, g1.compteId]));
  ok(g1.commandee === '2026-10-30T14:04:00.000Z', 'G · CSV : « 30/10/2026 15:04 » n’est pas lu à l’heure de Paris : ' + g1.commandee);
  ok(ia.viaDuFichier('kops-purchases-toutes-2026-12-07.csv') === 'kops' && ia.viaDuFichier('achats.csv') === '', 'G · l’étiquette « via Kops » ne vient pas du nom du fichier');
  const jsx = lire(src, 'composants/ImportAchatsCsv.jsx');
  ok(/octets\[0\] === 0x50 && octets\[1\] === 0x4b/.test(jsx) && /aic\.erreur\.format/.test(jsx), 'G · un .xlsx (archive PK) n’est pas refusé');
  ok(!/chrome\.|extSait|peutAgir|vrm-badge/.test(jsx + lire(src, 'importAchatsCsv.js')), 'G · l’import CSV dépend de l’extension');
  // F : fusion import + capte par n° de transaction ; un compte = une rangée.
  const importes = {}; for (const r of ap.recs) importes[r.cle] = { ...r, via: 'kops' };
  const tout = kc.fusionImportesEtCaptes(importes, captes);
  ok(tout && Object.keys(tout).length === 3 && tout['tx:9100000001'] && tout['tx:9100000001'].suivi === 'MR00000001', 'F · fichier et page pas réunis par n° de transaction : ' + JSON.stringify(tout && Object.keys(tout)));
  const cks = kc.comptesDeLignesTiers(lignesApp);
  const liste = ca.listeComptes({ vus: { vinted: [{ id: '41000001', nom: 'acheteur_banc_un', etat: 'ok' }] }, ajoutes: cks });
  const vinted = liste.filter((r) => r.site === 'vinted');
  ok(vinted.length === 2 && vinted.filter((r) => r.id === '41000001').length === 1, 'F · un compte dédoublé (même identifiant) : ' + JSON.stringify(vinted.map((r) => [r.cle, r.via])));
  const r2c = vinted.find((r) => r.id === '41000002') || {};
  ok(r2c.via === 'kops' && r2c.achat === true && r2c.aConfirmer === false, 'F · le compte pas connecté n’est pas un compte d’achat « via Kops » : ' + JSON.stringify(r2c));
  const rs = kc.resumeTiers(lignesApp);
  ok(rs && rs.comptes === 2 && rs.achats === 2 && rs.aRelier === 2, 'F · le tableau « Kops : N comptes, N achats, N à relier » faux : ' + JSON.stringify(rs));

  // J : l'e-mail DU COMPTE relie (Julien : « si email pour dire quoi est relier a quoi ») — exact, jamais deux comptes.
  {
    const lig = (comptes, achats = {}) => [{ id: LIGNE, comptes, achats }];
    const r1 = kc.liensAdressesKops(lig({ 'id:41000001': { id: '41000001', pseudo: 'acheteur_banc_un', email: 'un@banc.invalid' }, 'p:acheteur_banc_deux': { pseudo: 'acheteur_banc_deux', email: 'Deux@Banc.Invalid' }, 'id:41000002': { id: '41000002', pseudo: 'acheteur_banc_deux' },
      'id:41000003': { id: '41000003', pseudo: 'acheteur_banc_trois', email: 'meme@banc.invalid' }, 'id:41000004': { id: '41000004', pseudo: 'acheteur_banc_quatre', email: 'meme@banc.invalid' },
      'id:41000005': { id: '41000005', pseudo: 'acheteur_banc_cinq', email: 'cinq.a@banc.invalid' }, 'p:acheteur_banc_cinq': { pseudo: 'acheteur_banc_cinq', email: 'cinq.b@banc.invalid' }, 'id:41000006': { id: '41000006', pseudo: 'acheteur_banc_six', email: 'six @banc.invalid' } }));
    ok(r1 && JSON.stringify(r1.liens.map((l) => [l.adresse, l.id])) === JSON.stringify([['deux@banc.invalid', '41000002'], ['un@banc.invalid', '41000001']]), 'J · les liens adresse ↔ compte ne sont pas exacts (pseudo rejoint par son identifiant, minuscules, rien d’autre) : ' + JSON.stringify(r1));
    ok(r1 && JSON.stringify(r1.doubles) === '["meme@banc.invalid"]' && JSON.stringify(r1.comptesDoubles) === '["41000005"]', 'J · une adresse sur deux comptes (ou deux adresses pour un compte) reliée quand même : ' + JSON.stringify(r1));
    ok(kc.liensAdressesKops(null) === null, 'J · « pas su » rendu comme « aucune adresse »');
    const e1 = kc.emailsComptesAvecKops({ 41000001: 'deja@banc.invalid', 9: 'deux@banc.invalid' }, r1.liens);
    ok(e1.mapping['41000001'] === 'deja@banc.invalid' && !e1.mapping['41000002'] && e1.conflits.length === 1 && !e1.ajoutes.length, 'J · une adresse posée remplacée, ou posée sur conflit : ' + JSON.stringify(e1));
    const e2 = kc.emailsComptesAvecKops({}, r1.liens);
    ok(e2.mapping['41000001'] === 'un@banc.invalid' && e2.mapping['41000002'] === 'deux@banc.invalid' && e2.ajoutes.length === 2, 'J · l’adresse du compte pas posée sur SON identifiant : ' + JSON.stringify(e2));
    const d1 = kc.adressesADeclarer({ 'UN@banc.invalid': { owner: OWNER } }, r1.liens);
    ok(Array.isArray(d1) && d1.length === 1 && d1[0].adresse === 'deux@banc.invalid' && kc.adressesADeclarer(null, r1.liens) === null, 'J · le registre : adresse déjà déclarée redéclarée, ou écrit sur une lecture ratée : ' + JSON.stringify(d1));
    ok((kc.adressesADeclarer({}, [{ adresse: 'vrm.vinted35@gmail.com', id: '1' }]) || []).length === 0, 'J · la boîte collective de VRM déclarée comme une adresse de compte');
    const rs = kc.resumeTiers(lig({ 'id:41000001': { id: '41000001', pseudo: 'acheteur_banc_un', email: 'un@banc.invalid' }, 'id:41000003': { id: '41000003', pseudo: 'x3', email: 'meme@banc.invalid' }, 'id:41000004': { id: '41000004', pseudo: 'x4', email: 'meme@banc.invalid' } },
      { 'tx:9100000001': { tx: '9100000001', items: ['8100000001'], compteId: '41000001' }, 'tx:9100000002': { tx: '9100000002', items: ['8100000002'], compteId: '41000001' }, 'tx:9100000003': { tx: '9100000003', items: ['8100000003'], compteId: '41000003' } }));
    ok(rs && rs.adresses && rs.adresses.length === 1 && rs.adresses[0].adresse === 'un@banc.invalid' && rs.adresses[0].nAchats === 2 && JSON.stringify(rs.doubles) === '["meme@banc.invalid"]', 'J · « compte ↔ adresse ↔ N achats » faux : ' + JSON.stringify(rs && [rs.adresses, rs.doubles]));
    // Le fond : seule l'adresse exacte (minuscules, sans espace) d'un COMPTE est gardée.
    const FJ = await fondAllume(ext);
    await FJ.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [], complements: [], comptes: [{ pseudo: 'acheteur_banc_un', id: '41000001', etat: '', email: 'Un@Banc.Invalid' }, { pseudo: 'acheteur_banc_deux', id: '41000002', etat: '', email: 'deux@banc.invalid' }, { pseudo: 'acheteur_banc_trois', id: '41000003', etat: '', email: 'trois @banc.invalid' }], ecartes: {}, inconnue: '' }, SENDER);
    const CJ = (FJ.lignes[LIGNE] || {}).comptes || {};
    ok(CJ['id:41000002'] && CJ['id:41000002'].email === 'deux@banc.invalid' && !(CJ['id:41000001'] || {}).email && !(CJ['id:41000003'] || {}).email, 'J · le fond garde une adresse qui n’est pas exacte : ' + JSON.stringify(CJ));
    // L'app : branchée au chargement (après la session), registre relu-fusionné, jamais remplacé.
    const app = lire(src, 'App.jsx');
    ok(/onCloudReady\(\(\) => \{ relierAdressesKops\(\)/.test(app) && /modifierLigneCas\(\{ base: SUPABASE_URL, id: 'vrm_email_owners'/.test(app.slice(app.indexOf('async function relierAdressesKops'), app.indexOf('async function relierAdressesKops') + 2500)), 'J · l’app ne relie pas les adresses au chargement par le registre relu (comparer-échanger)');
    const jsx = lire(src, 'kops/KopsResume.jsx');
    ok(/data-kops-adresse/.test(jsx) && /data-kops-doubles/.test(jsx), 'J · « compte ↔ adresse ↔ N achats » et « adresse sur deux comptes » pas montrés');
  }
  ko.push(...(await jugerAuto(ext)));
  if (navigateur) ko.push(...(await jugerRequetes(ext)));
  return ko;
}

// ── I : AUTOMATIQUE (Julien, 7 déc. : « ca doit etre automatique ») ─────────────────────────────────────────────
async function jugerAuto(ext) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const kops = (id) => ({ id: 'x', tab: { id, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' });
  const lp = async (F) => (await F.ctx.chrome.storage.local.get('vrmTiersParcours')).vrmTiersParcours || null;
  // I1 · rien choisi ⇒ AUTOMATIQUE ; sans droit : rien d'enregistré, rien de reçu, UNE notification « Autoriser » à sa visite.
  {
    const onglets = [{ id: 41, url: 'https://kops.gg/purchases', status: 'complete' }];
    const F = faireFond({ src: path.join(ext, 'background.js'), permis: () => false, store: SESSION(), onglets });
    const x = equiper(F, onglets);
    const enr = []; F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...l); }; F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr; F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
    const c0 = await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
    ok(c0 && c0.mode === 'ouverture' && c0.on === false && c0.permis === false, 'I · le mode par défaut n’est pas « Quand je l’ouvre » (5.581 : aucun parcours sans SON choix) ou allumé sans droit : ' + JSON.stringify(c0));
    F.ongletMaj(41, { status: 'complete' }, { id: 41, url: 'https://kops.gg/purchases' }); await attendre(30);
    F.ongletMaj(41, { status: 'complete' }, { id: 41, url: 'https://kops.gg/accounts' }); await attendre(30);
    F.ongletMaj(42, { status: 'complete' }, { id: 42, url: 'https://www.vinted.fr/' }); await attendre(30);
    ok(x.notifs.filter((n) => n === 'vrm-tiers-autoriser').length === 1, 'I · la demande « Autoriser » n’est pas faite UNE fois à sa visite : ' + JSON.stringify(x.notifs));
    // 5.700 (Julien : « il faut accepter dans Vinted et pas dans Kops ») : LÀ OÙ IL EST — badge « ! » et la carte comme fenêtre de l'icône de CET onglet.
    ok(x.badges.some((b) => b.tabId === 41 && b.text === '!') && x.popups.some((b) => b.tabId === 41 && b.popup === 'tiers.html?outil=kops') && !x.popups.some((b) => b.tabId === 42), 'I · sur kops.gg sans droit, ni badge ni carte « Lire Kops dans VRM ? » sur l’icône : ' + JSON.stringify([x.badges, x.popups]));
    const c1 = await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
    ok(c1 && c1.vuOutil === true, 'I · l’outil ouvert n’est pas noté (bandeau du panneau) : ' + JSON.stringify(c1));
    const r = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000001', tx: '9100000001', items: ['8100000001'], devise: 'EUR', nb: 1 }] }, kops(41));
    ok(r && r.ok === false && !F.lignes[LIGNE] && !enr.length, 'I · sans droit, une capture reçue ou un script enregistré : ' + JSON.stringify([r, enr.length]));
    const v = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    ok(!(x.ouverts.length > 1) && !(F.j.ongletsCrees || []).length, 'I · sans droit, un parcours lancé : ' + JSON.stringify(v));
    // Éteint (SON choix) : jamais de demande.
    const F2 = faireFond({ src: path.join(ext, 'background.js'), permis: () => false, store: { ...SESSION(), vrmTiersMode: 'eteint' }, onglets });
    const x2 = equiper(F2, onglets);
    F2.ongletMaj(41, { status: 'complete' }, { id: 41, url: 'https://kops.gg/purchases' }); await attendre(30);
    ok(!x2.notifs.length, 'I · « Éteint » demande quand même le droit');
  }
  // I1b · (5.581, 8 déc.) droit donné, RIEN choisi : la visite ne lance AUCUN parcours (Kops resté en squelette sous
  // « VRM lit cet outil » le 8 déc.), aucune relecture de fond armée, aucun onglet ouvert.
  {
    const F = await fondAllume(ext);
    const c = await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
    const v = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    const t = await F.ctx.tiersRelectureTick(Date.now() + 60 * 60 * 1000);
    ok(F.allume && c && c.mode === 'ouverture' && v && v.go === false && v.code === 'mode' && !(F.j.ongletsCrees || []).length && !(await lp(F)) && t && (t.rien === 'mode' || t.rien === 'requetes')
      && !F.x.alarmes.some((a) => a.n === 'vrm-tiers-relecture'), 'I · par défaut (rien choisi), la visite lance un parcours ou la relecture de fond est armée : ' + JSON.stringify([c && c.mode, v, t, F.x.alarmes]));
  }
  // I2 · (5.700, 18 déc., Julien : « ça prend le contrôle de l'ordi […] faut que ça soit fait avec des requêtes ») MÊME en
  // mode automatique (SON choix) : AUCUN parcours — ni à sa visite, ni par « Tout lire », ni en relecture de fond ; aucun
  // onglet ouvert, aucune adresse changée, aucun réveil de relecture armé. Un parcours resté « en marche » d'avant est arrêté
  // et son onglet de fond refermé. Le droit donné, les onglets de l'outil DÉJÀ ouverts reçoivent le robot sans recharger.
  {
    const F = await fondAllume(ext);
    const x = F.x;
    const inj = (F.j.fichiers || []).filter((f) => f.tabId === 41);
    ok(inj.some((f) => f.files.join() === 'tiers-forme.js') && inj.some((f) => f.files.includes('vrm-capte.js') && f.files.includes('tiers-relais.js')), 'I · le droit donné, l’onglet kops.gg déjà ouvert ne reçoit pas le robot ni la lecture : ' + JSON.stringify(F.j.fichiers || []));
    ok(!F.enr.some((e) => (e.js || []).includes('tiers-parcours.js')), 'I · le parcours qui clique est encore enregistré : ' + JSON.stringify(F.enr.map((e) => e.id)));
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'auto' }, { id: 'x' });
    ok(!x.alarmes.some((a) => a.n === 'vrm-tiers-relecture' || a.n === 'vrm-tiers-relecture-vt'), 'I · une relecture de fond (onglet piloté) est armée : ' + JSON.stringify(x.alarmes));
    const v1 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    const l1 = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer' }, { id: 'x' });
    const l2 = await F.envoyer({ from: 'cancale-popup', action: 'tiersParcours', quoi: 'reprendre', code: 't3' }, { id: 'x' });
    x.ouverts.length = 0;
    const t1 = await F.ctx.tiersRelectureTick(Date.now() + 2 * 3600e3);
    const t2 = { rien: 'requetes' };   // (30 déc.) la relecture de fond du 2e outil est retirée avec lui
    ok(!(F.j.ongletsCrees || []).length && !(F.j.navigations || []).length && !(await lp(F)),
      'I · un onglet ouvert ou une page pilotée (visite, « Tout lire », relecture) : ' + JSON.stringify([v1, l1, l2, t1, t2, F.j.ongletsCrees, F.j.navigations]));
    ok(v1 && v1.go !== true && l1 && l1.ok === false && l1.code === 'requetes' && l2 && l2.ok === false && t1 && t1.rien === 'requetes' && t2 && t2.rien === 'requetes', 'I · le refus du pilotage n’est pas dit : ' + JSON.stringify([v1, l1, l2, t1, t2]));
    // Un parcours d'une version d'avant, resté en marche dans un onglet de fond : arrêté et refermé au démarrage.
    await F.ctx.chrome.storage.local.set({ vrmTiersParcours: { etat: 'marche', tabId: 77, fermer: true, code: 't3', maj: Date.now() } });
    await F.ctx.tiersAccorder();
    const p9 = await lp(F);
    ok(p9 && p9.etat === 'arrete' && x.fermes.includes(77), 'I · un parcours d’avant continue (onglet de fond pas refermé) : ' + JSON.stringify([p9, x.fermes]));
    // Éteint (SON choix) : plus rien reçu.
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'eteint' }, { id: 'x' });
    const r9 = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000002', tx: '9100000002', items: ['8100000002'], devise: 'EUR', nb: 1 }] }, kops(45));
    ok(r9 && r9.ok === false, 'I · « Éteint » reçoit encore : ' + JSON.stringify(r9));
  }
  return ko;
}

// ── R : LIRE PAR REQUÊTES (5.700, 18 déc.) — la VRAIE tiers-forme.js dans une fausse page kops.gg (vm), le VRAI fond ──────
// Julien : « faut pas que ça prenne le contrôle comme ça. Faut que ça soit fait avec des requêtes ». La page demande la
// première page des Achats et des Messages (formes MESURÉES le 18 déc.) ; la réponse dit `has_more` + `next_cursor` ⇒ la
// page SUIVANTE est demandée par la MÊME requête (mêmes en-têtes que la page, GET, domaine de l'outil) avec `cursor`, une à
// la fois ; un refus (401) arrête tout ; jamais un POST, jamais une adresse hors de la liste blanche ; les conversations
// arrivent dans `harvest_{compte VRM}_messages_tiers_t3`, l'état de l'ARTICLE n'est jamais le statut, les totaux sont dits.
const ORDRE = (i) => ({ transaction_id: 9200000000 + i, item_id: 8200000000 + i, title: 'Commande banc ' + i, status: i % 2 ? 'not_sent' : undefined,
  item: { id: 8200000000 + i, status: 'Très bon état' }, account: { username: 'acheteur_banc_un', vinted_user_id: 41000001 } });
const CONV = (i, compte) => ({ id: 7300000000 + i, account_id: '00000000-0000-4000-8000-00000000000' + (compte === 'acheteur_banc_un' ? '1' : '2'), account_username: compte,
  description: 'Message banc ' + i, unread: i % 2 === 0, updated_at: '2026-12-1' + (i % 9) + 'T10:00:00Z', item_count: 1, seller_id: 5100000000 + i, seller_login: 'vendeur_banc_' + i,
  opposite_user: { id: 5100000000 + i, login: 'vendeur_banc_' + i, photo: { url: 'https://images.banc.invalid/u' + i + '.jpg' } }, item_photos: [{ url: 'https://images.banc.invalid/c' + i + '.jpg' }], stage: 'post_purchase' });
function pageRequetes(dir, { refus = false } = {}) {
  const posts = [], ecoutes = [], envoisRelais = [], appels = [];
  const repDe = (u, init) => {
    const url = new URL(String(u));
    appels.push({ url: url.pathname + url.search, methode: String((init && init.method) || 'GET'), auth: (init && init.headers && init.headers.Authorization) || '' });
    let corps = {}, status = 200;
    if (url.pathname === '/api/buying/orders/scroll') {
      const c = url.searchParams.get('cursor');
      if (!c) corps = { items: [1, 2, 3].map(ORDRE), next_cursor: 'curseur-a', has_more: true, total: 7, counts: { all: 7 } };
      else if (c === 'curseur-a') { if (refus) status = 401; corps = { items: [4, 5].map(ORDRE), next_cursor: 'curseur-b', has_more: true }; }
      else if (c === 'curseur-b') corps = { items: [6, 7].map(ORDRE), next_cursor: '', has_more: false };
    } else if (url.pathname === '/api/buying/inbox/scroll') {
      corps = { items: [CONV(1, 'acheteur_banc_un'), CONV(2, 'acheteur_banc_deux'), CONV(3, 'acheteur_banc_un')], next_cursor: 'm-1', has_more: url.searchParams.get('cursor') !== 'm-1' };
      if (url.searchParams.get('cursor') === 'm-1') corps.items = [CONV(4, 'acheteur_banc_deux')];
    } else if (url.pathname === '/api/buying/accounts/org/scroll') corps = { items: [{ id: '00000000-0000-4000-8000-000000000001', vinted_user_id: '41000001', username: 'acheteur_banc_un', email: 'un@banc.invalid' }, { id: '00000000-0000-4000-8000-000000000002', vinted_user_id: '41000002', username: 'acheteur_banc_deux' }], has_more: false };
    const texte = JSON.stringify(corps);
    const o = { ok: status === 200, status, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o;
  };
  const win = {
    location: new URL('https://kops.gg/purchases'),
    fetch: async (u, init) => repDe(u, init),
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); },
  };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, Date, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, ctx, posts, envoisRelais, appels };
}
async function jugerRequetes(ext) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const ENTETES = { headers: { Authorization: 'Bearer jeton.banc.kops' }, credentials: 'include' };
  const P = pageRequetes(ext);
  // La PAGE fait ses requêtes (premières pages) — un POST de la page n'est jamais rejoué.
  await P.win.fetch('https://api.kops.gg/api/buying/accounts/org/scroll?limit=50', ENTETES);
  await P.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50', ENTETES);
  await P.win.fetch('https://api.kops.gg/api/buying/inbox/scroll?limit=50', ENTETES);
  await P.win.fetch('https://api.kops.gg/api/user/abc/feed', { method: 'POST', headers: { Authorization: 'Bearer jeton.banc.kops' }, body: '{}' });
  const t0 = Date.now();
  while (Date.now() - t0 < 25000 && P.appels.filter((a) => /cursor=/.test(a.url)).length < 3) await attendre(200);
  // 30 déc. (`kopstout2`) : 6 à 12 s après la première lecture, VRM demande aussi les autres listes mesurées que la page n'a pas lues
  // (ici ses comptes `/api/buying/accounts`) — une PREMIÈRE page, comptée dans le budget. On attend qu'elles soient passées.
  while (Date.now() - t0 < 30000 && !(Date.now() - t0 > 17000 && P.ctx.__vrmTiersLecture && P.ctx.__vrmTiersLecture().file === 0)) await attendre(200);
  await attendre(300);
  const premieres = P.appels.slice(4).filter((a) => !/cursor=/.test(a.url));
  ok(premieres.every((a) => a.methode === 'GET' && a.auth === 'Bearer jeton.banc.kops' && /^\/api\/buying\/accounts$/.test(a.url)), 'R · une première page demandée par VRM hors des listes mesurées non lues : ' + JSON.stringify(premieres));
  const rej = P.appels.slice(4).filter((a) => /cursor=/.test(a.url));
  ok(rej.length === 3 && rej.every((a) => a.methode === 'GET' && a.auth === 'Bearer jeton.banc.kops' && /^\/api\/buying\/(?:orders|inbox)\/scroll\?/.test(a.url)), 'R · les pages suivantes ne sont pas demandées par la MÊME requête (GET, mêmes en-têtes, liste blanche) : ' + JSON.stringify(rej));
  ok(rej.some((a) => /orders\/scroll\?limit=50&cursor=curseur-a$/.test(a.url)) && rej.some((a) => /cursor=curseur-b/.test(a.url)) && rej.some((a) => /inbox\/scroll\?limit=50&cursor=m-1/.test(a.url)), 'R · le curseur (mesuré : `cursor`) n’est pas suivi jusqu’au bout : ' + JSON.stringify(rej.map((a) => a.url)));
  ok(!P.appels.some((a) => a.methode !== 'GET' && P.appels.indexOf(a) >= 4), 'R · un POST rejoué');
  ok(!P.appels.some((a, i) => i >= 4 && /feed|auth|refresh/.test(a.url)), 'R · une adresse hors liste blanche rejouée');
  const st = P.ctx.__vrmTiersLecture && P.ctx.__vrmTiersLecture();
  // 5.785 (`botstout`, règle du 19 déc. « lire jusqu'au bout ») : le budget ne compte que les PREMIÈRES pages ; les pages
  // suivantes d'une liste commencée sont hors budget (audit-bots-tout-lire A : 70 pages).
  ok(st && st.rejouees === 3 + premieres.length && st.budget === 60 - premieres.length && st.file === 0, 'R · les pages suivantes entament le budget des premières pages : ' + JSON.stringify(st));
  // Rien de l'écran : la page ne bouge pas (l'adresse reste la même, aucun clic possible : tiers-forme.js n'a pas de document).
  ok(String(P.win.location.href) === 'https://kops.gg/purchases', 'R · la page de l’outil a changé d’adresse');
  // Le fond range : achats (7, statut jamais « Très bon état »), comptes (2), conversations (4, par compte).
  const store = SESSION();
  const onglets = [{ id: 41, url: 'https://kops.gg/purchases', status: 'complete' }];
  const F = faireFond({ src: path.join(ext, 'background.js'), permis: () => true, permisAccorde: true, store, onglets });
  F.x = equiper(F, onglets);
  const enr = []; F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); }; F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr; F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
  const dits = [];
  const send0 = F.ctx.chrome.tabs.sendMessage;
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'totaux') dits.push({ id, m: JSON.parse(JSON.stringify(m)) }); return send0(id, m, cb); };
  await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  for (const m of P.envoisRelais) if (['achats', 'discussions'].includes(m.action)) await F.envoyer(m, SENDER);
  await attendre(80);
  const L = F.lignes[LIGNE] || {};
  const A = L.achats || {};
  ok(Object.keys(A).length === 7 && Object.values(A).every((a) => !/bon etat|bon état/i.test(String(a.statut || ''))), 'R · les 7 achats des 3 pages pas rangés, ou l’état de l’ARTICLE pris pour le statut : ' + JSON.stringify(Object.values(A).map((a) => [a.cle, a.statut])));
  ok((A['tx:9200000001'] || {}).statut === 'not_sent', 'R · le statut de la commande (not_sent) perdu : ' + JSON.stringify(A['tx:9200000001']));
  const M = (F.lignes[`harvest_${OWNER}_messages_tiers_t3`] || {}).conversations || {};
  const lm = Object.values(M);
  ok(lm.length === 4 && lm.filter((c) => c.compte === 'acheteur_banc_un').length === 2 && lm.filter((c) => c.compte === 'acheteur_banc_deux').length === 2, 'R · les conversations ne sont pas rangées par compte (4 attendues) : ' + JSON.stringify(lm.map((c) => [c.id, c.compte])));
  const c1 = M['7300000001'] || {};
  ok(c1.autre === 'vendeur_banc_1' && c1.texte === 'Message banc 1' && c1.nonLu === false && c1.maj === '2026-12-11T10:00:00.000Z' && c1.photo === 'https://images.banc.invalid/c1.jpg', 'R · une conversation perd son interlocuteur, son aperçu, sa date ou sa photo : ' + JSON.stringify(c1));
  ok(!/un@banc\.invalid|jeton\.banc\.kops/.test(JSON.stringify(M)), 'R · un e-mail ou un jeton dans les conversations');
  const dt = dits.filter((d) => d.id === 41).map((d) => d.m.totaux).pop() || {};
  ok(dt.achats === 7 && dt.comptes === 2 && dt.conversations === 4, 'R · les totaux dits au robot (« Lu dans Kops : 2 comptes · 4 conversations · 7 achats ») sont faux : ' + JSON.stringify(dits.map((d) => d.m.totaux)));
  // Lecture de la ligne des conversations RATÉE ⇒ rien écrit, totaux « pas su ».
  {
    const F2 = faireFond({ src: path.join(ext, 'background.js'), permis: () => true, permisAccorde: true, store: SESSION(), onglets, lectureKO: (u) => /messages_tiers/.test(u) });
    F2.x = equiper(F2, onglets);
    const enr2 = []; F2.ctx.chrome.scripting.registerContentScripts = async (l) => { enr2.push(...l); }; F2.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr2; F2.ctx.chrome.scripting.unregisterContentScripts = async () => {};
    const d2 = []; const s2 = F2.ctx.chrome.tabs.sendMessage; F2.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'totaux') d2.push(m.totaux); return s2(id, m, cb); };
    await F2.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
    for (const m of P.envoisRelais) if (m.action === 'discussions') await F2.envoyer(m, SENDER);
    await attendre(50);
    ok(!F2.lignes[`harvest_${OWNER}_messages_tiers_t3`] && d2.length && d2.every((t) => t.conversations === null), 'R · lecture ratée : conversations écrites quand même, ou « pas su » dit comme un nombre : ' + JSON.stringify([Object.keys(F2.lignes), d2]));
  }
  // Un refus (401) ARRÊTE la lecture : la page suivante n'est plus demandée, aucun renouvellement de session.
  {
    const P3 = pageRequetes(ext, { refus: true });
    await P3.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50', ENTETES);
    const t1 = Date.now(); while (Date.now() - t1 < 12000 && P3.appels.length < 2) await attendre(200);
    await attendre(5000);
    const st3 = P3.ctx.__vrmTiersLecture();
    ok(P3.appels.length === 2 && st3.arret === 'refus-401' && !P3.appels.some((a) => /auth|refresh/.test(a.url)), 'R · un 401 n’arrête pas la lecture : ' + JSON.stringify([P3.appels, st3]));
  }
  return ko;
}

// ── Mutations ──────────────────────────────────────────────────────────────────
const MUTATIONS = [
  ['fond : achat sans identité gardé', 'ext', 'background.js', '    if (!o.tx && !o.items) return null;', "    if (!o.tx && !o.items) o.items = ['0000'];", false],
  ['fond : compte pseudo pas rejoint', 'ext', 'background.js', '  if (c.id && pk && o.comptes[pk]) {', '  if (false) {', false],
  ['fond : prix sûr remplacé par la page', 'ext', 'background.js', '    if (garderMontant && (TIERS_CENTIMES.includes(k) || k === \'montantIncertain\')) continue;\n', '', false],
  ['fond : lecture ratée écrit quand même', 'ext', 'background.js', '    if (!Array.isArray(lu)) {\n      noterDiag(\'tiers_achats_lecture_ratee\');', '    if (!Array.isArray(lu)) lu = [];\n    if (false) {\n      noterDiag(\'tiers_achats_lecture_ratee\');', false],
  ['fond : un complément crée un achat', 'ext', 'background.js', '    if (!rec) continue;\n    let plus = false;', '    if (!rec) { o.achats[c.cle] = { cle: c.cle }; continue; }\n    let plus = false;', false],
  ['page : une vente prise pour un achat', 'ext', 'tiers-forme.js', "    if (RE_VEND.test(role)) return { ecarte: 'vente', tx, items };", '', false],
  ['page : autre devise gardée', 'ext', 'tiers-forme.js', "    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise', tx, items };", '', false],
  ['page : e-mail lu comme pseudo', 'ext', 'tiers-forme.js', "  const pseudoDe = (v) => { const t = txt(v, 40); return RE_PSEUDO.test(t) && !/@/.test(t) ? t : ''; };", "  const pseudoDe = (v) => { const t = txt(v, 40); return t; };", false],
  ['app : achat sans identité montré', 'src', 'kopsCapte.js', '  if (!o.tx && !o.items) return null;\n  o.cle', "  if (!o.tx && !o.items) o.items = ['0000'];\n  o.cle", false],
  ['app : compte dédoublé', 'src', 'comptesAjoutes.js', [['      if (deja) { if (via)', '      if (false) { if (via)'], ['    if (index.has(k)) { if (via', '    if (false) { if (via']], null, false],
  ['app : CSV lu à l’heure UTC', 'src', 'importAchatsCsv.js', 'export function heureParis(an, mois, jour, h = 0, mi = 0, se = 0) {', 'export function heureParis(an, mois, jour, h = 0, mi = 0, se = 0) { return Date.UTC(an, mois - 1, jour, h, mi, se);', false],
  ['fond : adresse pas exacte gardée', 'ext', 'background.js', "function tiersEmail(v) { return typeof v === 'string' && v.length <= 254 && v === v.trim().toLowerCase() && RE_TIERS_EMAIL.test(v) ? v : ''; }", "function tiersEmail(v) { return typeof v === 'string' ? v.trim().toLowerCase().replace(/\\s+/g, '') : ''; }", false],
  ['fond : e-mail du compte jeté', 'ext', 'background.js', "  const em = c.email || (avant && avant.email) || ''; if (em) n.email = em;", '', false],
  ['app : adresse sur deux comptes reliée', 'src', 'kopsCapte.js', '    if (cles.length !== 1) { doubles.push(a); continue; }', '    if (cles.length < 1) { doubles.push(a); continue; }', false],
  ['app : compte à deux adresses relié', 'src', 'kopsCapte.js', '    if (x.adresses.size > 1) { comptesDoubles.push(x.id || x.pseudo); continue; }', '', false],
  ['app : adresse posée remplacée', 'src', 'kopsCapte.js', '    if (out[uid]) continue;                                     // une adresse posée n’est jamais remplacée'.replace('n’est', "n'est"), '', false],
  ['app : adresse pas mise en minuscules', 'src', 'kopsCapte.js', "export const adresseExacte = (v) => { if (typeof v !== 'string') return ''; const t = v.trim().toLowerCase();", "export const adresseExacte = (v) => { if (typeof v !== 'string') return ''; const t = v.trim();", false],
  ['auto : éteint par défaut', 'ext', 'background.js', "return TIERS_MODES.includes(v) ? v : 'ouverture'; } catch (_) { return 'ouverture'; } }", "return TIERS_MODES.includes(v) ? v : 'eteint'; } catch (_) { return 'eteint'; } }", false],
  ['auto : la demande du droit répétée', 'ext', 'background.js', "  if (deja) return { ok: true, rien: 'deja' };", '', false],
  // 5.700 (18 déc.) : lire par REQUÊTES — aucun onglet piloté, la carte d'autorisation là où il est, le robot sans recharger.
  ['requêtes : un parcours encore lancé', 'ext', 'background.js', "  void o; await tiersPilotageArreter(); noterDiag('tiers_pilotage_refuse');\n  return { ok: false, code: 'requetes' };", "  return tiersLancerAvant(o);", false],
  ['requêtes : relecture de fond par onglet', 'ext', 'background.js', 'const TIERS_SANS_PILOTAGE = true;', 'const TIERS_SANS_PILOTAGE = false;', false],
  ['requêtes : vieux parcours pas arrêté', 'ext', 'background.js', "  if (!p || typeof p !== 'object' || p.etat !== 'marche' && p.etat !== 'pause') return;", '  return;', false],
  ['requêtes : pas de badge sur l’icône', 'ext', 'background.js', "  tiersBadge(tabId, true, siteV);", '', false],
  ['requêtes : robot pas injecté sans recharger', 'ext', 'background.js', "      await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['tiers-relais.js', 'vrm-bilan.js', 'vrm-ui.js', 'vrm-accueil.js', 'vrm-capte.js'] });", '', false],
  ['requêtes : page suivante jamais demandée', 'ext', 'tiers-forme.js', '      suivre(url, d);   //', '      void 0;   //', true],
  ['requêtes : un 401 ne stoppe pas', 'ext', 'tiers-forme.js', "        if (!rep || !rep.ok) { lecture.arret = 'refus-' + (rep ? rep.status : 0); break; }", "        if (!rep) { lecture.arret = 'reseau'; break; }", true],
  ['requêtes : les pages suivantes comptées au budget', 'ext', 'tiers-forme.js', 'if (!t.suite) { if (lecture.budget <= 0)', 'if (true) { if (lecture.budget <= 0)', true],
  ['page : état de l’article pris pour le statut', 'ext', 'tiers-forme.js', '  const estEtatArticle = ', '  const estEtatArticle = () => false; const estEtatArticle0 = ', true],
  ['page : liste des comptes pas lue', 'ext', 'tiers-forme.js', "        if (sousComptes && Array.isArray(v) && /^(?:items|data|results|list|rows|entries)$/.test(nk)) { walk(v, cles, prof + 1, true); continue; }", '', true],
  ['fond : conversations écrites sur lecture ratée', 'ext', 'background.js', "    if (!Array.isArray(lu)) {\n      noterDiag('tiers_msgs_lecture_ratee');", "    if (!Array.isArray(lu)) lu = [];\n    if (false) {\n      noterDiag('tiers_msgs_lecture_ratee');", true],
];

(async () => {
  const ext = path.join(RACINE, 'vinted-sync-extension'), src = path.join(RACINE, 'src');
  const sansNav = process.argv.includes('--sans-navigateur');
  if (!fs.existsSync(path.join(src, 'kopsCapte.js'))) { console.log('✗ audit-kops-capte : src/kopsCapte.js absent (rien n’est capté sur l’outil de ses comptes d’achat)'); process.exit(1); }
  let ko;
  try { ko = await juger(ext, src, { navigateur: !sansNav }); } catch (e) { ko = ['exception : ' + (e && e.stack || e)]; }
  if (ko.length) { console.log('✗ audit-kops-capte'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-kops-capte : identité exigée, aucun doublon (achat, compte), aucun secret, lecture ratée = rien écrit, sans onglet Vinted, côté app « via Kops », CSV sans extension, e-mail du compte relié exactement (jamais deux comptes), automatique (droit demandé une fois, visite, relecture de fond 20–40 min, déconnexion dite une fois)' + (sansNav ? '' : ', « Tout lire » seul en fond sans clic interdit, Pause/Arrêter sur sa pastille, reprise, commandes finies pas rouvertes, Annulées parcourues'));
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0, faites = 0;
  for (const [nom, ou, f, a, b, nav] of MUTATIONS) {
    if (nav && sansNav) continue;
    if (process.env.MUTATION && !nom.includes(process.env.MUTATION)) continue;   // MUTATION=« un bout du nom » : une seule
    faites++;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-mut-'));
    try {
      const e2 = path.join(tmp, 'ext'), s2 = path.join(tmp, 'src');
      fs.cpSync(ext, e2, { recursive: true, filter: (x) => !/\.(zip|xpi|png|jpg)$/.test(x) });
      fs.cpSync(src, s2, { recursive: true });
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });   // src importe ../api/_lib
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const cible = path.join(ou === 'ext' ? e2 : s2, f);
      let s = fs.readFileSync(cible, 'utf8');
      const paires = Array.isArray(a) ? a : [[a, b]];
      if (paires.some(([x]) => !s.includes(x))) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      for (const [x, y] of paires) s = s.replace(x, y);
      fs.writeFileSync(cible, s);
      let k; try { k = await juger(e2, s2, { navigateur: nav }); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.some((x) => /Cannot find module/.test(x))) { console.log('  ? mutation « ' + nom + ' » : copie incomplète (' + k[0].slice(0, 100) + ')'); continue; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 100) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === faites ? `✓ ${rouges}/${faites} mutations rouges` : `✗ ${rouges}/${faites} mutations rouges`);
  if (rouges !== faites) process.exit(1);
})().catch((e) => { console.log('✗ audit-kops-capte : ' + (e && e.stack || e)); process.exit(1); });
