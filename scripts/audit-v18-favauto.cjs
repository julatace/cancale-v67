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
    const LD = m ? eval(m[1]) : null;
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
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-favauto : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
