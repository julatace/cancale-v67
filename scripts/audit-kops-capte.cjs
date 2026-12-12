#!/usr/bin/env node
process.env.VITE_VRM_BOITE_COLLECTIVE = 'vrm.exemple00@gmail.com';   // (12 déc.) la boîte collective vient de la configuration (adresse d'exemple)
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
    ok((kc.adressesADeclarer({}, [{ adresse: 'vrm.exemple00@gmail.com', id: '1' }]) || []).length === 0, 'J · la boîte collective de VRM déclarée comme une adresse de compte');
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
  if (navigateur) ko.push(...(await jugerNavigateur(ext)));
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
    ok(F.allume && c && c.mode === 'ouverture' && v && v.go === false && v.code === 'mode' && !(F.j.ongletsCrees || []).length && !(await lp(F)) && t && t.rien === 'mode'
      && !F.x.alarmes.some((a) => a.n === 'vrm-tiers-relecture'), 'I · par défaut (rien choisi), la visite lance un parcours ou la relecture de fond est armée : ' + JSON.stringify([c && c.mode, v, t, F.x.alarmes]));
  }
  // I2 · droit donné, mode automatique (SON choix) : la VISITE lance « Tout lire » seul, une fois, en onglet de fond qui se referme.
  {
    const F = await fondAllume(ext);
    const x = F.x;
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'auto' }, { id: 'x' });
    ok(x.alarmes.some((a) => a.n === 'vrm-tiers-relecture' && a.o && a.o.delayInMinutes >= 20 && a.o.delayInMinutes <= 40), 'I · la relecture de fond (20–40 min) n’est pas armée : ' + JSON.stringify(x.alarmes));
    const v1 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    const o1 = (F.j.ongletsOptions || []).slice(-1)[0] || {};
    const p1 = await lp(F);
    ok(v1 && v1.ok && p1 && p1.etat === 'marche' && p1.auto === 'visite' && p1.fermer === true && p1.visiteTab === 41 && o1.active === false, 'I · sa visite ne lance pas « Tout lire » seul en onglet de FOND : ' + JSON.stringify([v1, o1, p1]));
    const v2 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    ok(v2 && v2.go === false && (F.j.ongletsCrees || []).length === 1, 'I · deux parcours à la fois : ' + JSON.stringify(v2));
    // Le point de reprise noté, puis SON « Arrêter » : l'onglet de fond refermé ; pas relancé pendant CETTE visite.
    await F.ctx.chrome.storage.local.set({ vrmTiersParcours: { ...(await lp(F)), etape: 1, onglet: 2, ligne: 3 } });
    await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'arreter' }, { id: 'x' });
    const p2 = await lp(F);
    ok(p2 && p2.etat === 'arrete' && x.fermes.includes(p1.tabId), 'I · « Arrêter » ne referme pas l’onglet de fond : ' + JSON.stringify([p2, x.fermes]));
    const v3 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(41));
    ok(v3 && v3.go === false && v3.code === 'visite', 'I · relancé pendant la visite où il l’a arrêté : ' + JSON.stringify(v3));
    // Une NOUVELLE visite (autre onglet) : reprise au point noté, en fond.
    const v4 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(43));
    const p4 = await lp(F);
    ok(v4 && v4.ok && p4 && p4.etat === 'marche' && p4.etape === 1 && p4.onglet === 2 && p4.ligne === 3 && p4.visiteTab === 43 && ((F.j.ongletsOptions || []).slice(-1)[0] || {}).active === false, 'I · la visite suivante ne reprend pas au point noté : ' + JSON.stringify(p4));
    // Fini ⇒ l'onglet de fond refermé ; pas de nouvelle visite moins de 10 min après.
    const tab4 = p4.tabId;
    const page = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'page' }, { id: 'x', tab: { id: tab4, url: 'https://kops.gg/purchases' } });
    ok(page && page.dedie === true && page.go === true && page.id === 'achats', 'I · l’onglet de fond ne reçoit pas son étape : ' + JSON.stringify(page));
    await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'etapeFinie' }, { id: 'x', tab: { id: tab4, url: 'https://kops.gg/purchases' } });
    await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'etapeFinie' }, { id: 'x', tab: { id: tab4, url: 'https://kops.gg/inbox' } });
    const p5 = await lp(F);
    ok(p5 && p5.etat === 'fini' && x.fermes.includes(tab4), 'I · fini, l’onglet de fond reste ouvert : ' + JSON.stringify([p5, x.fermes]));
    const v6 = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, kops(44));
    ok(v6 && v6.go === false && v6.code === 'recent', 'I · relancé juste après un parcours fini : ' + JSON.stringify(v6));
    // La RELECTURE de fond : jamais quand il a l'outil ouvert ; sinon les Achats seuls, en fond, refermés ; réveil réarmé.
    const tick = (m) => F.ctx.tiersRelectureTick(m);
    const nA = x.alarmes.length;
    const t1 = await tick(Date.now());
    ok(t1 && t1.rien === 'ouvert' && x.alarmes.length > nA, 'I · relecture de fond pendant qu’il utilise l’outil, ou réveil pas réarmé : ' + JSON.stringify(t1));
    x.ouverts.length = 0;
    const nC = (F.j.ongletsCrees || []).length;
    const t2 = await tick(Date.now());
    const p6 = await lp(F);
    ok(t2 && t2.ok && p6 && p6.auto === 'relecture' && JSON.stringify(p6.etapes) === '["achats"]' && p6.fermer === true && (F.j.ongletsCrees || []).length === nC + 1 && ((F.j.ongletsOptions || []).slice(-1)[0] || {}).active === false, 'I · la relecture de fond ne lit pas les Achats en onglet de fond : ' + JSON.stringify([t2, p6]));
    const t3 = await tick(Date.now());
    ok(t3 && t3.rien === 'deja' && (F.j.ongletsCrees || []).length === nC + 1, 'I · deux relectures à la fois : ' + JSON.stringify(t3));
    // Mort (rien depuis 15 min) : refermé, puis relancé.
    const t4 = await tick(Date.now() + 16 * 60 * 1000);
    ok(t4 && t4.ok && x.fermes.includes(p6.tabId) && (F.j.ongletsCrees || []).length === nC + 2, 'I · un onglet de fond mort pas refermé : ' + JSON.stringify(t4));
    // « Seulement quand je l'ouvre » : aucune relecture de fond.
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'ouverture' }, { id: 'x' });
    const t5 = await tick(Date.now() + 60 * 60 * 1000);
    ok(t5 && t5.rien === 'mode', 'I · relecture de fond en mode « Quand je l’ouvre » : ' + JSON.stringify(t5));
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'auto' }, { id: 'x' });
    // DÉCONNECTÉ : dit UNE fois, le parcours arrêté et son onglet refermé ; la relecture attend ; une capture lève l'alerte.
    const p7 = await lp(F);
    await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'deconnecte' }, kops(45));
    await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'deconnecte' }, kops(45));
    const p8 = await lp(F);
    ok(x.notifs.filter((n) => n === 'vrm-tiers-deco').length === 1, 'I · la déconnexion n’est pas dite UNE fois : ' + JSON.stringify(x.notifs));
    ok(p8 && p8.etat === 'arrete' && (p7.etat !== 'marche' || x.fermes.includes(p7.tabId)), 'I · déconnecté, le parcours continue : ' + JSON.stringify(p8));
    const t6 = await tick(Date.now() + 2 * 60 * 60 * 1000);
    ok(t6 && t6.rien === 'deconnecte', 'I · relecture de fond sur une page de connexion : ' + JSON.stringify(t6));
    await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000001', tx: '9100000001', items: ['8100000001'], devise: 'EUR', nb: 1 }] }, kops(45));
    const c2 = await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
    ok(c2 && c2.deco === false, 'I · reconnecté, l’alerte reste : ' + JSON.stringify(c2));
    // Éteint (SON choix) : plus rien reçu, plus de relecture.
    await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'eteint' }, { id: 'x' });
    const r9 = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000002', tx: '9100000002', items: ['8100000002'], devise: 'EUR', nb: 1 }] }, kops(45));
    const t7 = await tick(Date.now() + 3 * 60 * 60 * 1000);
    ok(r9 && r9.ok === false && t7 && t7.rien === 'mode', 'I · « Éteint » reçoit ou relit encore : ' + JSON.stringify([r9, t7]));
  }
  return ko;
}

// ── H : le navigateur (UN seul), fausse kops.gg, « Tout lire » ──────────────────
const ENTETE = `<header><button data-interdit>Acheter</button><button data-interdit>Acheter des comptes</button><button data-interdit>Paramètres d'achat auto</button>
<button data-interdit>Ajouter un compte</button><button data-interdit aria-label=""><svg width="16" height="16"><path d="M1 1h14v14H1z"/></svg></button>
<button data-interdit>↻</button><button data-interdit aria-label="Actualiser le compte">⟳</button><button data-interdit>Exporter</button><button data-interdit>Gérer les groupes</button></header>`;
function pageHtml(chemin) {
  const commun = `<!doctype html><html><head><meta charset="utf-8"><title>banc</title></head><body>${ENTETE}<main></main><script>
  const log = (q, d) => { try { window.__vrmBanc(q, d); } catch (_) {} };
  document.addEventListener('click', (e) => { const x = e.target.closest('[data-interdit]'); if (x) { log('interdit', (x.getAttribute('aria-label') || x.textContent || '').trim()); e.preventDefault(); } }, true);
  const ongletsHtml = (noms, actif) => '<div role="tablist">' + noms.map((n, i) => '<button role="tab" aria-selected="' + (i === actif) + '" data-i="' + i + '">' + n + '</button>').join('') + '<button data-interdit>Acheter des comptes</button></div>';
  const main = document.querySelector('main');`;
  if (chemin === '/accounts') return commun + `
  const NOMS = ['Actifs', 'Tous', 'Quarantaine', 'Inactifs'];
  let actif = 0;
  async function rendre() {
    const d = await (await fetch('https://api.kops.gg/v1/accounts?tab=' + actif)).json();
    main.innerHTML = ongletsHtml(NOMS, actif) + '<table><thead><tr><th>Compte</th><th>E-mail</th><th>État</th><th></th></tr></thead><tbody>' + d.accounts.map((a) =>
      '<tr><td><a href="https://www.vinted.fr/member/' + a.vinted_user_id + '-' + a.login + '">' + a.login + '</a></td><td>' + a.email + '</td><td>' + a.status + '</td><td><button data-interdit aria-label="Supprimer">🗑</button><button data-interdit>↻</button></td></tr>').join('') + '</tbody></table>';
    main.querySelectorAll('[role=tab]').forEach((b) => b.onclick = () => { actif = Number(b.dataset.i); log('onglet', b.textContent); rendre(); });
  }
  rendre();</script></body></html>`;
  if (chemin === '/inbox') return commun + `
  const NOMS = ['acheteur_banc_un', 'acheteur_banc_deux'];
  let actif = 0;
  async function rendre() {
    await (await fetch('https://api.kops.gg/v1/inbox/conversations?account=' + actif)).json();
    main.innerHTML = ongletsHtml(NOMS, actif) + '<ul><li>vendeur_banc · Bonjour</li></ul><textarea></textarea><button data-interdit>Envoyer</button><button data-interdit>Accepter</button><button data-interdit>Refuser</button>';
    main.querySelectorAll('[role=tab]').forEach((b) => b.onclick = () => { actif = Number(b.dataset.i); log('onglet', b.textContent); rendre(); });
  }
  rendre();</script></body></html>`;
  // /purchases : trois onglets, deux pages, une fenêtre par commande.
  return commun + `
  const NOMS = ['Toutes', 'À retirer', 'Terminées', 'Annulées'];
  let actif = 0, page = 1;
  const ligne = (p, i) => {
    const id = p.transaction_id;
    const lienItem = p.item_id && p.transaction_id !== 9100000007 ? '<a href="https://www.vinted.fr/items/' + p.item_id + '-paire">' + p.title + '</a>' : '<span>' + p.title + '</span>';
    const attr = p.transaction_id === 9100000007 ? ' data-transaction-id="9100000007"' : '';
    const ouvrir = id ? '<a href="/purchases/buy-again/' + id + '" data-interdit>Racheter</a> <a href="/purchases/' + id + '" data-ouvrir="' + id + '">Voir</a>' : '';
    const suivi = p.tracking_number ? '<a href="https://www.mondialrelay.fr/suivi-de-colis/?numeroExpedition=' + p.tracking_number + '">' + p.tracking_number + ' ↗</a>' : '';
    return '<tr data-idx="' + i + '"' + attr + '><td><img src="https://images.banc.invalid/' + (id || 'x') + '.jpg"></td><td>' + lienItem + '</td><td>' + String(p.price.amount).replace('.', ',') + ' €</td><td>' + (p.status || '') + (p.transaction_id === 9100000001 ? ' Dépassé' : '') + '</td><td>' + suivi + '</td><td>' + ouvrir + '</td><td class="cel">' + (id ? 'ouvrir' : 'détail') + '</td></tr>';
  };
  async function rendre() {
    const d = await (await fetch('https://api.kops.gg/v1/purchases?page=' + page + '&tab=' + actif)).json();
    let L = d.purchases.filter((p) => !p.role || p.role === 'buyer').filter((p) => !p.price || p.price.currency_code === 'EUR');
    if (actif === 1) L = L.filter((p) => /retirer/.test(p.status || ''));
    if (actif === 2) L = L.filter((p) => /Termin/.test(p.status || ''));
    if (actif === 3) L = L.filter((p) => /Annul/.test(p.status || ''));
    main.innerHTML = ongletsHtml(NOMS, actif) + '<table><thead><tr><th>Photo</th><th>Article</th><th>Prix</th><th>Statut</th><th>Suivi</th><th></th><th></th></tr></thead><tbody>' + L.map(ligne).join('') + '</tbody></table>'
      + (d.next && actif === 0 ? '<button data-suivant>Suivant</button>' : '');
    main.querySelectorAll('[role=tab]').forEach((b) => b.onclick = () => { actif = Number(b.dataset.i); page = 1; log('onglet', b.textContent); rendre(); });
    const s = main.querySelector('[data-suivant]'); if (s) s.onclick = () => { page = 2; log('suivant', '2'); rendre(); };
    main.querySelectorAll('a[data-ouvrir]').forEach((a) => a.onclick = (e) => { e.preventDefault(); ouvrir(a.dataset.ouvrir, a.closest('tr')); });
    main.querySelectorAll('tbody tr').forEach((tr) => tr.onclick = (e) => { if (e.target.closest('a,button')) return; const a = tr.querySelector('a[data-ouvrir]'); ouvrir(a ? a.dataset.ouvrir : '', tr); });
  }
  async function ouvrir(id, tr) {
    log('ouvert', { id, onglet: actif, page, idx: Number(tr.dataset.idx) });
    let p = {}; if (id) p = (await (await fetch('https://api.kops.gg/v1/purchases/' + id)).json()).order || {};
    const dlg = document.createElement('div'); dlg.setAttribute('role', 'dialog');
    dlg.innerHTML = '<div role="tablist"><button role="tab">Suivi du colis</button><button role="tab">Détails du produit</button></div>'
      + (id === '9100000001' ? '<p>Code de retrait : AB12CD</p><a href="https://www.vinted.fr/items/8100000001-paire">Paire banc A</a>' : '<p>Une commande</p>')
      + '<button data-interdit>Envoyer un message</button><button data-interdit>Accepter</button><button data-interdit>Supprimer</button><button>Fermer</button>';
    dlg.querySelectorAll('button').forEach((b) => { if (b.textContent === 'Fermer') b.onclick = () => dlg.remove(); else if (b.getAttribute('role') === 'tab') b.onclick = () => log('detail', b.textContent); });
    document.body.appendChild(dlg);
  }
  rendre();</script></body></html>`;
}

async function jugerNavigateur(ext) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  try { require('./bancs/_porte-banc.cjs'); } catch (_) {}
  const { chromium } = require('playwright');
  const F = await fondAllume(ext);
  await F.envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'mode', mode: 'auto' }, { id: 'x' });   // 5.581 : « Automatique » = SON choix
  // Deux onglets dans UN navigateur : SA page de l'outil (onglet 55) et l'onglet de FOND ouvert par le fond.
  const tabDe = new Map();
  const journal = [];
  let phase = 'visite';
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const ctxN = await nav.newContext({ viewport: { width: 1280, height: 900 } });
    await ctxN.exposeBinding('__vrmEnvoyer', async ({ page: pg }, m, href) => { const TAB = tabDe.get(pg); try { return JSON.parse(JSON.stringify((await F.envoyer(m, { id: 'x', tab: { id: TAB, url: href }, frameId: 0, url: href })) || null)); } catch (e) { return null; } });
    await ctxN.exposeBinding('__vrmBanc', ({ page: pg }, q, d) => { journal.push({ q, d, tab: tabDe.get(pg), phase }); });
    await ctxN.route(/^https:\/\/api\.kops\.gg\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(REPONSES(r.request().url())) }));
    await ctxN.route(/^https:\/\/images\.banc\.invalid\//, (r) => r.fulfill({ status: 200, contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAAAAACw=', 'base64') }));
    await ctxN.route(/^https:\/\/(www\.)?(kops\.gg|vinted\.fr|mondialrelay\.fr)\//, (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'kops.gg') { journal.push({ q: 'sortie', d: u.href, phase }); return r.fulfill({ status: 204, body: '' }); }
      const c = u.pathname.replace(/\/+$/, '') || '/purchases';
      if (/buy|auto|setting/.test(c)) journal.push({ q: 'interdit', d: c, phase });
      return r.fulfill({ status: 200, contentType: 'text/html', body: pageHtml(['/accounts', '/inbox'].includes(c) ? c : '/purchases') });
    });
    const CODE = ['vrm-ui.js', 'tiers-forme.js', 'tiers-relais.js', 'tiers-parcours.js'].map((f) => lire(ext, f));
    await ctxN.addInitScript(({ CODE }) => {
      // Le temps accéléré (le rythme 1–4 s devient 20–80 ms) : le banc juge l'ORDRE et les CLICS, pas l'attente.
      const st = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => st(f, Math.max(0, Math.round((ms || 0) / 50)), ...a);
      const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => si(f, Math.max(50, Math.round((ms || 0) / 10)), ...a);
      window.chrome = window.chrome || {};
      window.chrome.runtime = { id: 'x', lastError: null, sendMessage: (m, cb) => { const p = window.__vrmEnvoyer(m, location.href); p.then((r) => { if (cb) cb(r); }, () => { if (cb) cb(null); }); } };
      for (const c of CODE) { try { (0, eval)(c); } catch (e) { console.error('banc', e); } }
    }, { CODE });
    const pageA = await ctxN.newPage(); tabDe.set(pageA, 55);
    pageA.on('pageerror', (e) => journal.push({ q: 'erreur', d: String(e && e.message) }));
    const lp = () => F.ctx.chrome.storage.local.get('vrmTiersParcours').then((o) => o.vrmTiersParcours || null);
    const jusqua = async (f, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await attendre(25); } return false; };

    // 1. SA page de l'outil (pas l'onglet dédié) : la capture tourne, la pastille est posée, et « Tout lire » part SEUL
    //    (« ca doit etre automatique ») dans un onglet de FOND non actif.
    await pageA.goto('https://kops.gg/purchases');
    ok(await jusqua(async () => (await pageA.$('[data-vrm-parcours="pastille"]')) != null, 10000), 'H · pas de pastille VRM sur l’outil');
    ok(await jusqua(async () => F.lignes[LIGNE] && F.lignes[LIGNE].achats && F.lignes[LIGNE].achats['tx:9100000001'], 10000), 'H · la page ordinaire n’a rien rangé');
    ok(await jusqua(async () => (F.j.ongletsCrees || []).length > 0, 8000), 'H · sa visite n’a pas lancé « Tout lire » seul');
    const cree = (F.j.ongletsCrees || []).slice(-1)[0] || {};
    ok(((F.j.ongletsOptions || []).slice(-1)[0] || {}).active === false, 'H · « Tout lire » de la visite a pris le premier plan : ' + JSON.stringify((F.j.ongletsOptions || []).slice(-1)[0]));
    const pageB = await ctxN.newPage(); tabDe.set(pageB, cree.id);
    pageB.on('pageerror', (e) => journal.push({ q: 'erreur', d: String(e && e.message) }));
    phase = 'avant';
    await pageB.goto(cree.url || 'https://kops.gg/accounts');
    // 2. Pendant la lecture de fond, SA pastille montre Pause et Arrêter ; il arrête au milieu des Achats.
    const arrete = await jusqua(async () => { const p = await lp(); return p && p.etape === 1 && (p.lus || 0) >= 1; });
    ok(arrete, 'H · le parcours n’a ouvert aucune commande aux Achats : ' + JSON.stringify(await lp()));
    ok(await jusqua(async () => (await pageA.$('[data-vrm-pastille="arreter"]')) != null && (await pageA.$('[data-vrm-pastille="pause"]')) != null, 8000), 'H · sa pastille ne montre pas Pause / Arrêter pendant la lecture de fond');
    await pageA.click('[data-vrm-pastille="arreter"]');
    ok(await jusqua(async () => { const p = await lp(); return p && p.etat === 'arrete'; }, 5000), 'H · « Arrêter » de la pastille pas tenu');
    const auStop = await lp();
    ok(F.x.fermes.includes(cree.id), 'H · l’onglet de fond pas refermé à « Arrêter »');
    const nClicsStop = journal.filter((x) => x.q !== 'erreur').length;
    await attendre(300);
    ok(journal.filter((x) => x.q === 'ouvert' || x.q === 'onglet' || x.q === 'detail').length <= nClicsStop, 'H · un clic après « Arrêter »');
    // 3. SA reprise (panneau) : au point noté.
    phase = 'apres';
    const rp = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'reprendre' }, { id: 'x' });
    ok(rp && rp.ok && rp.parcours && rp.parcours.etape === 1 && rp.parcours.ligne === auStop.ligne, 'H · la reprise ne garde pas l’étape ou la rangée : ' + JSON.stringify(rp));
    const cree2 = (F.j.ongletsCrees || []).slice(-1)[0] || {};
    tabDe.set(pageB, rp && rp.parcours ? rp.parcours.tabId : cree2.id);
    await pageB.goto(cree2.url || 'https://kops.gg/purchases');
    ok(await jusqua(async () => { const p = await lp(); return p && p.etat === 'fini'; }, 90000), 'H · le parcours n’a pas fini : ' + JSON.stringify(await lp()));
    await attendre(300);
    // 4. Déconnecté de l'outil (page de connexion) : rien n'est cliqué, il est prévenu UNE fois.
    phase = 'connexion';
    await pageA.goto('https://kops.gg/login');
    ok(await jusqua(async () => F.x.notifs.includes('vrm-tiers-deco'), 8000), 'H · la page de connexion n’est pas dite : ' + JSON.stringify(F.x.notifs));
    await attendre(400);
    ok(!journal.some((x) => x.phase === 'connexion' && ['ouvert', 'onglet', 'detail', 'suivant'].includes(x.q)), 'H · un clic sur la page de connexion');
    // Jugements.
    const interdits = journal.filter((x) => x.q === 'interdit' || x.q === 'sortie');
    ok(interdits.length === 0, 'H · bouton INTERDIT cliqué ou lien hors de l’outil suivi : ' + JSON.stringify(interdits));
    ok(!journal.some((x) => x.q === 'erreur'), 'H · erreur de page : ' + JSON.stringify(journal.filter((x) => x.q === 'erreur')));
    const ouverts = journal.filter((x) => x.q === 'ouvert');
    const ongletsVus = new Set(journal.filter((x) => x.q === 'onglet').map((x) => x.d));
    ok(['Tous', 'Quarantaine', 'Inactifs', 'À retirer', 'Terminées', 'Annulées', 'acheteur_banc_deux'].every((o) => ongletsVus.has(o)), 'H · un onglet pas parcouru : ' + JSON.stringify([...ongletsVus]));
    ok(journal.some((x) => x.q === 'suivant'), 'H · la page suivante pas lue');
    ok(journal.some((x) => x.q === 'detail' && /Suivi du colis/.test(x.d)) && journal.some((x) => x.q === 'detail' && /Détails du produit/.test(x.d)), 'H · « Suivi du colis » / « Détails du produit » pas ouverts');
    ok(!ouverts.some((x) => x.d && x.d.id === '9100000006'), 'H · une commande finie et complète a été rouverte : ' + JSON.stringify(ouverts.filter((x) => x.d && x.d.id === '9100000006')));
    ok(ouverts.some((x) => x.d && x.d.id === '9100000007' && x.d.page === 2), 'H · la commande de la page 2 pas ouverte : ' + JSON.stringify(ouverts.map((x) => x.d)));
    // La reprise : rien d'ouvert à nouveau AVANT le point noté (même onglet, même page).
    const repris = ouverts.filter((x) => x.phase === 'apres' && x.d && x.d.onglet === (auStop.onglet || 0) && x.d.page === (auStop.page || 0) + 1 && x.d.idx < (auStop.ligne || 0));
    ok(auStop && (auStop.ligne || 0) >= 1 && repris.length === 0, 'H · la reprise rouvre ce qui était fait : ' + JSON.stringify({ auStop, repris }));
    // Ce que la page affichée a rangé (identité) ; « à relier » compté ; comptes par identifiant.
    const L = F.lignes[LIGNE] || {};
    const a7 = (L.achats || {})['tx:9100000007'] || {};
    ok(a7.tx === '9100000007', 'H · la rangée à identité data-* pas rangée');
    const a1 = (L.achats || {})['tx:9100000001'] || {};
    ok(a1.codeRetrait === 'AB12CD' && a1.prixC === 2563 && !a1.montantIncertain, 'H · fenêtre de commande ou prix sûr : ' + JSON.stringify(a1));
    ok(Object.keys(L.achats || {}).every((k) => /^(tx|item):\d+$/.test(k)) && !(L.achats || {})['tx:9100000004'] && !(L.achats || {})['tx:9100000005'], 'H · un achat sans identité, une vente ou une autre devise rangés : ' + JSON.stringify(Object.keys(L.achats || {})));
    ok(L.ecartes && L.ecartes['sans-identite'] >= 1, 'H · la rangée sans identité n’est pas comptée « à relier » : ' + JSON.stringify(L.ecartes));
    ok(JSON.stringify(Object.keys(L.comptes || {}).sort()) === JSON.stringify(['id:41000001', 'id:41000002']), 'H · comptes ≠ un par identifiant : ' + JSON.stringify(L.comptes));
    ok(SECRETS.every((s) => !JSON.stringify(F.lignes).includes(s) && !JSON.stringify(F.store).includes(s)), 'H · un secret rangé : ' + SECRETS.filter((s) => JSON.stringify(F.lignes).includes(s) || JSON.stringify(F.store).includes(s)).join(', '));
    ok(F.j.vinted.length === 0, 'H · une requête à Vinted pendant le parcours');
  } finally { await nav.close(); }
  return ko;
}

// ── Mutations ──────────────────────────────────────────────────────────────────
const MUTATIONS = [
  ['fond : achat sans identité gardé', 'ext', 'background.js', '    if (!o.tx && !o.items) return null;', "    if (!o.tx && !o.items) o.items = ['0000'];", false],
  ['fond : compte pseudo pas rejoint', 'ext', 'background.js', '  if (c.id && pk && o.comptes[pk]) {', '  if (false) {', false],
  ['fond : prix sûr remplacé par la page', 'ext', 'background.js', '    if (garderMontant && (TIERS_CENTIMES.includes(k) || k === \'montantIncertain\')) continue;\n', '', false],
  ['fond : lecture ratée écrit quand même', 'ext', 'background.js', '    if (!Array.isArray(lu)) {\n      noterDiag(\'tiers_achats_lecture_ratee\');', '    if (!Array.isArray(lu)) lu = [];\n    if (false) {\n      noterDiag(\'tiers_achats_lecture_ratee\');', false],
  ['fond : un complément crée un achat', 'ext', 'background.js', '    if (!rec) continue;\n    for (const f of', '    if (!rec) { o.achats[c.cle] = { cle: c.cle }; change = true; continue; }\n    for (const f of', false],
  ['page : une vente prise pour un achat', 'ext', 'tiers-forme.js', "    if (RE_VEND.test(role)) return { ecarte: 'vente' };", '', false],
  ['page : autre devise gardée', 'ext', 'tiers-forme.js', "    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise' };", '', false],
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
  // 5.581 (8 déc.) : le parcours automatique par défaut (Kops resté en squelette) ; la visite qui ignore le mode.
  ['auto : parcours par défaut', 'ext', 'background.js', "return TIERS_MODES.includes(v) ? v : 'ouverture'; } catch (_) { return 'ouverture'; } }", "return TIERS_MODES.includes(v) ? v : 'auto'; } catch (_) { return 'auto'; } }", false],
  ['auto : la visite lance sans SON choix', 'ext', 'background.js', "    if (modeVisite !== 'auto') return { ok: true, go: false, code: 'mode' };", '', false],
  ['auto : la demande du droit répétée', 'ext', 'background.js', "  if (deja) return { ok: true, rien: 'deja' };", '', false],
  // (5.578, vtools-mails-recus) la visite passe aussi l'outil de SON onglet (t3 ou t2) : l'ancre suit, la mutation est la même.
  ['auto : la visite au premier plan', 'ext', 'background.js', "actif: false, fermer: true, auto: 'visite', visiteTab: tab, code: codeVisite });", "actif: true, fermer: true, auto: 'visite', visiteTab: tab, code: codeVisite });", false],
  ['auto : relancé dans la même visite', 'ext', 'background.js', "    if (p && p.visiteTab === tab) return { ok: true, go: false, code: 'visite' };", '', false],
  ['auto : relecture pendant qu’il utilise l’outil', 'ext', 'background.js', "  if (Array.isArray(ouverts) && ouverts.length) return { ok: true, rien: 'ouvert' };", '', false],
  ['auto : deux lectures à la fois', 'ext', 'background.js', "  if (tiersVivantFrais(p, maintenant)) return { ok: true, rien: 'deja' };", '', false],
  ['auto : onglet de fond jamais refermé', 'ext', 'background.js', "async function tiersFermerOnglet(p) { if (p && p.fermer && p.tabId != null) {", 'async function tiersFermerOnglet(p) { if (false) {', false],
  ['auto : déconnexion redite', 'ext', 'background.js', '    if (!dit && (await tiersJeLis(codeDeco))) { await tiersNotifier(TIERS_NOTIF_DECO', '    if ((await tiersJeLis(codeDeco))) { await tiersNotifier(TIERS_NOTIF_DECO', false],
  ['auto : relecture sur la page de connexion', 'ext', 'background.js', "  if (d) return { ok: true, rien: 'deconnecte' };", '', false],
  ['auto : relecture en mode « quand je l’ouvre »', 'ext', 'background.js', "  if ((await tiersMode()) !== 'auto') return { ok: true, rien: 'mode' };", '', false],
  ['parcours : pas de lecture à la visite', 'ext', 'tiers-parcours.js', "    await demander('visite');", '', true],
  ['parcours : clics sur la page de connexion', 'ext', 'tiers-parcours.js', "    if (pageConnexion()) { arret = true; await demander('deconnecte'); return; }", '', true],
  ['parcours : onglet d’action cliqué', 'ext', 'tiers-parcours.js', "  const INTERDIT_ONGLET = /acheter|", '  const INTERDIT_ONGLET = /$^|', true],
  ['parcours : lien d’action d’une rangée suivi', 'ext', 'tiers-parcours.js', ' && !RE_CHEMIN_ACTION.test(u.pathname + u.search)', '', true],
  ['parcours : reprise depuis le début', 'ext', 'tiers-parcours.js', '    const depuis = reprise && pageI === reprise.page ? reprise.ligne : 0;', '    const depuis = 0; if (reprise && pageI < reprise.page) return;', true],
  ['parcours : commande finie rouverte', 'ext', 'tiers-parcours.js', '      const finie = finies.some((t) => t && texte.includes(t));', '      const finie = false;', true],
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
