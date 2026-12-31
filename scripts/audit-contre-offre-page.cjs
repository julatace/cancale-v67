// ════════════════════════════════════════════════════════════════════════════
//  LA CONTRE-OFFRE PAR LA PAGE, TROIS SITES (30 nov. 2026, ext. 5.472.0 — `contreoffrepage` · `lbccontreoffre` · `vccontreoffre`)
//        node scripts/audit-contre-offre-page.cjs [--prouve]
//
//  Julien : « c'est à l'extension d'aller appuyer, elle doit tout faire ». SA contre-offre (le chiffre est le SIEN), d'UN
//  toucher dans VRM, au même niveau qu'« Accepter » : l'extension ouvre la page, tape SON prix, touche le vrai bouton et VOIT
//  la contre-offre partie ; « fait » seulement sur cette preuve. On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) :
//   · Vinted   — la fausse page vinted.fr des audits (scripts/_fausse-page-vinted.cjs ; le VRAI vrm-formulaire.js et sa
//                preuve « le prix apparaît une fois de plus dans le fil » : scripts/bancs/interface-vinted.cjs) ;
//   · Vestiaire — le VRAI background.js ET le VRAI vc-offre-ui.js reliés comme dans Chrome, sur une fausse page
//                vestiairecollective.com (ce que vc-inject.js dirait : l'offre vue, à toi, son prix, le compte ; un bouton
//                « Contre-offre », un champ, « Envoyer » ; à l'envoi la page reçoit de « Vestiaire » TA contre-offre, ou pas) ;
//   · Leboncoin — le VRAI background.js, l'onglet de travail répond comme lbc-ecrire.js (sa règle est exécutée sur le VRAI
//                lbc-ecrire.js dans Chromium par scripts/bancs/lbc-interface.cjs, C1–C9).
//
//   V1–V9   Vinted    : vu ⇒ fait · pas vu ⇒ jamais fait, jamais renvoyé · autre compte · sous le plancher · offre changée /
//                       plus en attente · double toucher · vendue ailleurs · pas au-dessus de l'offre · vérification
//   C1–C11  Vestiaire : idem + appris de SA contre-offre à la main (et seulement elle) · jamais appris ⇒ rien · le prix
//                       relu par la page · « Vestiaire » renvoie un AUTRE prix ⇒ jamais « fait »
//   L1–L10  Leboncoin : idem + jamais appris ⇒ aucun onglet, le geste à faire une fois dit
//   A1–A3   l'app     : capacités 5.472.0, le geste `contre` de chaque site, la clé de file de CETTE offre
//
//  `BG_SRC=` / `PAGE_SRC=` : la même preuve sur une autre copie (le code d'avant, une mutation). `--prouve` : chaque mutation
//  ⇒ au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = process.env.ARBRE || path.join(__dirname, '..');
// (31 déc., lancement) Leboncoin / Vestiaire cachés (PLATEFORMES_BIENTOT) : le mécanisme qui reviendra se joue INTERRUPTEUR COUPÉ
// (scripts/_sans-interrupteur.cjs, comme audit-lbcvc-optionnel) ; ce qui est caché aujourd'hui : audit-plateformes-bientot V.
const SRC = require('./_sans-interrupteur.cjs').copieSansInterrupteur(process.env.BG_SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js'));
const PAGE_SRC = process.env.PAGE_SRC || path.join(RACINE, 'vinted-sync-extension', 'vc-offre-ui.js');

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }

// ══ VINTED ══════════════════════════════════════════════════════════════════════════════════════════════════════
const OV = { conv: '301', prix: 40, tx: '900', oid: '901', item: '5001' };
function mondeVinted({ statut = 10, prixFil = OV.prix, mini = null, compte = '111', vu = true, vendueAilleurs = false, captcha = false } = {}) {
  let c = compte;
  const fil = (e) => (new RegExp(`^/api/v2/conversations/${OV.conv}$`).test(e.chemin)
    ? { status: 200, body: { conversation: { id: Number(OV.conv), opposite_user: { id: 77 }, transaction: { id: Number(OV.tx), item_id: Number(OV.item) },
      messages: [{ entity_type: 'offer_request_message', entity: { status: statut, offer_request_id: Number(OV.oid), transaction_id: Number(OV.tx), user_id: 77, price: { amount: String(prixFil) } } }] } } }
    : { status: 200, body: {} });
  const f = faireFond({ src: SRC, connecte: '111', lignes: { main: { vinted_annonce_numeros: mini ? { [OV.item]: { numero: '12', min: mini } } : {},
    vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: vendueAilleurs ? [OV.item] : [] } } },
    vinted: (e) => (e.methode === 'GET' ? fil(e) : { status: 200, body: { code: 0 } }) });
  f.ctx.compteConnecte = async () => c;
  if (!vu || captcha) f.ctx.__vrmPage = Object.assign({}, !vu ? { vu: false } : {}, captcha ? { captcha: true } : {});
  f.ecritures = () => f.j.vinted.filter((x) => x.methode !== 'GET');
  f.contres = () => f.ecritures().filter((x) => new RegExp(`/transactions/${OV.tx}/offers$`).test(x.chemin));
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'vinted', geste: 'contreOffre', compte: '111', args: Object.assign({ tx: OV.tx, oid: OV.oid, conv: OV.conv, prix: 45, vuC: 4000, itemId: OV.item }, args) }, {});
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
  // §6.5 : un message de la page est remis APRÈS l'appel (comme postMessage) mais AVANT toute minuterie — jamais une course entre la
  // réponse de la page et les attentes de vc-offre-ui.js (3 s de page = 15 ms réelles ici : une machine chargée les faisait expirer).
  const poster = (d) => { const c = copie(d); Promise.resolve().then(() => { for (const f of ecoutes.slice()) { try { f({ source: win, data: c }); } catch (_) {} } }); };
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
    Promise.resolve().then(() => { post({ kind: 'vcoffregestevu', nego: NEGO, action: 'offer', cents: c }); P.aToi = false; P.ouvert = false; });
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
  f.P = P;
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
  // ── VINTED ──
  await essai('V1', async () => {
    const f = mondeVinted();
    const i = await f.app();
    const corps = f.contres()[0] && f.contres()[0].corps;
    dit(i && i.etat === 'fait' && f.contres().length === 1 && f.ecritures().length === 1 && /"price":"45"/.test(String(corps)) && (f.j.etapesPage || []).some((e) => e.etape === 'offre' && e.chemin === '/inbox/' + OV.conv),
      'V1 Vinted : un toucher ⇒ le fil relu, CETTE conversation ouverte, SON prix (45 €) proposé par la page, vu ⇒ « fait », une écriture', JSON.stringify({ i, e: f.ecritures(), p: f.j.etapesPage }));
  });
  await essai('V2', async () => {
    const f = mondeVinted({ vu: false });
    const i = await f.app();
    const i2 = await f.app();
    dit(i && i.etat === 'incertain' && i2 && i2.etat !== 'fait' && f.contres().length === 1, 'V2 Vinted : la page a proposé mais le prix n’apparaît pas ⇒ « pas sûr », jamais « fait » ; un second toucher ne renvoie rien', JSON.stringify({ i, i2 }));
  });
  await essai('V3', async () => {
    const f = mondeVinted({ compte: '222' });
    const i = await f.app();
    dit(i && i.etat === 'attendre' && f.ecritures().length === 0, 'V3 Vinted : l’onglet sur un AUTRE compte ⇒ rien ne part, la commande attend le bon compte', JSON.stringify(i));
  });
  await essai('V4', async () => {
    const f = mondeVinted({ mini: 50 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.ecritures().length === 0, 'V4 Vinted : 45 € sous SON plancher (50 €) sans sa confirmation du chiffre ⇒ rien ne part', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 4500 });
    dit(i2 && i2.etat === 'fait' && f.contres().length === 1, 'V4b Vinted : SA confirmation de 45,00 € ⇒ part, une fois', JSON.stringify(i2));
    const g = mondeVinted({ mini: 50 });
    const i3 = await g.app({ confirmeC: 4400 });
    dit(i3 && i3.etat !== 'fait' && g.ecritures().length === 0, 'V4c Vinted : la confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
  });
  await essai('V5', async () => {
    const f = mondeVinted({ prixFil: 42 });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.ecritures().length === 0 && /offre-changee/.test(String(i.code)), 'V5 Vinted : il a vu 40 €, le fil dit 42 € ⇒ « l’offre a changé », rien ne part', JSON.stringify(i));
    for (const st of [20, 30, 40]) {
      const g = mondeVinted({ statut: st });
      const j = await g.app();
      dit(j && j.etat !== 'fait' && g.ecritures().length === 0, `V5b Vinted : l’offre n’attend plus (statut ${st}) ⇒ rien ne part`, JSON.stringify(j));
    }
  });
  await essai('V6', async () => {
    const f = mondeVinted();
    const [x, y] = await Promise.all([f.app(), f.app()]);
    dit(f.contres().length === 1 && [x, y].filter((z) => z && z.etat === 'fait').length === 1, 'V6 Vinted : deux commandes dans le même instant ⇒ une seule contre-offre', JSON.stringify([x, y]));
    const z = await f.app();
    dit(z && z.etat !== 'fait' && f.contres().length === 1, 'V6b Vinted : la même commande rejouée ⇒ rien ne repart', JSON.stringify(z));
    const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (at, prix) => { const d = { v: 1, geste: 'contreOffre', site: 'vinted', compte: '111', args: { tx: OV.tx, oid: OV.oid, prix, vuC: 4000 }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at }; d.empreinte = E(d); return C(d); };
    const a = cmd('2026-11-30T10:00:00Z', 45), b = cmd('2026-11-30T10:00:01Z', 46);
    dit(a && b && !a.refus && a.cle === b.cle && a.cle === 'vinted:111:contreOffre:900:901', 'V6c Vinted : deux touchers = la MÊME clé de file (CETTE offre reçue)', JSON.stringify({ a, b }));
  });
  await essai('V7', async () => {
    const f = mondeVinted({ vendueAilleurs: true });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'V7 Vinted : l’article est vendu sur un autre site ⇒ refusé, rien ne part', JSON.stringify(i));
  });
  await essai('V8', async () => {
    const f = mondeVinted();
    const i = await f.app({ prix: 40 });
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'V8 Vinted : une contre-offre pas au-dessus de son offre ⇒ refusée, rien ne part', JSON.stringify(i));
  });
  await essai('V9', async () => {
    const f = mondeVinted({ captcha: true });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.ecritures().length === 0, 'V9 Vinted : une vérification visible ⇒ rien ne part', JSON.stringify(i));
  });

  // ── VESTIAIRE ──
  await essai('C1', async () => {
    const f = mondeVc();
    const i = await f.app();
    dit(i && i.etat === 'fait' && f.P.clics.join() === 'contre,envoyer' && f.P.champ === '225' && f.envois() === 1,
      'C1 Vestiaire : un toucher ⇒ « Contre-offre », SON prix tapé (225) et relu, « Envoyer », VU partie ⇒ « fait »', JSON.stringify({ i, c: f.P.clics, champ: f.P.champ }));
    const ordres = (f.P.ordres || []).filter((m) => m.action === 'vcOffreUI');
    dit(ordres.length === 1 && !ordres.some((m) => m.recette) && !JSON.stringify(ordres).includes(ACH + '"'), 'C1b Vestiaire : l’ordre va à la PAGE (aucune recette de requête), jamais l’acheteur', JSON.stringify(ordres));
  });
  await essai('C2', async () => {
    const f = mondeVc({ page: { mode: 'pasvu' } });
    const i = await f.app();
    f.P.ouvert = false; f.P.champ = '';   // la page revenue à l'état d'avant : seul le mémo de l'extension empêche de retoucher
    const i2 = await f.app();
    dit(i && i.etat === 'incertain' && i2 && i2.etat !== 'fait' && f.envois() === 1, 'C2 Vestiaire : envoyé mais rien vu ⇒ « pas sûr », jamais « fait » ; jamais renvoyé', JSON.stringify({ i, i2 }));
    const g = mondeVc({ page: { renvoieCents: 21000 } });
    const j = await g.app();
    dit(j && j.etat !== 'fait', 'C2b Vestiaire : « Vestiaire » renvoie une contre-offre d’un AUTRE prix ⇒ jamais « fait »', JSON.stringify(j));
  });
  await essai('C12', async () => {
    const f = mondeVc({ page: { champBloque: true } });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.envois() === 0 && /saisie-differente/.test(String(i.code)), 'C12 Vestiaire : le champ ne montre pas SON prix après la saisie ⇒ rien n’est envoyé', JSON.stringify({ i, c: f.P.clics }));
    const g = mondeVc({ page: { changeApresSaisie: 21000 } });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.envois() === 0 && /offre-changee/.test(String(j.code)), 'C12b Vestiaire : l’acheteur change son offre pendant la saisie ⇒ rien n’est envoyé', JSON.stringify({ j, c: g.P.clics }));
  });
  await essai('C3', async () => {
    const f = mondeVc({ compteOnglet: AUTRE });
    const i = await f.app();
    dit(i && i.etat === 'attendre' && f.touches() === 0, 'C3 Vestiaire : l’onglet sur un AUTRE compte ⇒ rien n’est touché, la commande attend', JSON.stringify(i));
    const g = mondeVc({ page: { moi: AUTRE } });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.touches() === 0 && /autre-compte/.test(String(j.code)), 'C3b Vestiaire : la page ouverte est sur un autre compte ⇒ rien n’est touché', JSON.stringify(j));
  });
  await essai('C4', async () => {
    const f = mondeVc({ mini: 230 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.touches() === 0, 'C4 Vestiaire : 225 € sous SON plancher (230 €) sans sa confirmation ⇒ rien n’est touché', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 22500 });
    dit(i2 && i2.etat === 'fait' && f.envois() === 1, 'C4b Vestiaire : SA confirmation de 225,00 € ⇒ envoyée, une fois', JSON.stringify(i2));
    const g = mondeVc({ mini: 230 });
    const i3 = await g.app({ confirmeC: 22400 });
    dit(i3 && i3.etat !== 'fait' && g.touches() === 0, 'C4c Vestiaire : la confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
  });
  await essai('C5', async () => {
    const f = mondeVc();
    const i = await f.app({ vuC: 19000 });
    dit(i && i.etat !== 'fait' && f.touches() === 0, 'C5 Vestiaire : il a vu 190 €, l’offre lue est de 200 € ⇒ rien n’est touché', JSON.stringify(i));
    const g = mondeVc({ page: { offreCents: 21000 } });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.envois() === 0 && /offre-changee/.test(String(j.code)), 'C5b Vestiaire : la page montre une autre offre (210 €) ⇒ rien n’est envoyé', JSON.stringify(j));
    const h = mondeVc({ offre: { aToi: false } });
    const k = await h.app();
    const m = mondeVc({ offre: { expire: new Date(Date.now() - 60000).toISOString() } });
    const l = await m.app();
    dit(k && k.etat === 'refuse' && l && l.etat === 'refuse' && h.touches() + m.touches() === 0, 'C5c Vestiaire : offre plus à toi / expirée ⇒ rien n’est touché', JSON.stringify({ k, l }));
  });
  await essai('C6', async () => {
    const f = mondeVc();
    const [x, y] = await Promise.all([f.app(), f.app()]);
    dit(f.envois() === 1 && [x, y].filter((z) => z && z.etat === 'fait').length === 1, 'C6 Vestiaire : deux commandes dans le même instant ⇒ une seule contre-offre', JSON.stringify([x, y]));
    const z = await f.app();
    dit(z && z.etat !== 'fait' && f.envois() === 1, 'C6b Vestiaire : la même commande rejouée ⇒ rien n’est retouché', JSON.stringify(z));
  });
  await essai('C7', async () => {
    const f = mondeVc({ appris: false });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.touches() === 0 && /pas-appris/.test(String(i.code)) && !(f.j.ongletsCrees || []).length,
      'C7 Vestiaire : jamais apprise ⇒ aucun onglet, rien n’est touché, le geste à faire une fois dit', JSON.stringify(i));
  });
  await essai('C8', async () => {
    const f = mondeVc({ page: { captcha: true } });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.touches() === 0, 'C8 Vestiaire : une vérification anti-robot visible ⇒ rien n’est touché', JSON.stringify(i));
  });
  await essai('C9', async () => {
    const f = mondeVc({ liste: { items: [{ site: 'vestiaire', id: ART, compte: MOI, num: '12', venduSur: 'Vinted' }] } });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.touches() === 0, 'C9 Vestiaire : l’article est vendu sur un autre site ⇒ jamais', JSON.stringify(i));
  });
  await essai('C10', async () => {
    const f = mondeVc();
    const i = await f.app({ prix: 200 });
    const g = mondeVc();
    const j = await g.app({ prix: 249 });
    dit(i && i.etat === 'refuse' && j && j.etat === 'refuse' && f.touches() + g.touches() === 0, 'C10 Vestiaire : pas au-dessus de son offre, ou pas sous le prix affiché ⇒ rien', JSON.stringify({ i, j }));
  });
  await essai('C11', async () => {
    // SA contre-offre faite à la main : ses clics VRAIS et sa frappe dans le champ, puis la page lit TA contre-offre à CE prix.
    const f = mondeVc({ appris: false });
    const T = f.P.ctx.window.__vrmVcOffreUiTest;
    const sig = (s) => s;
    const t = f.P.ctx.Date.now();
    T.clics.push({ sig: sig(SIGV.contre), t: t - 3000 });
    T.saisies.push({ el: {}, sig: sig(SIGV.champ), t: t - 2000, valeur: '225' });
    T.clics.push({ sig: sig(SIGV.envoyer), t: t - 1000 });
    f.P.ctx.window.postMessage({ __tag: 'CANCALE_VC', kind: 'vcoffregestevu', nego: NEGO, action: 'offer', cents: 22500 });
    await new Promise((r) => setTimeout(r, 120));
    const m = (f.P.appris || []).find((x) => x.action === 'vcOffreUiAppris');
    dit(!!m && m.geste === 'contre' && m.champ && m.champ.name === 'prix' && m.envoyer && m.envoyer.texte === 'envoyer' && m.bouton && m.bouton.texte === 'contre-offre' && !/225|22500/.test(JSON.stringify(m)),
      'C11 Vestiaire : SA contre-offre à la main ⇒ apprise (le bouton, le champ, l’envoi), jamais le prix', JSON.stringify(m));
    const r = m ? await f.envoyer(m, { tab: { id: 7, url: 'https://fr.vestiairecollective.com/my-account/offers' }, frameId: 0 }) : null;
    const ui = f.lignes.vc_offres_ui;
    dit(r && r.ok === true && ui && ui.contre && ui.contre.appris === true, 'C11b … le fond la retient ; l’app lit « contre : appris » (`vc_offres_ui`), rien d’autre', JSON.stringify({ r, ui }));
    const g = mondeVc({ appris: false });
    const T2 = g.P.ctx.window.__vrmVcOffreUiTest, t2 = g.P.ctx.Date.now();
    T2.clics.push({ sig: SIGV.envoyer, t: t2 - 1000 });
    T2.saisies.push({ el: {}, sig: SIGV.champ, t: t2 - 2000, valeur: '230' });
    g.P.ctx.window.postMessage({ __tag: 'CANCALE_VC', kind: 'vcoffregestevu', nego: NEGO, action: 'offer', cents: 22500 });
    await new Promise((r2) => setTimeout(r2, 120));
    dit(!(g.P.appris || []).some((x) => x.action === 'vcOffreUiAppris'), 'C11c un champ tapé d’un AUTRE prix que la contre-offre lue n’apprend rien', JSON.stringify(g.P.appris));
  });

  // ── LEBONCOIN ──
  await essai('L1', async () => {
    const f = mondeLbc();
    const i = await f.app();
    const g = f.gestes();
    dit(i && i.etat === 'fait' && g.length === 1 && g[0].msg.verbe === 'contrer' && g[0].msg.contreC === 4500 && g[0].msg.c === 4000 && f.journal.crees.length === 1 && f.journal.crees[0].url.includes(LCONV) && f.journal.fermes.length === 1,
      'L1 Leboncoin : un toucher ⇒ l’onglet de travail sur CETTE conversation, CETTE offre (40 €), SON prix (45 €), vu ⇒ « fait », l’onglet refermé', JSON.stringify({ i, g: g.map((x) => x.msg), c: f.journal.crees }));
  });
  await essai('L2', async () => {
    const f = mondeLbc({ page: { ecran: false } });
    const i = await f.app();
    const i2 = await f.app();
    dit(i && i.etat === 'incertain' && i2 && i2.etat !== 'fait' && f.journal.envois.length === 1, 'L2 Leboncoin : envoyé mais pas vu à l’écran ⇒ « pas sûr » ; rien n’est renvoyé', JSON.stringify({ i, i2 }));
    const g = mondeLbc({ page: { envoie: false } });
    const j = await g.app();
    dit(j && j.etat !== 'fait', 'L2b Leboncoin : la page n’a rien envoyé ⇒ jamais « fait »', JSON.stringify(j));
  });
  await essai('L3', async () => {
    const f = mondeLbc({ compteOnglet: LAUTRE });
    const i = await f.app();
    dit(i && i.etat === 'attendre' && f.gestes().length === 0, 'L3 Leboncoin : l’onglet sur un AUTRE compte ⇒ rien ne part, attend le bon compte', JSON.stringify(i));
    const g = mondeLbc({ compteTravail: LAUTRE });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.journal.envois.length === 0, 'L3b Leboncoin : l’onglet de travail sur un autre compte ⇒ rien', JSON.stringify(j));
  });
  await essai('L4', async () => {
    const f = mondeLbc({ mini: 48 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.gestes().length === 0 && f.journal.crees.length === 0, 'L4 Leboncoin : 45 € sous SON plancher (48 €) sans sa confirmation ⇒ aucun onglet, rien', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 4500 });
    dit(i2 && i2.etat === 'fait' && f.journal.envois.length === 1, 'L4b Leboncoin : SA confirmation de 45,00 € ⇒ part, une fois', JSON.stringify(i2));
    const g = mondeLbc({ mini: 48 });
    const i3 = await g.app({ confirmeC: 4400 });
    dit(i3 && i3.etat !== 'fait' && g.gestes().length === 0, 'L4c Leboncoin : la confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
    const h = mondeLbc();
    const i4 = await h.app({ prix: 450 });
    dit(i4 && i4.etat === 'refuse' && h.gestes().length === 0, 'L4d Leboncoin : 450 € au lieu de 45 (×10, au-dessus du prix de l’annonce) ⇒ rien', JSON.stringify(i4));
  });
  await essai('L5', async () => {
    const f = mondeLbc();
    const i = await f.app({ vuC: 3800 });
    dit(i && i.etat !== 'fait' && f.gestes().length === 0 && /offre-changee/.test(String(i.code)), 'L5 Leboncoin : il a vu 38 €, le fil dit 40 € ⇒ rien', JSON.stringify(i));
    const g = mondeLbc({ pageOffres: [LOFFRE({ c: 4200 })] });
    const j = await g.app();
    dit(j && j.etat !== 'fait' && g.journal.envois.length === 0, 'L5b Leboncoin : la page montre 42 € ⇒ rien n’est envoyé', JSON.stringify(j));
    for (const s of ['ACCEPTED', 'DECLINED', 'EXPIRED', 'BIZARRE']) {
      const h = mondeLbc({ offres: [LOFFRE({ s })] });
      const k = await h.app();
      dit(k && k.etat !== 'fait' && h.gestes().length === 0, `L5c Leboncoin : offre « ${s} » ⇒ rien`, JSON.stringify(k));
    }
  });
  await essai('L6', async () => {
    const f = mondeLbc();
    const [x, y] = await Promise.all([f.app(), f.app()]);
    dit(f.journal.envois.length === 1 && [x, y].filter((z) => z && z.etat === 'fait').length === 1, 'L6 Leboncoin : deux commandes dans le même instant ⇒ une seule contre-offre', JSON.stringify([x, y]));
    const z = await f.app();
    dit(z && z.etat !== 'fait' && f.journal.envois.length === 1, 'L6b Leboncoin : rejouée ⇒ rien ne repart', JSON.stringify(z));
    const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (at, prix) => { const d = { v: 1, geste: 'contreOffre', site: 'leboncoin', compte: LMON, args: { conv: LCONV, offre: OID, prix, vuC: 4000 }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at }; d.empreinte = E(d); return C(d); };
    const a = cmd('2026-11-30T10:00:00Z', 45), b = cmd('2026-11-30T10:00:01Z', 46);
    dit(a && b && !a.refus && a.cle === b.cle && a.cle === `leboncoin:${LMON}:contreOffre:${LCONV}:${OID}`, 'L6c Leboncoin : deux touchers = la MÊME clé de file (CETTE offre)', JSON.stringify({ a, b }));
  });
  await essai('L7', async () => {
    const f = mondeLbc({ ui: {} });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && /pas-appris/.test(String(i.code)) && f.journal.crees.length === 0 && /contre-offre toi-même/.test(String(i.raison)), 'L7 Leboncoin : jamais apprise ⇒ aucun onglet, le geste à faire une fois dit', JSON.stringify(i));
  });
  await essai('L8', async () => {
    const f = mondeLbc({ aRetirer: [AD] });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'vendue-ailleurs' && f.journal.crees.length === 0, 'L8 Leboncoin : l’article est vendu ailleurs (liste de l’app) ⇒ refusé', JSON.stringify(i));
  });
  await essai('L9', async () => {
    const f = mondeLbc({ page: { captcha: true } });
    const i = await f.app();
    const j = await f.app();
    dit(i && i.etat !== 'fait' && f.journal.envois.length === 0 && j && j.etat !== 'fait' && f.journal.crees.length === 1, 'L9 Leboncoin : une vérification ⇒ arrêt, pause : la suivante n’ouvre rien', JSON.stringify({ i, j }));
  });
  await essai('L10', async () => {
    const f = mondeLbc();
    const i = await f.app({ prix: 40 });
    dit(i && i.etat === 'refuse' && f.journal.crees.length === 0, 'L10 Leboncoin : pas au-dessus de son offre ⇒ refusé, rien', JSON.stringify(i));
  });

  // ── L'APP ──
  await essai('A', async () => {
    const appTxt = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    dit(/contreoffrepage:\s*'5\.472\.0'/.test(appTxt) && /lbccontreoffre:\s*'5\.472\.0'/.test(appTxt) && /vccontreoffre:\s*'5\.472\.0'/.test(appTxt), 'A1 EXT_CAPACITES : la contre-offre des trois sites à la 5.472.0');
    const PA = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'agir', 'peutAgir.js')).href);
    const g = PA.GESTES_AGIR || {};
    dit(g.vinted && g.vinted.contre && g.vinted.contre.cap === 'contreoffrepage' && g.vinted.contre.dist === 'contreOffre' && g.leboncoin && g.leboncoin.contre && g.leboncoin.contre.cap === 'lbccontreoffre' && g.leboncoin.contre.dist === 'contreOffre'
      && g.vestiaire && g.vestiaire.contre && g.vestiaire.contre.cap === 'vccontreoffre' && g.vestiaire.contre.dist === 'offre', 'A2 le geste « contre » exige sa capacité sur chaque site (une extension plus ancienne ⇒ bouton éteint, la raison)', JSON.stringify({ v: g.vinted && g.vinted.contre, l: g.leboncoin && g.leboncoin.contre, c: g.vestiaire && g.vestiaire.contre }));
    // (1er déc.) la contre-offre vit dans src/agir/ContreOffre.jsx, chargée à la demande par Agir.jsx : les deux sont lus.
    const agir = fs.readFileSync(path.join(RACINE, 'src', 'agir', 'Agir.jsx'), 'utf8') + '\n' + fs.readFileSync(path.join(RACINE, 'src', 'agir', 'ContreOffre.jsx'), 'utf8'), vc = fs.readFileSync(path.join(RACINE, 'src', 'OffresVestiaire.jsx'), 'utf8');
    dit(/geste: 'contre', distGeste: 'contreOffre', args: \{ tx: String\(tx\), oid: String\(oid\)/.test(agir) && /geste: 'contre', distGeste: 'contreOffre', args: \{ conv: String\(conv\), offre: String\(offre\)/.test(agir) && /geste: 'contre', distGeste: 'offre'/.test(vc)
      && /if \(appris === false\)/.test(agir), 'A3 l’app dépose la contre-offre par la porte (CETTE offre, son prix vu) sur les trois sites ; pas apprise ⇒ éteinte');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-contre-offre-page : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

// Chaque mutation réaffaiblit la règle dans une copie : l'audit DOIT devenir rouge.
async function prouver() {
  const bg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  const pg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'vc-offre-ui.js'), 'utf8');
  const M = [
    ['vinted-sans-fil', 'bg', "    if (!c || String(c.id) !== conv || !d || String(d.oid) !== oid || String(d.tx) !== tx) { noterDiag('contre_offre_plus');", "    if (false) { noterDiag('contre_offre_plus');"],
    ['vinted-prix-vu-ignore', 'bg', "    if (vuC != null && vuC !== offreC) { noterDiag('contre_offre_changee');", "    if (false) { noterDiag('contre_offre_changee');"],
    ['vinted-sans-memo', 'bg', "    const deja = contreDeja(f[cle]);\n    if (deja) return rien('deja', deja);", ''],
    ['vinted-sans-garde', 'bg', "    if (!gp.ok) { const g = gp.garde || {}; return rien(gp.code, gp.raison,", "    if (false) { const g = gp.garde || {}; return rien(gp.code, gp.raison,"],
    ['vinted-vendue-ignoree', 'bg', "    if (av && av.bloque) return rien('vendue-ailleurs',", "    if (false) return rien('vendue-ailleurs',"],
    ['vinted-incertain-fait', 'bg', "    try { await noterContre(cle, r && r.rienParti ? null : r && r.ok && r.vu === true ? 'fait' : 'incertain'); } catch (_) {}", "    try { await noterContre(cle, null); } catch (_) {}"],
    ['vc-preuve-sans-prix', 'page', "  const gesteVuDepuis = (nego, action, t0, cents) => gestesVus.some((g) => g.nego === nego && g.action === action && g.t >= t0 && (cents == null || g.cents === cents));", "  const gesteVuDepuis = (nego, action, t0, cents) => gestesVus.some((g) => g.nego === nego && g.action === action && g.t >= t0);"],
    ['vc-saisie-non-relue', 'page', "    if (centsTexte(c.el.value) !== cents) return { ok: true, statut: 0, erreur: 'saisie-differente' };", ''],
    ['vc-page-offre-changee', 'page', "    if (Number.isInteger(msg.offreCents) && et2.offreCents !== msg.offreCents) return { ok: true, statut: 0, erreur: 'offre-changee', offreCents: et2.offreCents };", ''],
    ['vc-apprend-autre-prix', 'page', "    const s0 = saisies.filter((x) => t - x.t <= 30000 && centsTexte(x.valeur) === cents).pop();", "    const s0 = saisies.filter((x) => t - x.t <= 30000).pop();"],
    ['vc-sans-garde', 'bg', "      const gp = await gardePrixEcriture({ sorte: 'offre', site: 'vestiaire', uid: compteOffre, id: String(o.produit || ''), prixC: contreC,", "      const gp = { ok: true } || await gardePrixEcriture({ sorte: 'offre', site: 'vestiaire', uid: compteOffre, id: String(o.produit || ''), prixC: contreC,"],
    ['vc-une-fois-oubliee', 'bg', "      if (dj && Date.now() - Number(dj.at || 0) < VC_OFFRE_FAIT_MS) return { accepte: false, code: 'deja', raison: RAISONS_OFFRE_UI_VC['deja-contre'] };", ''],
    ['lbc-sans-garde', 'bg', "      if (!gp.ok) return { accepte: false, code: gp.code, garde: gp.garde ? { prixC: gp.garde.prixC, plancherC: gp.garde.plancherC || null, chutePct: gp.garde.chutePct != null ? gp.garde.chutePct : null, raisons: (gp.garde.raisons || []).slice() } : null, raison: gp.raison };\n      billet = gp.ticket;\n    }\n    if (verbe === 'accepter') {", "      billet = gp.ticket;\n    }\n    if (verbe === 'accepter') {"],
    ['lbc-fait-sans-ecran', 'bg', "      if (is.etat === 'vu' && statut >= 200 && statut < 300 && g.rep && g.rep.vu === true) {\n        await noterLbcOffreFaite(cle, 'fait');\n        noterDiag('lbc_offre_contrer_fait');", "      if (is.etat === 'vu' && statut >= 200 && statut < 300) {\n        await noterLbcOffreFaite(cle, 'fait');\n        noterDiag('lbc_offre_contrer_fait');"],
    ['lbc-vendue-ignoree', 'bg', "        if (va === true) return { accepte: false, code: 'vendue-ailleurs', raison: \"cet article est déjà vendu sur un autre site — rien n'est parti : ne fais pas de contre-offre\" };", ''],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'contre-offre-'));
  let bien = true;
  for (const [nom, quoi, de, vers] of M) {
    const src = quoi === 'bg' ? bg : pg;
    if (!src.includes(de)) { console.log('❌ mutation ' + nom + ' : motif introuvable'); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, src.replace(de, vers));
    const env = Object.assign({}, process.env, { SILENCE: '1' }, quoi === 'bg' ? { BG_SRC: p } : { PAGE_SRC: p });
    const r = cp.spawnSync(process.execPath, [__filename], { env, encoding: 'utf8', timeout: 900000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!bien) process.exit(1);
}
