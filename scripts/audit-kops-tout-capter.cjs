#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-tout-capter — « on capte également les points relais, enfin, on capte absolument tout de Kops » (21 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Mesuré dans SA ligne (19 déc., ext. 5.693, lecture seule, noms de champs et nombres seulement) : 95 achats lus sur Kops,
// AUCUN avec un point relais, un code de retrait, un prix ou un id d'article — la commande de Kops (`/api/buying/orders/scroll`,
// 55 champs par commande) les porte sous des noms que les listes exactes ne connaissaient pas.
//
// Le VRAI tiers-forme.js + tiers-relais.js (fausse page kops.gg, réponses de la FORME mesurée : `{ items:[…55 champs à plat…],
// has_more, total, counts, accounts:[…] }`), le VRAI background.js (scripts/_fond-vm.cjs), puis les VRAIES règles de l'app
// (src/kopsCapte.js, src/importAchatsCsv.js, src/destinationAchat.js). Toutes les valeurs sont INVENTÉES (dépôt public).
//   P  le point relais en morceaux (nom, rue, code postal, ville, sorte, n° du point, horaires, transporteur) — à plat ET en branche
//   C  le code de retrait, le QR (lien https), le lien et l'étape du suivi, la date limite, la date prévue
//   M  les montants sous des noms voisins (`item_price_eur`, `total_paid_cents`) ; l'id d'article (`items[].item_id`)
//   V  le vendeur : pseudo et identifiant SEULS (jamais son nom, son e-mail)
//   A  `autres` : les autres champs simples gardés ; JAMAIS l'adresse, le nom, le téléphone, l'e-mail de quelqu'un, ni un jeton
//   K  les comptes : pays, actif, nombre de commandes
//   I  identité : une commande sans n° de transaction ni article n'est pas rangée ; une commande sans n° de suivi garde son
//      point mais ne porte AUCUN n° (rien ne peut la relier à un colis du transporteur)
//   F  une relecture PARTIELLE (sans le point) n'efface rien ; une lecture de la ligne ratée ⇒ rien écrit
//   D  app : la destination de l'achat = le point de Kops (source « outil », sorte consigne lue, code postal, ville), par SON n°
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-2222-4333-8444-955566667777';
const LIGNE = `harvest_${OWNER}_achats_tiers_t3`;
const SECRETS = ['Jeanne Banc', 'jeanne@banc.invalid', '0600000000', '12 rue Privée Banc', 'TOKENBANC123', 'Martin Vendeur', 'vendeur@banc.invalid', '48.8566'];

// Une commande de Kops : des dizaines de champs À PLAT (la forme mesurée « items[]:table[55] »), valeurs inventées.
function commande(n, extra = {}) {
  const o = {
    id: `0000000${n}-aaaa-4bbb-8ccc-00000000000${n}`, org_id: '11111111-2222-4333-8444-555555555555', account_id: '22222222-3333-4444-8555-666666666666',
    account_username: 'acheteur_banc_un', transaction_id: 9200000000 + n, conversation_id: 7200000000 + n,
    title: `Article banc ${n}`, size_title: '42', brand: 'MarqueBanc', status: 'ready_for_pickup', status_group: 'ready_for_pickup', status_title: 'Colis disponible au point relais',
    created_at: '2026-12-15T10:00:00Z', shipped_at: '2026-12-16T09:00:00Z', ready_for_pickup_at: '2026-12-18T08:00:00Z', pickup_deadline: '2026-12-25T18:00:00Z', updated_at: '2026-12-18T08:05:00Z',
    estimated_delivery: '2026-12-18', carrier: 'Mondial Relay', tracking_number: `MR 0000 ${n}${n}${n}${n}`, tracking_url: `https://www.mondialrelay.fr/suivi-de-colis/?numeroExpedition=MR0000${n}`,
    tracking_status: 'Disponible au Point Relais', pickup_code: `AB${n}CD${n}`, pickup_qr_url: `https://qr.banc.invalid/MR0000${n}.png`,
    delivery_type: 'locker', pickup_point_name: 'Locker Banc Gare', pickup_point_address: '3 place de la Gare Banc', pickup_point_postal_code: '75010', pickup_point_city: 'Paris',
    pickup_point_id: `FR-0${n}234`, pickup_point_type: 'locker', pickup_point_opening_hours: 'Lun-Dim 06:00-23:00', pickup_point_carrier: 'Mondial Relay',
    item_price_eur: '25.63', total_paid_cents: 2763, buyer_protection_fee: '1.30', shipping_fee: '0.70', currency: 'EUR',
    items: [{ item_id: 8200000000 + n, title: `Article banc ${n}`, photo_url: `https://images.banc.invalid/${n}.jpg` }],
    seller_login: 'vendeur_banc', seller_id: 61000001, seller: { login: 'vendeur_banc', name: 'Martin Vendeur', email: 'vendeur@banc.invalid' },
    shipping_address_name: 'Jeanne Banc', shipping_address_line1: '12 rue Privée Banc', shipping_address_city: 'Banc-sur-Mer', recipient_phone: '0600000000', buyer_email: 'jeanne@banc.invalid',
    address_lat: 48.8566, access_token: 'TOKENBANC123', description: 'Jeanne Banc écrit ici',
    is_bundle: false, item_count: 1, autocop_rule: 'regle_banc', source_feed: 'feed_banc', purchase_latency_ms: 840, kops_score: 7, retry_count: 0, is_phantom: false,
  };
  return Object.assign(o, extra);
}
const C1 = commande(1);
// Une commande en BRANCHE (point dans `shipment.pickup_point`, pas de n° de suivi encore) : le point est gardé, AUCUN n°.
const C2 = commande(2, { tracking_number: undefined, tracking_url: undefined, tracking_status: undefined, pickup_code: undefined, pickup_qr_url: undefined, status: 'paid', status_group: 'preparation', status_title: 'Payée',
  pickup_point_name: undefined, pickup_point_address: undefined, pickup_point_postal_code: undefined, pickup_point_city: undefined, pickup_point_id: undefined, pickup_point_type: undefined, pickup_point_opening_hours: undefined, pickup_point_carrier: undefined,
  delivery_type: 'pickup', shipment: { carrier: 'Relais Colis', pickup_point: { name: 'Tabac Banc', address: { street: '5 avenue Banc', postal_code: '69002', city: 'Lyon' }, type: 'relay', id: 'RC77' } } });
// Une commande SANS identité Vinted (ni transaction, ni article) : jamais rangée, même avec son point.
const C3 = commande(3, { transaction_id: undefined, conversation_id: undefined, items: [{ title: 'Sans identité' }] });
for (const c of [C2, C3]) for (const k of Object.keys(c)) if (c[k] === undefined) delete c[k];
const ACCOUNTS = [{ account_id: '22222222-3333-4444-8555-666666666666', username: 'acheteur_banc_un', country_code: 'fr', photo_url: '', is_active: true, sync_state: 'idle', order_count: 57 }];
const ORDRES = { items: [C1, C2, C3], has_more: false, total: 3, counts: { all: 3, ready_for_pickup: 1 }, accounts: ACCOUNTS };
// Relecture PARTIELLE : la même commande 1, sans aucun champ du point, du code ni du suivi.
const C1_PARTIEL = Object.fromEntries(Object.entries(C1).filter(([k]) => !/^pickup|^delivery|^tracking|^estimated/.test(k)));
let REPONSE = ORDRES;

function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
function pageOutil(dir) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repOf = () => { const texte = JSON.stringify(REPONSE);
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  const win = {
    location: new URL('https://kops.gg/buying/orders'),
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
const SESSION = () => ({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } });
async function fondAllume(dir, { lectureKO = () => false } = {}) {
  const onglets = [{ id: 41, url: 'https://kops.gg/buying/orders', status: 'complete' }];
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: true, store: SESSION(), onglets, lectureKO });
  F.ctx.chrome.notifications = { create: (id, o, cb) => { if (cb) cb(id); }, clear() {}, onClicked: { addListener() {} } };
  F.ctx.chrome.alarms = { create() {}, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
  F.ctx.chrome.tabs.remove = async () => {};
  F.ctx.chrome.action = Object.assign({}, F.ctx.chrome.action, { setBadgeText: (o, cb) => { if (cb) cb(); }, setPopup: (o, cb) => { if (cb) cb(); }, setTitle: (o, cb) => { if (cb) cb(); }, setBadgeBackgroundColor: (o, cb) => { if (cb) cb(); } });
  const enr = [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok) });
}
const SENDER = { id: 'x', tab: { id: 41, url: 'https://kops.gg/buying/orders' }, frameId: 0, url: 'https://kops.gg/buying/orders' };
async function transmettre(F, P, depuis = 0) { for (const m of P.envoisRelais.slice(depuis)) if (m.action === 'achats') await F.envoyer(m, SENDER); return P.envoisRelais.length; }
const URL_ORDRES = 'https://api.kops.gg/api/buying/orders/scroll?limit=50';

async function juger(ext, src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  REPONSE = ORDRES;
  const F = await fondAllume(ext);
  ok(F.allume, 'E · l’outil ne s’allume pas');
  const P = pageOutil(ext);
  await P.win.fetch(URL_ORDRES); await attendre(40);
  let n = await transmettre(F, P);
  const L = F.lignes[LIGNE];
  ok(L && L.type === 'achats_tiers', 'E · aucune ligne achats_tiers rangée : ' + JSON.stringify(Object.keys(F.lignes)));
  if (!L) return ko;
  const A = L.achats || {};
  const a1 = A['tx:9200000001'] || {}, a2 = A['tx:9200000002'] || {};
  // I — identité
  ok(Object.keys(A).length === 2 && a1.cle && a2.cle, 'I · achats rangés ≠ les deux à identité : ' + JSON.stringify(Object.keys(A)));
  ok(!Object.values(A).some((r) => /Sans identité|banc 3/.test(r.titre || '')), 'I · une commande SANS identité est rangée');
  // P — le point, à plat
  ok(a1.point === 'Locker Banc Gare', 'P · nom du point (à plat) perdu : ' + JSON.stringify(a1.point));
  ok(a1.ruePoint === '3 place de la Gare Banc' && a1.cpPoint === '75010' && a1.villePoint === 'Paris', 'P · rue / code postal / ville du point perdus : ' + JSON.stringify([a1.ruePoint, a1.cpPoint, a1.villePoint]));
  ok(a1.adressePoint === '3 place de la Gare Banc, 75010 Paris', 'P · adresse du point ≠ « rue, CP ville » : ' + JSON.stringify(a1.adressePoint));
  ok(a1.typePoint === 'consigne' && a1.livraison === 'consigne', 'P · sorte du point / mode de livraison perdus : ' + JSON.stringify([a1.typePoint, a1.livraison]));
  ok(a1.idPoint === 'FR-01234' && a1.horairesPoint === 'Lun-Dim 06:00-23:00' && a1.transporteurPoint === 'Mondial Relay', 'P · n° / horaires / transporteur du point perdus : ' + JSON.stringify([a1.idPoint, a1.horairesPoint, a1.transporteurPoint]));
  // P — le point, en branche
  ok(a2.point === 'Tabac Banc' && a2.ruePoint === '5 avenue Banc' && a2.cpPoint === '69002' && a2.villePoint === 'Lyon' && a2.typePoint === 'relais' && a2.idPoint === 'RC77', 'P · point en branche (shipment.pickup_point) perdu : ' + JSON.stringify([a2.point, a2.ruePoint, a2.cpPoint, a2.villePoint, a2.typePoint, a2.idPoint]));
  // C — code, QR, suivi, dates
  ok(a1.codeRetrait === 'AB1CD1', 'C · code de retrait perdu : ' + JSON.stringify(a1.codeRetrait));
  ok(a1.qrRetrait === 'https://qr.banc.invalid/MR00001.png', 'C · QR de retrait perdu : ' + JSON.stringify(a1.qrRetrait));
  ok(a1.suivi === 'MR00001111', 'C · n° de suivi pas normalisé (espaces, casse seulement) : ' + JSON.stringify(a1.suivi));
  ok(/^https:\/\/www\.mondialrelay\.fr\//.test(a1.lienSuivi || '') && a1.etapeSuivi === 'Disponible au Point Relais', 'C · lien / étape du suivi perdus : ' + JSON.stringify([a1.lienSuivi, a1.etapeSuivi]));
  ok(/^2026-12-25/.test(a1.limite || '') && /^2026-12-18/.test(a1.prevueLe || '') && /^2026-12-18/.test(a1.disponible || ''), 'C · date limite / prévue / disponible perdues : ' + JSON.stringify([a1.limite, a1.prevueLe, a1.disponible]));
  // M — montants, articles
  ok(a1.prixC === 2563 && a1.totalC === 2763 && !a1.montantIncertain, 'M · prix (item_price_eur) / total (total_paid_cents) perdus ou incertains : ' + JSON.stringify([a1.prixC, a1.totalC, a1.montantIncertain]));
  ok(Array.isArray(a1.items) && a1.items.includes('8200000001'), 'M · id d’article (items[].item_id) perdu : ' + JSON.stringify(a1.items));
  // V — vendeur
  ok(a1.vendeur === 'vendeur_banc' && a1.vendeurId === '61000001', 'V · vendeur (pseudo + id) perdu : ' + JSON.stringify([a1.vendeur, a1.vendeurId]));
  // A — autres, sans rien de personnel
  const au = a1.autres || {};
  ok(au.autocoprule === 'regle_banc' && au.purchaselatencyms === 840 && au.isbundle === false && au.kopsscore === 7, 'A · les autres champs de la commande ne sont pas gardés : ' + JSON.stringify(au));
  const tout = JSON.stringify(F.lignes) + JSON.stringify(F.store || {});
  const fuites = SECRETS.filter((v) => tout.includes(v));
  ok(!fuites.length, 'A · donnée personnelle ou secret rangé : ' + JSON.stringify(fuites));
  ok(!Object.keys(au).some((k) => /address|name$|phone|mail|token|^lat$|description|seller|city|line1/.test(k)), 'A · un champ personnel dans `autres` : ' + JSON.stringify(Object.keys(au)));
  ok(!Object.values(au).some((v) => /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(String(v))), 'A · un identifiant interne (uuid) dans `autres`');
  // I — sans n° de suivi : le point, mais AUCUN n° qui relierait un colis
  ok(!a2.suivi && !a2.codeRetrait && !a2.qrRetrait, 'I · une commande sans n° de suivi porte un n° / code : ' + JSON.stringify([a2.suivi, a2.codeRetrait]));
  // K — comptes
  const cpt = Object.values(L.comptes || {}).find((c) => c.pseudo === 'acheteur_banc_un') || {};
  ok(cpt.pays === 'FR' && cpt.actif === true && cpt.nbCommandes === 57, 'K · pays / actif / nombre de commandes du compte perdus : ' + JSON.stringify(cpt));

  // F — relecture PARTIELLE : rien d'effacé
  REPONSE = { items: [C1_PARTIEL], has_more: false };
  await P.win.fetch(URL_ORDRES); await attendre(40);
  n = await transmettre(F, P, n);
  const b1 = (F.lignes[LIGNE].achats || {})['tx:9200000001'] || {};
  ok(b1.point === 'Locker Banc Gare' && b1.cpPoint === '75010' && b1.codeRetrait === 'AB1CD1' && b1.qrRetrait && b1.typePoint === 'consigne', 'F · une relecture partielle efface le point / le code : ' + JSON.stringify([b1.point, b1.cpPoint, b1.codeRetrait, b1.typePoint]));
  // F — lecture de la ligne ratée ⇒ rien écrit
  REPONSE = ORDRES;
  const F2 = await fondAllume(ext, { lectureKO: () => true });
  const P2 = pageOutil(ext);
  await P2.win.fetch(URL_ORDRES); await attendre(40);
  await transmettre(F2, P2);
  ok(!F2.lignes[LIGNE], 'F · lecture de la ligne ratée et pourtant écrite');
  // E — l'ENVELOPPE d'une page (`{ items: [commandes à item_id à plat], has_more }`) n'est jamais un achat : chaque commande
  // est rangée sous SON n° de transaction, aucune clé « item: » faite de la liste des commandes.
  REPONSE = { items: [1, 2, 3].map((i) => ({ transaction_id: 9300000000 + i, item_id: 8300000000 + i, title: 'Enveloppe banc ' + i })), has_more: false };
  const F3 = await fondAllume(ext);
  const P3 = pageOutil(ext);
  await P3.win.fetch(URL_ORDRES); await attendre(40);
  await transmettre(F3, P3);
  const A3 = Object.keys(((F3.lignes[LIGNE] || {}).achats) || {});
  ok(A3.length === 3 && A3.every((k) => /^tx:93000000\d\d$/.test(k)), 'E · l’enveloppe de la page prise pour un achat (items[] de commandes) : ' + JSON.stringify(A3));

  // D — l'app : recCapte → commandeDeRec → destinationAchat
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?' + Date.now() + Math.random());
  const K = await imp('kopsCapte.js'), I = await imp('importAchatsCsv.js'), D = await imp('destinationAchat.js');
  const r1 = K.recCapte(a1, 'kops'), r2 = K.recCapte(a2, 'kops');
  ok(r1 && r1.cpPoint === '75010' && r1.typePoint === 'consigne' && r1.vendeur === 'vendeur_banc' && r1.autres && r1.autres.autocoprule === 'regle_banc' && r1.qrRetrait, 'D · l’app (recCapte) jette le point en morceaux / le vendeur / les autres : ' + JSON.stringify(r1 && [r1.cpPoint, r1.typePoint, r1.vendeur]));
  const o1 = r1 && I.commandeDeRec ? I.commandeDeRec(r1) : {}, o2 = r2 && I.commandeDeRec ? I.commandeDeRec(r2) : {};
  ok(o1._pointOutil && o1._pointOutil.cp === '75010' && o1._pointOutil.ville === 'Paris' && o1._pointOutil.sorte === 'consigne' && o1._pointOutil.pointId === 'FR-01234', 'D · la commande ne porte pas le point de Kops : ' + JSON.stringify(o1._pointOutil));
  ok(o1._suiviImporte && o1._suiviImporte.code === 'AB1CD1' && o1._suiviImporte.qrUrl === 'https://qr.banc.invalid/MR00001.png' && o1._suiviImporte.suivi === 'MR00001111', 'D · le suivi importé perd code / QR / n° : ' + JSON.stringify(o1._suiviImporte));
  ok(o2._pointOutil && o2._pointOutil.nom === 'Tabac Banc' && !(o2._suiviImporte && o2._suiviImporte.suivi), 'D · la commande sans n° de suivi : point perdu, ou un n° inventé : ' + JSON.stringify([o2._pointOutil, o2._suiviImporte]));
  const d1 = D.destinationAchat({ outil: o1._pointOutil || null });
  ok(d1 && d1.connu && d1.source === 'outil' && d1.sorte === 'consigne' && d1.sorteDite && d1.cp === '75010' && d1.ville === 'Paris' && d1.pointId === 'FR-01234' && d1.horaires, '« Arrive à » ne montre pas le point de Kops : ' + JSON.stringify(d1));
  ok(typeof I.pointOutilDeRec === 'function' && !I.pointOutilDeRec({ tx: '1', livraison: 'domicile' }), 'D · un point inventé pour une livraison à domicile (ou règle absente)');
  // La fusion avec une commande captée sur Vinted (même n°) complète sans remplacer, et jamais un autre achat.
  if (r1) {
    const fu = I.fusionAchatsImportes([{ transaction_id: '9200000001', title: 'Article banc 1', _pointOutil: { nom: 'Déjà là', source: 'outil' } }, { transaction_id: '9200000099', title: 'Autre' }], { 'tx:9200000001': r1 });
    ok(fu[0]._pointOutil && fu[0]._pointOutil.nom === 'Déjà là' && !fu[1]._pointOutil, 'D · la fusion remplace un point déjà là, ou pose le point sur un autre achat');
    const fu2 = I.fusionAchatsImportes([{ transaction_id: '9200000001', title: 'Article banc 1' }], { 'tx:9200000001': r1 });
    ok(fu2[0]._pointOutil && fu2[0]._pointOutil.nom === 'Locker Banc Gare', 'D · la fusion ne complète pas la commande captée avec le point de Kops');
  }
  // L'écran : le lieu venu de l'outil est dit « outil », jamais « e-mail », et son point est la destination.
  const compta = fs.readFileSync(path.join(src, 'ecrans', 'Comptabilite.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  ok(/source: tkOutil \? 'outil'/.test(compta) && /const ou = po \?/.test(compta), 'D · Achats : le lieu de Kops est encore dit « e-mail », ou son point n’est pas la destination');
  // (21 déc., décision de Julien) Kops « prêt à retirer » = preuve d'arrivée : le retrait de CET achat (par SON n° de
  // transaction) porte son code et son QR, la conversation Vinted gagne champ par champ ; un achat pas « au point » n'en a pas.
  const R1 = typeof I.relaisOutilDeAchat === 'function' ? I.relaisOutilDeAchat(o1) : null;
  ok(R1 && R1.code === 'AB1CD1' && R1.qr === 'https://qr.banc.invalid/MR00001.png', 'D · l’état « au point » de Kops n’est pas une preuve d’arrivée (aucun retrait pour l’achat) : ' + JSON.stringify(R1));
  ok(typeof I.relaisOutilDeAchat === 'function' && !I.relaisOutilDeAchat(o2) && !I.relaisOutilDeAchat({ transaction_id: '1' }), 'D · un retrait inventé pour un achat que Kops ne dit pas au point');
  const RA = typeof I.relaisAvecOutil === 'function' ? I.relaisAvecOutil({ code: 'CONV01', lieu: '' }, R1) : null;
  const RB = typeof I.relaisAvecOutil === 'function' ? I.relaisAvecOutil({ lieu: 'Point de la conversation' }, R1) : null;
  ok(RA && RA.code === 'CONV01' && RB && RB.code === 'AB1CD1' && RB.lieu === 'Point de la conversation', 'D · la conversation Vinted ne gagne pas, ou l’outil ne comble pas le vide : ' + JSON.stringify([RA, RB]));
  ok(/const relaisDe = [^\n]*relaisAvecOutil\(colisRelais\[k\] \|\| null, relaisOutilDeAchat\(o\)\)/.test(compta) && /const relO = relaisDe\(o\); const limO = \(relO && relO\.limiteOutil\)/.test(compta), 'D · Colis → À retirer : l’état « au point » de Kops (et sa date limite lue) n’entre pas dans le retrait de l’achat');
  return ko;
}

const MUTATIONS = [
  ['forme : point à plat et en branche oubliés', 'ext', 'tiers-forme.js', "return p.nom || p.rue || p.id ? p : null;", 'return null;'],
  ['forme : id d’article (items[]) oublié', 'ext', 'tiers-forme.js', "for (const i of articlesDe(o, !!tx)) if (!items.includes(i)) items.push(i);", ''],
  ['forme : l’enveloppe items[] prise pour un achat', 'ext', 'tiers-forme.js', "if (avecTx && /^(?:items|products", "if (/^(?:items|products"],
  ['forme : montants par motif oubliés', 'ext', 'tiers-forme.js', "|| montantMotif(o, RE_PRIX_M, RE_PRIX_MC)", ''],
  ['forme : `autres` sans filtre personnel', 'ext', 'tiers-forme.js', "|| RE_PERSO.test(chemin)) continue;", ') continue;'],
  ['forme : vendeur oublié', 'ext', 'tiers-forme.js', "vendeur: vd.login, vendeurId: vd.id,", ''],
  ['relais : `autres` pas transmis', 'ext', 'tiers-relais.js', "else if (t === 'o') { const a = autresPropres(v); if (a) o[k] = a; }", ''],
  ['fond : code postal du point jeté', 'ext', 'background.js', "if (/^[0-9A-Z-]{4,10}$/i.test(cpp)) o.cpPoint = cpp;", ''],
  ['fond : QR jeté', 'ext', 'background.js', "for (const k of ['qrRetrait', 'lienSuivi'])", "for (const k of [])"],
  ['fond : pays du compte jeté', 'ext', 'background.js', "const pays = /^[A-Z]{2}$/.test(String((c && c.pays) || '')) ? c.pays : avant && avant.pays; if (pays) o.pays = pays;", ''],
  ['app : sorte du point jetée', 'src', 'kopsCapte.js', "if (['relais', 'consigne'].includes(r.typePoint)) o.typePoint = r.typePoint;", ''],
  ['app : point pas posé sur la commande', 'src', 'importAchatsCsv.js', "const pt = pointOutilDeRec(rec); if (pt) o._pointOutil = pt;", ''],
  ['app : QR pas dans le suivi importé', 'src', 'importAchatsCsv.js', "...(aRetirer && rec.qrRetrait ? { qrUrl: rec.qrRetrait } : {}),", ''],
  ['forme : « buying » ne dit plus l’achat', 'ext', 'tiers-forme.js', "/purchas|achat|bought|buying|commande/i", "/purchas|achat|bought|commande/i"],
  ['app : fusion remplace le point', 'src', 'importAchatsCsv.js', "if (pt && !out[i]._pointOutil) out[i]", "if (pt) out[i]"],
  ['app : Kops au point n’est plus une preuve (retrait)', 'src', 'importAchatsCsv.js', "if (!t || !t.importe || t.status !== 'available') return null;", "return null;"],
  ['écran : relaisDe sans l’outil', 'src', 'ecrans/Comptabilite.jsx', "relaisAvecOutil(colisRelais[k] || null, relaisOutilDeAchat(o))", "(colisRelais[k] || null)"],
  ['app : l’outil écrase la conversation', 'src', 'importAchatsCsv.js', "for (const [k, v] of Object.entries(conv)) if (v != null && v !== '') out[k] = v;", ""],
];

async function principal() {
  const ext = path.join(RACINE, 'vinted-sync-extension'), src = path.join(RACINE, 'src');
  const ko = await juger(ext, src).catch((e) => ['exception : ' + (e && e.message)]);
  for (const m of ko) console.log('🔴 ' + m);
  if (!ko.length) console.log('✅ audit-kops-tout-capter : point relais, code, QR, suivi, montants, articles, vendeur, autres, comptes — par identité, rien de personnel');
  if (!process.argv.includes('--mutations')) process.exit(ko.length ? 1 : 0);
  let rouges = 0;
  for (const [nom, ou, f, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-tout-'));
    const e2 = path.join(tmp, 'ext'), s2 = path.join(tmp, 'src');
    fs.cpSync(ext, e2, { recursive: true, filter: (p) => !/\.zip$/.test(p) });
    fs.cpSync(src, s2, { recursive: true });
    fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const cible = path.join(ou === 'ext' ? e2 : s2, f);
    const t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(avant)) { console.log('⚠️ mutation introuvable : ' + nom); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(cible, t.replace(avant, apres));
    const k = await juger(e2, s2).catch((e) => ['exception ' + e.message]);
    if (k.length) rouges++; else console.log('🔴 mutation restée verte : ' + nom);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`mutations : ${rouges}/${MUTATIONS.length} rouges`);
  process.exit(ko.length || rouges !== MUTATIONS.length ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(1); });
