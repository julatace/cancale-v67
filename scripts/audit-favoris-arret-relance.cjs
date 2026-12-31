// ════════════════════════════════════════════════════════════════════════════
//  « QUAND JE FAIS TOUT ARRÊTER, APRÈS IL FAUT QUE JE RAPPUIE SUR REPRENDRE » (1er déc., ext. 5.475)
//
//  Le VRAI background.js (scripts/_fond-vm.cjs) branché sur la VRAIE file du serveur (api/_lib/favoris-file.js), un faux
//  Vinted, rien de réel. On juge :
//   R1. un envoi en cours ; « Tout arrêter » (la fenêtre ET la carte du logo) et SA « Pause » de la file ; puis une NOUVELLE
//       sélection confirmée ⇒ elle part sans aucun « Reprendre » : un message part, l'arrêt de la carte et la pause de la
//       file sont levés ; l'arrêt garde ce qui est parti (le bilan de l'envoi d'avant) ;
//   R2. « Tout arrêter » seul ne laisse aucune pause de file derrière lui ;
//   R3. la pause de Vinted (429/403) TIENT encore : la nouvelle sélection attend « pause » (aucun message, aucun « Reprendre »
//       demandé), puis part seule à la fin de la pause ;
//   R4. la fin d'un envoi (fini) puis une nouvelle sélection : part.
//  §6.1 : `SRC=<background.js d'avant>` ⇒ rouge. `--prouve` : chaque mutation ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const UID = '424242', OWNER = 'owner-banc', MIN = 60000;
const MUTATIONS = {
  secu: ["if (s && secuArretEffectif(s.evts).arrete) { const r = await secuPoserArret(false, 'carte');", "if (false) { const r = await secuPoserArret(false, 'carte');"],
  file: ["  if (nouveau) { const r = await leverPauseFile(); if (!r.ok) return r; }\n", ""],
  arret: ["  await leverPauseFile();   // 5.475 : l'envoi est FINI — aucune pause de file ne lui survit\n", ""],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', timeout: 600000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-arret-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.split(a).join(b)); }
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
// La VRAIE file du serveur, en mémoire (un propriétaire, un compte) — la même que audit-action-plein.
async function serveur() {
  const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href);
  const P = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisProgression.js')).href);
  let d = null, n = 0;
  const jeton = () => { n++; return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`; };
  const s = { d: () => d, reservations: 0, terminer: [], lancers: [] };
  const cibles = (k) => Array.from({ length: k }, (_, i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' }));
  s.lancer = (k = 3, o = {}) => { d = F.lancerFile(d, Object.assign({ owner: OWNER, targets: cibles(k), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: Date.now(), lot: 'lot1' }, o)).data; };
  s.vrm = async (req) => {
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    const now = Date.now(), c = req.corps || {};
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(d), OWNER); return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      let r;
      if (c.action === 'lancer') { s.lancers.push(JSON.parse(JSON.stringify(c))); r = F.lancerFile(d, { owner: OWNER, targets: (c.selection || []).map((id) => { const i = Number(String(id).slice(1)); return { itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: String(id), initiator: 'favourite' }; }), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: now, lot: 'lot' + s.lancers.length, ...(c.rythme ? { rythme: c.rythme } : {}), ...(c.plage ? { plage: c.plage } : {}) }); d = r.data; const v = r.valeur; return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      if (c.action === 'suivant') { r = F.reserverFile(d, { owner: OWNER, maintenant: now, jeton: jeton(), suivi: 's' }); if (r.valeur.travail) s.reservations++; }
      else if (c.action === 'consommer') r = F.consommerFile(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'verifier') r = F.verifierReservation(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'terminer') { const t = P.traduireResultatFavori(c.brut); s.terminer.push(t); r = F.terminerFile(d, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs }); }
      else if (c.action === 'arreter') r = F.arreterFile(d, OWNER);
      else return { status: 400, body: { message: 'inconnu' } };
      if (r.data) d = r.data;
      const v = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur.vue : r.valeur;
      const corps = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur : { vue: r.valeur };
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, corps, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
  s.F = F; s.P = P;
  return s;
}
const etatFile = () => ({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: Date.now(), total: 3, file: null, attente: null, prochain: null, fin: null, premierFait: false });
// Le faux Vinted : la cloche porte les favoris, la conversation créée porte CET article et CETTE personne.
function vinted(req) {
  if (req.methode === 'GET' && /\/inbox-notifications\/v1\/notifications$/.test(req.chemin)) return { status: 200, body: { notifications: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ id: 'n' + i, entry_type: 20 })) } };
  if (req.methode === 'POST' && /\/api\/v2\/conversations$/.test(req.chemin)) { let b = {}; try { b = JSON.parse(req.corps || '{}'); } catch (_) {} const i = Number(b.item_id) - 9000; return { status: 200, body: { code: 0, conversation: conv(i) } }; }
  const mc = /\/api\/v2\/conversations\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mc) return { status: 200, body: { conversation: conv(Number(mc[1]) - 3000) } };
  const mt = /\/api\/v2\/transactions\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mt) { const i = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + i, item_id: 9000 + i, item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
  if (req.methode === 'POST' && /\/offers$/.test(req.chemin)) return { status: 200, body: { code: 0 } };
  if (req.methode === 'POST' && /\/replies$/.test(req.chemin)) return { status: 200, body: { code: 0 } };
  return { status: 404, body: {} };
}
const conv = (i) => ({ id: 3000 + i, opposite_user: { id: 7000 + i, login: 'acheteuse_' + i }, transaction: { id: 5000 + i, item_id: 9000 + i, item_title: 'Nike Air Max 90 ' + (40 + i) }, allow_reply: true, messages: [] });
async function monde(o = {}) {
  const sv = await serveur();
  sv.lancer(3, o.lancer || {});
  const store = Object.assign({ vrmFavorisCarte: etatFile(), __commeBleamDefaut: true }, o.store || {});
  const lignes = { main: { vinted_annonce_numeros: { '9000': { numero: '41', min: '40' }, '9001': { numero: '42', min: '40' }, '9002': { numero: '43' } } } };
  const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store, lignes: Object.assign(lignes, o.lignes || {}), vrm: sv.vrm, vinted });
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  return { f, sv };
}
const lireSt = (f) => f.store.vrmFavorisCarte || {};
const repliques = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /\/replies$/.test(v.chemin));

const sender = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
// Le rythme de la file du serveur (l'espacement entre deux messages, tiré au hasard) est remis à « maintenant » : ce banc juge
// ce qui RETIENT un envoi, pas l'espacement (jugé par audit-favoris-envoi-immediat).
function sansRythme(o) { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^prochain/.test(k) && typeof o[k] === 'number') o[k] = 0; else sansRythme(o[k]); } }
async function tours(f, sv, n = 6) { for (let i = 0; i < n; i++) { sansRythme(sv.d()); await f.ctx.tickFavorisCarte(); } }
async function lancerNouveau(f, ids) {
  f.store.vrmFavorisApercu = { [UID]: { at: Date.now(), cochables: ids, etat: 'pret' } };
  return f.ctx.favorisCarte({ quoi: 'lancer', uid: UID, confirme: true, selection: ids, reglages: { version: 1 }, items: ids.map((id) => ({ itemId: String(9000 + Number(id.slice(1))), notificationId: id })) }, sender);
}
(async () => {
  console.log('\nR1–R2. « Tout arrêter » (fenêtre + carte du logo) et SA pause, puis une nouvelle sélection');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    const avant = repliques(f).length;
    dit(avant >= 1, 'l’envoi d’avant a écrit (au moins un message)', avant);
    f.store.vrmFile = { v: 1, entrees: [], faites: [], pause: 'oui', pauseAt: Date.now() };   // SA « Pause » de la file
    const s1 = await f.envoyer({ from: 'vrm-badge', action: 'secuArret', arret: true }, sender);   // « Tout arrêter » de la carte du logo
    const s2 = await f.envoyer({ from: 'vrm-action', action: 'arreter', delibere: true }, sender);   // (5.79x) le geste délibéré, comme vrm-action.js l’envoie                // « Tout arrêter » de la fenêtre
    dit(!!(s1 && s1.accepte) && !!(s2 && s2.ok), 'les deux « Tout arrêter » sont posés', JSON.stringify({ s1, s2 }));
    const st0 = lireSt(f);
    dit(st0.actif === false && st0.fin && st0.fin.raison === 'arret', 'l’envoi est FINI (« arrêté »), ce qui est parti reste montré', JSON.stringify(st0.fin));
    dit(!(f.store.vrmFile && f.store.vrmFile.pause), 'R2 · « Tout arrêter » ne laisse aucune pause de file', JSON.stringify(f.store.vrmFile && f.store.vrmFile.pause));
    f.store.vrmFile = { v: 1, entrees: [], faites: [], pause: 'oui', pauseAt: Date.now() };     // (et si elle restait d'ailleurs)
    const r = await lancerNouveau(f, ['n3', 'n4']);
    dit(r && r.ok === true, 'la nouvelle sélection est acceptée tout de suite', JSON.stringify(r && { ok: r.ok, code: r.code, raison: r.raison }));
    const n0 = repliques(f).length;
    await tours(f, sv, 6);
    const st = lireSt(f), a = f.store.vrmActionEnCours || {};
    dit(repliques(f).length > n0, 'R1 · un message de la NOUVELLE sélection part, sans « Reprendre »', JSON.stringify({ avant: n0, apres: repliques(f).length, attente: st.attente, quoi: st.quoi, fin: st.fin }));
    dit(!(f.store.vrmFile && f.store.vrmFile.pause), 'R1 · la pause de la file d’avant est levée par SON « Confirmer »', JSON.stringify(f.store.vrmFile && f.store.vrmFile.pause));
    dit(!['tout_arrete', 'garde'].includes(String(st.attente || '')) && !(a.attente === 'tout_arrete'), 'R1 · la fenêtre ne demande aucun « Reprendre »', JSON.stringify({ st: st.attente, a: a.attente }));
  }
  console.log('\nR3. La pause de Vinted tient encore : la nouvelle sélection attend, puis part seule');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    await f.envoyer({ from: 'vrm-action', action: 'arreter' }, sender);
    f.store.vrmPauseVinted = { jusqua: Date.now() + 10 * MIN, niveau: 1, statut: 429, depuis: Date.now(), quoi: 'api' };
    const r = await lancerNouveau(f, ['n3', 'n4']);
    const n0 = repliques(f).length;
    await tours(f, sv, 3);
    const st = lireSt(f), a = f.store.vrmActionEnCours || {};
    dit(r && r.ok && repliques(f).length === n0 && st.attente === 'pause' && a.attente === 'pause' && Number(a.pauseVintedJusqua) > Date.now(), 'R3 · pendant la pause de Vinted : rien ne part, la fenêtre dit la pause et son heure (pas « Reprendre »)', JSON.stringify({ ok: r && r.ok, att: st.attente, a: a.attente, j: a.pauseVintedJusqua }));
    f.store.vrmPauseVinted.jusqua = Date.now() - 1000;
    await tours(f, sv, 6);
    dit(repliques(f).length > n0, 'R3 · la pause finie, la sélection part seule', repliques(f).length - n0);
  }
  console.log('\nR4. Un envoi fini, puis une nouvelle sélection');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 12);
    const st0 = lireSt(f);
    const r = await lancerNouveau(f, ['n5']);
    const n0 = repliques(f).length;
    await tours(f, sv, 6);
    dit(st0.actif === false && r && r.ok && repliques(f).length > n0, 'R4 · après un envoi fini, la nouvelle sélection part', JSON.stringify({ fin: st0.fin, r: r && { ok: r.ok, code: r.code, raison: r.raison }, n: repliques(f).length - n0, st: (({ actif, attente, quoi, fin }) => ({ actif, attente, quoi, fin }))(lireSt(f)), ter: sv.terminer.slice(-2) }));
  }
  console.log(ko ? `\n❌ arrêt puis nouvel envoi : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ arrêt puis nouvel envoi : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
