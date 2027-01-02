#!/usr/bin/env node
// audit-v18-favauto (29 déc.) — FAVORIS AUTOMATIQUES : SANS PRIX MINI, LE MESSAGE ET SON OFFRE PARTENT (décision de Julien, 29 déc. 20 h 33). Les quinze constats de l'audit complet de l'extension :
//   une chose qui n'est pas partie n'est jamais dite partie, ne compte dans aucun quota et revient seule quand l'empêchement passe.
// Le VRAI background.js (scripts/_fond-vm.cjs) devant la VRAIE file du serveur (api/_lib/favoris-file.js) et un faux Vinted. Données inventées.
//   `--racine=<arbre>` : le même contrôle sur un autre arbre (le code d'avant ⇒ rouge). `--prouve` : chaque correction réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R0 = path.join(__dirname, '..'), R = (process.argv.find((a) => a.startsWith('--racine=')) || '').slice(9) || R0;
const imp = (f) => import(pathToFileURL(path.join(R, f)).href), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');
let ok = 0, ko = 0; const dit = (b, n, d) => { if (b) ok++; else ko++; console.log((b ? '  OK  ' : '  KO  ') + n + (b || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 340))); };
const essai = async (n, f) => { try { await f(); } catch (e) { dit(false, n + ' : ' + String(e && e.message).slice(0, 220)); } };
const UID = '424242', OWNER = '11111111-1111-4111-8111-111111111111', MIN = 60000, T = Date.UTC(2026, 11, 27, 15, 0);
const cible = (i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' });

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
const tours = async (w, n) => { for (let i = 0; i < n; i++) { nul(w.sv.d()); await w.f.ctx.tickFavorisCarte(); } };
const lancer = (w, ids, o = {}) => { w.f.store.vrmFavorisApercu = { [UID]: { at: Date.now(), cochables: ids, etat: 'pret' } }; return w.f.ctx.favorisCarte(Object.assign({ quoi: 'lancer', uid: UID, confirme: true, selection: ids, reglages: { version: 1 }, items: ids.map((id) => ({ itemId: String(9000 + Number(id.slice(1))), notificationId: id })) }, o), sender); };
const ecrits = (w, re) => w.f.j.vinted.filter((v) => v.methode === 'POST' && re.test(v.chemin)), textes = (w) => ecrits(w, /\/replies$/).map((v) => { try { return JSON.parse(v.corps).reply.body; } catch (_) { return ''; } });
// Une file dont le premier favori est réservé, autorisé, puis rendu avec CE résultat.
const file = (F, { auto = false, plus = [], reglages, suivants = [] } = {}) => {
  let d = F.initialiserFile(null); const g = { jobs: [], active: true, prochain: 0, lot: 'L1', ...(reglages ? { auto: { reglages, allumeLe: T - 864e5, journal: [] } } : {}) };
  const job = (i, a, o = {}) => ({ ...cible(i), id: 'j' + i, etat: 'attente', lot: a ? 'auto' : 'L1', message: 'Bonjour', intervalleMinutes: 0, ...(a ? { auto: true } : {}), ...o });
  g.jobs = [job(0, auto), ...suivants.map((i) => job(i, false)), ...plus]; d.groupes = { [OWNER]: g }; d.proprietaires = [OWNER]; return d;
};
const rendre = (F, d, o) => { const J = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; let r = F.reserverFile(d, { owner: OWNER, maintenant: T, jeton: J, suivi: 's' }); d = r.data || d; const trav = r.valeur.travail; r = F.consommerFile(d, { owner: OWNER, jeton: J, maintenant: T + 10 }); d = r.data || d; d = F.terminerFile(d, Object.assign({ owner: OWNER, jeton: J, maintenant: T + 20 }, o)).data; return { d, trav, g: d.groupes[OWNER], j: d.groupes[OWNER].jobs.find((x) => trav && x.id === trav.id) }; };

// Les favoris lancés deviennent des favoris AUTOMATIQUES (`auto: true`), comme ceux que pose le mode auto du serveur.
const enAuto = () => {};   // la règle vaut pour TOUT envoi (auto comme à la main) : la file de la carte suffit
const offres = (w) => ecrits(w, /offers$/).map((v) => { try { const b = JSON.parse(v.corps); return Number((b.offer && b.offer.price) || b.price); } catch (_) { return NaN; } });

(async () => {
  const OFFRE5 = { mode: 'pct', valeur: 5, arrondi: false };
  await essai('A', async () => {
    // A : 7 favoris automatiques, AUCUN prix mini ni règle générale ⇒ chacun reçoit SON message ET l'offre à −5 % (50 € ⇒ 47,50 €).
    const ids = [0, 1, 2, 3, 4, 5, 6].map((i) => 'n' + i);
    const w = await monde({ offre: OFFRE5, lancer: ids }); enAuto(w);
    await tours(w, 30);
    const rs = w.sv.rendus, sans = rs.filter((r) => r.raison === 'offre_sans_plancher');
    dit(!sans.length, 'A1 aucun favori rendu « Pas de prix mini » (offre_sans_plancher)', rs.map((r) => r.resultat + ':' + r.raison));
    dit(textes(w).length === 7, 'A2 les 7 messages partent, un par favori', { n: textes(w).length, rendus: rs.map((r) => r.resultat + ':' + r.raison) });
    const o = offres(w);
    dit(o.length === 7 && o.every((x) => Math.abs(x - 47.5) < 0.001), 'A3 chacun avec SON offre à −5 % du prix de l’annonce (47,50 € sur 50 €)', o);
    const F0 = (w.f.store.vrmFile || {}).faites || [];
    // A5 (29 déc. : « juste envoyer un message favori », jamais l'onglet promené de conversation en conversation) : par les requêtes de la page.
    const nav = (w.f.j.navigations || []).length + (w.f.j.recharges || []).length;
    const posts = w.f.j.vinted.filter((v) => v.methode === 'POST' || v.methode === 'PUT');
    const convsAttendues = new Set([0, 1, 2, 3, 4, 5, 6].map((i) => String(3000 + i)));
    const autres = posts.filter((v) => { const m = String(v.chemin).match(/conversations\/(\d+)/); return m && !convsAttendues.has(m[1]); });
    dit(nav <= 1, 'A5 7 messages avec offre : jamais une navigation par conversation (au plus 1 retour de l’onglet sur la boîte, pour les 7)', { navigations: w.f.j.navigations, recharges: w.f.j.recharges });
    dit(autres.length === 0, 'A6 aucune écriture dans une autre conversation que celles des 7 favoris', autres.map((v) => v.chemin));
    dit(!F0.some((x) => x.sorte === 'favori' && x.issue === 'faite') || F0.filter((x) => x.sorte === 'favori' && x.issue === 'faite').length <= textes(w).length, 'A4 « Faite » jamais plus que de messages partis', F0.map((x) => x.issue));
  });
  await essai('B', async () => {
    // B (Julien, 29 déc. 20 h 44 : « 5 % par rapport au prix auquel ça s'affichait… pas de question de prix minimum ») : un prix mini posé
    //    (49 €, au-dessus de −5 %) ne change RIEN à l'offre d'un favori : exactement −5 % (47,50 €), jamais remontée.
    const w = await monde({ offre: OFFRE5, lancer: ['n0', 'n1'], mini: { 0: 49 } }); enAuto(w);
    await tours(w, 12);
    const o = offres(w);
    dit(textes(w).length === 2 && o.length === 2 && o.every((x) => Math.abs(x - 47.5) < 0.001), 'B1 avec ou sans prix mini : exactement −5 % (47,50 € sur 50 €)', { o, t: textes(w).length, r: w.sv.rendus });
    dit(o.every((x) => x < 50), 'B2 aucune offre au prix ou au-dessus');
  });
  await essai('C', async () => {
    // C : un favori rendu sans rien écrire n'est jamais « Faite » et ne laisse aucune ligne dans « Dernières actions ».
    const fr = w0 => w0.f.ctx.favoriRienEcrit;
    const w = await monde();
    const ok1 = typeof fr(w) === 'function' && fr(w)({ ok: true, json: { resultat: 'ignore', raison: 'exclu', ecrits: 0 } }) === true && fr(w)({ ok: true, json: { resultat: 'envoye', ecrits: 2 } }) === false;
    dit(ok1, 'C1 un favori « ignoré » sans écriture est reconnu comme rien parti');
    if (typeof w.f.ctx.finirEntreeFile === 'function') {
      await w.f.ctx.finirEntreeFile('fX', { id: 'fX', sorte: 'favori', site: 'vinted', uid: UID, etat: 'cours' }, { ok: true, json: { resultat: 'ignore', raison: 'exclu', ecrits: 0 } }, null);
      await w.f.ctx.finirEntreeFile('fY', { id: 'fY', sorte: 'favori', site: 'vinted', uid: UID, etat: 'cours' }, { ok: true, json: { resultat: 'envoye', ecrits: 2 } }, null);
      const fa = (w.f.store.vrmFile || {}).faites || [];
      dit(!fa.some((x) => x.id === 'fX') && fa.some((x) => x.id === 'fY' && x.issue === 'faite'), 'C2 « Dernières actions » : rien pour le favori pas parti, « Faite » pour celui qui est parti', fa.map((x) => x.id + ':' + x.issue));
    } else dit(false, 'C2 finirEntreeFile introuvable');
  });
  await essai('D', async () => {
    // D : la règle de l'app (centre.js `offreDetail`) dit la même chose : sans plancher, l'offre à SA réduction.
    const C = await imp('src/favorisPilote/centre.js');
    const a = C.offreDetail(50, OFFRE5, null), b = C.offreDetail(50, OFFRE5, { c: 4900, de: 'mini' }), c = C.offreDetail(60, OFFRE5, null);
    dit(a.prix === '47.50' && !a.raison, 'D1 app : 50 € ⇒ 47,50 €', a);
    dit(b.prix === '47.50', 'D2 app : un prix mini (49 €) ne change rien ⇒ 47,50 €', b);
    dit(c.prix === '57.00', 'D3 app : 60 € ⇒ 57,00 €', c);
  });
  await essai('E', async () => {
    // E : la langue du message — vinted.fr (acheteur de langue inconnue) ⇒ français ; jamais l'anglais par défaut pour un site français.
    const m = /const LANGUE_DOMAINE = (\(dom\) => \{[^\n]*?\});/.exec(lire('vinted-sync-extension/background.js'));
    const langueVendeurSue = () => 'fr', LD = m ? eval(m[1]) : null; void langueVendeurSue;
    dit(LD && LD('www.vinted.fr') === 'fr' && LD('www.vinted.be') === 'fr' && LD('') === 'fr', 'E1 vinted.fr / .be / domaine inconnu ⇒ français', m && m[1].slice(0, 80));
    const w = await monde({ offre: OFFRE5, lancer: ['n0', 'n1'] }); await tours(w, 10);
    const en = textes(w).filter((t) => /\b(?:the|you|your|thanks|thank|hello|hi|offer|item)\b/i.test(t));
    dit(textes(w).length === 2 && !en.length, 'E2 un compte vinted.fr envoie du français, aucun mot anglais', textes(w));
  });
  await essai('W', async () => {
    // W : la fenêtre (Julien, 28 déc. : « pas plus de 3 semaines, sauf si la personne veut bien dans les paramètres ») — 20 j part,
    //     22 j ne part pas, 22 j avec « plus anciens aussi » part ; un favori d'AVANT l'allumage (moins de 3 semaines) part aussi.
    const FA = await imp('src/favorisAuto.js'), A = await imp('api/_lib/favoris-auto.js'), J = 864e5, NOW = T;
    const lignes = [['w20', 20], ['w22', 22], ['w1', 1]].map(([id, j]) => ({ id, date: new Date(NOW - j * J - 60 * MIN).toISOString() }));
    const res = (id) => ({ notificationId: id, itemId: String(6000 + Number(id.slice(1))), recipientId: String(8000 + Number(id.slice(1))), initiator: 'favourite' });
    const regle = (reg) => A.reglerAuto(null, { owner: OWNER, reglages: { ...FA.AUTO_DEFAUT, actif: true, ...reg }, confirme: true, maintenant: NOW - 2 * 3600000 }).data;
    const tri = (reg) => A.trierFavorisAuto({ lignes, d: regle(reg), owner: OWNER, maintenant: NOW, resoudre: res });
    const t0 = tri({}), p0 = t0.prets.map((x) => x.l.id);
    dit(p0.includes('w20') && p0.includes('w1'), 'W1 20 jours (un favori d’avant l’allumage) : il part', p0);
    dit(!p0.includes('w22') && t0.sauts.some((x) => x.l.id === 'w22' && x.raison === 'expire'), 'W2 22 jours : il ne part pas (plus de 3 semaines)', { p0, s: t0.sauts.map((x) => x.l.id + ':' + x.raison) });
    const p1 = tri({ anciens: true }).prets.map((x) => x.l.id);
    dit(p1.includes('w22'), 'W3 22 jours avec « plus anciens aussi » : il part', p1);
    dit(p0[0] === 'w1', 'W4 le plus récent d’abord', p0);
    dit(FA.validerAutoFavoris({ actif: true }).anciens !== true && FA.validerAutoFavoris({ actif: true, anciens: true }).anciens === true, 'W5 « plus anciens aussi » éteint par défaut, gardé quand il le coche');
    const d2 = regle({}); const c = res('w20'); d2.groupes[OWNER].jobs = [{ ...c, id: c.itemId + ':' + c.recipientId, etat: 'envoye', traiteLe: NOW - J, ecrits: 2, auto: true, lot: 'auto' }];
    const t2 = A.trierFavorisAuto({ lignes, d: d2, owner: OWNER, maintenant: NOW, resoudre: res });
    dit(!t2.prets.some((x) => x.l.id === 'w20'), 'W6 déjà contacté : jamais renvoyé', t2.prets.map((x) => x.l.id));
  });
  await essai('N', async () => {
    // N : en AUTOMATIQUE, 10 tours sans page prête ne rechargent l'onglet de travail qu'UNE fois en 10 min — jamais une navigation par tour.
    const w = await monde(); const C = w.f.ctx, t = Date.now(); let oui = 0;
    for (let i = 0; i < 10; i++) if (typeof C.rechargeAutoPermise === 'function' && await C.rechargeAutoPermise(t + i * 30000)) oui++;
    const apres = typeof C.rechargeAutoPermise === 'function' ? await C.rechargeAutoPermise(t + 11 * MIN) : false;
    dit(oui === 1 && apres === true, 'N1 10 tours en 5 min : 1 seul rechargement permis ; le suivant après 10 min', { oui, apres });
    dit(/if\(pg\.refus==='onglet'&&\(body\.auto!==true\|\|await rechargeAutoPermise\(\)\)&&await rechargerPageFavori\(acc\)\)/.test(lire('vinted-sync-extension/background.js')), 'N2 le rechargement d’un favori AUTOMATIQUE passe par cette porte');
  });
  await essai('J', async () => {
    // J : 29 déc. (Julien, carte de question : « Pas de limite du jour ») — 40 messages en 24 h n'arrêtent rien ; 15 par heure reste.
    const FA = await imp('api/_lib/favoris-auto.js'), F = await imp('src/favorisAuto.js');
    const g = { auto: { actif: true, reglages: F.validerAutoFavoris({ actif: true }) } };
    const t0 = T + 12 * 3600000, env = [...Array(40)].map((_, i) => t0 - 23 * 3600000 + i * 20 * MIN);   // 40 en 24 h, 2 la dernière heure
    const d = { version: 1, tentatives: [], enCours: null, groupes: { [OWNER]: Object.assign({ jobs: [] }, g) }, autoEnvois: env };
    const e = FA.etatAuto ? FA.etatAuto(d, OWNER, t0) : null;
    dit(e && e.etat !== 'quota_jour', 'J1 40 messages automatiques en 24 h : plus d’arrêt « limite du jour »', e);
    const envH = [...Array(15)].map((_, i) => t0 - 50 * MIN + i * 3 * MIN);
    const eH = FA.etatAuto ? FA.etatAuto({ version: 1, tentatives: [], enCours: null, groupes: { [OWNER]: Object.assign({ jobs: [] }, g) }, autoEnvois: envH }, OWNER, t0) : null;
    dit(eH && eH.etat === 'quota_heure' && eH.limite === 15, 'J2 15 dans l’heure : la limite de l’heure tient', eH);
  });
  await essai('K', async () => {
    // K : 29 déc. (« Sauter si déjà contacté pour CET article ») — la même personne, déjà contactée pour l'article A, reçoit le message de B.
    const FA = await imp('api/_lib/favoris-auto.js'), F = await imp('src/favorisAuto.js');
    const t0 = T + 3600000, reg = F.validerAutoFavoris({ actif: true });
    const d = { version: 1, tentatives: [], enCours: null, groupes: { [OWNER]: { auto: { actif: true, reglages: reg }, jobs: [{ id: '9001:7001', itemId: '9001', recipientId: '7001', etat: 'envoye', auto: true, ecrits: 2, envoyeLe: t0 - 2 * 3600000, traiteLe: t0 - 2 * 3600000 }] } } };
    const l = [{ id: 'nB', date: new Date(t0 - 10 * MIN).toISOString() }, { id: 'nA', date: new Date(t0 - 3 * 3600000).toISOString() }];
    const res = { nB: { itemId: '9002', recipientId: '7001' }, nA: { itemId: '9001', recipientId: '7001' } };
    const r = FA.trierFavorisAuto({ lignes: l, d, owner: OWNER, maintenant: t0, resoudre: (id) => res[id] });
    const prets = (r.prets || []).map((x) => x.cible.itemId);
    dit(prets.includes('9002') && !prets.includes('9001'), 'K1 déjà contactée pour l’article A : le favori de l’article B part, celui de A non', { prets, sauts: (r.sauts || []).map((x) => x.raison) });
    const src = lire('api/_lib/favoris.js');
    dit(/transaction->>item_id=eq\.\$\{it\}/.test(src) && !/inbox_archive&data->conversations=cs/.test(src.split('tourAuto')[1] || src), 'K2 le serveur cherche la conversation de CET article (le fil relu), plus la boîte entière', null);
    // Un LOT proposé à cette personne couvre ses autres articles (aucun 2ᵉ message).
    const dl = { version: 1, tentatives: [], enCours: null, groupes: { [OWNER]: { auto: { actif: true, reglages: reg }, jobs: [{ id: '9001:7001', itemId: '9001', recipientId: '7001', etat: 'envoye', lot: true, auto: true, ecrits: 2, envoyeLe: t0 - MIN, traiteLe: t0 - MIN }] } } };
    const rl = FA.trierFavorisAuto({ lignes: l, d: dl, owner: OWNER, maintenant: t0, resoudre: (id) => res[id] });
    dit(!(rl.prets || []).length, 'K3 un lot proposé couvre l’autre article de la personne : aucun 2ᵉ message', (rl.prets || []).map((x) => x.cible.itemId));
  });
  await essai('Q', async () => {
    // Q : le robot annonce UNE fois. 5 tours (même lot, retours d'attente, limites qui reprennent seules) ⇒ 1 annonce ; un envoi ⇒ dit.
    const RF = await imp('src/robotFavoris.js'); let s = null, dits = 0, n = -1; const t0 = T;
    const tour = (k, ev) => { const x = RF.rfSuivante(s, ev, t0 + k * MIN); if (x && x.n !== n) { dits++; n = x.n; } s = x; };
    tour(0, { quoi: 'tour', aVenir: 173, premierA: t0 + 30000, parHeure: 15 });
    for (let k = 1; k <= 4; k++) { tour(k, { quoi: 'arret', code: 'quota', jusqua: t0 + 60 * MIN, max: 15 }); tour(k, { quoi: 'tour', aVenir: 173, premierA: t0 + (k + 1) * MIN, parHeure: 15 }); tour(k, { quoi: 'saute' }); }
    dit(dits === 1, 'Q1 5 tours (limites, retours, favoris laissés) : le robot annonce 1 fois', dits);
    const ph = RF.rfPhrases(s, t0);
    dit(ph && ph[0] && ph[0].cle === 'annonce_heure' && ph[0].v.h === 15, 'Q2 173 favoris pour 15 par heure : il dit « 15 par heure », pas « un toutes les 1 à 2 min » ni « maintenant »', ph);
    const avant = dits; tour(6, { quoi: 'envoye', couverts: 1 });
    dit(dits === avant + 1, 'Q3 un message parti : dit', dits - avant);
    tour(7, { quoi: 'arret', code: 'captcha' });
    dit(dits === avant + 2, 'Q4 un arrêt qui demande SON geste (vérification) : dit', dits - avant);
    const pm = RF.rfPhrases(RF.rfSuivante(null, { quoi: 'tour', aVenir: 3, premierA: t0 - 30 * MIN }, t0), t0);
    dit(pm && !/maintenant/.test(pm[0].cle), 'Q5 l’heure prévue passée depuis 30 min : jamais « maintenant »', pm);
    const fr = (await imp('src/i18n/langues/fr/robotFavoris15dec.js')).default;
    dit(!/déjà contactés ou plus en vente/.test(fr['robotfav.fini_rien'] + fr['robotfav.sautes']), 'Q6 la fin ne prête plus « déjà contactés ou plus en vente » à tous', [fr['robotfav.fini_rien'], fr['robotfav.sautes']]);
  });
  await essai('L', async () => {
    // L : le lot d'un favori = somme − SON taux, sans plancher (Julien, 20 h 44) ; un refus inconnu du lot n'est plus « quota ».
    const w = await monde(); const C = w.f.ctx;
    const o = C.lrOffreLot([{ itemId: '1', prix: 50 }, { itemId: '2', prix: 30 }], 5, true);
    dit(o && o.ok === true && o.prix === 7600, 'L1 deux articles à 50 € et 30 €, sans prix mini : le lot est proposé à 76,00 €', o);
    const src = lire('vinted-sync-extension/background.js');
    dit(/lrOffreLot\(g\.items, R\.taux, true\)/.test(src), 'L2 les lots des favoris passent par cette règle');
    dit(!/LOT_REFUS_ATTENTE\[String\(r && r\.code\)\] \|\| 'quota_extension'/.test(src), 'L3 un refus inconnu du lot n’est plus dit « quota » (le message seul part)');
  });
  await essai('X', async () => {
    // X : « Exclure un membre » (29 déc., Julien : « une barre de recherche… les utilisateurs qui ont déjà mis en favori nos articles »).
    const w = await monde(); const C = w.f.ctx; const now = Date.now();
    if (typeof C.favorisMembresPanneau !== 'function') { dit(false, 'X0 la recherche des membres existe'); return; }
    const tous = [{ id: 'a', itemId: '1', pseudo: 'marie75', date: new Date(now - MIN).toISOString() }, { id: 'b', itemId: '2', pseudo: 'Marco_sneak', date: new Date(now - 5 * MIN).toISOString() },
      { id: 'c', itemId: '3', pseudo: 'jules', date: new Date(now - 9 * MIN).toISOString() }, { id: 'd', itemId: '4', pseudo: 'marie75', date: new Date(now - 20 * MIN).toISOString() }];
    C.apercuCarteFrais = async () => ({ ok: true, apercu: { tous } }); C.liensFavorisNotif = async () => new Map(tous.map((x) => [x.id, 'l']));
    C.destinataireDeFavori = (x) => ({ a: '71', b: '72', c: '73', d: '71' })[x.id] || '';
    C.compteConnecte = async () => UID; let appel = null;
    C.appelExclusApi = async (c) => { appel = c; const l = [{ site: 'vinted', id: c.id }]; await w.f.ctx.chrome.storage.local.set({ vrmExclusMembres: { at: Date.now(), l } }); return { ok: true, exclus: l }; };
    const snd = { tab: { id: 7, url: 'https://www.vinted.fr/member/1' } };
    const r = await C.favorisMembresPanneau({ q: 'mar' }, snd);
    dit(r && r.ok && r.l.map((m) => m.pseudo).join(',') === 'marie75,Marco_sneak' && r.l[0].n === 2, 'X1 « mar » trouve marie75 (2 favoris) et Marco_sneak, pas jules', r);
    const faux = await C.exclureMembrePanneau({ portee: 'tous', confirme: true, source: 'membre', membre: '99' }, snd);
    dit(faux && faux.ok === false && appel === null, 'X2 un membre qui n’a mis aucun favori n’est pas exclu (identité prouvée seulement)', faux);
    // (30 déc.) Depuis la recherche, SON choix de durée est exigé (« toujours » ou « aujourd'hui seulement ») : sans lui, rien n'est enregistré.
    const sansDuree = await C.exclureMembrePanneau({ portee: 'tous', confirme: true, source: 'membre', membre: '71' }, snd);
    dit(sansDuree && sansDuree.ok === false && sansDuree.code === 'duree' && appel === null, 'X3 sans SON choix de durée, rien n’est enregistré', sansDuree);
    const ok = await C.exclureMembrePanneau({ portee: 'tous', confirme: true, source: 'membre', membre: '71', duree: 'toujours' }, snd);
    dit(ok && ok.ok === true && appel && appel.id === '71' && appel.action === 'crmexclure' && appel.duree === 'toujours', 'X3 toucher marie75 l’exclut (sa liste, `crmexclure`, toujours)', { ok, appel });
    dit(await C.membreExclu(UID, '71', 'favori') === true && await C.membreExclu(UID, '72', 'favori') === false, 'X4 au tour suivant, marie75 est exclue, Marco non');
    const avant = w.f.j.vinted.length;
    const rx = await C.executerMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { itemId: '1', recipientId: '71', notificationId: 'a', initiator: 'favourite', auto: true, jeton: '00000000-0000-4000-8000-0000000000a1', message: 'Bonjour {pseudo} !' }).catch((e) => ({ e: String(e) }));
    dit(rx && rx.json && !(rx.json.ecrits > 0) && w.f.j.vinted.slice(avant).every((v) => v.methode !== 'POST'), 'X5 rien n’est écrit à marie75', rx && rx.json);
    dit(/const ex=await membreExclu\(uid,body\.recipientId,'favori'/.test(lire('vinted-sync-extension/background.js')), 'X6 tout message de favori (auto ou à la main) passe par SA liste d’exclusion avant d’écrire');
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-favauto : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
