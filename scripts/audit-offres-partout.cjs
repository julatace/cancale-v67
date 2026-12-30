// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES PARTOUT (1er déc. 2026, ext. 5.474.0 — `offreacheteur` · `offrespanneau`)
//        node scripts/audit-offres-partout.cjs [--prouve]
//
//  Julien (1er déc.) : « ajoute la possibilité de faire une offre depuis l'extension, d'accepter etc » et « pareil dans vrm » ;
//  « c'est à l'extension d'aller appuyer sur accepter, elle doit tout faire ». On EXÉCUTE le VRAI background.js
//  (scripts/_fond-vm.cjs ; la fausse page vinted.fr des audits ; le VRAI vc-offre-ui.js relié comme dans Chrome ; l'onglet de
//  travail Leboncoin qui répond comme lbc-ecrire.js) :
//   P1–P12  Vinted · « Faire une offre » à l'acheteur (app par la file, `offreVintedMain`) : vu ⇒ fait · pas vu ⇒ jamais fait,
//           jamais renvoyé · autre compte · sous le plancher (SA confirmation du chiffre) · une offre de l'acheteur attend ⇒ rien ·
//           double toucher, même clé de file · vendue ailleurs · pas sous le prix affiché · vérification · conversation sans
//           article / une autre transaction · la file refuse un `proactif` mal formé
//   K1–K6   Vinted · panneau : la contre-offre du panneau nomme CETTE offre (fil relu, offre changée ⇒ rien), garde du prix ⇒
//           SA confirmation ; « Faire une offre » du panneau (confirmation exigée, vu ⇒ fait, offre reçue ⇒ rien, garde)
//   L1–L5   Leboncoin · panneau : la contre-offre (SON montant tapé par le geste appris), une fois ; pas apprise ⇒ dit
//   C1–C6   Vestiaire · panneau : les offres du compte de l'onglet seulement, la contre-offre par la page, une fois ;
//           autre compte ⇒ rien ; confirmation exigée ; sous le plancher ⇒ SA confirmation du chiffre
//   A1–A4   l'app : capacités 5.474.0, le geste `offrir` à capacité, SON prix sous le prix affiché, la contre-offre eBay gardée
//
//  `BG_SRC=` : la même preuve sur une autre copie (le code d'avant, une mutation). `ARBRE=` : un autre arbre (le code d'avant).
//  `--prouve` : chaque mutation ⇒ au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = process.env.ARBRE || path.join(__dirname, '..');
const SRC = process.env.BG_SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const PAGE_SRC = process.env.PAGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vc-offre-ui.js');

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
// La fausse page Vestiaire (reprise de audit-contre-offre-page.cjs) vit sur des minuteries accélérées : sous charge, un
// scénario peut perdre une course de minuteries (mesuré : ~1 fois sur 6, aussi sur l'arbre d'avant, audit d'origine compris).
// `deuxFois` rejoue le scénario UNE fois dans un monde NEUF : une règle cassée échoue les deux fois (les mutations le prouvent).
async function deuxFois(fn) { let r = await fn(); if (!r.c) r = await fn(); return r; }
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }

// ══ VINTED ══════════════════════════════════════════════════════════════════════════════════════════════════════
const OV = { conv: '301', prix: 40, tx: '900', oid: '901', item: '5001' };
const ONGLET_V = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
// `offre` : null (aucune offre de l'acheteur) ou { statut, prix } — l'offre REÇUE dans le fil relu.
function mondeVinted({ offre = null, mini = null, compte = '111', vu = true, vendueAilleurs = false, captcha = false, affiche = 50, sansTx = false, autreTx = false, harvestOffre = null } = {}) {
  let c = compte;
  const msgs = offre ? [{ entity_type: 'offer_request_message', entity: { status: offre.statut == null ? 10 : offre.statut, offer_request_id: Number(OV.oid), transaction_id: Number(OV.tx), user_id: 77, price: { amount: String(offre.prix) } } }]
    : [{ entity_type: 'message', entity: { body: 'Bonjour, elle est toujours dispo ?', user_id: 77 } }];
  const fil = (e) => (new RegExp(`^/api/v2/conversations/${OV.conv}$`).test(e.chemin)
    ? { status: 200, body: { conversation: Object.assign({ id: Number(OV.conv), opposite_user: { id: 77 }, messages: msgs }, sansTx ? {} : { transaction: { id: Number(autreTx ? '999' : OV.tx), item_id: Number(OV.item) } }) } }
    : { status: 200, body: {} });
  const f = faireFond({ src: SRC, connecte: '111', lignes: {
    main: { vinted_annonce_numeros: mini ? { [OV.item]: { numero: '12', min: mini } } : {}, vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: vendueAilleurs ? [OV.item] : [] } },
    ['harvest_111_conv_' + OV.conv]: { capturedAt: new Date().toISOString(), payload: { conversation: { id: Number(OV.conv), transaction: { id: Number(OV.tx), item_id: Number(OV.item) } } } } },
    vinted: (e) => (e.methode === 'GET' ? fil(e) : { status: 200, body: { code: 0 } }) });
  f.ctx.compteConnecte = async () => c;
  f.ctx.prixAnnonceVintedC = async () => (affiche == null ? null : Math.round(affiche * 100));
  if (harvestOffre) f.ctx.offresEnAttente = async () => [Object.assign({ conv: OV.conv, tx: OV.tx, oid: OV.oid, item: OV.item, titre: 'Paire inventée', pseudo: 'acheteur_banc' }, harvestOffre)];
  if (!vu || captcha) f.ctx.__vrmPage = Object.assign({}, !vu ? { vu: false } : {}, captcha ? { captcha: true } : {});
  f.ecritures = () => f.j.vinted.filter((x) => x.methode !== 'GET');
  f.offres = () => f.ecritures().filter((x) => new RegExp(`/transactions/${OV.tx}/offers$`).test(x.chemin));
  // L'app : la commande de la file `contreOffre` + `proactif` (SON « Faire une offre »).
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'vinted', geste: 'contreOffre', compte: '111', args: Object.assign({ tx: OV.tx, conv: OV.conv, prix: 45, proactif: true, itemId: OV.item }, args) }, {});
  // Le panneau (vinted.fr) : « Faire une offre » (SON Oui) et la contre-offre d'une offre reçue.
  f.panneauOffre = (extra = {}) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'offreAcheteurCarte', conv: OV.conv, prix: '45.00', confirme: true }, extra), ONGLET_V);
  f.panneauContre = (extra = {}) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'offreCarte', quoi: 'contre', tx: OV.tx, oid: OV.oid, prix: '45', confirme: true }, extra), ONGLET_V);
  return f;
}

// ══ VESTIAIRE ═══════════════════════════════════════════════════════════════════════════════════════════════════
const MOI = '11112222', AUTRE = '55556666', ACH = '33334444', ART = '66668888', NEGO = '170000001';
const CONV = ACH + '-' + ART;
const EXPIRE = () => new Date(Date.now() + 7 * 864e5).toISOString().replace(/\.\d{3}Z$/, 'Z');
const SIGV = { contre: { tag: 'button', texte: 'contre-offre', dialogue: false }, champ: { tag: 'input', name: 'prix', dialogue: false }, envoyer: { tag: 'button', texte: 'envoyer', dialogue: false } };
function fairePageVc(store, onglets, opts) {
  const P = Object.assign({ vue: true, aToi: true, offreCents: 20000, produit: ART, conv: CONV, moi: MOI, mode: 'ok', captcha: false, ambigu: false, renvoieCents: null }, opts || {});
  P.ouvert = false; P.champ = ''; P.clics = []; P.href = 'https://fr.vestiairecollective.com/';
  const t0 = Date.now(), ECHELLE = 200;
  const ecoutes = [];
  const win = {};
  const poster = (d) => { const c = copie(d); setTimeout(() => { for (const f of ecoutes.slice()) { try { f({ source: win, data: c }); } catch (_) {} } }, 0); };
  Object.assign(win, { postMessage: poster, addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } });
  win.top = win;
  const post = (x) => poster(Object.assign({ __tag: 'CANCALE_VC' }, x));
  ecoutes.push((ev) => { const d = ev.data; if (!d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'offreetat') return;
    const vue = P.vue && d.nego === NEGO;
    post({ kind: 'vcoffreetat', jeton: d.jeton, nego: d.nego, vue, aToi: vue && P.aToi, offreCents: vue ? P.offreCents : null, produit: vue ? P.produit : '', conv: vue ? P.conv : '', moi: P.moi }); });
  const cents = (t) => { const x = String(t || '').replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(x) ? Math.round(Number(x) * 100) : null; };
  const envoyer = () => {
    if (P.mode === 'pasvu') return;
    const c = P.renvoieCents != null ? P.renvoieCents : cents(P.champ);
    setTimeout(() => { post({ kind: 'vcoffregestevu', nego: NEGO, action: 'offer', cents: c }); P.aToi = false; P.ouvert = false; }, 5);
  };
  const el = (k) => ({ k, click() { P.clics.push(k); if (k === 'contre') P.ouvert = true; if (k === 'envoyer') envoyer(); },
    focus() {}, dispatchEvent() { return true; }, scrollIntoView() {}, closest() { return null }, tagName: k === 'champ' ? 'INPUT' : 'BUTTON',
    getBoundingClientRect: () => ({ width: 100, height: 40, top: 10, left: 10, bottom: 50, right: 110 }) });
  const EL = { contre: el('contre'), champ: el('champ'), envoyer: el('envoyer') };
  // `champBloque` : la page refuse ce qu'on tape (le champ reste vide) ; `changeApresSaisie` : l'acheteur change son offre pendant la saisie.
  Object.defineProperty(EL.champ, 'value', { get: () => P.champ, set: (v) => { if (!P.champBloque) P.champ = String(v); P.tape = (P.tape || 0) + 1; if (P.changeApresSaisie) P.offreCents = P.changeApresSaisie; } });
  const doc = { addEventListener() {}, querySelectorAll(sel) {
    if (/iframe/.test(sel)) return P.captcha ? [{ src: 'https://geo.captcha-delivery.com/x', getBoundingClientRect: () => ({ width: 400, height: 300, top: 0, left: 0, bottom: 300, right: 400 }) }] : [];
    return []; } };
  const appris = { signature: () => null, trouver(sig) {
    if (P.ambigu) return { el: null, ambigu: true };
    const k = sig && (sig.texte || sig.name);
    if (k === 'contre-offre') return P.aToi && !P.ouvert ? { el: EL.contre } : { el: null };
    if (k === 'prix') return P.ouvert ? { el: EL.champ } : { el: null };
    if (k === 'envoyer') return P.ouvert ? { el: EL.envoyer } : { el: null };
    return { el: null }; } };
  let ecouteur = null;
  class EventFaux { constructor(t) { this.type = t; } }
  const ctx = { window: win, document: doc, innerHeight: 800, innerWidth: 1200, console: { log() {}, warn() {}, error() {} },
    setTimeout: (fn, ms) => setTimeout(fn, Math.ceil(Math.max(0, Number(ms) || 0) / ECHELLE)), clearTimeout,
    Date: class extends Date { static now() { return t0 + (Date.now() - t0) * ECHELLE; } }, URL, JSON, Math, Map, Set, Promise, Number, String, Object, Array,
    Event: EventFaux, HTMLInputElement: function () {}, HTMLTextAreaElement: function () {},
    self: { crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') } },
    crypto: { randomUUID: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0') },
    __vrmAppris: appris,
    // 17 déc. (5.677) : les scripts isolés de Vestiaire parlent par le canal privé de vc.js (`__vrmCanalVc`) — servi ici sur le même bus.
    __vrmCanalVc: Object.freeze({ ecouter: (f) => { ecoutes.push(f); }, envoyer: (m) => { poster(m); return true; }, pret: () => true }),
    chrome: { runtime: { id: 'x', lastError: null, onMessage: { addListener(f) { ecouteur = f; } }, sendMessage(m, cb) { (P.appris = P.appris || []).push(m); if (cb) cb(); } }, storage: store } };
  Object.defineProperty(ctx, 'location', { get: () => { const u = new URL(P.href); return { href: P.href, hostname: u.hostname, origin: u.origin, pathname: u.pathname }; } });
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  if (fs.existsSync(PAGE_SRC)) vm.runInContext(fs.readFileSync(PAGE_SRC, 'utf8'), ctx, { filename: 'vc-offre-ui.js' });
  P.ctx = ctx;
  P.envoyer = (tabId, m) => new Promise((res) => {
    const t = onglets.find((o) => o.id === tabId);
    if (!t || !/vestiairecollective\.com/.test(String(t.url)) || !ecouteur) { res(undefined); return; }
    P.href = String(t.url);
    (P.ordres = P.ordres || []).push(copie(m));
    const r = ecouteur(m, { id: 'x' }, res);
    if (r !== true) res(undefined);
  });
  return P;
}
function mondeVc(o = {}) {
  const offre = Object.assign({ id: NEGO, produit: ART, compte: MOI, ouverte: true, fermee: false, acceptee: false, aToi: true, titre: 'Baskets inventées', photo: '', lien: '',
    offre: 20000, net: 16000, initial: 24900, min: 17500, expire: EXPIRE(), dernier: { action: 'offer', par: 'acheteur', cents: 20000, at: '2026-11-30T08:00:00Z' }, evenements: [] }, o.offre || {});
  const main = {};
  if (o.liste !== null) main.vrm_retirer_partout = Object.assign({ v: 1, at: Date.now(), items: [], complet: true }, o.liste || {});
  if (o.mini) main.vrm_articles_sites = { ['Vestiaire:' + ART]: { min: o.mini } };
  const el = {};
  if (o.appris !== false) { el['vestiaire:vc-offre-contre'] = { sig: SIGV.contre, confirme: true, at: Date.now() }; el['vestiaire:vc-offre-contre-champ'] = { sig: SIGV.champ, confirme: true, at: Date.now() }; el['vestiaire:vc-offre-contre-envoyer'] = { sig: SIGV.envoyer, confirme: true, at: Date.now() }; }
  const store = { vrmVcOnglets: { 7: { compte: o.compteOnglet || MOI } }, vrmAppris: { v: 1, el } };
  const onglets = [{ id: 7, url: 'https://fr.vestiairecollective.com/my-account/', status: 'complete', windowId: 1, index: 0 }];
  const f = faireFond({ src: SRC, store, onglets, lignes: { vc_offres: { v: 1, offres: { ['n' + NEGO]: offre } }, main } });
  const P = fairePageVc(f.ctx.chrome.storage.local, onglets, o.page);
  f.P = P; f.onglets = onglets;
  f.ctx.chrome.tabs.sendMessage = (id, m) => P.envoyer(id, m);
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 5000 ? 8000 : Math.min(ms || 0, 2));
  f.ctx.__vrmAppris = { apprendre: async () => ({ ok: false }) };
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'vestiaire', geste: 'offre', compte: MOI, args: Object.assign({ nego: NEGO, geste: 'contre', prix: 225, vuC: 20000 }, args) }, {});
  f.envois = () => P.clics.filter((k) => k === 'envoyer').length;
  f.touches = () => P.clics.length;
  return f;
}

// ══ LEBONCOIN ═══════════════════════════════════════════════════════════════════════════════════════════════════
const LMON = '8442aaaa-0000-4000-8000-000000000001', LAUTRE = 'faf3bbbb-0000-4000-8000-000000000002';
const AD = '3290000104', LCONV = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', OID = 'msg-offre-77';
const UI_CONTRE = { ouvrir: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Contre-offre' }, portee: 'page' }], champ: { tag: 'input', ce: false, attrs: {} }, sep: ',', etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Envoyer' }, portee: 'page' }], page: { modele: '/messages/id/{conv}', recherche: '', porte: true } };
const LOFFRE = (o = {}) => Object.assign({ id: OID, at: '2026-11-30T09:00:00Z', deMoi: false, c: 4000, s: 'PENDING' }, o);
function mondeLbc({ offres = [LOFFRE()], pageOffres = null, compteOnglet = LMON, compteTravail = LMON, mini = null, aRetirer = [], aRetirerAt = new Date().toISOString(), ui = { 'offre-contrer': UI_CONTRE }, page = {} } = {}) {
  const lignes = {
    main: { vrm_lbc_liens: { [AD]: '12' }, vinted_annonce_numeros: { 5001: Object.assign({ numero: '12' }, mini != null ? { min: mini } : {}) }, vrm_retirer_partout: { v: 1, at: Date.now(), items: [], complet: true } },   // 5.529 : la liste multi-sites, fraîche et complète
    lbc_listings: { items: { [AD]: { id: AD, subject: 'Paire synthétique', account: LMON, status: 'active', price: [50] } } },
    lbc_accounts: { accounts: { ['lbc-account:' + LMON]: { id: LMON, name: 'CompteA' } } },
    ['lbc_fil_' + LCONV]: { v: 1, conv: LCONV, compte: LMON, annonce: AD, messages: [{ id: 'm1', t: 'Bonjour', deMoi: false, at: '2026-11-30T08:59:00Z' }], n: 1, offres },
  };
  if (aRetirer !== null) lignes.lbc_a_retirer = { v: 1, at: aRetirerAt, liste: aRetirer.map((id) => ({ numero: '12', lbcId: id, lu: Date.now() })) };
  const st = { vrmLbcUi: ui, vrmLbcTransport: { 1: { source: 'prive', compte: 'lbc-account:' + compteOnglet, at: Date.now() } } };
  const f = faireFond({ src: SRC, lignes, store: st, onglets: [{ id: 1, url: 'https://www.leboncoin.fr/messages', status: 'complete' }] });
  const T = f.ctx.chrome.tabs, journal = { crees: [], fermes: [], ordres: [], envois: [] };
  let prochain = 100;
  const P = Object.assign({ envoie: true, statut: 200, ecran: true, captcha: false }, page);
  const offresPage = () => pageOffres || offres;
  T.create = async (o = {}) => { const id = prochain++; journal.crees.push({ id, url: o.url }); f.store.vrmLbcTransport = Object.assign({}, f.store.vrmLbcTransport, { [id]: { source: 'prive', compte: 'lbc-account:' + compteTravail, at: Date.now() } }); return { id, url: o.url }; };
  T.get = async (id) => { if (id === 1) return { id: 1, url: 'https://www.leboncoin.fr/messages' }; const c = journal.crees.find((x) => x.id === id); if (!c || journal.fermes.includes(id)) throw new Error('No tab'); return { id, url: c.url }; };
  T.remove = async (id) => { journal.fermes.push(id); };
  T.sendMessage = async (id, msg) => {
    journal.ordres.push({ id, msg: copie(msg) });
    if (msg.action === 'lbcEcrirePret') return { ok: true, canal: true };
    if (msg.action !== 'lbcGesteUI') return undefined;
    const url = (journal.crees.find((x) => x.id === id) || {}).url || '';
    if (P.captcha) return { ok: true, statut: 0, erreur: 'verification', defi: true };
    if (msg.compte !== compteTravail) return { ok: true, statut: 0, erreur: 'autre-compte' };
    if (!url.split(/[/?=&]/).includes(msg.conv)) return { ok: true, statut: 0, erreur: 'pas-ouverte' };
    const a = f.ctx.offreLbcEnAttente(offresPage());
    if (!a || a.id !== msg.offre) return { ok: true, statut: 0, erreur: 'offre-tranchee' };
    if (a.c !== msg.c) return { ok: true, statut: 0, erreur: 'offre-changee' };
    if (!(Number.isInteger(msg.contreC) && msg.contreC > msg.c)) return { ok: true, statut: 0, erreur: 'invalide' };
    journal.envois.push({ conv: msg.conv, offre: msg.offre, verbe: msg.verbe, contreC: msg.contreC, url });
    if (!P.envoie) return { ok: true, statut: 0, erreur: 'pas-vu', envoye: true, geste: true };
    return { ok: true, statut: P.statut, confirme: P.statut >= 200 && P.statut < 300, geste: true, vu: P.ecran };
  };
  f.ctx.attendreSessionOnglet = async (tabId) => { const c = (f.store.vrmLbcTransport || {})[tabId]; return c && c.source === 'prive' ? c : null; };
  f.ctx.avecDelai = (p, ms, d) => Promise.race([p, new Promise((r) => setTimeout(() => r(d), Math.min(ms, 3000)))]);
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'leboncoin', geste: 'contreOffre', compte: LMON, args: Object.assign({ conv: LCONV, offre: OID, prix: 45, vuC: 4000 }, args) }, {});
  return Object.assign(f, { journal, gestes: () => journal.ordres.filter((o) => o.msg.action === 'lbcGesteUI') });
}

(async () => {
  // ── VINTED · « FAIRE UNE OFFRE » (l'app, par la file) ──
  await essai('P1', async () => {
    const f = mondeVinted();
    const i = await f.app();
    const corps = f.offres()[0] && f.offres()[0].corps;
    dit(i && i.etat === 'fait' && f.offres().length === 1 && f.ecritures().length === 1 && /"price":"45"/.test(String(corps)) && (f.j.etapesPage || []).some((e) => e.etape === 'offre' && e.chemin === '/inbox/' + OV.conv),
      'P1 Vinted « Faire une offre » : le fil relu, CETTE conversation ouverte, SON prix (45 €) proposé par la page, vu ⇒ « fait », une écriture', JSON.stringify({ i, e: f.ecritures(), p: f.j.etapesPage }));
  });
  await essai('P2', async () => {
    const f = mondeVinted({ vu: false });
    const i = await f.app();
    const i2 = await f.app();
    dit(i && i.etat === 'incertain' && i2 && i2.etat !== 'fait' && f.offres().length === 1, 'P2 la page a proposé mais le prix n’apparaît pas ⇒ « pas sûr », jamais « fait » ; un second toucher ne renvoie rien', JSON.stringify({ i, i2 }));
  });
  await essai('P3', async () => {
    const f = mondeVinted({ compte: '222' });
    const i = await f.app();
    dit(i && i.etat === 'attendre' && f.ecritures().length === 0, 'P3 l’onglet sur un AUTRE compte ⇒ rien ne part, la commande attend le bon compte', JSON.stringify(i));
  });
  await essai('P4', async () => {
    const f = mondeVinted({ mini: 48 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.ecritures().length === 0, 'P4 45 € sous SON prix mini (48 €) sans sa confirmation du chiffre ⇒ rien ne part', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 4500 });
    dit(i2 && i2.etat === 'fait' && f.offres().length === 1, 'P4b SA confirmation de 45,00 € ⇒ part, une fois', JSON.stringify(i2));
    const g = mondeVinted({ mini: 48 });
    const i3 = await g.app({ confirmeC: 4400 });
    dit(i3 && i3.etat !== 'fait' && g.ecritures().length === 0, 'P4c la confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
  });
  await essai('P5', async () => {
    const f = mondeVinted({ offre: { prix: 38 } });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && /offre-recue/.test(String(i.code)) && f.ecritures().length === 0, 'P5 l’acheteur a une offre en attente dans le fil relu ⇒ rien ne part (c’est à elle de répondre)', JSON.stringify(i));
    const g = mondeVinted({ offre: { prix: 38, statut: 30 } });
    const j = await g.app();
    dit(j && j.etat === 'fait' && g.offres().length === 1, 'P5b une offre déjà tranchée (statut 30) n’empêche pas SON offre', JSON.stringify(j));
  });
  await essai('P6', async () => {
    const f = mondeVinted();
    const [x, y] = await Promise.all([f.app(), f.app()]);
    dit(f.offres().length === 1 && [x, y].filter((z) => z && z.etat === 'fait').length === 1, 'P6 deux commandes dans le même instant ⇒ une seule offre', JSON.stringify([x, y]));
    const z = await f.app();
    dit(z && z.etat !== 'fait' && f.offres().length === 1, 'P6b la même offre rejouée ⇒ rien ne repart', JSON.stringify(z));
    const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (at, prix, plus = {}) => { const d = { v: 1, geste: 'contreOffre', site: 'vinted', compte: '111', args: Object.assign({ tx: OV.tx, conv: OV.conv, prix, proactif: true }, plus), pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at }; d.empreinte = E(d); return C(d); };
    const a = cmd('2026-12-01T10:00:00Z', 45), b = cmd('2026-12-01T10:00:01Z', 45), c = cmd('2026-12-01T10:00:02Z', 46);
    dit(a && b && c && !a.refus && a.cle === b.cle && a.cle === 'vinted:111:contreOffre:900:offre:4500' && c.cle !== a.cle && a.args.proactif === true,
      'P6c deux touchers au même prix = la MÊME clé de file (CETTE conversation, CE prix) ; un autre prix = une autre offre', JSON.stringify({ a, b, c }));
  });
  await essai('P7', async () => {
    const f = mondeVinted({ vendueAilleurs: true });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'P7 l’article est vendu sur un autre site ⇒ refusé, rien ne part', JSON.stringify(i));
  });
  await essai('P8', async () => {
    const f = mondeVinted({ affiche: 45 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'P8 une offre au prix affiché (45 €) ⇒ refusée (ce n’est pas une offre), rien ne part', JSON.stringify(i));
  });
  await essai('P9', async () => {
    const f = mondeVinted({ captcha: true });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.ecritures().length === 0, 'P9 une vérification visible ⇒ rien ne part', JSON.stringify(i));
  });
  await essai('P10', async () => {
    const f = mondeVinted({ sansTx: true });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'P10 la conversation relue n’a aucun article ⇒ rien ne part', JSON.stringify(i));
    const g = mondeVinted({ autreTx: true });
    const j = await g.app();
    dit(j && j.etat === 'refuse' && g.ecritures().length === 0, 'P10b la conversation relue porte une AUTRE transaction que celle du toucher ⇒ rien ne part', JSON.stringify(j));
  });
  await essai('P11', async () => {
    const f = mondeVinted();
    const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (args) => { const d = { v: 1, geste: 'contreOffre', site: 'vinted', compte: '111', args, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: '2026-12-01T10:00:00Z' }; d.empreinte = E(d); return C(d); };
    const a = cmd({ tx: OV.tx, conv: OV.conv, prix: 45, proactif: true, oid: OV.oid }), b = cmd({ tx: OV.tx, prix: 45, proactif: true }), c = cmd({ tx: OV.tx, conv: OV.conv, prix: 45, proactif: 'oui' });
    dit(a && a.refus === 'arguments' && b && b.refus === 'arguments' && c && c.refus === 'arguments', 'P11 la file refuse un « Faire une offre » mal formé (avec une offre reçue nommée, sans conversation, drapeau douteux)', JSON.stringify({ a, b, c }));
  });
  await essai('P12', async () => {
    const f = mondeVinted({ affiche: null });
    const i = await f.app({ prix: 450 });
    dit(i && i.etat === 'fait' && f.offres().length === 1, 'P12 prix affiché pas lu : la règle ne devine rien, SON prix part (la garde reste à la main)', JSON.stringify(i));
  });

  // ── VINTED · PANNEAU ──
  await essai('K1', async () => {
    const f = mondeVinted({ offre: { prix: 42 }, harvestOffre: { prix: 40 } });
    const r = await f.panneauContre();
    dit(r && r.ok !== true && f.ecritures().length === 0, 'K1 panneau · contre-offre : il a vu 40 €, le fil relu dit 42 € ⇒ « l’offre a changé », rien ne part (CETTE offre nommée)', JSON.stringify(r));
  });
  await essai('K2', async () => {
    const f = mondeVinted({ offre: { prix: 40 }, harvestOffre: { prix: 40 } });
    const r = await f.panneauContre();
    const r2 = await f.panneauContre();
    dit(r && r.ok === true && f.offres().length === 1 && r2 && r2.ok !== true && f.offres().length === 1, 'K2 panneau · contre-offre vue ⇒ « fait », une fois ; le second toucher ne renvoie rien', JSON.stringify({ r, r2 }));
  });
  await essai('K3', async () => {
    const f = mondeVinted({ offre: { prix: 40 }, harvestOffre: { prix: 40 }, mini: 50, affiche: 60 });
    const r = await f.panneauContre();
    dit(r && r.ok !== true && f.ecritures().length === 0, 'K3 panneau · contre-offre sous SON plancher ⇒ rien ne part', JSON.stringify(r));
    const g = mondeVinted({ offre: { prix: 40 }, harvestOffre: { prix: 40 }, affiche: 450 });
    const a = await g.panneauContre();
    const b = a && a.code === 'garde-confirmer' ? await g.panneauContre({ gardeConfirmeC: 4500 }) : null;
    dit(a && a.code === 'garde-confirmer' && a.garde && g.ecritures().length <= 1 && b && b.ok === true && g.offres().length === 1, 'K3b panneau · contre-offre ×10 sous le prix affiché ⇒ la garde demande SA confirmation du chiffre, puis part une fois', JSON.stringify({ a, b }));
  });
  await essai('K4', async () => {
    const f = mondeVinted();
    const r0 = await f.panneauOffre({ confirme: false });
    const r = await f.panneauOffre();
    const r2 = await f.panneauOffre();
    dit(r0 && r0.ok !== true && r && r.ok === true && f.offres().length === 1 && r2 && r2.ok !== true && f.offres().length === 1,
      'K4 panneau · « Faire une offre » : sans SA confirmation rien ; confirmée ⇒ vue ⇒ « fait » ; le même prix retouché ⇒ rien ne repart', JSON.stringify({ r0, r, r2 }));
  });
  await essai('K5', async () => {
    const f = mondeVinted({ offre: { prix: 38 } });
    const r = await f.panneauOffre();
    dit(r && r.ok !== true && f.ecritures().length === 0, 'K5 panneau · « Faire une offre » alors que l’acheteur attend une réponse ⇒ rien ne part', JSON.stringify(r));
  });
  await essai('K6', async () => {
    const f = mondeVinted({ mini: 48 });
    const r = await f.panneauOffre();
    const r2 = r && r.code === 'garde-confirmer' ? await f.panneauOffre({ gardeConfirmeC: 4500 }) : null;
    dit(r && r.code === 'garde-confirmer' && r.garde && r2 && r2.ok === true && f.offres().length === 1, 'K6 panneau · « Faire une offre » sous SON prix mini ⇒ SA confirmation du chiffre, puis part une fois', JSON.stringify({ r, r2 }));
    const g = mondeVinted({ vu: false });
    const x = await g.panneauOffre();
    dit(x && x.ok !== true && x.code === 'incertaine' && g.offres().length === 1, 'K6b panneau · touché sans preuve ⇒ « pas sûr », jamais « fait »', JSON.stringify(x));
  });

  // ── LEBONCOIN · PANNEAU ──
  const ONGLET_L = { tab: { id: 1, url: 'https://www.leboncoin.fr/messages' }, frameId: 0 };
  await essai('L1', async () => {
    const f = mondeLbc();
    const l = await f.envoyer({ from: 'vrm-badge', action: 'offresLbc' }, ONGLET_L);
    dit(l && l.ok && l.appris && l.appris.contrer === true && l.liste.length === 1, 'L1 panneau Leboncoin : l’offre listée, la contre-offre APPRISE dite', JSON.stringify(l));
    const g = mondeLbc({ ui: {} });
    const m = await g.envoyer({ from: 'vrm-badge', action: 'offresLbc' }, ONGLET_L);
    dit(m && m.ok && m.appris && m.appris.contrer === false, 'L1b jamais apprise ⇒ le panneau le dit (bouton éteint)', JSON.stringify(m && m.appris));
  });
  await essai('L2', async () => {
    const f = mondeLbc();
    const r = await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4500, confirme: true }, ONGLET_L);
    const e = f.journal.envois;
    dit(r && r.accepte === true && r.etape === 'fait' && e.length === 1 && e[0].verbe === 'contrer' && e[0].contreC === 4500, 'L2 panneau Leboncoin · contre-offre : SON montant (45 €) tapé par le geste appris, vu ⇒ « fait »', JSON.stringify({ r, e }));
    const r2 = await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4500, confirme: true }, ONGLET_L);
    dit(r2 && r2.accepte !== true && f.journal.envois.length === 1, 'L2b le second toucher ne renvoie rien', JSON.stringify(r2));
  });
  await essai('L3', async () => {
    const f = mondeLbc();
    const r = await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4000, confirme: true }, ONGLET_L);
    dit(r && r.accepte !== true && f.journal.envois.length === 0, 'L3 une contre-offre pas au-dessus de l’offre ⇒ rien ne part', JSON.stringify(r));
  });
  await essai('L4', async () => {
    const f = mondeLbc({ mini: 48 });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4500, confirme: true }, ONGLET_L);
    const r2 = r && r.code === 'garde-confirmer' ? await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4500, confirme: true, gardeConfirmeC: 4500 }, ONGLET_L) : null;
    dit(r && r.code === 'garde-confirmer' && f.journal.envois.length <= 1 && r2 && r2.accepte === true, 'L4 sous SON prix mini ⇒ SA confirmation du chiffre, puis part', JSON.stringify({ r, r2 }));
  });
  await essai('L5', async () => {
    const f = mondeLbc({ ui: {} });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: LCONV, offre: OID, verbe: 'contrer', prix: 40, contreC: 4500, confirme: true }, ONGLET_L);
    dit(r && r.accepte !== true && f.journal.crees.length === 0, 'L5 jamais apprise ⇒ aucun onglet, rien ne part', JSON.stringify(r));
  });

  // ── VESTIAIRE · PANNEAU ──
  const ONGLET_C = { tab: { id: 7, url: 'https://fr.vestiairecollective.com/my-account/' }, frameId: 0 };
  const vcContre = (f, plus = {}) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'vcOffreCarte', nego: NEGO, geste: 'contre', prixVu: 20000, prixCents: 22500, confirme: true }, plus), ONGLET_C);
  await essai('C1', async () => {
    const f = mondeVc();
    f.lignes.vc_offres.offres['n170000002'] = Object.assign({}, f.lignes.vc_offres.offres['n' + NEGO], { id: '170000002', compte: AUTRE });
    const l = await f.envoyer({ from: 'vrm-badge', action: 'offresVc' }, ONGLET_C);
    dit(l && l.ok && l.liste.length === 1 && l.liste[0].nego === NEGO && l.liste[0].prix === 200 && l.liste[0].affiche === 249 && l.appris && l.appris.contre === true,
      'C1 panneau Vestiaire : seulement les offres du compte de CET onglet, son prix et le prix affiché ; la contre-offre apprise dite', JSON.stringify(l));
  });
  await essai('C2', async () => {
    const x = await deuxFois(async () => { const f = mondeVc(); const r = await vcContre(f); const r2 = await vcContre(f);
      return { c: !!(r && r.accepte === true && !r.pasVu && f.P.champ === '225' && f.envois() === 1 && r2 && r2.accepte !== true && f.envois() === 1), d: JSON.stringify({ r, r2, c: f.P.clics }) }; });
    dit(x.c, 'C2 panneau Vestiaire · contre-offre : SON prix tapé, envoyé, VU ⇒ « fait » ; le second toucher ne retouche rien', x.d);
  });
  await essai('C3', async () => {
    const f = mondeVc({ compteOnglet: AUTRE });
    const r = await vcContre(f);
    dit(r && r.accepte !== true && f.touches() === 0, 'C3 l’onglet est sur un AUTRE compte Vestiaire ⇒ rien n’est touché', JSON.stringify(r));
    // Le compte de l'offre ouvert dans un AUTRE onglet : le toucher du panneau de CET onglet (un autre compte) ne le fait pas agir.
    const g = mondeVc({ compteOnglet: AUTRE });
    g.onglets.push({ id: 8, url: 'https://fr.vestiairecollective.com/my-account/', status: 'complete', windowId: 1, index: 1 });
    g.store.vrmVcOnglets = Object.assign({}, g.store.vrmVcOnglets, { 8: { compte: MOI } });
    const r2 = await vcContre(g);
    dit(r2 && r2.accepte !== true && g.touches() === 0, 'C3b le compte de l’offre est ouvert dans un AUTRE onglet : le panneau de CET onglet ne le fait pas agir', JSON.stringify(r2));
  });
  await essai('C4', async () => {
    const f = mondeVc();
    const r = await vcContre(f, { confirme: false });
    dit(r && r.accepte !== true && f.touches() === 0, 'C4 sans SA confirmation ⇒ rien n’est touché', JSON.stringify(r));
  });
  await essai('C5', async () => {
    const x = await deuxFois(async () => { const f = mondeVc({ mini: 23000 }); const r = await vcContre(f); const t1 = f.touches();
      const r2 = r && r.code === 'garde-confirmer' ? await vcContre(f, { gardeConfirmeC: 22500 }) : null;
      return { c: !!(r && r.code === 'garde-confirmer' && t1 === 0 && r2 && r2.accepte === true && f.envois() === 1), d: JSON.stringify({ r, r2 }) }; });
    dit(x.c, 'C5 sous SON prix mini ⇒ rien n’est touché sans SA confirmation du chiffre, puis part une fois', x.d);
  });
  await essai('C6', async () => {
    const f = mondeVc({ page: { mode: 'pasvu' } });
    const r = await vcContre(f);
    const r2 = await vcContre(f);
    dit(r && !(r.accepte === true && !r.pasVu) && f.envois() <= 1 && r2 && r2.accepte !== true && f.envois() <= 1, 'C6 envoyé sans preuve à l’écran ⇒ jamais « fait », jamais renvoyé', JSON.stringify({ r, r2 }));
  });

  // ── L'APP ──
  await essai('A', async () => {
    const appTxt = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    dit(/offreacheteur:\s*'5\.474\.0'/.test(appTxt) && /offrespanneau:\s*'5\.474\.0'/.test(appTxt), 'A1 EXT_CAPACITES : « Faire une offre » et les offres du panneau à la 5.474.0');
    const PA = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'agir', 'peutAgir.js')).href);
    const g = (PA.GESTES_AGIR || {}).vinted || {};
    dit(g.offrir && g.offrir.cap === 'offreacheteur' && g.offrir.dist === 'contreOffre' && g.offrir.distCap === 'offreacheteur', 'A2 le geste « offrir » exige sa capacité (une extension plus ancienne ⇒ bouton éteint, la raison)', JSON.stringify(g.offrir));
    let CO = {}; try { CO = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'messages', 'contreOffre.js')).href); } catch (_) {}
    const p = CO.prixOffreAcheteur;
    const ok1 = typeof p === 'function' && p({ saisi: '45', affiche: 50, plancher: { c: 4000, de: 'mini' } }).code === 'ok' && p({ saisi: '50', affiche: 50 }).code === 'pasSousAffiche'
      && p({ saisi: '60', affiche: 50 }).ok === false && p({ saisi: '35', affiche: 50, plancher: { c: 4000, de: 'mini' } }).sous === true && p({ saisi: '45', affiche: 50 }).sansPlancher === true && p({ saisi: 'x' }).ok === false;
    dit(ok1, 'A3 SON prix jugé avant tout envoi : sous le prix affiché, sous le plancher ⇒ SA case, sans plancher ⇒ SA case, illisible ⇒ rien');
    const coP = path.join(RACINE, 'src', 'agir', 'ContreOffre.jsx');
    const agir = fs.readFileSync(path.join(RACINE, 'src', 'agir', 'Agir.jsx'), 'utf8') + (fs.existsSync(coP) ? fs.readFileSync(coP, 'utf8') : ''), eb = fs.readFileSync(path.join(RACINE, 'src', 'ebayGestion.jsx'), 'utf8');
    dit(/geste: 'offrir', distGeste: 'contreOffre', args: \{ tx: String\(tx\), conv: String\(conv\), prix: prixC \/ 100, proactif: true/.test(agir) && /else if \(g\.ok && offrir\) setFeuille/.test(agir)
      && /gardePrixRegle\(\{prixC:pc,actuelC:oc/.test(eb) && /pc<=oc\)\{(?:setMessage\(|direCarte\(o\.id,)trEbt\('ebay\.offre\.contreSous'\)\)/.test(eb)   /* (29 déc., revue ebay-commandes) le refus se dit sous SA carte (direCarte) : même règle */,
      'A4 l’app dépose « Faire une offre » par la porte après SA feuille de confirmation ; la contre-offre eBay est au-dessus de l’offre et passe par la garde du prix');
  });

  // ── (1er déc., Julien : « non fais pas de suggestion de prix, juste mets le bouton proposer une offre ») ──
  await essai('A5', async () => {
    // (1er déc., merge de main) le composant vit dans src/agir/ContreOffre.jsx (chargé à la demande).
    const coF = process.env.CONTRE_SRC || path.join(RACINE, 'src', 'agir', 'ContreOffre.jsx');
    const agirSrc = (fs.existsSync(coF) ? fs.readFileSync(coF, 'utf8') : '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\/[^\n]*/g, '');
    const i = agirSrc.indexOf('export default function GesteContreOffre('), k = agirSrc.indexOf('\nexport function', i + 10);
    const g = i >= 0 ? agirSrc.slice(i, k > 0 ? k : undefined) : '';
    dit(/const \[saisi, setSaisi\] = React\.useState\(''\);/.test(g) && !/suggere\s*!=\s*null\s*\?/.test(g) && !/data-contre-suggere/.test(g) && !/tr\('agir\.offre\.contre'/.test(g)
      && /\{offrir \? tr\('offre\.bouton'\) : tr\('contre\.bouton'\)\}/.test(g) && /j\.code === 'ok' \|\| j\.code === 'vide' \? null :/.test(g),
      'A5 l’app : UN bouton (« Proposer une offre » / « Contre-offre »), le champ s’ouvre VIDE, aucun « Proposer N € » suggéré, aucune phrase de conseil quand le montant va');
    const badge = fs.readFileSync(process.env.BADGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
    const ctx = { esc: (x) => String(x), euroTxt: (x) => x + ' €', TU: (k, v) => k + (v ? JSON.stringify(v) : ''), listes: { plateforme: 'vinted', offres: [] }, geste6EnVol: false };   // 5.478 : la feuille d'offre lit « un geste en vol »
    const a0 = badge.indexOf('  const offreAch = {};'), a1 = badge.indexOf('  function brancherOffreAch(R)');
    let html0 = '', html1 = '';
    try { vm.createContext(ctx); vm.runInContext(badge.slice(a0, a1).replace('const offreAch', 'var offreAch') + '\nthis.f = offreAcheteurHtml; this.o = offreAch;', ctx);
      html0 = ctx.f({ conv: '301' }); ctx.o['301'] = { ouvert: true, saisi: '' }; html1 = ctx.f({ conv: '301' }); } catch (e) { html0 = 'erreur ' + e.message; }
    dit(/data-offre-ach-ouvrir="301"/.test(html0) && !/data-offre-ach-prix/.test(html0) && (html0.match(/<button/g) || []).length === 1 && /op_proposer_offre/.test(html0)
      && /data-offre-ach-prix="301" value=""/.test(html1) && !/\d+ €/.test(html1),
      'A5b le panneau : UN bouton « Proposer une offre » ; touché ⇒ un champ VIDE, aucun montant écrit', JSON.stringify({ html0, html1 }).slice(0, 600));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-offres-partout : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

// Chaque mutation réaffaiblit la règle dans une copie : l'audit DOIT devenir rouge.
async function prouver() {
  const bg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  const M = [
    ['offre-sans-relire-offre-recue', "    if (d) return rien('offre-recue',", "    if (false) return rien('offre-recue',"],
    ['offre-sans-memo', "    if (f0 && Date.now() - Number(f0.at || 0) < CONTRE_FAITE_MS) return rien('deja',", "    if (false) return rien('deja',"],
    ['offre-vendue-ignoree', "    if (avO && avO.bloque) return rien('vendue-ailleurs',", "    if (false) return rien('vendue-ailleurs',"],
    ['offre-sans-garde', "    if (!gpO.ok) { const g = gpO.garde || {};", "    if (false) { const g = gpO.garde || {};"],
    ['offre-au-prix-affiche', "    if (Number.isInteger(actuelC) && actuelC > 0 && prixC >= actuelC) return rien('offre-dessus',", "    if (Number.isInteger(actuelC) && actuelC > 0 && prixC > actuelC) return rien('offre-dessus',"],
    ['offre-autre-tx', "|| (tx0 && tx0 !== tx)) { noterDiag('offre_acheteur_sans_tx');", ") { noterDiag('offre_acheteur_sans_tx');"],
    ['offre-incertain-oublie', "    try { await noterContre(cle, r && r.rienParti ? null : r && r.ok && r.vu === true ? 'fait' : 'incertain'); } catch (_) {}\n    if (r && r.ok && r.vu === true) { noterDiag('offre_acheteur_vinted_fait');", "    try { await noterContre(cle, r && r.ok && r.vu === true ? 'fait' : null); } catch (_) {}\n    if (r && r.ok && r.vu === true) { noterDiag('offre_acheteur_vinted_fait');"],
    ['file-proactif-sans-conv', "    if (a.proactif != null && !(a.proactif === true && a.oid == null && a.conv != null && vuC == null)) return { refus: 'arguments' };", ''],
    ['panneau-contre-sans-oid', "        oid: String(off.oid), vuC: Math.round(Number(off.prix) * 100),", "        vuC: Math.round(Number(off.prix) * 100),"],
    ['panneau-offre-sans-confirmation', "  if (msg.confirme !== true) return { ok: false, code: 'confirmation', raison: 'Rien n’est parti : confirme d’abord.' };\n  const uid = await compteConnecte('www.vinted.fr');\n  if (!/^\\d{1,20}$/.test(String(uid || ''))) return { ok: false, code: 'compte', raison: 'Le compte de l’onglet n’est pas lu : rien n’est parti.' };\n  const conv = String(msg.conv || '');", "  const uid = await compteConnecte('www.vinted.fr');\n  if (!/^\\d{1,20}$/.test(String(uid || ''))) return { ok: false, code: 'compte', raison: 'Le compte de l’onglet n’est pas lu : rien n’est parti.' };\n  const conv = String(msg.conv || '');"],
    ['panneau-offre-fait-sans-preuve', "  if (r && r.ok === true && !r.pasVu && !r.incertain) return { ok: true, vu: true };", "  if (r && r.ok === true) return { ok: true, vu: true };"],
    ['lbc-panneau-contre-perdu', "    msg.verbe === 'contrer' ? { contreC: Number(msg.contreC) } : {}));", "    {}));"],
    ['lbc-panneau-appris-faux', "contrer: !!(await uiLbc('offre-contrer')) } };", "contrer: true } };"],
    ['vc-panneau-autre-compte', "  if (!compte || !rows[0] || String(rows[0].c || '') !== compte) return { accepte: false, code: 'autre-compte',", "  if (false) return { accepte: false, code: 'autre-compte',"],
    ['vc-panneau-sans-confirmation', "  if (msg.confirme !== true) return { accepte: false, code: 'confirmation', raison: 'Rien n’est parti : confirme d’abord.' };\n  const geste = ['accepter', 'refuser', 'contre']", "  const geste = ['accepter', 'refuser', 'contre']"],
    ['vc-panneau-tous-comptes', "    if (!o || typeof o !== 'object' || String(o.compte || '') !== compte || o.aToi !== true", "    if (!o || typeof o !== 'object' || o.aToi !== true"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-partout-'));
  let bien = true;
  // L'app et le panneau : un prix PRÉ-REMPLI ou SUGGÉRÉ ⇒ rouge.
  const AUTRES = [
    ['app-champ-prerempli', 'CONTRE_SRC', path.join(__dirname, '..', 'src', 'agir', 'ContreOffre.jsx'), "  const [saisi, setSaisi] = React.useState('');", "  const [saisi, setSaisi] = React.useState(affiche != null ? String(affiche) : '');"],
    ['app-conseil-ok', 'CONTRE_SRC', path.join(__dirname, '..', 'src', 'agir', 'ContreOffre.jsx'), "{j.code === 'ok' || j.code === 'vide' ? null :", "{j.code === 'vide' ? null :"],
    ['panneau-champ-prerempli', 'BADGE_SRC', path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-badge.js'), "data-offre-ach-prix=\"${esc(x.conv)}\" value=\"${esc(a.saisi || '')}\"", "data-offre-ach-prix=\"${esc(x.conv)}\" value=\"${esc(a.saisi || '45')}\""],
    ['panneau-champ-direct', 'BADGE_SRC', path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-badge.js'), "    if (!a.ouvert && !a.conf) return", "    if (false) return"],
  ];
  for (const [nom, env, fichier, de, vers] of AUTRES) {
    const src = fs.readFileSync(fichier, 'utf8');
    if (src.split(de).length !== 2) { console.log('❌ mutation ' + nom + ' : motif introuvable ou pas unique'); bien = false; continue; }
    const p = path.join(tmp, nom + path.extname(fichier)); fs.writeFileSync(p, src.replace(de, vers));
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { SILENCE: '1', [env]: p }), encoding: 'utf8', timeout: 900000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  for (const [nom, de, vers] of M) {
    if (bg.split(de).length !== 2) { console.log('❌ mutation ' + nom + ' : motif introuvable ou pas unique'); bien = false; continue; }
    const mute = bg.replace(de, vers);
    // Une mutation qui casse la syntaxe serait « rouge » pour une mauvaise raison : elle doit compiler.
    try { new vm.Script(mute, { filename: nom + '.js' }); } catch (e) { console.log('❌ mutation ' + nom + ' : ne compile pas'); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, mute);
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { SILENCE: '1', BG_SRC: p }), encoding: 'utf8', timeout: 900000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!bien) process.exit(1);
}
