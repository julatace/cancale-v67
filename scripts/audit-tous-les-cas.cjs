#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  TOUS LES CAS (<tous-les-cas-regle>, 2 janv. 2027)
//  Julien : « tu dois, pour l'extension, envisager tous les cas possibles […] je t'ai fait à chaque fois des situations différentes et ça n'a
//  pas marché » · « quand les republications ont coupé, on pouvait plus reprendre ; de base, elles devraient même pas couper ».
//  Une MATRICE engendrée par programme : TRAVAUX × ÉTAPES × ÉVÈNEMENTS, jouée sur le VRAI background.js (scripts/_fond-vm.cjs), la VRAIE file
//  des favoris du serveur (api/_lib/favoris-file.js), un faux Vinted À ÉTAT, une fausse horloge, un faux Chrome (onglets, service worker,
//  redémarrage). Après chaque combinaison, les mêmes INVARIANTS :
//   I1 un geste sur un travail ne change jamais l'autre ;
//   I2 SON arrêt arrête tout de suite et ne repart pas seul ; tout autre arrêt reprend seul ; « Reprendre » relance toujours ;
//   I3 jamais une annonce supprimée sans brouillon, jamais deux mises en ligne, jamais deux messages au même acheteur, rien de perdu ;
//   I4 ce qui est publié dit le vrai (`serieEnBref`, `vrmFavorisCarte`, `vrmFavorisDirect`) : jamais « en cours » sans rien ni raison, jamais muet ;
//   I5 compte de l'onglet, pause 403/429, une requête à la fois : inchangés.
//  Données inventées. `--part=i/n` · `--seul=<texte>` · `--src <background.js>` · `--prouve` (mutations) · `--liste`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const iS = process.argv.indexOf('--src'), R = path.join(__dirname, '..');
const BG = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(R, 'vinted-sync-extension', 'background.js');
const UID = '111', AUTRE = '222', OWNER = '11111111-1111-4111-8111-111111111111', MIN = 60000;
const N = 3, IDS = ['9101', '9102', '9103'];
const copie = (x) => JSON.parse(JSON.stringify(x)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const photo = (i, k) => `https://images1.vinted.net/t/0${k}_0121e_test${String.fromCharCode(65 + i)}AAA000${k}/f800/${k}.jpeg`;
const PRIX = { amount: '60.0', currency_code: 'EUR' };
const item = (id) => ({ id: Number(id), user_id: Number(UID), title: 'Article test ' + id, description: 'Très bon état, peu porté', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, is_draft: false, is_closed: false, is_hidden: false, is_reserved: false,
  photos: [1, 2, 3].map((k) => ({ id: Number(id) * 10 + k, orientation: 0, url: photo(Number(id) - 9101, k), full_size_url: photo(Number(id) - 9101, k) })) });
let F, FP, FA, FX;   // les vraies règles du serveur
// ── Le monde : Vinted, VRM, Chrome ────────────────────────────────────────────
function monde(o = {}) {
  const m = { dec: 0, lignes: { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: {} }, vinted_item_details: {}, vrm_vinted_modele: {} }, pas: [], mal: [], compte: UID, nJeton: 1, rechargements: 0, arrets: [], lots: 0, nJ: 0, file: null, auto: { actif: false },
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111-shop', status: 'complete', active: true, windowId: 1 }], v: { anciennes: {}, brouillons: {}, nPhoto: 500, nDraft: 88000, crees: {}, suppr: {}, publ: {}, messages: {}, offres: {}, convs: {} } };
  m.t = () => Date.now() + m.dec;
  IDS.forEach((id, i) => { m.v.anciennes[id] = 'en-ligne'; m.lignes.main.vinted_annonce_numeros[id] = { numero: String(400 + i) };
    m.lignes[`coffre_${UID}_${id}`] = { id, uid: UID, title: 'Article test ' + id, price: 60, desc: 'Très bon état, peu porté', photos: [1, 2, 3].map((k) => photo(i, k)) };
    m.lignes.vrm_vinted_modele[id] = { corps: JSON.stringify({ item: item(id) }), at: new Date().toISOString(), uid: UID }; });
  for (let i = 0; i < 9; i++) m.lignes.main.vinted_annonce_numeros[String(9000 + i)] = { numero: String(40 + i) };
  m.neuf = () => { const n = ++m.nJeton; m.jeton = `${b64({ alg: 'HS256' })}.${b64({ account_id: Number(m.compte), exp: Math.floor((m.t() + 2 * 3600000) / 1000), n })}.s${n}`; m.expire = false; m.cookieParti = false; }; m.neuf();
  m.store = { __commeBleamDefaut: true, vrmPiloteFavoris: { relu: { [UID]: { actif: false, at: Date.now() } } } };
  if (o.serie !== false) m.store.vrmAtelierRepub = { v: 1, uid: UID, ids: IDS.slice(), i: 0, espacement: { mode: 'fixe', min: 5, max: 5 }, photo: null, options: { photos: false, titre: null, prix: null, cloud: true, publier: true, delai: 2 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 1000, paires: {}, noms: {} };
  return m;
}
const S = (m) => m.store.vrmAtelierRepub || null, FC = (m) => m.store.vrmFavorisCarte || null, ATT = (m) => Object.values(m.store.vrmRepubAttente || {});
const enLigne = (m, id) => (m.v.anciennes[id] === 'en-ligne' ? 1 : 0) + Object.values(m.v.brouillons).filter((b) => b.de === id && b.etat === 'en-ligne').length;
const ETAPE = (e) => { const c = e.chemin; if (e.methode === 'PUT') return 'prix'; if (e.methode === 'POST') return /\/attributes$/.test(c) ? 'attributs' : /\/api\/v2\/photos$/.test(c) ? 'photo' : /\/drafts$/.test(c) ? 'brouillon' : /items\/\d+\/delete$/.test(c) ? 'suppression' : /\/completion$/.test(c) ? 'mise-en-ligne' : /\/inquiries$|\/conversations$/.test(c) ? 'conversation' : /\/offers$/.test(c) ? 'offre' : /\/replies$/.test(c) ? 'message' : 'autre'; return /\/item_upload\/items\/91\d+$/.test(c) ? 'lecture' : 'autre'; };
const UU = (i) => `0000000${i}-71a1-4c2b-9d3e-0123456789ab`, UI = (c) => Number((/conversations\/0000000(\d)-/.exec(c) || [])[1]);
const conv = (i) => ({ id: 3000 + i, opposite_user: { id: 7000 + i, login: 'membre_' + i }, transaction: { id: 5000 + i, item_id: 9000 + i, item_title: 'Baskets ' + (36 + i) }, allow_reply: true, messages: [] });
function vinted(m, e) {
  const v = m.v, t = ETAPE(e), c = e.chemin; let x;
  const ok = (body) => ({ status: 200, body });
  if (t === 'attributs') return ok({ attributes: [] });
  if (t === 'photo') return ok({ id: ++v.nPhoto, orientation: 0, ai_detected: false });
  if (t === 'brouillon') { const d = JSON.parse(e.corps).draft, de = String(d.title).slice(13), id = ++v.nDraft; v.brouillons[id] = { de, etat: 'brouillon', photos: (d.assigned_photos || []).map((p) => p.id) }; v.crees[de] = (v.crees[de] || 0) + 1; return ok({ draft: { id } }); }
  if (t === 'suppression') { const id = /items\/(\d+)\/delete/.exec(c)[1]; if (v.anciennes[id] !== 'en-ligne') return { status: 404, body: {} }; if (!Object.values(v.brouillons).some((b) => b.de === id)) m.mal.push('I3 supprimée sans brouillon ' + id); v.anciennes[id] = 'partie'; v.suppr[id] = (v.suppr[id] || 0) + 1; return ok({ code: 0 }); }
  if (t === 'mise-en-ligne') { const id = /drafts\/(\d+)\/completion/.exec(c)[1], b = v.brouillons[id]; if (!b) return { status: 404, body: {} }; if (b.etat === 'en-ligne') { m.mal.push('I3 deux mises en ligne ' + b.de); return { status: 400, body: {} }; } b.etat = 'en-ligne'; v.publ[b.de] = (v.publ[b.de] || 0) + 1; if (enLigne(m, b.de) > 1) m.mal.push('I3 deux en ligne ' + b.de); return ok({ item: { id: Number(id) } }); }
  if (t === 'conversation' && /inquiries$/.test(c)) { const b = JSON.parse(e.corps || '{}'), i = Number((b.item_ids || [])[0]) - 9000, neuve = !v.convs[i]; if (Number(b.receiver_id) !== 7000 + i) m.mal.push('I3 mauvaise personne'); v.convs[i] = v.convs[i] || { msgs: [] }; return { status: neuve ? 201 : 200, body: { inquiry_id: 'q' + i, transaction_id: 5000 + i, conversation_id: UU(i), read_after_write_token: 'x.y.z' } }; }
  if (t === 'message' && /messaging/.test(c)) { const i = UI(c), k = 3000 + i; let txt = ''; try { txt = JSON.parse(e.corps).content; } catch (_) {} v.messages[k] = (v.messages[k] || 0) + 1; if (v.messages[k] > 1) m.mal.push('I3 deux messages au même acheteur ' + k); v.convs[i].msgs.push({ id: 'm' + k + v.messages[k], entity_type: 'message', user_id: Number(UID), content: txt }); return { status: 201, body: { conversation_id: UU(i), data: { content: txt } } }; }
  if (t === 'autre' && /\/messaging\/main\/conversations\/[0-9a-f-]{36}$/.test(c.split('?')[0])) { const i = UI(c); return v.convs[i] ? ok({ conversation: { id: UU(i), core_id_deprecated: 3000 + i, allow_reply: true, opposite_users: [{ id: 7000 + i, login: 'membre_' + i }], data: { transaction_id: 5000 + i, items: [{ id: 9000 + i }] }, messages: v.convs[i].msgs } }) : { status: 404, body: {} }; }
  if (/phone_verification/.test(c)) return ok({ code: 0 });
  if (t === 'conversation') { let b = {}; try { b = JSON.parse(e.corps || '{}'); } catch (_) {} return ok({ code: 0, conversation: conv(Number(b.item_id) - 9000) }); }
  if (t === 'offre') { const k = (/transactions\/(\d+)/.exec(c) || [])[1] || c; v.offres[k] = (v.offres[k] || 0) + 1; return ok({ code: 0 }); }
  if (t === 'message') { const k = (/conversations\/(\d+)/.exec(c) || [])[1] || c; v.messages[k] = (v.messages[k] || 0) + 1; if (v.messages[k] > 1) m.mal.push('I3 deux messages au même acheteur ' + k); return ok({ code: 0 }); }
  if (/\/inbox-notifications\/v1\/notifications/.test(c)) return ok({ notifications: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ id: 'n' + i, entry_type: 20 })) });
  if ((x = /\/api\/v2\/conversations\/(\d+)$/.exec(c))) return ok({ conversation: conv(Number(x[1]) - 3000) });
  if ((x = /\/api\/v2\/transactions\/(\d+)$/.exec(c))) { const i = Number(x[1]) - 5000; return ok({ transaction: { id: 5000 + i, item_id: 9000 + i, buyer_id: 7000 + i, seller_id: Number(UID), item_title: 'Baskets ' + (36 + i), item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } }); }
  if ((x = /\/item_upload\/items\/(\d+)$/.exec(c))) { if (v.anciennes[x[1]] === 'en-ligne') return ok({ item: item(x[1]) }); const b = v.brouillons[x[1]]; return b ? ok({ item: Object.assign(item(b.de), { id: Number(x[1]), is_draft: b.etat !== 'en-ligne', photos: b.photos.map((p) => ({ id: p, orientation: 0 })) }) }) : { status: 404, body: {} }; }
  if (/\/wardrobe\//.test(c)) { const l = [...Object.entries(v.brouillons).map(([id, b]) => ({ id: Number(id), title: 'Article test ' + b.de, is_draft: b.etat !== 'en-ligne', is_closed: false, is_hidden: false, price: PRIX, url: 'https://www.vinted.fr/items/' + id, photos: b.photos.slice(0, 1).map((p) => ({ id: p })) })).reverse(), ...IDS.filter((i) => v.anciennes[i] === 'en-ligne').map((i) => ({ id: Number(i), title: 'Article test ' + i, is_draft: false, is_closed: false, is_hidden: false, price: PRIX, url: 'https://www.vinted.fr/items/' + i, photos: [{ id: Number(i) * 10 + 1 }] }))]; return ok({ items: l, pagination: { total_entries: l.length } }); }
  return { status: 404, body: {} };
}
// La VRAIE file des favoris du serveur, à l'heure du monde.
const cible = (i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' });
function lancerFile(m, ids, o = {}) { m.file = F.lancerFile(m.file, Object.assign({ owner: OWNER, targets: ids.map(cible), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: m.t(), lot: 'lot' + (++m.lots), offre: null }, o)).data; }
function rangerAuto(m, ids) { lancerFile(m, ids, { ajouter: !!m.file }); const g = m.file.groupes[OWNER]; g.auto = { reglages: FA.validerAutoFavoris({ actif: true }), allumeLe: m.t() - 864e5, journal: [] }; g.jobs.forEach((j) => { if (ids.some((i) => j.notificationId === 'n' + i)) Object.assign(j, { lot: 'auto', auto: true, le: new Date(m.t() - 3600000).toISOString() }); }); }
function vrm(m) {
  return (req) => {
    if (m.vrmMuet || m.reseau) return { reseau: true };
    const c = req.corps || {}, now = m.t();
    if (req.mode === 'permis') return { status: 200, body: { ok: true, plan: 'pro' } };
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    if (c.action === 'auto' && m.file) for (const j of m.file.groupes[OWNER].jobs) if (j.auto && FX.reprenable(j)) { j.etat = 'attente'; delete j.raison; m.file.groupes[OWNER].active = true; m.file.groupes[OWNER].raison = ''; }   // comme api/_lib/favoris-auto.js : un refus passager, rien d'écrit, est remis en file
    const jobs = () => (m.file && m.file.groupes && m.file.groupes[OWNER] ? m.file.groupes[OWNER].jobs : []), aVenir = jobs().filter((j) => j.auto && j.etat === 'attente');
    const vueAuto = { reglages: { actif: m.auto.actif }, aVenir: aVenir.length, suivant: aVenir[0] ? { n: aVenir[0].notificationId, nom: 'membre', itemId: aVenir[0].itemId } : null };
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(m.file), OWNER); v.auto = vueAuto; return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      let r; const a = c.action;
      if (a === 'auto_regler') { m.auto.actif = c.reglages.actif; if (m.file && m.file.groupes[OWNER]) { const g = m.file.groupes[OWNER]; if (g.auto) g.auto.reglages.actif = m.auto.actif; if (!m.auto.actif) for (const j of g.jobs) if (j.auto && j.etat === 'attente') { j.etat = 'annule'; j.raison = 'auto_arrete'; } }   /* comme reglerAuto */ vueAuto.reglages.actif = m.auto.actif; return { status: 200, body: { ok: true, uid: UID, vue: { auto: vueAuto } } }; }
      if (a === 'auto_pause') return { status: 200, body: { ok: true, uid: UID, vue: { auto: vueAuto } } };
      if (a === 'auto') { const V0 = m.file ? F.vueFile(m.file, OWNER) : null, pr = V0 ? Number(V0.prochain) || 0 : 0; return { status: 200, body: { ok: true, uid: UID, serveur: now, etat: !m.auto.actif ? 'eteint' : aVenir.length ? (pr > now ? 'espacement' : 'a_reserver') : 'rien', ...(pr > now ? { jusqua: pr } : {}), vue: { auto: vueAuto } } }; }
      if (a === 'lancer') { const l = (c.selection || []).map((s) => cible(Number(String(s).slice(1)))); r = F.lancerFile(m.file, { owner: OWNER, targets: l, message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: now, lot: 'lot' + (++m.lots), offre: null, ajouter: c.ajouter === true }); }
      else if (a === 'suivant') r = F.reserverFile(m.file, { owner: OWNER, maintenant: now, jeton: `00000000-0000-4000-8000-${String(++m.nJ).padStart(12, '0')}`, suivi: 's' });
      else if (a === 'consommer') r = F.consommerFile(m.file, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (a === 'verifier') r = F.verifierReservation(m.file, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (a === 'terminer') { const t = FP.traduireResultatFavori(c.brut); (m.fins = m.fins || []).push(t.resultat + ':' + t.raison + ':' + JSON.stringify(c.brut).slice(0, 160)); r = F.terminerFile(m.file, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs, aucunEnvoi: t.aucunEnvoi === true, offreFaite: t.offreFaite === true }); }
      else if (a === 'trancher') r = F.trancherIncertain(m.file, { owner: OWNER, notificationId: c.notificationId, parti: c.parti, maintenant: now, preuve: c.preuve });
      else if (a === 'prolonger') r = F.prolongerFile(m.file, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (a === 'arreter') r = F.arreterFile(m.file, OWNER);
      else if (a === 'reprendre') r = F.reprendreFile(m.file, { owner: OWNER, maintenant: now });
      else return { status: 200, body: { ok: true, uid: UID } };
      if (r.data) m.file = r.data;
      const comp = ['suivant', 'consommer', 'verifier'].includes(a), v = comp ? r.valeur.vue : r.valeur;
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, comp ? r.valeur : { vue: r.valeur }, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
}
const BLOQUE = () => new Promise(() => {});
// Un fond neuf sur le même monde : Chrome qui relance le service worker, une mise à jour, le navigateur rouvert.
function fond(m) {
  let mort = false; m.store.__repubRequetes = true; m.store.__favorisRequetes = true; m.store.__commeBleamDefaut = true;
  const f = faireFond({ src: BG, lignes: m.lignes, connecte: UID, store: m.store, onglets: m.onglets, cdn: () => (m.reseau ? { status: 0 } : { status: 200 }), comptes: [{ vinted_user_id: UID, login: 'shop_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    lectureKO: () => !!(m.baseMuette || m.reseau), ecritureKO: () => !!(m.baseMuette || m.reseau), vrm: vrm(m),
    vinted: async (e) => {
      const t = ETAPE(e), id = (/items\/(9\d+)/.exec(e.chemin) || [])[1] || '', now = m.t();
      if (m.reseau) throw new TypeError('Failed to fetch');
      m.pas.push({ t: t === 'autre' ? e.chemin.slice(0, 60) : t, ecrit: e.methode !== 'GET' && t !== 'autre', id, at: now });
      if (m.compte !== UID && e.methode !== 'GET') m.mal.push('I5 écriture sur un autre compte : ' + t);
      if (Number((m.store.vrmPauseVinted || {}).jusqua) > now + 1000 && t !== 'autre') m.mal.push('I5 requête pendant la pause de Vinted : ' + t);
      if (m.expire) return { status: 401, body: { code: 100, message_code: 'invalid_authentication_token' } };
      if (m.captcha) return { status: 403, body: '<html><script src="https://geo.captcha-delivery.com/c.js"></script></html>', headers: { 'x-datadome': 'protected' } };
      if (m.coup) { const r = await m.coup(t, e, m); if (r !== undefined) return r; }
      return vinted(m, e);
    } });
  m.tuer = () => { mort = true; }; f.vif = () => !mort;
  const c = f.ctx; c.__dec = () => m.dec;
  vm.runInContext('{ const D0 = Date; const D = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + __dec()); } static now() { return D0.now() + __dec(); } }; globalThis.Date = D; }', c);
  c.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-page-banc-0123456789' } : null), scripts: [] };
  const la = () => (m.cookieParti || !m.onglets.length && false ? null : m.compte);
  c.getCookie = async (dom, nom) => (nom === 'access_token_web' && dom === 'www.vinted.fr' && la() ? m.jeton : null);
  c.activeUidForDomain = async (dom) => (dom === 'www.vinted.fr' ? la() : null); c.activeAccountId = c.activeUidForDomain;
  c.compteDuPays = async (h) => (/vinted\.fr$/.test(String(h)) ? la() : null);
  c.compteConnecte = async () => la(); c.ongletCarte = (s) => (s && s.tab) || m.onglets[0] || null; c.notifierApp = async () => {};
  c.compteVintedDeLOnglet = async (s) => { const t = (s && s.tab) || m.onglets[0]; return t && la() ? { uid: la(), dom: 'www.vinted.fr', tab: t } : null; };
  c.compteOngletPourAuto = async () => (m.onglets.length && la() === UID && !(await c.pauseVinted()) && !(await c.secuRobotDit('vinted', UID)) ? UID : null);
  c.clocheAgentSiDue = async () => {}; c.precieuxBloque = async () => false; c.apercuModif = async () => null; c.atelierVerifAvantSuite = async () => null;
  c.apercuCarteFrais = async () => ({ ok: true, apercu: { reglages: { offreMode: 'aucune' }, items: [] } }); c.cochablesApercu = () => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => 'n' + i);
  c.planifierPilote = () => {}; c.planifierFavorisCarte = () => {};   // le temps du monde appelle les tours lui-même
  c.chrome.tabs.reload = async () => { m.rechargements++; if (m.renouvelle !== false) m.neuf(); else setTimeout(() => { m.dec += 30000; }, 6); };   // VRM attend 25 s sa session : l'heure du monde avance
  c.chrome.tabs.query = async () => m.onglets.slice();
  c.chrome.tabs.remove = async (ids) => { for (const id of [].concat(ids)) { const i = m.onglets.findIndex((t) => t.id === id); if (i >= 0) m.onglets.splice(i, 1); } };
  const es = c.chrome.scripting.executeScript; c.chrome.scripting.executeScript = async (o) => { if (!m.onglets.some((t) => t.id === o.target.tabId)) throw new Error('No tab with id'); return es(o); };
  const st = c.chrome.storage.local, get = st.get, set = st.set, fe = c.fetch;
  st.get = (...a) => (mort ? BLOQUE() : get.apply(st, a)); st.set = (...a) => (mort ? BLOQUE() : set.apply(st, a)); c.fetch = (...a) => (mort ? BLOQUE() : fe(...a));
  return f;
}
// ── Les ÉVÈNEMENTS. `voulu` : SON arrêt ('serie' | 'favoris' | 'tout') ; `fin(m, f)` : la cause disparaît, `apres` minutes plus tard. ──
const de = (m) => ({ tab: Object.assign({}, m.onglets[0] || { id: 7, url: 'https://www.vinted.fr/' }) });
const fermerOnglet = async (m, f, tous) => { const ids = m.onglets.map((t) => t.id); m.gardes = m.onglets.splice(0, tous ? 99 : 1); for (const fn of f.j.surFerme || []) { try { await fn(ids[0], { windowId: 1, isWindowClosing: false }); } catch (_) {} } };
const rouvrir = (m) => { if (!m.onglets.length) m.onglets.push({ id: 70 + (++m.nJ), url: 'https://www.vinted.fr/', status: 'complete', active: true, windowId: 1 }); };
const lancerMain = (m, f, ids) => f.ctx.favorisCarte({ quoi: 'lancer', uid: m.compte, confirme: true, selection: ids.map((i) => 'n' + i), reglages: { offreMode: 'aucune', message: 'Bonjour {pseudo} !' }, sansOffre: true }, de(m));
const coupe = (rep) => { let n = 0; return (m) => { const c0 = m.coup; m.coup = (t, e) => (t !== 'autre' && !n++ ? rep() : undefined); void c0; }; };
// SA page Vinted rechargée par lui : elle rend ses données, l'extension les capte (lecture passive).
const saPage = async (f) => { await f.ctx.noterLuNormal(UID); await f.ctx.secuLectureNormale('vinted', UID); };
const EVENEMENTS = {
  'rien': {},
  'favoris auto allumés': { fait: async (m, f) => { rangerAuto(m, [0, 1]); m.attendus = [0, 1]; m.r = await f.ctx.favorisAutoCarte({ actif: true, confirme: true }, de(m)); } },
  'favoris auto éteints': { voulu: 'auto', fait: async (m, f) => { m.r = await f.ctx.favorisAutoCarte({ actif: false }, de(m)); } },
  'favoris auto éteints puis rallumés': { fait: async (m, f) => { await f.ctx.favorisAutoCarte({ actif: false }, de(m)); m.r = await f.ctx.favorisAutoCarte({ actif: true, confirme: true }, de(m)); } },
  'envoi à la main lancé': { fait: async (m, f) => { m.attendusMain = [5, 6]; m.r = await lancerMain(m, f, [5, 6]); } },
  'envoi à la main arrêté': { voulu: 'main', fait: async (m, f) => { m.r = await f.ctx.favorisCarte({ quoi: 'arreter', uid: UID, confirme: true }, de(m)); } },
  'série arrêtée': { voulu: 'serie', fait: async (m, f) => { m.r = await f.ctx.atelierArreter(); } },
  'série arrêtée, double toucher': { voulu: 'serie', double: true, fait: async (m, f) => { await Promise.all([f.ctx.atelierArreter(), f.ctx.atelierArreter()]); } },
  'tout arrêté': { voulu: 'tout', fait: async (m, f) => { m.r = await f.ctx.arreterToutPartout(de(m)); } },
  'tout arrêté, double toucher': { voulu: 'tout', double: true, fait: async (m, f) => { await Promise.all([f.ctx.arreterToutPartout(de(m)), f.ctx.arreterToutPartout(de(m))]); } },
  'tout arrêté puis Chrome fermé 3 h': { voulu: 'tout', fait: async (m, f) => { await f.ctx.arreterToutPartout(de(m)); m.tuer(); m.dec += 3 * 3600000; m.demarre = true; } },
  'panneau fermé': { fait: async (m, f) => { for (const a of ['panneauFerme', 'fermer']) try { f.ctx.chrome.runtime.onMessage && await f.dire && f.dire({ from: 'vrm-badge', action: a }); } catch (_) {} } },
  'un onglet fermé, rouvert après 12 min': { fait: (m, f) => fermerOnglet(m, f), apres: 12, fin: rouvrir },
  'onglet de travail de VRM fermé, le sien reste': { fait: async (m, f) => { m.store.vrmOngletTravail = Object.assign({}, m.store.vrmOngletTravail, { tabId: 9, uid: UID, dom: 'www.vinted.fr', maj: m.t() }); for (const fn of f.j.surFerme || []) { try { await fn(9, { windowId: 1, isWindowClosing: false }); } catch (_) {} } } },
  'tous les onglets fermés 3 h': { fait: (m, f) => fermerOnglet(m, f, true), apres: 180, fin: rouvrir },
  'page rechargée': { avant: true, fait: async (m, f) => { for (const t of m.onglets) { t.status = 'loading'; } setTimeout(() => { for (const t of m.onglets) t.status = 'complete'; }, 20); m.perdue = true; } },
  'fond tué avant': { avant: true, tue: true, fait: async (m) => { m.tuer(); } },
  'fond tué après': { tue: true, fait: async (m) => { m.tuer(); } },
  'Chrome fermé 30 h puis rouvert': { tue: true, fait: async (m) => { m.tuer(); m.dec += 30 * 3600000; m.onglets.splice(0); m.demarre = true; m.neuf(); }, apres: 2, fin: rouvrir },
  'veille 2 h': { fait: async (m) => { m.dec += 2 * 3600000; } },
  'veille 2 h, fond tué': { tue: true, fait: async (m) => { m.tuer(); m.dec += 2 * 3600000; m.expire = true; }, apres: 130, fin: async (m, f) => { if (m.expire) { m.neuf(); await saPage(f); } } },
  'autre compte 40 min': { fait: async (m) => { m.compte = AUTRE; m.neuf(); }, apres: 40, fin: (m) => { m.compte = UID; m.neuf(); } },
  'session expirée, VRM la renouvelle': { avant: true, fait: async (m) => { m.expire = true; }, apres: 90, fin: async (m, f) => { if (m.expire) { m.neuf(); await saPage(f); } } },
  'session expirée, à toi, 3 h': { avant: true, fait: async (m) => { m.expire = true; m.renouvelle = false; }, apres: 180, fin: async (m, f) => { m.neuf(); m.renouvelle = true; await saPage(f); } },
  'session expirée, à toi, 30 h': { avant: true, fait: async (m) => { m.expire = true; m.renouvelle = false; }, apres: 1800, fin: async (m, f) => { m.neuf(); m.renouvelle = true; await saPage(f); } },
  'captcha, fait après 50 min': { avant: true, fait: async (m) => { m.captcha = true; }, apres: 50, fin: async (m, f) => { m.captcha = false; m.dec += MIN; await saPage(f); } },
  '403': { avant: true, rep: () => ({ status: 403, body: {} }) },
  '429': { avant: true, rep: () => ({ status: 429, body: {}, headers: { 'retry-after': '60' } }) },
  'réseau coupé 20 min': { avant: true, fait: async (m) => { m.reseau = true; m.perdue = true; }, apres: 20, fin: (m) => { m.reseau = false; } },
  'réseau coupé 26 h': { avant: true, fait: async (m) => { m.reseau = true; m.perdue = true; }, apres: 26 * 60, fin: (m) => { m.reseau = false; } },
  'base VRM muette 30 min': { fait: async (m) => { m.baseMuette = true; }, apres: 30, fin: (m) => { m.baseMuette = false; } },
  'VRM entier muet 30 min': { fait: async (m) => { m.baseMuette = m.vrmMuet = true; }, apres: 30, fin: (m) => { m.baseMuette = m.vrmMuet = false; } },
  'extension mise à jour': { tue: true, fait: async (m) => { m.tuer(); m.misAJour = true; } },
  'deuxième onglet Vinted': { fait: async (m) => { m.onglets.push({ id: 9, url: 'https://www.vinted.fr/inbox', status: 'complete', active: true, windowId: 1 }); } },
};
// ── Les TRAVAUX et leurs étapes ───────────────────────────────────────────────
const ET_SERIE = ['file', 'lecture', 'attributs', 'photo', 'brouillon', 'suppression', 'attente', 'mise-en-ligne', 'entre'];
const TRAVAUX = {
  'série': { serie: true, etapes: ET_SERIE, sans: ['favoris auto éteints', 'favoris auto éteints puis rallumés', 'envoi à la main arrêté'] },
  'série + favoris auto': { serie: true, auto: true, etapes: ['photo', 'suppression', 'attente', 'mise-en-ligne', 'entre', 'message'], sans: ['favoris auto allumés'] },
  'série + envoi à la main': { serie: true, main: true, etapes: ['photo', 'suppression', 'attente', 'mise-en-ligne', 'entre', 'message'], sans: ['favoris auto éteints', 'favoris auto éteints puis rallumés', 'envoi à la main lancé'] },
  'favoris auto': { serie: false, auto: true, etapes: ['conversation', 'message', 'pause-fav'], sans: ['favoris auto allumés', 'série arrêtée', 'série arrêtée, double toucher', 'envoi à la main arrêté'] },
  'envoi à la main': { serie: false, main: true, etapes: ['conversation', 'message', 'pause-fav'], sans: ['favoris auto éteints', 'favoris auto éteints puis rallumés', 'série arrêtée', 'série arrêtée, double toucher', 'envoi à la main lancé'] },
  'favoris auto + envoi à la main': { serie: false, auto: true, main: true, etapes: ['message', 'pause-fav'], sans: ['favoris auto allumés', 'envoi à la main lancé', 'série arrêtée', 'série arrêtée, double toucher'] },
};
const CAS = []; for (const [tr, T] of Object.entries(TRAVAUX)) for (const et of T.etapes) for (const ev of Object.keys(EVENEMENTS)) if (!T.sans.includes(ev)) CAS.push({ nom: `${tr} · ${et} · ${ev}`, T, et, ev: EVENEMENTS[ev], evn: ev });
// ── Une combinaison ───────────────────────────────────────────────────────────
async function jouer(cas) {
  const { T, et, ev } = cas, m = monde({ serie: T.serie }), R0 = { boutons: 0, notes: [] };
  let f = fond(m), fait = false, depuis = 0, apresStop = null, repris = false, n = { photo: 0 }, fini = false, derAct = m.t(), dernierPas = '';
  await wait(4);
  if (T.auto) { rangerAuto(m, [0, 1, 2]); m.attendus = [0, 1, 2]; m.auto.actif = true; await f.ctx.pilotePrevenu(UID, true); }
  if (T.main) { m.attendusMain = [3, 4]; const r = await lancerMain(m, f, [3, 4]); if (!r || !r.ok) m.mal.push('MONTAGE envoi à la main refusé ' + JSON.stringify(r)); }
  const agir = async () => { fait = true; depuis = m.t(); if (ev.fait) await ev.fait(m, f); if (ev.voulu) { m.stopA = m.pas.length; m.autoRestait = restent(m.attendus).length; apresStop = { at: m.t() }; } };
  m.coup = async (t, e) => {
    if (fait) return undefined;
    if (t !== et) return undefined;
    n[t] = (n[t] || 0) + 1;
    if (n[t] < (t === 'photo' ? 5 : T.serie && !['message', 'conversation'].includes(t) ? 2 : 1)) return undefined;
    if (ev.rep) { fait = true; depuis = m.t(); return ev.rep(); }
    if (ev.avant) { await agir(); if (!f.vif()) return BLOQUE(); if (m.perdue) { m.perdue = false; throw new TypeError('Failed to fetch'); } if (m.expire) return { status: 401, body: { code: 100, message_code: 'invalid_authentication_token' } }; if (m.captcha) return { status: 403, body: '<html><script src="https://geo.captcha-delivery.com/c.js"></script></html>', headers: { 'x-datadome': 'protected' } }; return undefined; }
    const r = vinted(m, e); await agir(); return f.vif() ? r : BLOQUE();
  };
  const course = async (p) => { let ok = false; Promise.resolve(p).then(() => { ok = true; }, (e) => { ok = true; R0.notes.push('levé ' + String(e && e.message).slice(0, 80)); }); for (let k = 0; k < 3000 && !ok && f.vif(); k++) await wait(1); if (!ok && f.vif()) m.mal.push('BLOQUÉ : un tour ne finit jamais'); };
  const vivant = async (fn) => { if (f.vif()) await course(fn()); };
  const hors = () => (m.expire && m.renouvelle === false) || m.captcha || m.reseau || m.baseMuette || m.compte !== UID || !m.onglets.length;
  const serieFinie = () => !T.serie || (S(m) && S(m).etat === 'finie' && !ATT(m).length);
  const jobs = () => (m.file && m.file.groupes[OWNER] ? m.file.groupes[OWNER].jobs : []);
  const restent = (l) => (l || []).filter((i) => !m.v.messages[3000 + i]);
  const favFinis = () => (cas.evn === 'favoris auto éteints' || !m.attendus || !restent(m.attendus).length) && (m.mainArrete || !m.attendusMain || !restent(m.attendusMain).length);
  const verite = () => {   // I4
    const a = S(m), now = m.t();
    const sg = m.pas.length + JSON.stringify(a && [a.etat, a.i, a.prochain, a.paires]); if (sg !== dernierPas) { dernierPas = sg; derAct = now; }
    if (T.serie && a && IDS.some((id) => enLigne(m, id) !== 1 || m.v.anciennes[id] === 'en-ligne')) {
      const b = vm.runInContext('serieEnBref', f.ctx)(copie(a), now);
      if (!b) m.mal.push('I4 série pas finie et muette : ' + a.etat);
      else if (a.etat === 'cours' && !(b.du > now) && !b.m && now - derAct > 16 * MIN && !apresStop && !hors()) m.mal.push(`I4 « en cours » sans rien ni raison depuis ${Math.round((now - derAct) / MIN)} min`);
    }
    if (m.auto.actif && !apresStop && !hors() && restent(m.attendus).length) { const d = (m.store.vrmFavorisDirect || {})[UID]; if (!d || now - Number(d.at) > 20 * MIN) m.favMuet = (m.favMuet || 0) + 1; else m.favMuet = 0; if (m.favMuet > 8) { m.mal.push('I4 favoris automatiques muets ' + JSON.stringify(d || null).slice(0, 200) + ' ' + Math.round((now - Number((d || {}).at)) / MIN) + ' min · ' + JSON.stringify((m.store.vrmPiloteFavoris || {}).dernier)); m.favMuet = -999; } }
    const c = FC(m); if (c && c.actif && !apresStop && !hors() && !c.attente && !(Number(c.prochain) > now) && !c.apresRepub && now - Number(c.majAt || 0) > 16 * MIN) m.mal.push('I4 envoi à la main « en cours » sans rien');
  };
  for (let t = 0; t < 1400; t++) {
    if (!f.vif()) { f = fond(m); await wait(4); if (m.demarre) { m.demarre = false; for (const fn of f.j.surDemarrage || []) try { fn(); } catch (_) {} } if (m.misAJour) { m.misAJour = false; for (const fn of f.j.surInstalle || []) try { fn({ reason: 'update', previousVersion: '5.827.0' }); } catch (_) {} } await wait(3); }
    if (!fait) {   // les étapes qui ne sont pas une requête
      const a = S(m);
      if (et === 'file' && t === 0) await agir();
      else if (et === 'attente' && ATT(m).some((j) => j && !j.enCoursLe) && a && a.i >= 1) await agir();
      else if (et === 'entre' && a && a.etat === 'cours' && a.i >= 1 && !ATT(m).length && Number(a.prochain) > m.t()) await agir();
      else if (et === 'pause-fav' && Object.keys(m.v.messages).length === 1) await agir();
      if (fait && ev.rep) { m.coup = (() => { let k = 0; return () => (k++ ? undefined : ev.rep()); })(); }
    }
    if (fait && ev.fin && !fini && m.t() - depuis >= (ev.apres || 0) * MIN) { fini = true; await ev.fin(m, f); }
    await vivant(() => f.ctx.atelierRepubTick()); await vivant(() => f.ctx.miseEnLigneTick()); await vivant(() => f.ctx.tickFavorisCarte()); await vivant(() => f.ctx.piloteFavorisTick()); if (t % 4 === 0) await vivant(() => f.ctx.verifierFavorisAVerifier());
    if (f.vif()) verite();
    // SON arrêt : rien ne part pendant 40 min ; puis il touche « Reprendre ».
    if (apresStop && !repris && m.t() - apresStop.at > 40 * MIN && f.vif()) {
      const ap = m.pas.slice(m.stopA).filter((p) => p.ecrit), fav = ap.filter((p) => ['conversation', 'offre', 'message'].includes(p.t)), ser = ap.filter((p) => !['conversation', 'offre', 'message'].includes(p.t));
      if ((ev.voulu === 'tout' || ev.voulu === 'serie') && ser.filter((p) => !(ev.voulu === 'serie' && p.t === 'mise-en-ligne')).length) m.mal.push('I2 la série continue après SON arrêt : ' + ser.map((p) => p.t).join());
      if ((ev.voulu === 'tout' || ev.voulu === 'main') && fav.length && !(ev.voulu === 'main' && T.auto)) m.mal.push('I2 les favoris continuent après SON arrêt : ' + fav.map((p) => p.t).join());
      if (ev.voulu === 'auto' && (T.main ? restent(m.attendus).length < m.autoRestait : fav.length)) m.mal.push('I2 les favoris continuent après SON arrêt : ' + fav.map((p) => p.t).join());
      if (ev.voulu === 'serie' && T.auto && restent(m.attendus).length) m.mal.push('I1 arrêter la série a coupé les favoris automatiques');
      if (ev.voulu === 'serie' && T.main && restent(m.attendusMain).length) m.mal.push('I1 arrêter la série a coupé l’envoi à la main');
      repris = true;
      if (ev.voulu === 'tout') m.mainArrete = T.main;   // un envoi à la main arrêté est FINI (décision du 30 nov.) : il relance lui-même
      if (ev.voulu === 'main') m.mainArrete = true;
      if (['tout', 'serie'].includes(ev.voulu)) {
        const b = S(m) && vm.runInContext('serieEnBref', f.ctx)(copie(S(m)), m.t());
        if (T.serie && S(m).etat !== 'finie' && !b && IDS.some((id) => enLigne(m, id) !== 1 || m.v.anciennes[id] === 'en-ligne')) m.mal.push('I4 après SON arrêt, la série ne se voit plus');
        const r = await Promise.all((ev.double ? [1, 2] : [1]).map(() => (T.serie ? f.ctx.serieRepartir({ confirme: true }) : f.ctx.poserToutArrete(false)))); await wait(15);
        if (T.serie && !serieFinie() && !r.some((x) => x && x.ok)) m.mal.push('I2 « Reprendre » refusé : ' + JSON.stringify(r).slice(0, 200));
      }
      apresStop = null;
    }
    // L'envoi à la main fini sans tout envoyer : la carte montre « Reprendre » (onglet fermé) ou « Renvoyer » avec ces favoris — il le touche, et ça doit partir.
    { const c = FC(m), reste = T.main || m.attendusMain ? restent(m.attendusMain) : [];
      if (fait && (!ev.fin || fini) && !apresStop && !m.mainArrete && c && !c.actif && c.fin && reste.length && !hors()) { m.finMain = m.finMain || m.t();
        if (m.t() - m.finMain > 70 * MIN && (m.boutonsMain = (m.boutonsMain || 0) + 1) <= 2) { const r = await lancerMain(m, f, reste); R0.notes.push('bouton envoi ' + JSON.stringify(r).slice(0, 200)); m.finMain = 0; } } else m.finMain = 0; }
    if (fait && (!ev.fin || fini) && (!ev.voulu || repris) && serieFinie() && favFinis()) break;
    // Arrêtée sans lui et la cause partie : elle doit repartir seule. 90 min plus tard, toujours arrêtée ⇒ il touche LE bouton, et il doit marcher.
    const a = S(m);
    if (T.serie && a && a.etat === 'arretee' && !apresStop && (!ev.fin || fini)) { R0.arret = R0.arret || m.t(); if (m.t() - R0.arret > 100 * MIN) { if (++R0.boutons > 3) { m.mal.push('I2 « Reprendre » ne relance pas : ' + JSON.stringify(a.arret)); break; } m.mal.push('I2 arrêtée par ' + ((a.arret || {}).code || '?') + ', ne repart pas seule'); const r = await f.ctx.serieRepartir({ confirme: true }); R0.notes.push('bouton ' + JSON.stringify(r)); R0.arret = m.t(); } } else R0.arret = 0;
    m.dec += !fait || t < 400 ? 30000 : 120000;
  }
  if (!fait) m.mal.push('MONTAGE étape jamais atteinte');
  if (T.serie) { const pb = IDS.filter((id) => enLigne(m, id) !== 1 || m.v.crees[id] !== 1 || m.v.suppr[id] !== 1 || m.v.publ[id] !== 1);
    if (!serieFinie()) m.mal.push(`I2 la série ne finit pas : ${S(m).etat} ${S(m).i}/${N} ${JSON.stringify(S(m).arret || S(m).attente || '').slice(0, 160)}`);
    for (const id of pb) m.mal.push(`I3 ${id} en ligne ${enLigne(m, id)} brouillons ${m.v.crees[id] || 0} suppr ${m.v.suppr[id] || 0} publ ${m.v.publ[id] || 0} ${JSON.stringify((S(m).paires || {})[id] || {}).slice(0, 200)}`); }
  if (!favFinis()) m.mal.push(`I2 favoris pas finis : auto ${restent(m.attendus)} main ${restent(m.attendusMain)} ${JSON.stringify(jobs().map((j) => [j.notificationId, j.etat, j.raison])).slice(0, 200)} ${JSON.stringify(Object.assign({}, FC(m), { items: 0, jobs: 0, sel: 0 })).slice(0, 260)} ${JSON.stringify((m.store.vrmPiloteFavoris || {}).dernier)}`);
  if (f.j.maxEnVol > 1) m.mal.push('I5 ' + f.j.maxEnVol + ' requêtes Vinted à la fois');
  if (process.env.VOIR) R0.notes.push("fin t+" + Math.round(m.dec / MIN) + " min · pilote " + JSON.stringify(m.store.vrmPiloteFavoris).slice(0, 900), "fins " + JSON.stringify(Object.entries((m.fins || []).reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {}))), "actions " + JSON.stringify(m.store.vrmActions || null).slice(0, 300), m.pas.slice(-6).map((p) => p.t + "@" + Math.round((p.at - Date.now()) / MIN)).join());
  return { mal: [...new Set(m.mal)], notes: R0.notes, m };
}
const PETITS = require('./_tous-les-cas-petits.cjs')({ monde, fond, vinted, ETAPE, EVENEMENTS, UID, OWNER, MIN, S, FC, lancerMain, de, wait, copie, BLOQUE }); CAS.push(...PETITS.CAS);
// ── Lancement ─────────────────────────────────────────────────────────────────
// `--prouve` : chaque correctif défait ⇒ les cas qui l'avaient trouvé redeviennent rouges. [nom, avant, après, cas]
const MUTATIONS = [
  ['une session partie plus de 24 h termine la série', [['const SESSION_ATTENTE_MAX_MS = 7 * 24 *', 'const SESSION_ATTENTE_MAX_MS = 24 *'], ['const SERIE_REVEILS = new Set([', 'const SERIE_REVEILS = new Set(); void new Set([']], '', 'série · photo · session expirée, à toi, 30 h'],
  ['une mise en ligne abandonnée après 24 h', 'const REPORT_MISE_EN_LIGNE_MAX_MS = 7 * 24 * 3600000, REPORT_MISE_EN_LIGNE_MAX = 700', 'const REPORT_MISE_EN_LIGNE_MAX_MS = 24 * 3600000, REPORT_MISE_EN_LIGNE_MAX = 48', 'série · attente · réseau coupé 26 h|série · attente · session expirée, à toi, 30 h'],
  ['la base muette met l’article de côté', [["'ventes-pas-sues', QUOTA_BASE_PAS_LU]", "'ventes-pas-sues']"], ['const SERIE_REVEILS = new Set([', 'const SERIE_REVEILS = new Set(); void new Set([']], '', 'série · lecture · base VRM'],
  ['le brouillon pas relu laisse l’article hors ligne', "|| !(Number(r.status) > 0) || Number(r.status) >= 500 || Number(r.status) === 401) return 'plus-tard'", ") return 'plus-tard'", 'série · mise-en-ligne · '],
  ['« Arrêter » n’arrête pas l’article en main', 'async function serieArreteeParLui() {', 'async function serieArreteeParLui() { return false;', 'série · photo · série arrêtée|série · attributs · série arrêtée'],
  ['le favori en main perdu par une coupure', 'async function preavisFavori(uid, jeton, oui) {', 'async function preavisFavori(uid, jeton, oui) { return;', 'favoris auto · conversation · fond|envoi à la main · conversation · fond'],
  ['la conversation ouverte par VRM passe pour déjà contactée', 'demAvant&&uuid)', 'false)', 'favoris auto · conversation · fond tué après'],
  ['un refus sûr de la confirmation la condamne', 'if (r.ok !== true && !r.incertain && Number(r.status) >= 400', 'if (false && Number(r.status) >= 400', 'conforme » · clic · 403'],
  ['« Tout arrêter » n’arrête pas la confirmation', '(await toutArreteDepuis(null)) > touche', 'false', 'conforme » · lecture · tout arrêté'],
  ['les favoris muets pendant une coupure', "if (!u && d && ['reseau', 'occupe']", "if (false && ['reseau', 'occupe']", 'favoris auto + envoi à la main · pause-fav · VRM entier|favoris auto + envoi à la main · pause-fav · réseau coupé 20|favoris auto + envoi à la main · message · réseau coupé 20'],
  ['deux brouillons pour une fiche', "await poserVerrouFiche(ficheId, { etat: 'envoi', uid });", '', 'dépôt d’annonces · brouillon · fond tué après'],
  ['le dépôt arrêté par une coupure', 'if (a.aussi || !DEPOT_ATTEND.has(code)) return 0;', 'return 0;', 'dépôt d’annonces · entre · un onglet|dépôt d’annonces · file · captcha'],
  ['la vérification fait refuser la baisse', "if ((await secuRobotDit('vinted', c.uid)) || Number(((await lireLocal('vrmCaptcha'))[c.uid] || {}).depuis) > 0) return false;", '', 'baisse de prix · file · session expirée'],
  ['la pause de Vinted ignorée', 'async function pauseVinted(', 'async function pauseVinted() { return null; } async function pauseVintedAvant(', 'série · photo · 429'],
];
function prouver() {
  const fs = require('fs'), os = require('os'), cp = require('child_process'), src = fs.readFileSync(BG, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'tous-les-cas-')); let ko = 0;
  const [pi, pn] = (process.env.CAS_PROUVE || '1/1').split('/').map(Number);   // CAS_PROUVE=k/n : les mutations aussi se découpent
  for (const [nom, a, b, cas] of MUTATIONS.filter((x, i) => i % pn === pi - 1)) {
    let t = src, rate = false; for (const [x, y] of Array.isArray(a) ? a : [[a, b]]) { if (t.split(x).length !== 2) rate = true; t = t.replace(x, () => y); }
    if (rate) { ko++; console.log('❌ ancre introuvable : ' + nom); continue; }
    const f = path.join(d, 'background.js'); fs.writeFileSync(f, t);
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f, '--seul=' + cas], { encoding: 'utf8', maxBuffer: 1 << 26 }), rouge = /combinaison\(s\) tenue\(s\), [1-9]\d* rouge/.test(r.stdout);
    if (!rouge) ko++; console.log((rouge ? '✅ rougit : ' : '❌ NE ROUGIT PAS : ') + nom + ' — ' + String((r.stdout || r.stderr).split('\n').find((x) => /I\d|BLOQ|LEV|MONT/.test(x)) || '').trim().slice(0, 130));
  }
  fs.rmSync(d, { recursive: true, force: true }); process.exit(ko ? 1 : 0);
}
(async () => {
  if (process.argv.includes('--prouve')) return prouver();
  const imp = (x) => import(pathToFileURL(path.join(R, x)).href); F = await imp('api/_lib/favoris-file.js'); FP = await imp('src/favorisProgression.js'); FA = await imp('src/favorisAuto.js'); FX = await imp('api/_lib/favoris-auto.js');
  const seul = arg('seul').split('|').filter(Boolean), part = arg('part') || process.env.CAS_PART || (seul.length ? 'tout' : '1/20'), [pi, pn] = (part === 'tout' ? '1/1' : part).split('/').map(Number);
  if (!(pn >= 1 && pi >= 1 && pi <= pn)) { console.log('❌ CAS_PART=k/n attendu'); process.exit(1); }
  const l = CAS.filter((c, i) => i % pn === pi - 1 && (!seul.length || seul.some((s) => c.nom.includes(s))));
  if (process.argv.includes('--liste')) { for (const c of l) console.log(c.nom); console.log(l.length); return; }
  let ok = 0, ko = 0, k = 0; const t0 = Date.now();
  const un = async () => { while (k < l.length) { const c = l[k++]; let r; try { r = await (c.petit ? PETITS.jouer(c) : jouer(c)); } catch (e) { r = { mal: ['LEVÉ ' + String(e && e.stack).slice(0, 400)], notes: [] }; } if (r.mal.length) { ko++; console.log('❌ ' + c.nom + '\n     ' + r.mal.slice(0, 5).join('\n     ') + (process.env.VOIR ? '\n     ' + r.notes.join(' · ') : '')); } else ok++; } };
  await Promise.all(Array.from({ length: Number(arg('ensemble')) || 6 }, un));
  if (pn > 1) console.log(`Part ${pi} sur ${pn} (un cas sur ${pn}, chaque travail et chaque évènement) : ${l.length} cas sur ${CAS.length}. Tout : CAS_PART=1/${pn} … ${pn}/${pn}, chacune seule ; ou CAS_PART=tout.`);
  console.log(`${ko ? '❌' : '✅'} audit-tous-les-cas${pn > 1 ? ` ${pi}/${pn}` : ''} : ${ok} combinaison(s) tenue(s), ${ko} rouge(s) · ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(ko ? 1 : 0);
})();
