#!/usr/bin/env node
// audit-favoris-direct (2 janv. 2027) — J'ALLUME, ÇA PART, ET JE VOIS CE QUI SE PASSE.
// Julien : « dès que ça s'allume, hop, ça reprend » · « pause de discrétion, reprend seul à 10 h 25 : je comprends pas » · « on voit quand ça
//   fait l'offre, quand on envoie le message, quand on voit la conversation … on sait pas du tout quand est-ce que ça part ».
// Le VRAI background.js devant la VRAIE file du serveur et un faux Vinted, puis les VRAIES vrm-pilule.js et vrm-fav-auto.js. Données inventées.
//   D1 SON allumage : le pilote part sans attendre son intervalle ni « Vinted vient d'être ouvert » / l'écart de série ; le 2ᵉ garde la cadence
//   D2 le premier n'ouvre AUCUNE vraie porte : Tout arrêter, vérification, 15/h, un autre compte, plafond de l'heure ; jamais demandé par l'app
//   D3 les étapes, dans l'ordre du vrai envoi : conversation → offre → envoi → « envoyé », avec l'article, sa photo, la personne
//   D4 la pastille : chaque étape, « Envoyé à @… », « Prochain message dans N s », l'heure, le frein de Vinted, « après l'article en cours »
//   D5 les mots : ouverture ≠ frein de Vinted ; jamais « discrétion »
//   D6 un article en main : le favori automatique attend, c'est dit ; puis part
//   D7 depuis VRM : `favorisRelire` / le geste distant `relire` préviennent le pilote
//   `--racine=<arbre>` : le code d'avant ⇒ rouge. `--prouve` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R0 = path.join(__dirname, '..'), R = (process.argv.find((a) => a.startsWith('--racine=')) || '').slice(9) || R0;
const imp = (f) => import(pathToFileURL(path.join(R, f)).href), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const argM = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const EXT = path.join(R, 'vinted-sync-extension');
const B = 'background.js', P = 'vrm-pilule.js', A = 'vrm-fav-auto.js';
const MUTATIONS = {
  'intervalle-garde': [B, 'Number(st.prochain) > maintenant && !Object.values(premiers).some((x) => x.at > dernierAt)', 'Number(st.prochain) > maintenant'],
  'ouverture-retient': [B, 'let ouv = opts.manuel || opts.premier ? null', 'let ouv = opts.manuel ? null'],
  'premier-pour-tous': [B, 'if (premier && envoye) await oublierPremier(uid);', ''],
  'app-forge-le-premier': [B, '__premier: false, __premierAuto: false,', '__premier: false,'],
  'etapes-tues': [B, 'if(body&&body.auto===true)noterEtapeDirect(uid,nom,body);', ''],
  'envoye-tu': [B, "await noterEtapeDirect(uid, envoye ? 'envoye' : 'passe', tr);", ''],
  'pendant-un-article': [B, "if (republieMaintenant()) { st.prochain = maintenant + 5000;", "if (false) { st.prochain = maintenant + 5000;"],
  'rebours-tu': [P, "if (j) return Object.assign(base, suite, { k: 'attend', at: j,", "if (false) return Object.assign(base, suite, { k: 'attend', at: j,"],
  'ouverture-dite-frein': [A, "ouverture: 'fz_r_ouverture'", "ouverture: 'fz_r_prudence'"],
};
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const rouge = r.status === 1 && /  KO  /.test(r.stdout); console.log((rouge ? '✅' : '❌') + ` mutation ${m} ⇒ ${rouge ? 'rouge' : 'PAS attrapée ' + r.status}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
const source = (f) => { let s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (argM && MUTATIONS[argM][0] === f) { const [, a, b] = MUTATIONS[argM]; if (!s.includes(a)) { console.log('mutation introuvable : ' + argM); process.exit(2); } s = s.replace(a, () => b); } return s; };
let BG = path.join(EXT, B);
if (argM) { BG = path.join(os.tmpdir(), `bg-fd-${argM}-${process.pid}.js`); fs.writeFileSync(BG, source(B)); process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} }); }
let ok = 0, ko = 0; const dit = (b, n, d) => { if (b) ok++; else ko++; console.log((b ? '  OK  ' : '  KO  ') + n + (b || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 420))); };
const essai = async (n, f) => { try { await f(); } catch (e) { dit(false, n + ' : ' + String(e && e.message).slice(0, 220)); } };
const UID = '424242', OWNER = '11111111-1111-4111-8111-111111111111', MIN = 60000;
const cible = (i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function serveur() {
  const F = await imp('api/_lib/favoris-file.js'), P = await imp('src/favorisProgression.js');
  let d = null, n = 0; const s = { d: () => d, poser: (x) => { d = x; }, appels: [], rendus: [], lots: 0, permis: [], permisRep: () => ({ ok: true, plan: 'pro' }), F, P };
  const offreDe = (c) => (c.offre ? (c.offre.mode === 'aucune' ? null : { mode: c.offre.mode, valeur: c.offre.valeur, arrondi: false }) : s.offre || null);
  s.lancer = (ids, o = {}) => { d = F.lancerFile(d, Object.assign({ owner: OWNER, targets: ids.map((id) => cible(Number(id.slice(1)))), message: s.message || 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: Date.now(), lot: 'lot' + (++s.lots), offre: s.offre || null }, o)).data; };
  s.vrm = async (req) => {
    const c = req.corps || {}, now = Date.now();
    if (req.mode === 'permis') { s.permis.push(JSON.parse(JSON.stringify(c))); const r = s.permisRep(c); return r ? { status: r.ok ? 200 : 429, body: r } : { status: 500, body: null }; }
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(d), OWNER); return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      s.appels.push(JSON.parse(JSON.stringify(c))); let r;
      if (c.action === 'lancer') r = F.lancerFile(d, { owner: OWNER, targets: (c.selection || []).map((id) => cible(Number(String(id).slice(1)))), message: s.message || 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: now, lot: 'lot' + (++s.lots), offre: offreDe(c), ajouter: c.ajouter === true });
      else if (c.action === 'suivant') r = F.reserverFile(d, { owner: OWNER, maintenant: now, jeton: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, suivi: 's' });
      else if (c.action === 'consommer') r = F.consommerFile(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'verifier') r = F.verifierReservation(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'terminer') { const t = P.traduireResultatFavori(c.brut); s.rendus.push(t); r = F.terminerFile(d, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs, aucunEnvoi: t.aucunEnvoi === true, offreFaite: t.offreFaite === true }); }
      else if (c.action === 'arreter') r = F.arreterFile(d, OWNER);
      else if (c.action === 'reprendre') r = F.reprendreFile(d, { owner: OWNER, maintenant: now });
      else return { status: 200, body: { ok: true, uid: UID } };
      if (r.data) d = r.data;
      const comp = ['suivant', 'consommer', 'verifier'].includes(c.action), v = comp ? r.valeur.vue : r.valeur;
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, comp ? r.valeur : { vue: r.valeur }, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
  return s;
}
const conv = (i) => ({ id: 3000 + i, opposite_user: { id: 7000 + i, login: 'membre_' + i }, transaction: { id: 5000 + i, item_id: 9000 + i, item_title: 'Baskets ' + (36 + i) }, allow_reply: true, messages: [] });
function vinted(req) {
  const c = req.chemin, m = req.methode; let x;
  if (m === 'GET' && /\/inbox-notifications\/v1\/notifications$/.test(c)) return { status: 200, body: { notifications: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ id: 'n' + i, entry_type: 20 })) } };
  if (m === 'POST' && /\/api\/v2\/conversations$/.test(c)) { let b = {}; try { b = JSON.parse(req.corps || '{}'); } catch (_) {} return { status: 200, body: { code: 0, conversation: conv(Number(b.item_id) - 9000) } }; }
  if (m === 'GET' && (x = /\/api\/v2\/conversations\/(\d+)$/.exec(c))) return { status: 200, body: { conversation: conv(Number(x[1]) - 3000) } };
  if (m === 'GET' && (x = /\/api\/v2\/transactions\/(\d+)$/.exec(c))) { const i = Number(x[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + i, item_id: 9000 + i, item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
  if (m === 'POST' && /\/(offers|replies)$/.test(c)) return { status: 200, body: { code: 0 } };
  return { status: 404, body: {} };
}
const sender = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
async function monde({ offre = null, mini = {}, lancer = null, etat = {}, store = {} } = {}) {
  const sv = await serveur(); sv.offre = offre; if (lancer) sv.lancer(lancer);
  const st = lancer ? { vrmFavorisCarte: Object.assign({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: Date.now(), total: lancer.length, sel: lancer, items: [], attente: null, prochain: null, fin: null, premierFait: false }, etat) } : {};
  const f = faireFond({ src: BG, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store: Object.assign({ __commeBleamDefaut: true }, st, store),
    lignes: { main: { vinted_annonce_numeros: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [String(9000 + i), Object.assign({ numero: String(40 + i) }, mini[i] ? { min: String(mini[i]) } : {})])) } }, vrm: sv.vrm, vinted });
  f.ctx.notifierApp = async () => {};
  return { f, sv, st: () => f.store.vrmFavorisCarte || {} };
}

const nul = (o) => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^prochain/.test(k) && typeof o[k] === 'number') o[k] = 0; else nul(o[k]); } };
// L'automatique : SON réglage chez VRM (`allume`), deux favoris automatiques en file ; `auto` (le tour du serveur) dit « à réserver ».
async function mondeAuto({ allume = true, store = {} } = {}) {
  const w = await monde({ offre: { mode: 'pct', valeur: 10, arrondi: false }, store: Object.assign({ vrmPiloteFavoris: { prochain: Date.now() + 4 * MIN, dernier: { uid: UID, etat: 'eteint', at: Date.now() - MIN }, relu: { [UID]: { actif: false, at: Date.now() - MIN } } } }, store) });
  const sv = w.sv; sv.auto = { actif: allume };
  sv.lancer(['n0', 'n1']); const g = sv.d().groupes[OWNER]; g.auto = { reglages: (await imp('src/favorisAuto.js')).validerAutoFavoris({ actif: true }), allumeLe: Date.now() - 864e5, journal: [] }; g.jobs.forEach((j) => { Object.assign(j, { lot: 'auto', auto: true, le: new Date(Date.now() - 3600000).toISOString() }); });
  const C = w.f.ctx, vrai = C.apiFavorisCarte, quoi = []; w.quoi = quoi;
  const vueAuto = () => ({ reglages: { ...(sv.regles || {}), actif: sv.auto.actif }, aVenir: g.jobs.filter((j) => j.etat === 'attente').length, suivant: (() => { const j = sv.d().groupes[OWNER].jobs.find((x) => x.etat === 'attente'); return j ? { n: j.notificationId, nom: 'membre_' + j.notificationId.slice(1), itemId: j.itemId } : null; })() });
  C.apiFavorisCarte = async (uid, q, c) => { quoi.push(q || 'lire');
    if (!q) return { ok: true, json: { vue: { auto: vueAuto() } } };
    if (q === 'auto_regler') { sv.auto.actif = c.reglages.actif; return { ok: true, json: { vue: { auto: vueAuto() } } }; }
    if (q === 'auto') return { ok: true, json: { etat: 'a_reserver', serveur: Date.now(), vue: { auto: vueAuto() } } };
    if (q === 'suivant') nul(sv.d()); return vrai(uid, q, c); };
  C.compteOngletPourAuto = async () => UID; C.lireEtatFavorisCarte = async () => null; C.precieuxBloque = async () => false; C.clocheAgentSiDue = async () => {};
  C.planifierPilote = () => {};
  C.apercuModif = async (u, id) => ({ titre: 'Baskets ' + (Number(id) - 8964), photo: `https://images1.vinted.net/banc/${id}.jpg` });
  const set = C.chrome.storage.local.set; w.etapes = []; w.direct = [];
  C.chrome.storage.local.set = function (o, ...r) { if (o && o.vrmFavorisEtape) w.etapes.push(JSON.parse(JSON.stringify(o.vrmFavorisEtape))); if (o && o.vrmFavorisDirect) w.direct.push(JSON.parse(JSON.stringify(o.vrmFavorisDirect))); return set.call(this, o, ...r); };
  w.tour = (t) => C.piloteFavorisTick(t || Date.now());
  return w;
}
const envoyes = (w) => w.f.j.vinted.filter((v) => v.methode === 'POST' && /\/replies$/.test(v.chemin)).length;
const V = (w, x) => vm.runInContext(x, w.f.ctx);
function panneau() {
  const ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Intl, Date, Math, navigator: { language: 'fr-FR' }, chrome: { runtime: { sendMessage() {}, lastError: null }, storage: { local: { get() {} }, onChanged: { addListener() {} } } }, document: { getElementById: () => null, createElement: () => ({ setAttribute() {} }), documentElement: { lang: 'fr' } } };
  ctx.globalThis = ctx; for (const f of ['vrm-ui.js', A, P]) vm.runInNewContext(source(f), ctx); return ctx;
}
(async () => {
  await essai('D1', async () => {
    const w = await mondeAuto({ allume: false, store: { vrmOuverture: { [UID]: { depuis: Date.now() - 1000, attente: 5 * MIN } } } });
    w.f.ctx.ongletCarte = () => ({ id: 7 }); w.f.ctx.compteConnecte = async () => UID;
    const r = await w.f.ctx.favorisAutoCarte({ actif: true, confirme: true }, sender), t = await w.tour();
    dit(r.ok && r.actif === true && t && t.etat === 'envoye' && envoyes(w) === 1, 'D1a allumé ⇒ le premier message part à ce tour-là (intervalle de 4 min en cours, Vinted ouvert il y a 1 s)', { r: r.code, t, n: envoyes(w) });
    const t2 = await w.tour(Date.now() + 6 * MIN); const d = w.f.store.vrmFavorisDirect[UID];
    dit(t2 && t2.etat === 'garde' && t2.quoi === 'ouverture' && envoyes(w) === 1, 'D1b le deuxième : la cadence et les attentes d’avant (ouverture tenue)', t2);
    dit(d && /^garde_ouverture$/.test(d.code) && d.jusqua > Date.now(), 'D1c … et l’heure est dite', d);
  });
  await essai('D2', async () => {
    const cas = [['tout arrêté', (C) => { C.toutArreteDepuis = async () => Date.now() - 1000; }, 'tout-arrete'], ['vérification', (C) => { C.captchaEnCours = async () => Date.now() - 1000; }, 'verification'],
      ['15 messages dans l’heure', (C) => { C.sortesHeure = async () => Array.from({ length: 15 }, (_, i) => Date.now() - (i + 1) * MIN); }, 'discretion:sorte'], ['un autre compte agit', null, 'discretion:autre-compte', { vrmDernierCompte: null }]];
    const w = await mondeAuto(), C = w.f.ctx, garde = {}; for (const k of ['toutArreteDepuis', 'captchaEnCours', 'sortesHeure']) garde[k] = C[k];
    for (const [nom, casse, attendu] of cas) {
      Object.assign(C, garde); if (casse) casse(C); else { const k = V(w, 'cleVerrouCompte')(UID); await C.chrome.storage.local.set({ [k]: { uid: '999', jusqua: Date.now() + 5 * MIN } }); }
      const p = await C.porteDiscretion(UID, 'favori', { premier: true, sansPrendre: true }); const c = p ? (p.code === 'discretion' ? 'discretion:' + p.quoi : p.code) : 'passe';
      dit(c === attendu, `D2 même le premier s’arrête : ${nom}`, { c, p });
    }
    Object.assign(C, garde);
    let vu = null; C.executerPourAppCoeur = async (m) => { vu = m; return { ok: true }; }; await C.executerPourApp({ uid: UID, method: 'POST', endpoint: '/vrm/favoris', body: {}, __premierAuto: true }, { origin: 'https://vrm.center' });
    dit(vu && vu.__premierAuto === false, 'D2 la page de VRM ne peut pas se dire « premier »', vu);
    dit(V(w, 'FAVORIS_HEURE_MAX') === 15 && V(w, 'RESERVE_GESTES') === 5 && V(w, 'ACTIONS_MAX_HEURE') === 50, 'D2 plafonds inchangés : 15 messages/h, 50 actions/h, réserve 5');
  });
  let vraies = [];
  await essai('D3', async () => {
    const w = await mondeAuto(); await V(w, 'pilotePrevenu')(UID, true); const t = await w.tour(); await wait(20);
    vraies = w.etapes; const noms = w.etapes.map((x) => x.nom), i = (n) => noms.indexOf(n);
    dit(t.etat === 'envoye' && i('conversation') >= 0 && i('offre') > i('conversation') && i('envoi') > i('offre') && i('envoye') > i('envoi') && noms[noms.length - 1] === 'envoye', 'D3a conversation → offre → envoi → envoyé, dans l’ordre du vrai envoi', { t: t.etat, noms });
    dit(w.etapes.length && w.etapes.every((x) => x.uid === UID && x.item && x.item.id === '9000' && /^https:\/\/images1\.vinted\.net/.test(x.item.photo) && x.pseudo === 'membre_0'), 'D3b chaque étape : l’article, sa photo, la personne', w.etapes[0]);
    dit(w.etapes.find((x) => x.nom === 'envoi') && w.etapes.find((x) => x.nom === 'envoi').vus.includes('offre'), 'D3c les étapes passées suivent', w.etapes.map((x) => x.vus));
    const x = await V(w, 'pilotePrevenu')(UID, false); const e = w.f.store.vrmFavorisDirect[UID]; dit(x !== null && e.etat === 'eteint', 'D3d éteint ⇒ l’état en direct le dit tout de suite', e);
  });
  await essai('D4', async () => {
    const ctx = panneau(), PI = ctx.VRM_PILULE, E = { plateforme: 'vinted', site: { id: UID } }, t = Date.now(), f = (x, q = t) => (PI.favorisDe ? PI.favorisDe(E, q, x) : null);
    const dits = vraies.map((x) => (f({ etape: x }, x.at + 10) || {}).t);
    dit(['Ouvre la conversation', 'Fait l’offre', 'Envoie le message', 'Envoyé à @membre_0'].every((m, i, l) => dits.indexOf(m) >= 0 && (!i || dits.indexOf(m) > dits.indexOf(l[i - 1]))), 'D4a la pastille lit les VRAIES étapes : conversation, offre, message, envoyé à @membre_0', dits);
    const D = (x) => ({ direct: { [UID]: Object.assign({ at: t, etat: 'marche', code: 'espacement', qui: { pseudo: 'membre_1', titre: 'Baskets 37', itemId: '9001', photo: 'https://images1.vinted.net/banc/1.jpg' }, enFile: 9, envoyesJour: 3, heure: { n: 3, max: 15 } }, x) } });
    const a = f(D({ jusqua: t + 42000 })), b = f(D({ jusqua: t + 42000 }), t + 10000); dit(a && a.t === 'Prochain message dans 42 s' && a.n === '3/12' && b.t === 'Prochain message dans 32 s' && a.photo, 'D4b « Prochain message dans 42 s », 10 s après « 32 s », 3/12', [a && a.t, b && b.t, a && a.n]);
    const o = f(D({ code: 'garde_ouverture', jusqua: t + 3 * MIN })); dit(o && o.k === 'attend' && o.t === 'Prochain message dans 3 min', 'D4c après l’ouverture : quand, pas « pause »', o && o.t);
    const v = f(D({ etat: 'pause', code: 'pause', jusqua: t + 30 * MIN })); dit(v && v.k === 'pause' && /^Vinted ralentit · reprise \d\d:\d\d$/.test(v.t), 'D4d un vrai frein : « Vinted ralentit · reprise HH:MM »', v && v.t);
    const r = f(D({ code: 'apres_repub', jusqua: 0 })); dit(r && r.t === 'Prochain message après l’article en cours', 'D4e pendant un article : « Prochain message après l’article en cours »', r && r.t);
    dit(f(D({ etat: 'eteint' })) === null && f({ direct: { 999: D({}).direct[UID] } }) === null, 'D4f éteint, ou un autre compte : rien');
    const vieux = f(D({ at: t - 20 * MIN, jusqua: 0 })); dit(vieux && vieux.k === 'pause', 'D4g plus de nouvelle depuis 20 min : jamais « ça avance »', vieux);
    const m = f({ action: { actif: true, sorte: 'favoris', uid: UID, maj: t, fait: 2, total: 8, enCours: false, prochain: t + 35000, suivants: [] } }); dit(m && m.t === 'Prochain message dans 35 s' && m.n === '2/8', 'D4h l’envoi lancé à la main : le même compte à rebours', m);
  });
  await essai('D5', async () => {
    const F = panneau().VRM_FAVAUTO, t = Date.now(), e = (quoi) => F.etat({ actif: true, dernier: { etat: 'garde', quoi, at: t, jusqua: t + 5 * MIN } }, t);
    dit(['ouverture', 'autre-compte', 'serie', 'calme'].every((q) => e(q).genre === 'marche' && e(q).cle !== 'fz_r_prudence'), 'D5a ouverture, autre compte, série : l’agent marche, sa raison vraie', ['ouverture', 'autre-compte', 'serie'].map((q) => e(q).cle));
    dit(e('prudence').cle === 'fz_r_prudence', 'D5b un vrai frein reste « Vinted a demandé de ralentir »');
    const mauvais = ['vrm-fav-auto.js', P].filter((f) => /^(?!\s*\/\/).*[Pp]ause de discr/m.test(source(f))).concat(['fr', 'en', 'es', 'it', 'de'].filter((l) => /de discr[eé]|di discrezione|iscretion pause|Diskretionspause/.test(lire(`src/i18n/langues/${l}/robotJournal.js`) + lire(`src/i18n/langues/${l}/ext5428.js`))));
    dit(!mauvais.length, 'D5c « pause de discrétion » n’est plus écrit nulle part là où il lit ses favoris (5 langues)', mauvais);
  });
  await essai('D6', async () => {
    const w = await mondeAuto(); await w.f.ctx.chrome.storage.local.set({ vrmPiloteFavoris: { relu: { [UID]: { actif: true, at: Date.now() } } } });
    const r = await V(w, '(async () => { _repubVivantes++; try { return await piloteFavorisTick(Date.now()); } finally { _repubVivantes--; } })()');
    const d = w.f.store.vrmFavorisDirect[UID]; dit(r.etat === 'apres_repub' && envoyes(w) === 0 && d.etat === 'marche' && d.code === 'apres_repub', 'D6a un article en main : aucun message ne part, et c’est dit', { r, d });
    const t = await w.tour(Date.now() + 6000); dit(t.etat === 'envoye' && envoyes(w) === 1, 'D6b l’article fini : le message part 5 s après', t);
    const AV = (await imp('src/favorisAvance.js')).favorisAvance({ actif: true, avenir: 3, dernier: { etat: 'apres_repub', at: Date.now() } }, Date.now()); dit(AV.etat === 'marche' && AV.code === 'apres_repub', 'D6c la même chose dans VRM', AV);
    const X = (await imp('src/activite/regle.js')).activite({ ext: null, presences: [{ id: 'o1', atMs: Date.now(), agentFavoris: [{ uid: UID, avance: { etat: 'marche', code: 'prochain', envoyes: 3, total: 12, prochain: { nom: 'x', at: Date.now() + 40000 } } }] }], presencesA: Date.now() }, Date.now());
    dit(X.code === 'cours' && X.actions[0].sorte === 'favoris' && X.actions[0].etat === 'prochain' && X.actions[0].total === 12 && X.actions[0].prochain > 0, 'D6d « En direct » de VRM montre les favoris automatiques, avec l’heure du prochain', X);
  });
  await essai('D7', async () => {
    const w = await mondeAuto(); let n = 0; w.f.ctx.pilotePrevenu = async () => { n++; return true; };
    const r = await V(w, 'distFavorisPilote')(UID, 'relire').catch((e) => ({ e: e.message }));
    const AD = lire('src/aDistance.js'), PF = lire('src/favorisPilote/PiloteFavoris.jsx');
    dit(n === 1 && r && r.etat === 'fait', 'D7a le geste « relire » venu de VRM prévient le pilote', { r, n });
    dit(/relire/.test(AD) && /prevenirExtension\(pour\)/.test(PF) && !/eva\.conf/.test(PF), 'D7b VRM prévient l’extension dès que c’est rangé, sans question');
  });
  console.log(`${ko ? '❌' : '✅'} audit-favoris-direct : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
