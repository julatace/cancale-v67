#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-retours — litiges, retours à faire et bordereaux de retour lus sur Kops (21 déc., ext. `kopsretours`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (captures de la messagerie de Kops) : « Problème après la livraison », « Retourne la commande avant le 28 déc. »,
// Mondial Relay, « Télécharger » ; « ça télécharge les bordereaux de retour pour le compte ». Kops n'est qu'une SOURCE :
// tout vient des réponses que la PAGE a déjà demandées, rien n'est envoyé, aucune requête de plus.
//
// Le VRAI tiers-forme.js + tiers-relais.js (fausse page kops.gg), le VRAI background.js (scripts/_fond-vm.cjs, `select=`
// appliquée), puis les VRAIES règles de l'app. Toutes les valeurs sont INVENTÉES (dépôt public).
//   L  la liste : catégorie (`stage`), non lu, compte, et la conversation MASQUÉE (booléen dit) gardée à part
//   T  le détail : n° de conversation ET de transaction, l'état (« Problème après la livraison » ⇒ litige), les événements
//      datés, le NOMBRE de messages — jamais leur texte (règle des messages de l'outil, audit-kops-capte)
//   R  le retour : la date limite LUE dans la phrase (l'année de l'événement ; hors fenêtre ⇒ rien), le transporteur,
//      le lien « Télécharger » ; une conversation SANS n° de transaction ne fait aucun retour
//   P  le PDF : rangé seulement quand la page télécharge l'adresse EXACTE lue dans SA conversation (une autre adresse ⇒ rien),
//      avec les scalaires du retour (date limite 23 h 59 à Paris, transporteur, compte)
//   F  une relecture partielle n'efface rien (union) ; une lecture de la ligne ratée ⇒ rien écrit
//   D  app : la carte « Retour à faire » par SON n°, PDF par SA ligne ou « pas encore récupéré » + lien ; « Imprimer » sépare
//      les retours et les range par compte ; litige par n° ; catégories sans les masquées ; lectures projetées (jamais `data`)
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-3333-4444-8555-966677778888';
const L_RET = `harvest_${OWNER}_retours_tiers_t3`;
const L_MSG = `harvest_${OWNER}_messages_tiers_t3`;
const L_CONV = (c) => `harvest_${OWNER}_convtiers_t3_${c}`;
const L_PDF = (tx) => `harvest_${OWNER}_bordretour_tiers_${tx}`;
const TX1 = '9400000001', CV1 = '7400000001', CV2 = '7400000002', CV3 = '7400000003', TX3 = '9400000003';
const LIEN1 = 'https://api.kops.gg/api/buying/files/retour-banc-1.pdf';
const LIEN2 = 'https://api.kops.gg/api/buying/files/retour-banc-2.pdf';
const SECRET_MAIL = 'fausse.adresse@banc.invalid';

const CONV = (i, extra = {}) => Object.assign({ id: 7400000000 + i, account_id: '00000000-0000-4000-8000-000000000001', account_username: 'acheteur_banc_un',
  description: 'Message banc ' + i, unread: i === 1, updated_at: '2026-12-2' + i + 'T10:00:00Z', item_count: 1, seller_login: 'vendeur_banc_' + i,
  opposite_user: { id: 5200000000 + i, login: 'vendeur_banc_' + i }, item_photos: [{ url: 'https://images.banc.invalid/c' + i + '.jpg' }], stage: 'post_purchase' }, extra);
const INBOX = { items: [CONV(1), CONV(2, { stage: 'negotiation', hidden: true })], has_more: false };
const EV_LIVREE = { entity_type: 'status_message', created_at: '2026-12-14T09:00:00Z', entity: { title: 'Commande livrée', subtitle: 'Le colis a été livré au point' } };
const MSG_MAIL = { entity_type: 'message', id: 555001, created_at: '2026-12-15T10:00:00Z', is_own: true, entity: { body: `Bonjour, écris-moi à ${SECRET_MAIL} merci` } };
const EV_RETOUR = { entity_type: 'action_message', created_at: '2026-12-21T08:00:00Z',
  entity: { title: 'Retourne la commande avant le 28 déc.', subtitle: 'Dépose le colis dans un point Mondial Relay', actions: [{ action: 'download_label', title: 'Télécharger', url: LIEN1 }] } };
const DETAIL1 = { id: Number(CV1), transaction_id: Number(TX1), account_username: 'acheteur_banc_un', transaction: { id: Number(TX1), status_title: 'Problème après la livraison' }, messages: [EV_LIVREE, MSG_MAIL, { entity_type: 'message', id: 555003, created_at: '2026-12-16T10:00:00Z', entity: { body: 'Il est arrivé abîmé' } }, EV_RETOUR] };
// Relecture PARTIELLE : seulement le dernier message.
const DETAIL1_PARTIEL = { id: Number(CV1), transaction_id: Number(TX1), messages: [{ entity_type: 'status_message', created_at: '2026-12-21T09:00:00Z', entity: { title: 'Retour enregistré' } }, { entity_type: 'message', id: 555002, created_at: '2026-12-21T09:30:00Z', entity: { body: 'Je renvoie demain' } }] };
// Une conversation SANS transaction : son lien de retour n'est relié à aucun achat.
const DETAIL2 = { id: Number(CV2), messages: [{ entity_type: 'action_message', created_at: '2026-12-21T08:00:00Z', entity: { title: 'Retourne la commande avant le 28 déc.', actions: [{ action: 'download_label', title: 'Télécharger', url: LIEN2 }] } }] };
// Une date HORS fenêtre (« avant le 28 juin » écrit le 21 déc. ⇒ juin 2027, plus de 90 j) : jamais une date limite.
const DETAIL3 = { id: Number(CV3), transaction_id: Number(TX3), transaction: { id: Number(TX3), status_title: 'Livrée' }, messages: [{ entity_type: 'action_message', created_at: '2026-12-21T08:00:00Z', entity: { title: 'Retourne la commande avant le 28 juin', subtitle: 'Mondial Relay' } }] };
const PDF_BON = Buffer.from('%PDF-1.4\n' + 'BANC-BON '.repeat(30));
const PDF_AUTRE = Buffer.from('%PDF-1.4\n' + 'BANC-AUTRE '.repeat(30));

function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));
let REPONSES = {};
function pageOutil(dir) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repOf = (u) => {
    const v = REPONSES[u];
    if (Buffer.isBuffer(v)) {
      const ab = () => v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength);
      const o = { ok: true, status: 200, url: u, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/pdf' : null) }, arrayBuffer: async () => ab(), text: async () => v.toString('latin1') };
      o.clone = () => ({ ...o }); return o;
    }
    const texte = JSON.stringify(v || {});
    const o = { ok: true, status: 200, url: u, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o;
  };
  const win = {
    location: new URL('https://kops.gg/buying/inbox'),
    fetch: async (u) => repOf(String(u)),
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); },
  };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, Uint8Array, btoa, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, Date, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, envoisRelais };
}
const SESSION = () => ({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } });
async function fondAllume(dir, { lectureKO = () => false } = {}) {
  const onglets = [{ id: 41, url: 'https://kops.gg/buying/inbox', status: 'complete' }];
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
const SENDER = { id: 'x', tab: { id: 41, url: 'https://kops.gg/buying/inbox' }, frameId: 0, url: 'https://kops.gg/buying/inbox' };
async function transmettre(F, P, depuis = 0) { for (const m of P.envoisRelais.slice(depuis)) if (['achats', 'discussions', 'details', 'retourpdf'].includes(m.action)) await F.envoyer(m, SENDER); return P.envoisRelais.length; }
const U_INBOX = 'https://api.kops.gg/api/buying/inbox/scroll?limit=50';
const U_D = (c) => `https://api.kops.gg/api/buying/inbox/conversations/${c}`;
const U_AUTRE = 'https://api.kops.gg/api/buying/files/autre-banc.pdf';

async function juger(ext, src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  REPONSES = { [U_INBOX]: INBOX, [U_D(CV1)]: DETAIL1, [U_D(CV2)]: DETAIL2, [U_D(CV3)]: DETAIL3, [LIEN1]: PDF_BON, [LIEN2]: PDF_AUTRE, [U_AUTRE]: PDF_AUTRE };
  const F = await fondAllume(ext);
  ok(F.allume, 'E · l’outil ne s’allume pas');
  const P = pageOutil(ext);
  for (const u of [U_INBOX, U_D(CV1), U_D(CV2), U_D(CV3)]) await P.win.fetch(u);
  await attendre(60);
  let n = await transmettre(F, P);
  // L — la liste
  const M = (F.lignes[L_MSG] || {}).conversations || {};
  const m1 = Object.values(M).find((c) => String(c.id) === CV1) || {}, m2 = Object.values(M).find((c) => String(c.id) === CV2) || {};
  ok(m1.etape === 'post_purchase' && m1.nonLu === true && m1.compte === 'acheteur_banc_un', 'L · catégorie / non lu / compte de la conversation perdus : ' + JSON.stringify(m1));
  ok(m2.masquee === true && m2.etape === 'negotiation', 'L · la conversation MASQUÉE dans Kops n’est pas dite masquée : ' + JSON.stringify(m2));
  ok(m1.masquee !== true, 'L · une conversation visible dite masquée');
  // T — le détail
  const D1 = F.lignes[L_CONV(CV1)] || {};
  ok(D1.type === 'conv_tiers' && D1.conv === CV1 && D1.tx === TX1, 'T · le détail n’est pas rangé sous SON n° de conversation et de transaction : ' + JSON.stringify([D1.type, D1.conv, D1.tx, Object.keys(F.lignes)]));
  ok(D1.statut === 'Problème après la livraison' && D1.litige === true, 'T · l’état « Problème après la livraison » n’est pas un litige : ' + JSON.stringify([D1.statut, D1.litige]));
  const ev = D1.evenements || [];
  ok(ev.length === 2 && /^2026-12-14/.test(ev[0].at || '') && ev[0].titre === 'Commande livrée' && /^Retourne la commande/.test(ev[1].titre || ''), 'T · les événements datés perdus : ' + JSON.stringify(ev));
  ok(!D1.messages && D1.nbMessages === 2, 'T · le texte d’un message rangé (jamais : règle des messages de l’outil), ou leur nombre perdu : ' + JSON.stringify([D1.messages, D1.nbMessages]));
  const tout = JSON.stringify(F.lignes);
  ok(!tout.includes(SECRET_MAIL) && !tout.includes('écris-moi') && !tout.includes('Je renvoie demain'), 'T · le texte d’un message (ou une adresse e-mail) rangé');
  ok(!JSON.stringify(P.posts).includes('écris-moi') && !JSON.stringify(P.envoisRelais).includes('écris-moi'), 'T · le texte d’un message sorti de la page');
  // R — le retour
  const RET = F.lignes[L_RET] || {};
  const r1 = (RET.retours || {})[TX1] || {};
  ok(r1.limite === '2026-12-28' && r1.lien === LIEN1 && /mondial relay/i.test(r1.transporteur || '') && r1.conv === CV1 && r1.compte === 'acheteur_banc_un' && r1.litige === true, 'R · le retour à faire (date limite lue, lien, transporteur, compte, litige) perdu : ' + JSON.stringify(r1));
  ok(Object.keys(RET.retours || {}).join() === TX1, 'R · un retour rangé sans SON n° de transaction, ou une date hors fenêtre devenue limite : ' + JSON.stringify(Object.keys(RET.retours || {})));
  ok(((RET.convs || {})[CV1] || {}).litige === true && ((RET.convs || {})[CV1] || {}).tx === TX1, 'R · l’état de la conversation (litige, n°) pas résumé : ' + JSON.stringify(RET.convs));
  ok(!((RET.convs || {})[CV3] || {}).litige, 'R · « Livrée » prise pour un litige');
  // P — le PDF : une autre adresse ⇒ rien ; le lien d'une conversation sans n° ⇒ rien ; l'adresse EXACTE ⇒ rangé
  await P.win.fetch(U_AUTRE); await P.win.fetch(LIEN2); await attendre(60);
  n = await transmettre(F, P, n);
  ok(!Object.keys(F.lignes).some((k) => /_bordretour_tiers_/.test(k)), 'P · un PDF téléchargé à une AUTRE adresse (ou sans n° de transaction) est rangé : ' + JSON.stringify(Object.keys(F.lignes).filter((k) => /bordretour/.test(k))));
  await P.win.fetch(LIEN1); await attendre(60);
  n = await transmettre(F, P, n);
  const B = F.lignes[L_PDF(TX1)] || {};
  ok(B.type === 'bordretour_tiers' && B.transaction === TX1 && B.sens === 'achat' && Buffer.from(String(B.pdfB64 || ''), 'base64').toString('latin1').includes('BANC-BON'), 'P · le PDF téléchargé à l’adresse exacte n’est pas rangé sous SON n° : ' + JSON.stringify([B.type, B.transaction, (B.pdfB64 || '').length]));
  ok(B.dateLimite === '2026-12-28' && B.dateLimiteIso === '2026-12-28T22:59:00.000Z' && /mondial relay/i.test(B.transporteurPdf || '') && B.account === 'acheteur_banc_un' && B.conv === CV1, 'P · les scalaires du retour manquent sur la ligne du PDF : ' + JSON.stringify([B.dateLimite, B.dateLimiteIso, B.transporteurPdf, B.account, B.conv]));
  // S — (29 déc., revue sécurité) un PDF FORGÉ par un script de la page, pour un n° que l'outil n'a jamais montré (pas dans
  //     le résumé des retours) ⇒ rien n'est rangé ; et le bordereau d'un retour connu n'est pas écrasé par une autre source.
  await F.envoyer({ from: 'vrm-tiers', action: 'retourpdf', tx: '9400000077', b64: PDF_AUTRE.toString('base64') }, SENDER);
  ok(!F.lignes[L_PDF('9400000077')], 'S · un PDF forgé pour un n° jamais montré par l’outil est rangé comme bordereau de retour');
  F.lignes[L_PDF(TX3)] = { type: 'bordretour_tiers', transaction: TX3, source: 'email', pdfB64: PDF_BON.toString('base64') };
  if (F.lignes[L_RET] && F.lignes[L_RET].retours) F.lignes[L_RET].retours[TX3] = { tx: TX3, conv: CV3 };
  await F.envoyer({ from: 'vrm-tiers', action: 'retourpdf', tx: TX3, b64: PDF_AUTRE.toString('base64') }, SENDER);
  ok((F.lignes[L_PDF(TX3)] || {}).source === 'email' && Buffer.from(String((F.lignes[L_PDF(TX3)] || {}).pdfB64 || ''), 'base64').toString('latin1').includes('BANC-BON'), 'S · le bordereau d’une autre source écrasé par l’outil : ' + JSON.stringify((F.lignes[L_PDF(TX3)] || {}).source));
  delete F.lignes[L_PDF(TX3)]; if (F.lignes[L_RET] && F.lignes[L_RET].retours) delete F.lignes[L_RET].retours[TX3];
  // F — relecture partielle : rien d'effacé
  REPONSES[U_D(CV1)] = DETAIL1_PARTIEL;
  await P.win.fetch(U_D(CV1)); await attendre(60);
  n = await transmettre(F, P, n);
  const D1b = F.lignes[L_CONV(CV1)] || {};
  ok((D1b.evenements || []).length === 3 && D1b.nbMessages === 2 && !D1b.messages && D1b.statut === 'Problème après la livraison' && D1b.retour && D1b.retour.limite === '2026-12-28', 'F · une relecture partielle efface des événements / messages / le retour : ' + JSON.stringify([(D1b.evenements || []).length, D1b.nbMessages, D1b.statut, D1b.retour]));
  const r1b = ((F.lignes[L_RET] || {}).retours || {})[TX1] || {};
  ok(r1b.limite === '2026-12-28' && r1b.lien === LIEN1, 'F · le résumé des retours perd la date limite après une relecture partielle : ' + JSON.stringify(r1b));
  // F — lectures ratées ⇒ rien écrit
  REPONSES[U_D(CV1)] = DETAIL1;
  const F2 = await fondAllume(ext, { lectureKO: (u) => /convtiers|retours_tiers/.test(u) });
  const P2 = pageOutil(ext);
  await P2.win.fetch(U_D(CV1)); await attendre(60);
  await transmettre(F2, P2);
  ok(!F2.lignes[L_CONV(CV1)] && !F2.lignes[L_RET], 'F · lecture de la ligne ratée et pourtant écrite : ' + JSON.stringify(Object.keys(F2.lignes)));

  // D — l'app
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?' + Date.now() + Math.random());
  const K = await imp('kopsRetours.js'), RA = await imp('retoursAchat.js'), RL = await imp('impression/retoursLot.js'), KM = await imp('kopsMessages.js');
  const lignesRet = [{ id: L_RET, retours: (F.lignes[L_RET] || {}).retours || null, convs: (F.lignes[L_RET] || {}).convs || null },
    { id: `harvest_${OWNER}_retours_tiers_t2`, retours: { 9400000002: { tx: '9400000002', conv: '7400000009', limite: '2026-12-29', page: 'https://v-tools.banc.invalid/inbox', compte: 'acheteur_banc_deux' } }, convs: {} }];
  const lignesPdf = [{ id: L_PDF(TX1), transaction: TX1, pdf: 'true' }, { id: L_PDF('9400000002'), transaction: '9400000002', pdf: null }];
  const bords = K.bordsDeKops(lignesRet, lignesPdf);
  const b1 = (bords || []).find((b) => b.tx === TX1) || {}, b2 = (bords || []).find((b) => b.tx === '9400000002') || {};
  ok(b1.pdf === true && b1.ligne === L_PDF(TX1) && b1.dateLimiteIso === '2026-12-28T22:59:00.000Z' && b1.via === 'kops' && b1.account === 'acheteur_banc_un', 'D · bordsDeKops : le retour de Kops n’a pas SA ligne de PDF / sa date limite : ' + JSON.stringify(b1));
  ok(b2.pdf === false && !b2.ligne && b2.via === 'vtools' && b2.lienOutil === 'https://v-tools.banc.invalid/inbox', 'D · bordsDeKops : une ligne SANS PDF dite récupérée, ou le lien vers l’outil perdu : ' + JSON.stringify(b2));
  ok(K.bordsDeKops(null, []) === null && K.bordsDeKops(undefined, []) === undefined, 'D · bordsDeKops : « pas su » / « en cours » rendus comme une liste');
  const achats = [{ transaction_id: TX1, title: 'Article banc 1', status: 'Problème après la livraison', account: 'acheteur_banc_un' }, { transaction_id: '9400000002', title: 'Article banc 2', status: 'Livrée' }];
  const res = RA.retoursAchat({ bords, achats, remb: [], demandes: [], transp: new Map(), track: [], departs: new Map(), maintenant: Date.parse('2026-12-22T10:00:00Z') });
  const c1 = (res.cartes || []).find((c) => c.tx === TX1) || {}, c2 = (res.cartes || []).find((c) => c.tx === '9400000002') || {};
  ok(c1.pdf === true && c1.ligne === L_PDF(TX1) && c1.limiteIso === '2026-12-28T22:59:00.000Z' && c1.via === 'kops' && c1.litige === true, 'D · la carte de l’achat (par SON n°) n’a pas le PDF de Kops / la date limite / le litige : ' + JSON.stringify([c1.pdf, c1.ligne, c1.limiteIso, c1.via, c1.litige]));
  ok(!c2.pdf && c2.sansPdf && c2.sansPdf.raison === 'outil-pas-recupere' && c2.sansPdf.lien === 'https://v-tools.banc.invalid/inbox', 'D · sans PDF : la carte ne dit pas « pas encore récupéré » avec le lien vers l’outil : ' + JSON.stringify([c2.pdf, c2.sansPdf]));
  const lot = RL.lignesRetoursLot(res);
  const l1 = lot.find((l) => l.tx === TX1) || {};
  ok(lot.length === 1 && l1.site === 'retour' && l1.ligne === L_PDF(TX1) && l1.via === 'kops' && l1.compte === 'acheteur_banc_un', '« Imprimer » : le retour de Kops pas proposé (seul, à part des ventes, avec SA ligne et SON compte), ou un retour sans PDF proposé : ' + JSON.stringify(lot.map((l) => [l.tx, l.site, l.ligne, l.compte])));
  const lit = K.litigesParTx(lignesRet);
  ok(lit instanceof Map && lit.get(TX1) && lit.get(TX1).litige === true && !(lit.get(TX3) || {}).litige, 'D · le litige de l’achat (par SON n°) perdu : ' + JSON.stringify(lit && [...lit]));
  const convs = Object.entries(M).map(([id, c]) => KM.conversationNette(id, c, 'kops')).filter(Boolean);
  const cats = K.categoriesDe(convs);
  ok(cats.length === 1 && cats[0].cle === 'post_purchase' && cats[0].n === 1, 'D · les catégories comptent une conversation masquée, ou la masquée est perdue : ' + JSON.stringify(cats));
  ok(convs.some((c) => c.masquee === true), 'D · la conversation masquée perdue par l’app (kopsMessages)');
  // Lectures : projetées, jamais `select=data` sur la ligne du PDF ; le PDF lu par SA ligne.
  const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  ok(/id=like\.\$\{MOTIF_BORDRETOUR_TIERS\}&select=\$\{SELECT_BORDRETOUR_TIERS\}/.test(app) && !/select=data/.test(K.SELECT_BORDRETOUR_TIERS) && /meta->>/.test(K.SELECT_BORDRETOUR_TIERS), 'D · la ligne du PDF lue avec `data` (lourde) ou pas lue');
  const compta = fs.readFileSync(path.join(src, 'ecrans', 'Comptabilite.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  ok(/lirePdfLigne\(c\.ligne \|\| `email_bordretour_\$\{c\.tx\}`\)/.test(compta) && /lirePdfLigne\(l\.ligne \|\| `email_bordretour_\$\{l\.tx\}`\)/.test(compta), 'D · le PDF de Kops n’est pas lu par SA ligne (carte et « Imprimer »)');
  return ko;
}

const MUTATIONS = [
  ['sécurité : un PDF gardé pour un n° jamais montré', 'ext', 'background.js', "if (!r0 || typeof r0 !== 'object') { noterDiag('tiers_bordretour_inconnu'); return { ok: false, code: 'inconnu' }; }", ''],
  ['sécurité : le bordereau d’une autre source écrasé', 'ext', 'background.js', "if (ex[0] && ex[0].src && String(ex[0].src) !== outil.code)", 'if (false)'],
  ['forme : le détail jamais lu', 'ext', 'tiers-forme.js', 'if (!km) return null;\n    const conv', 'return null;\n    const conv'],
  ['forme : le texte d’un message sort de la page', 'ext', 'tiers-forme.js', '      nbMsg++;\n', "      nbMsg++; (r.messages = r.messages || []).push({ texte: String(e.body || '') });\n"],
  ['fond : relecture partielle baisse le nombre de messages', 'ext', 'background.js', 'if (a && a.nbMessages > (n.nbMessages || 0)) out.nbMessages = a.nbMessages;', ''],
  ['forme : date hors fenêtre acceptée', 'ext', 'tiers-forme.js', "if (Number.isFinite(at) && (ms < at - 86400000 || ms > at + 90 * 86400000)) return '';", ''],
  ['forme : PDF d’une autre adresse rangé', 'ext', 'tiers-forme.js', 'if (!cle || !cle.tx) return;', 'if (!cle) cle = [...liensRetour.values()].find((x) => x.tx); if (!cle || !cle.tx) return;'],
  ['forme : litige de l’état oublié', 'ext', 'tiers-forme.js', 'if (r.statut && RE_LITIGE.test(r.statut)) r.litige = true;', ''],
  ['forme : masquée oubliée', 'ext', 'tiers-forme.js', "if (km && typeof x[km] === 'boolean') r.masquee = x[km];", ''],
  ['relais : détails pas transmis', 'ext', 'tiers-relais.js', 'if (ds.length) { na++;', 'if (false) { na++;'],
  ['fond : masquée jetée', 'ext', 'background.js', "if (typeof x.masquee === 'boolean') o.masquee = x.masquee;   // 21 déc.", '//'],
  ['fond : détail écrit sur lecture ratée', 'ext', 'background.js', "const lu = await tiersLireLigne(id, owner, 'd:data');", "const lu = (await tiersLireLigne(id, owner, 'd:data')) || [];"],
  ['fond : résumé écrit sur lecture ratée', 'ext', 'background.js', "const luR = await tiersLireLigne(idR, owner, 'r:data->retours,c:data->convs');", "const luR = (await tiersLireLigne(idR, owner, 'r:data->retours,c:data->convs')) || [];"],
  ['fond : relecture partielle efface les événements', 'ext', 'background.js', 'out.evenements = tiersUnion(a && a.evenements, n.evenements', 'out.evenements = tiersUnion(null, n.evenements'],
  ['fond : retour sans n° de transaction', 'ext', 'background.js', 'if (n.tx && n.retour) {', 'if (n.retour) {'],
  ['fond : date limite pas posée sur le PDF', 'ext', 'background.js', 'data.dateLimiteIso = `${r.limite}T22:59:00.000Z`;', ''],
  ['app : ligne sans PDF dite récupérée', 'src', 'kopsRetours.js', "if (tx && pdf && str(l.transaction || tx) === tx) m.set(tx, id);", 'if (tx) m.set(tx, id);'],
  ['app : « pas encore récupéré » oublié', 'src', 'retoursAchat.js', "c.via ? { raison: 'outil-pas-recupere'", "false ? { raison: 'outil-pas-recupere'"],
  ['app : litige par n° oublié', 'src', 'kopsRetours.js', 'if (o.tx && (o.litige || o.statut))', 'if (false)'],
  ['app : catégories comptent les masquées', 'src', 'kopsRetours.js', 'if (!c || c.masquee) continue;', 'if (!c) continue;'],
  ['app : retours pas rangés par compte', 'src', 'impression/retoursLot.js', 'compte: str(c.nomCompte || c.compte),', "compte: '',"],
  ['écran : PDF de Kops pas lu par sa ligne', 'src', 'ecrans/Comptabilite.jsx', 'lirePdfLigne(c.ligne || `email_bordretour_${c.tx}`)', 'lirePdfLigne(`email_bordretour_${c.tx}`)'],
  ['app : ligne du PDF lue par data', 'src', 'kopsRetours.js', "'id,transaction:meta->>transaction,pdf:meta->>_pdf,receivedAt:meta->>receivedAt'", "'id,data'"],
];

async function principal() {
  const ext = path.join(RACINE, 'vinted-sync-extension'), src = path.join(RACINE, 'src');
  const ko = await juger(ext, src).catch((e) => ['exception : ' + (e && e.stack)]);
  for (const m of ko) console.log('🔴 ' + m);
  if (!ko.length) console.log('✅ audit-kops-retours : litiges, retours à faire (date limite lue), bordereaux de retour (adresse exacte), catégories et masquées — par identité, rien envoyé');
  if (!process.argv.includes('--mutations')) process.exit(ko.length ? 1 : 0);
  let rouges = 0;
  for (const [nom, ou, f, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-retours-'));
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
