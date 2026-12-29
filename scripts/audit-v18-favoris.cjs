#!/usr/bin/env node
// audit-v18-favoris (27 déc.) — LES FAVORIS DISENT CE QUI EST PARTI, ET RIEN D'AUTRE. Les quinze constats de l'audit complet de l'extension :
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
  const job = (i, a, o = {}) => ({ ...cible(i), id: 'j' + i, etat: 'attente', lot: a ? 'auto' : 'L1', message: 'Bonjour', intervalleMinutes: 0, ...(a ? { auto: true, le: new Date(T - 3600000).toISOString() } : {}), ...o });   // (29 déc., vague 2) un favori automatique DATÉ (1 h) : sans date, jamais d'envoi automatique (src/favorisAge.js, favoris-liste)
  g.jobs = [job(0, auto), ...suivants.map((i) => job(i, false)), ...plus]; d.groupes = { [OWNER]: g }; d.proprietaires = [OWNER]; return d;
};
const rendre = (F, d, o) => { const J = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; let r = F.reserverFile(d, { owner: OWNER, maintenant: T, jeton: J, suivi: 's' }); d = r.data || d; const trav = r.valeur.travail; r = F.consommerFile(d, { owner: OWNER, jeton: J, maintenant: T + 10 }); d = r.data || d; d = F.terminerFile(d, Object.assign({ owner: OWNER, jeton: J, maintenant: T + 20 }, o)).data; return { d, trav, g: d.groupes[OWNER], j: d.groupes[OWNER].jobs.find((x) => trav && x.id === trav.id) }; };

(async () => {
  await essai('1', async () => {
    const w = await monde({ offre: { mode: 'pct', valeur: 10, arrondi: false }, lancer: ['n0', 'n1'], mini: { 1: 40 } });
    await tours(w, 5); const r0 = w.sv.rendus[0] || {};
    dit(r0.resultat === 'ignore' && r0.raison === 'offre_sans_plancher' && r0.ecrits === 0, '1a une offre réglée, ni prix mini ni règle ⇒ aucune offre, AUCUNE conversation ouverte', r0);
    dit(!ecrits(w, /conversations$/).some((v) => /9000/.test(v.corps || '')) && textes(w).length === 1, '1b l’article qui a un prix mini part, lui (offre et message)', { textes: textes(w), rendus: w.sv.rendus });
    const E = await imp('src/favorisEcran.js'), job = w.sv.d().groupes[OWNER].jobs.find((x) => x.notificationId === 'n0'), e = E.etatFavori({ job });
    dit(e.code === 'a_envoyer' && /sans_plancher/.test(String(e.dernier)), '1c ce favori n’est PAS « contacté » : à envoyer, sa vraie raison dite', e);
    let relance = true; try { w.sv.F.lancerFile(w.sv.d(), { owner: OWNER, targets: [cible(0)], message: 'Bonjour', intervalleMinutes: 0, maintenant: Date.now(), lot: 'x' }); } catch (_) { relance = false; } dit(relance, '1d le prix mini posé, il repart');
    const U = lire('vinted-sync-extension/vrm-badge.js'), V = lire('vinted-sync-extension/vrm-ui.js');
    dit(/offre_sans_plancher' \? 'e9_sans_mini'/.test(U) && /data-sm17-sans/.test(U) && /e9_sans_mini: \{ fr: "[^"]*prix mini/.test(V), '1e la confirmation dit « Pas de prix mini », avec « Envoyer sans offre »');
    const w2 = await monde({ offre: { mode: 'pct', valeur: 10, arrondi: false } }); w2.sv.message = 'Bonjour {pseudo}, je te fais une offre !'; const l = await lancer(w2, ['n0'], { sansOffre: true }); await tours(w2, 3);
    dit(l.ok && textes(w2).length === 1 && !ecrits(w2, /offers$/).length && !/offr|\d\s?%/i.test(textes(w2)[0]), '1f « Envoyer sans offre » : le message seul part, sans parler d’offre', { l: l.raison, t: textes(w2), r: w2.sv.rendus });
    const w3 = await monde(), l3 = await lancer(w3, ['n0'], { sansOffre: true, texte: 'Je te fais une offre à 40 € !' }); dit(!l3.ok && l3.code === 'texte' && !w3.sv.appels.length, '1g un texte qui annonce une offre qui n’existe pas ne part jamais', l3);
  });
  await essai('2', async () => {
    const w = await monde({ lancer: ['n0', 'n1'], etat: { actif: true } });
    const l = await lancer(w, ['n4'], { remplacer: true, texte: 'Texte du nouvel envoi' }); await tours(w, 6);
    const js = w.sv.d().groupes[OWNER].jobs, par = (n) => (js.find((x) => x.notificationId === n) || {}).etat;
    dit(l.ok && par('n0') === 'annule' && par('n1') === 'annule' && par('n4') === 'envoye' && textes(w).length === 1 && w.st().total === 1 && (w.st().jobs || []).length === 1, '2a « Annuler l’ancienne file et envoyer » : les anciens ne partent pas', { l: l.raison, e: js.map((x) => [x.notificationId, x.etat]), t: textes(w) });
    dit(/favEnv\.remplacer \? \{ remplacer: true \}/.test(lire('vinted-sync-extension/vrm-badge.js')) && /favEnv\.remplacer = !fileVue6Actif && !!\(apercuFav && apercuFav\.file && apercuFav\.file\.active\)/.test(lire('vinted-sync-extension/vrm-badge.js')), '2b le bouton envoie bien cet ordre, quand il le dit');
  });
  const FA = await imp('src/favorisAuto.js'), REG = FA.validerAutoFavoris({ actif: true }), A = await imp('api/_lib/favoris-auto.js');
  const F = await imp('api/_lib/favoris-file.js'), P = await imp('src/favorisProgression.js');
  await essai('3-4', async () => {
    const perdus = [['refuse', 'historique_non_verifie'], ['refuse', 'pause_vinted'], ['refuse', 'tout_arrete'], ['refuse', 'vrm_muet'], ['ignore', 'offre_sans_plancher'], ['ignore', 'annonce_indisponible']].filter(([resultat, raison]) => { const r = rendre(F, file(F, { auto: true, reglages: REG }), { resultat, raison, ecrits: 0 }); return !A.reprenable(r.j); });
    dit(!perdus.length, '3a mode auto : un empêchement passager, rien d’envoyé ⇒ le favori revient', perdus);
    dit([['ignore', 'conversation_existante', 0], ['ignore', 'offre_sans_plancher', 1], ['refuse', 'vinted_refus', 1]].every(([resultat, raison, e]) => !A.reprenable(rendre(F, file(F, { auto: true, reglages: REG }), { resultat, raison, ecrits: e }).j)), '3b ce qui a touché Vinted, ou une vraie conversation : jamais repris');
    const rx = rendre(F, file(F, { auto: true, reglages: REG }), { resultat: 'ignore', raison: 'offre_sans_plancher', ecrits: 0 }); dit((rx.g.auto.ecartes || {}).j0 && rx.g.auto.ecartes.j0.jusqua > T + 30 * MIN, '3c il laisse passer les autres (45 min), jamais en boucle', rx.g.auto.ecartes);
    dit((rx.d.autoEnvois || []).length === 0, '4a sauté sans rien écrire ⇒ aucune place prise dans l’heure ni dans le jour', rx.d.autoEnvois);
    dit((rendre(F, file(F, { auto: true, reglages: REG }), { resultat: 'ignore', raison: 'conversation_existante', ecrits: 1 }).d.autoEnvois || []).length === 1 && (rendre(F, file(F, { auto: true, reglages: REG }), { resultat: 'envoye', ecrits: 2 }).d.autoEnvois || []).length === 1, '4b une écriture chez Vinted compte toujours');
  });
  await essai('5-6', async () => {
    const { favorisAvance: fa } = await imp('src/favorisAvance.js'), b = { actif: true, avenir: 3, suivant: { n: 'n1', nom: 'membre_1', itemId: '9001', at: T - 1 } }, g = (quoi, o = {}) => fa({ ...b, dernier: { etat: 'garde', at: T, quoi, jusqua: T + 40 * MIN, ...o } }, T);
    const s = g('sorte'); dit(s.etat === 'arret' && s.code === 'heure' && s.jusqua === T + 40 * MIN && !s.prochain, '5a les 15 de l’heure : « limite de l’heure », et la reprise', s);
    const at = ['autre-compte', 'ouverture', 'serie', 'espace'].map((q) => g(q)).filter((x) => x.etat !== 'arret' || !x.jusqua || x.prochain); dit(!at.length, '5b toute garde datée se dit avec son heure, jamais « maintenant »', at);
    const p = g('file-pause'); dit(p.code === 'file', '5c sa file en pause : dite', p.code);
    const o = fa({ ...b, dernier: { etat: 'offre', at: T } }, T), m = fa({ ...b, dernier: { etat: 'permis-pas-su', at: T } }, T); dit(o.code === 'offre' && o.geste === 'offre' && m.code === 'serveur', '6a limite de SON offre, VRM muet : jamais « tu as tout arrêté »', [o.code, m.code]);
    const w = await monde({ lancer: ['n0'] }); w.sv.permisRep = () => ({ ok: false, raison: 'quota', message: 'Ta limite de messages est atteinte.' });
    const a = await w.f.ctx.attenteAvantFavori(UID, 2, { manuel: true }); dit(a && a.stop === 'offre' && /limite/.test(a.error || ''), '6b le fond rend « offre », avec sa phrase', a);
    const w2 = await monde({ lancer: ['n0'] }); w2.sv.permisRep = () => null; const a2 = await w2.f.ctx.attenteAvantFavori(UID, 2, { manuel: true }); dit(a2 && a2.stop === 'permis-pas-su', '6c VRM muet : pas su, il réessaie', a2);
  });
  await essai('7', async () => {
    const w = await monde({ lancer: ['n0', 'n1'], etat: { actif: false, texteEnvoi: 'Mon texte pour cet envoi', textesPar: { n1: 'Un mot pour membre_1' } } });
    const c = await w.f.ctx.favorisCarte({ quoi: 'continuer', uid: UID }, sender); await tours(w, 5); const t = textes(w);
    dit(c.ok && t.length === 2 && /Mon texte pour cet envoi/.test(t[0]) && /Un mot pour membre_1/.test(t[1]), '7 « Reprendre » garde SES textes (celui de l’envoi, celui de la personne)', t);
  });
  await essai('8', async () => {
    let r = rendre(F, file(F, { suivants: [1] }), { resultat: 'refuse', raison: 'pause_vinted', ecrits: 2, offreFaite: true }); dit(r.j.etat === 'attente' && r.j.offreFaite === true && r.g.active, '8a offre faite, message pas parti ⇒ le message seul repart (jamais une 2ᵉ offre)', r.j);
    for (let i = 0; i < 3; i++) { r.d.groupes[OWNER].prochain = 0; r.d.prochainGlobal = 0; r = rendre(F, r.d, { resultat: 'refuse', raison: 'pause_vinted', ecrits: 2, offreFaite: true }); if (!r.trav || r.trav.id !== 'j0') break; }
    dit(r.d.groupes[OWNER].jobs[0].etat === 'refuse', '8b trois essais au plus, puis dit', r.d.groupes[OWNER].jobs[0]);
    const E = await imp('src/favorisEcran.js'), e = E.etatFavori({ job: r.d.groupes[OWNER].jobs[0] }); dit(e.code === 'a_envoyer' && e.dernier === 'offre_sans_message', '8c « Offre faite, message pas parti », à renvoyer', e);
    dit(P.traduireResultatFavori({ ok: false, data: { resultat: 'refuse', raison: 'onglet_vinted', ecrits: 2, offreFaite: true } }).offreFaite === true, '8d l’extension le dit, le serveur l’entend');
    // Bout en bout : l'offre part, Vinted demande une pause, puis le message seul.
    const w = await monde({ offre: { mode: 'pct', valeur: 10, arrondi: false }, lancer: ['n0'], mini: { 0: 40 } }), f0 = w.f.ctx.fetch; w.f.store.vrmFavorisRegistre = w.f.store.vrmFavorisRegistre || undefined; void f0;
    await tours(w, 2); dit(ecrits(w, /offers$/).length === 1 && textes(w).length === 1, '8e le chemin normal reste : une offre, un message', [ecrits(w, /offers$/).length, textes(w).length]);
  });
  await essai('9', async () => {
    const E = await imp('src/favorisEcran.js'), faux = ['offre_sans_plancher', 'annonce_indisponible', 'filtre', 'sous_prix_mini', 'vrm_muet'].filter((raison) => E.etatFavori({ job: { etat: 'ignore', raison, ecrits: 0 } }).code !== 'a_envoyer'); dit(!faux.length, '9a un saut passager n’est jamais « contacté »', faux);
    dit(E.etatFavori({ job: { etat: 'ignore', raison: 'conversation_existante', ecrits: 0 } }).raison === 'conversation' && E.etatFavori({ job: { etat: 'envoye', envoyeLe: T } }).code === 'envoye', '9b une vraie conversation, un vrai envoi : inchangés');
    const j = (raison) => ({ version: 1, tentatives: [], groupes: { [OWNER]: { jobs: [{ ...cible(0), etat: 'ignore', raison, ecrits: 0, traiteLe: T }] } } }); dit(!A.contacteRecemment(j('offre_sans_plancher'), '7000', T + MIN) && A.contacteRecemment(j('conversation_existante'), '7000', T + MIN), '9c ni « contacté il y a moins de 30 jours »');
  });
  await essai('10', async () => {
    const w = await monde({ mini: { 0: 20 } }), l = await lancer(w, ['n0'], { prixOffre: 42 }), a = w.sv.appels, la = a.find((x) => x.action === 'lancer');
    dit(l.ok && la && la.offre && la.offre.mode === 'prix' && la.offre.valeur === 42 && !a.some((x) => /regl/.test(x.action)) && !w.f.j.vrm?.some?.((x) => /regl/i.test(JSON.stringify(x.corps || ''))&&x.corps.action!=='lancer'), '10a le prix choisi vaut pour CET envoi : aucun réglage écrit', { l: l.raison, a: a.map((x) => x.action), la });
    dit(/oL\.mode==='prix'/.test(lire('api/_lib/favoris.js')), '10b le serveur prend l’offre du lot, sans la ranger');
  });
  await essai('11', async () => {
    const r = rendre(F, file(F, { auto: true, reglages: REG, suivants: [1, 2] }), { resultat: 'refuse', raison: 'vinted_refus', ecrits: 1 }); dit(r.trav.auto && r.g.active && r.g.jobs.filter((x) => x.etat === 'attente').length === 2, '11a un favori automatique refusé n’arrête pas SON envoi', [r.g.active, r.g.raison]);
    const c = rendre(F, file(F, { auto: true, reglages: REG, suivants: [1] }), { resultat: 'refuse', raison: 'vinted_robot', ecrits: 1 }); dit(c.g.active === false || c.d.pauseAutoJusqua > T, '11b une vérification de Vinted arrête toujours', c.g.active);
    const d = file(F, { auto: true, reglages: REG, suivants: [1] }); d.groupes[OWNER].auto.pauseAgent = T; const s = F.reserverFile(d, { owner: OWNER, maintenant: T, jeton: 'b', suivi: 's' }); dit(s.valeur.travail && s.valeur.travail.notificationId === 'n1', '11c l’agent en pause ne barre pas la route à SES favoris', s.valeur.travail && s.valeur.travail.notificationId);
  });
  await essai('12', async () => {
    const t = ['pas-su', 'hors-ligne'].map((code) => P.traduireResultatFavori({ ok: false, code })); dit(t.every((x) => x.resultat === 'refuse' && x.ecrits === 0 && x.raison === 'vrm_muet'), '12a VRM muet avant tout geste : rien n’est parti, jamais « à vérifier »', t);
    const v = P.traduireResultatFavori({}); dit(v.resultat === 'incertain', '12b une réponse perdue reste « à vérifier »', v);
    dit(A.reprenable(rendre(F, file(F, { auto: true, reglages: REG }), t[0]).j), '12c et il revient seul');
  });
  await essai('13', async () => {
    const w = await monde({ lancer: ['n0', 'n1', 'n2'], etat: { texteEnvoi: 'Texte des premiers' } }); await tours(w, 1);
    const l = await lancer(w, ['n4'], { texte: 'Texte du dernier' }), v = F.vueFile(w.sv.d(), OWNER), p = P.progressionFavoris(v, Date.now());
    dit(l.ok && p.total === 4 && p.envoyes === 1, '13a ajoutés à la série : quatre suivis, l’envoyé compté', { l: l.raison, t: p.total, e: p.envoyes });
    await tours(w, 6); const t = textes(w); dit(t.length === 4 && t.slice(0, 3).every((x) => /Texte des premiers/.test(x)) && /Texte du dernier/.test(t[3]), '13b chacun reçoit le texte de SON envoi', t);
    dit((w.st().jobs || []).length === 4 && (w.st().jobs || []).every((x) => x[1] === 'envoye'), '13c les premiers restent « envoyés » dans la fenêtre', w.st().jobs);
  });
  await essai('A1', async () => {
    const w = await monde({ lancer: ['n0'] }); await tours(w, 2); const pris = w.sv.permis.filter((x) => x.verifier !== true), jeton = (w.sv.appels.find((x) => x.action === 'consommer') || {}).jeton;
    dit(textes(w).length === 1 && pris.length >= 1 && pris.every((x) => x.cle === 'fav:' + jeton), 'A1 un message = UN décompte : la même clé que le serveur', { pris, jeton });
  });
  await essai('A2', async () => {
    const w = await monde({ lancer: ['n0', 'n1'] }); w.sv.permisRep = () => ({ ok: false, raison: 'quota', message: 'Ta limite de messages est atteinte.' }); await tours(w, 2); const s = w.st(), js = w.sv.d().groupes[OWNER].jobs;
    dit(s.actif === false && s.fin && s.fin.code === 'offre' && /limite/.test(s.fin.texte || ''), 'A2a SON offre refuse ⇒ la file s’arrête et dit pourquoi', { a: s.actif, at: s.attente, fin: s.fin });
    dit(js.every((x) => P.favoriRejouable ? P.favoriRejouable(x) : x.etat === 'annule') && !textes(w).length, 'A2b rien n’est perdu : tous redeviennent à envoyer', js.map((x) => x.etat));
    const w2 = await monde({ lancer: ['n0'] }); w2.sv.permisRep = () => null; await tours(w2, 1); const q = w2.st(); dit(q.actif === true && q.attente === 'vrm', 'A2c VRM muet ⇒ elle attend et le dit', [q.actif, q.attente]); w2.sv.permisRep = () => ({ ok: true, plan: 'pro' }); w2.f.store.vrmPermis = undefined; for (const k of Object.keys(w2.f.store)) if (/permis/i.test(k)) delete w2.f.store[k]; await tours(w2, 3); dit(textes(w2).length === 1, 'A2d puis repart seule', textes(w2).length);
  });
  await essai('T', async () => {
    const V = lire('vinted-sync-extension/vrm-ui.js'), L = ['fr', 'en', 'es', 'it', 'de'], cles = ['e9_sans_mini', 'e9_sm_t', 'e9_sm_t1', 'e9_sm_sans', 'e9_sm_poser', 'e9_sm_dit', 'e11_ce_lot', 'f6_r_offre_sans_plancher', 'f6_r_vrm_muet', 'f6_r_exclu', 'fa_r_offre_sans_plancher', 'fa_r_vrm_muet', 'fa_r_exclu', 'rf_arret_offre', 'av17_a_offre', 'av17_g_offre', 'av17_a_file', 'av17_g_file', 'av17_a_attente', 'av17_a_vacances', 'av17_g_vacances', 'av17_r_sans_mini', 'av17_r_filtre'];
    // (28 déc., 74af3b56a5) les phrases du robot des favoris (`rf_*`) viennent du bloc <robot-favoris-textes> (RF_MOTS, copie
    //   refabriquée des fichiers de l'app, `MOTS['rf_' + k]`) : jugées là, dans les cinq langues, jamais vides.
    let RF = null; try { RF = JSON.parse((/\n  const RF_MOTS = (\{.*\});\n/.exec(V) || [])[1]); } catch (_) { RF = null; }
    const rfOk = (k) => !!(RF && /\n  for \(const k of Object\.keys\(RF_MOTS\)\) MOTS\['rf_' \+ k\] = RF_MOTS\[k\];/.test(V) && RF[k.slice(3)] && L.every((l) => typeof RF[k.slice(3)][l] === 'string' && RF[k.slice(3)][l].trim()));
    const sans = cles.filter((k) => { if (/^rf_/.test(k) && rfOk(k)) return false; const m = new RegExp(`^    ${k}: \\{(.*)\\},$`, 'm').exec(V); return !m || L.some((l) => !new RegExp(`\\b${l}: ["']`).test(m[1])); }); dit(!sans.length, 'T1 chaque raison existe dans les cinq langues (panneau)', sans);
    const app = L.flatMap((l) => ['sansMini.texte', 'sousMini', 'filtre', 'exclu', 'indisponible', 'vrmMuet', 'convRefusee', 'repondu', 'offreSansMessage.texte'].filter((k) => !lire(`src/i18n/langues/${l}/favorisSites.js`).includes(`"fav.etat.${k}"`)).map((k) => l + ':' + k)); dit(!app.length, 'T2 et dans l’app', app);
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-favoris : ${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--prouve') && !ko) {
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'v18-fav-')); for (const q of ['src', 'api', 'vinted-sync-extension', 'package.json']) fs.cpSync(path.join(R0, q), path.join(d, q), { recursive: true });
    if (fs.existsSync(path.join(R0, 'node_modules'))) fs.symlinkSync(fs.realpathSync(path.join(R0, 'node_modules')), path.join(d, 'node_modules'));
    const B = 'vinted-sync-extension/background.js', U = 'vinted-sync-extension/vrm-badge.js', S = 'api/_lib/favoris-file.js', X = 'api/_lib/favoris-auto.js', G = 'src/favorisProgression.js', V = 'src/favorisAvance.js', C = 'src/favorisAuto.js';
    const M = [[B, "if(offre&&!moitieT){const sp=await sansPlancherPose", "if(false){const sp=await sansPlancherPose", '1'], [B, "if (!sansOffre || x.offre) return choixMessageFavori(x);", 'return choixMessageFavori(x);', '1f', true], [U, 'favEnv.remplacer ? { remplacer: true } : {}', '{}', '2'], [B, "&& msg.remplacer !== true;", ';', '2'],
      [C, "'historique_non_verifie', 'pause_vinted', 'vinted_frein', 'tout_arrete', 'exclusion_pas_sue', 'vrm_muet'];", '];', '3'], [X, 'j.ecrits===0&&AUTO_SAUTS_PASSAGERS', 'AUTO_SAUTS_PASSAGERS', '3b'], [S, "['refuse','ignore'].includes(resultat)&&j.ecrits===0", "resultat==='refuse'&&j.ecrits===0", '4'], [V, "sorte: 'heure', ", '', '5'], [V, "offre: 'offre', vacances", 'vacances', '6'],
      [B, "p.quoi === 'offre' ? (p.raison === 'pas-su' ? 'permis-pas-su' : 'offre') : p.code", 'p.code', '6'], [B, "...(avant && avant.uid === o.uid ? { ...(typeof avant.texteEnvoi", "...(false ? { ...(typeof avant.texteEnvoi", '7'], [S, "resultat==='refuse'&&offreFaite===true&&ATTENTES_FILE", 'false&&ATTENTES_FILE', '8'], [S, '(Number(j.reessais)||0)<3', 'true', '8b'],
      [G, "j.etat==='ignore'&&sautRelancable(j.raison)", 'false', '9'], [B, "...(offreLot ? { offre: offreLot } : {}), ", '', '10'], [S, "else if(j.auto&&!['envoye','ignore'].includes(resultat)", 'else if(false', '11'], [S, 'x.auto&&(!!g.auto?.pauseAgent||', 'x.auto&&(', '11c'], [G, "const CODES_REFUS=['pas-su','hors-ligne',", 'const CODES_REFUS=[', '12'], [S, "['attente','reserve'].includes(j.etat)))lot=g.lot;", 'false))lot=g.lot;', '13'],
      [B, "ajout && texteEnvoi ? Object.fromEntries(sel.map((n) => [String(n), texteEnvoi])) : {}", '{}', '13b'], [B, "sorte:'favori',cle:'fav:'+jeton,manuel", "sorte:'favori',manuel", 'A1'], [B, "if (av && av.stop === 'offre') {", 'if (false) {', 'A2']];
    let mal = 0;
    for (const [f, a, b, n] of M) { const s = fs.readFileSync(path.join(R0, f), 'utf8'); if (!s.includes(a)) { console.log('  KO  mutation introuvable : ' + a.slice(0, 70)); mal++; continue; } fs.writeFileSync(path.join(d, f), s.split(a).join(b)); const r = cp.spawnSync(process.execPath, [__filename, '--racine=' + d], { encoding: 'utf8', maxBuffer: 64e6 }); fs.writeFileSync(path.join(d, f), s); const rouge = r.status !== 0; if (!rouge) mal++; console.log(`  ${rouge ? 'OK ' : 'KO '} mutation ${n} ⇒ ${rouge ? 'rouge : ' + (/ {2}KO {2}(.{0,60})/.exec(r.stdout) || [])[1] : 'RESTE VERTE'}`); }
    fs.rmSync(d, { recursive: true, force: true }); if (mal) ko++;
  }
  process.exit(ko ? 1 : 0);
})();
