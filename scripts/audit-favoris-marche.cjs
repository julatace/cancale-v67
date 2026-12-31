// ════════════════════════════════════════════════════════════════════════════
//  « LES MESSAGES AUX FAVORIS ONT INTÉRÊT À MARCHER » (Julien, 3 déc., ext. 5.520)
//  « tu ne me parles pas de bouton redémarrer de merde qui ne marche pas »
//
//  Le VRAI background.js (scripts/_fond-vm.cjs) branché sur la VRAIE file du serveur (api/_lib/favoris-file.js), un faux
//  Vinted, rien de réel (comptes, pseudos, n° inventés). On juge ce qui PART (les `POST …/replies` vus par le faux Vinted)
//  et l'état que la fenêtre lit (`vrmFavorisCarte`, `vrmActionEnCours`) — jamais un libellé :
//   M1. « Tout arrêter » d'un AUTRE profil, ancien, puis SON « Envoyer » ⇒ les messages partent, sans aucun « Reprendre » :
//       a) la lecture des autres Chrome a raté au moment du clic (base lente) ;
//       b) l'autre ordinateur a l'horloge en avance (drapeau daté dans 50 s) ;
//       c) un état « retenu par Tout arrêter » laissé par la 5.517 : il ne reste jamais retenu ;
//   M2. la pause 403/429 : rien ne part pendant, tout repart SEUL à la fin ; une heure de fin aberrante (horloge reculée,
//       30 jours) ne retient pas plus de 24 h ;
//   M3. un tour d'écriture partagé (`discretion_partagee.ecriture`, mode ordinateur allumé) tenu par un autre profil : la
//       file attend, puis part seule quand le tour expire ; un tour périmé ne retient rien ;
//   M4. « Tout arrêter » PENDANT l'envoi (dans un autre profil) FINIT l'envoi (jamais une attente avec un bouton) ;
//       SON « Envoyer » suivant part, à chaque fois ;
//   M5. une vérification de Vinted : rien ne part, la fenêtre le dit (`verification`) ; dès que la page Vinted de CE compte
//       répond normalement (capture rangée), la MÊME file reprend SEULE ; une vérification posée par un AUTRE profil aussi ;
//   M5b. (31 déc.) un arrêt PAS prouvé (version d'avant, faux signe) : une réponse normale de la page le lève, la file reprend ;
//   M6. pas d'onglet Vinted, puis l'onglet revient ⇒ part seul.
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
const AUTRE_NAV = 'bbbbbbbbbbbbbbbb';
const MUTATIONS = {
  // la levée redevient conditionnelle (5.517)
  leve: ["const lev = await poserToutArrete(false, vuAt, vuOn);", "const lev = vuOn ? await poserToutArrete(false, 0, vuOn) : { ok: true };"],
  // la levée n'est plus datée après le drapeau vu
  date: ["const t = on === true ? Date.now() : Math.max(Date.now(), (Number(apres) || 0) + 1);", "const t = Date.now();"],
  // le test de l'envoi ne lit plus les autres profils
  autres: ["      if ((await toutArreteDepuis(autres)) > 0) {\n        let r = null;", "      if ((await toutArreteDepuis(null)) > 0) {\n        let r = null;"],
  // plus de reprise seule après la vérification
  verif: ["if (st.robot) { if (!(await repriseVerifSeule(st, autres))) return attendre('verification'); continue; }", "if (st.robot) return attendre('verification');"],
  // la preuve « lecture normale » n'est plus notée
  lu: ["  noterLuNormal(String(uid)).catch(() => {});   // 5.520", "  void 0;   // 5.520"],
  // le tour d'écriture n'est plus pris avant de réserver
  tour: ["        if (tr && tr.refus) { const ms = Math.max(5000", "        if (false) { const ms = Math.max(5000"],
  // 5.690 : l'arrêt « déconnecté » n'est plus levé par une lecture normale (il restait pour toujours)
  deconnecte: ["const ARRETS_LEVES_SUR_LECTURE = ['captcha', 'deconnecte'];", "const ARRETS_LEVES_SUR_LECTURE = ['captcha'];"],
  // 5.690 : l'arrêt « déconnecté » redit « vérification de Vinted »
  etiquette: ["return (c.quoi || 'captcha') === 'captcha' ? 'vinted_robot' : 'vrm_attend'; } catch (_) {}", "return 'vinted_robot'; } catch (_) {}"],
  // 5.690 : une porte de VRM (statut 0) redevient « Vinted a refusé »
  refus0: ["resultat==='refuse'?(Number(status)>=400&&Number(status)<500?'vinted_refus':'vrm_attend'):''", "resultat==='refuse'?'vinted_refus':''"],
  // (31 déc., release) <verif-prouvee-regle> : un défi PROUVÉ levé par une requête de VRM (M5, M5c rouges)
  prouveLeve: ["  if (o.requete === true && (e.quoi || 'captcha') === 'captcha' && e.prouve === true) return false;\n", ''],
  prouveReprend: ["  if (!prouve && !(cap && cap.prouve === true)) prouve = await luNormalDepuis(uid, depuis, LU_NORMAL_REQ);", "  if (!prouve) prouve = await luNormalDepuis(uid, depuis, LU_NORMAL_REQ);"],
  // (31 déc., release) un arrêt d'un faux signe n'est plus levé par une réponse normale (M5b rouge)
  fauxSigne: ["  if (!prouve && !(cap && cap.prouve === true)) prouve = await luNormalDepuis(uid, depuis, LU_NORMAL_REQ);", ''],
  // la pause n'est plus bornée
  pause: ["const fin = Math.min(Number(p.jusqua || 0), dep + PAUSE_VINTED_MAX_MS);", "const fin = Number(p.jusqua || 0);"],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', timeout: 900000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-marche-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.split(a).join(b)); }
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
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
  const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store, lignes: Object.assign(lignes, o.lignes || {}), vrm: (req) => sv.vrm(req), vinted: o.vinted || vinted, lectureKO: (u) => !!(o.lectureKO && o.lectureKO(u)), ...(o.onglets ? { onglets: o.onglets } : {}) });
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
const autreProfil = (data) => ({ [`actions_compte_${UID}_${AUTRE_NAV}`]: Object.assign({ uid: UID, nav: AUTRE_NAV, ts: [], lec: [], at: new Date().toISOString(), v: '5.474.0' }, data) });
const sansBouton = (f) => { const st = lireSt(f), a = f.store.vrmActionEnCours || {}; return st.attente !== 'tout_arrete' && a.attente !== 'tout_arrete'; };
const capturePage = (f) => f.ctx.storeHarvest('www.vinted.fr', 'listings', null, JSON.stringify({ items: [], pagination: { total_entries: 0 } }), 'https://www.vinted.fr/api/v2/wardrobe/' + UID + '/items');
(async () => {
  console.log('\nM1a. « Tout arrêter » d’un autre profil (il y a 3 h), lecture des autres Chrome ratée au clic, puis « Envoyer »');
  {
    let ko1 = true;   // la lecture `actions_compte_…` rate UNE fois (au clic), puis répond
    const { f, sv } = await monde({ store: { vrmFavorisCarte: undefined }, lignes: autreProfil({ ta: { on: true, at: Date.now() - 3 * 3600000 } }), lectureKO: (u) => { if (ko1 && /actions_compte_/.test(u)) { ko1 = false; return true; } return false; } });
    const r = await lancerNouveau(f, ['n3', 'n4']);
    dit(r && r.ok === true, 'SON « Envoyer » est accepté', JSON.stringify(r && { ok: r.ok, code: r.code, raison: r.raison }));
    await tours(f, sv, 8);
    const st = lireSt(f);
    dit(repliques(f).length >= 2, 'M1a · les 2 messages partent', JSON.stringify({ n: repliques(f).length, attente: st.attente, actif: st.actif, fin: st.fin }));
    dit(sansBouton(f), 'M1a · jamais « retenu par Tout arrêter » (aucun bouton à toucher)', JSON.stringify({ st: st.attente }));
  }
  console.log('\nM1b. Le drapeau de l’autre ordinateur est daté dans 50 s (horloge en avance), puis « Envoyer »');
  {
    const { f, sv } = await monde({ store: { vrmFavorisCarte: undefined }, lignes: autreProfil({ ta: { on: true, at: Date.now() + 50000 } }) });
    const r = await lancerNouveau(f, ['n3', 'n4']);
    await tours(f, sv, 8);
    const st = lireSt(f);
    dit(r && r.ok && repliques(f).length >= 2, 'M1b · les messages partent quand même', JSON.stringify({ ok: r && r.ok, n: repliques(f).length, attente: st.attente, fin: st.fin, local: f.store.vrmToutArrete }));
    dit(sansBouton(f) && !(st.fin && st.fin.raison === 'arret'), 'M1b · ni retenu ni « arrêté » par ce vieux drapeau', JSON.stringify({ attente: st.attente, fin: st.fin }));
  }
  console.log('\nM1c. Un état « retenu par Tout arrêter » laissé par la 5.517 (drapeau d’un autre profil levé depuis)');
  {
    const { f, sv } = await monde({ store: { vrmFavorisCarte: Object.assign(etatFile(), { attente: 'tout_arrete' }), vrmToutArrete: { on: false, at: Date.now() - 1000 } }, lignes: autreProfil({ ta: { on: true, at: Date.now() - 3600000 } }) });
    await tours(f, sv, 8);
    const st = lireSt(f);
    dit(repliques(f).length >= 1 && sansBouton(f), 'M1c · la file part seule, jamais retenue', JSON.stringify({ n: repliques(f).length, attente: st.attente, fin: st.fin }));
  }
  console.log('\nM2. La pause 403/429 : rien pendant, tout repart seul ; une fin aberrante ne retient pas');
  {
    const { f, sv } = await monde({ store: { vrmPauseVinted: { jusqua: Date.now() + 10 * MIN, niveau: 1, statut: 403, depuis: Date.now(), quoi: 'api' } } });
    await tours(f, sv, 3);
    const st0 = lireSt(f), a0 = f.store.vrmActionEnCours || {};
    dit(repliques(f).length === 0 && st0.attente === 'pause' && Number(a0.pauseVintedJusqua) > Date.now(), 'M2 · pendant la pause : rien ne part, la fenêtre dit la pause et son heure', JSON.stringify({ n: repliques(f).length, att: st0.attente, j: a0.pauseVintedJusqua }));
    f.store.vrmPauseVinted.jusqua = Date.now() - 1000;
    await tours(f, sv, 6);
    dit(repliques(f).length >= 1, 'M2 · la pause finie, l’envoi repart SEUL', repliques(f).length);
  }
  {
    const { f, sv } = await monde({ store: { vrmPauseVinted: { jusqua: Date.now() + 30 * 864e5, niveau: 5, statut: 429, depuis: Date.now() - 25 * 3600000, quoi: 'api' } } });
    await tours(f, sv, 6);
    dit(repliques(f).length >= 1, 'M2 · une pause posée il y a 25 h « jusqu’à dans 30 jours » ne retient plus (24 h au plus)', JSON.stringify({ n: repliques(f).length, att: lireSt(f).attente }));
  }
  console.log('\nM3. Le tour d’écriture partagé (ordinateur allumé) tenu par un autre profil, puis expiré');
  {
    const { f, sv } = await monde({ store: { vrmServeur: { on: true, at: Date.now() } }, lignes: { discretion_partagee: { rev: 3, ecriture: { par: AUTRE_NAV, compte: '999', geste: 'favori', depuis: Date.now(), jusqua: Date.now() + 45000 } } } });
    await tours(f, sv, 3);
    const n0 = repliques(f).length;
    const st0 = lireSt(f);
    dit(n0 === 0 && sv.reservations === 0 && !sv.terminer.some((x) => x.resultat === 'incertain'), 'M3 · tour tenu ailleurs : rien ne part, rien n’est réservé ni rendu « à vérifier » (un compte à la fois)', JSON.stringify({ n: n0, res: sv.reservations, ter: sv.terminer, st: { attente: st0.attente, quoi: st0.quoi, fin: st0.fin } }));
    f.lignes.discretion_partagee.ecriture.jusqua = Date.now() - 1000;   // le tour expire (profil fermé)
    await tours(f, sv, 8);
    const st = lireSt(f);
    dit(repliques(f).length >= 1, 'M3 · le tour expiré, l’envoi part seul', JSON.stringify({ n: repliques(f).length, attente: st.attente, quoi: st.quoi, actif: st.actif, fin: st.fin, ter: sv.terminer.slice(-2) }));
  }
  {
    const { f, sv } = await monde({ store: { vrmServeur: { on: true, at: Date.now() } }, lignes: { discretion_partagee: { rev: 2, ecriture: { par: AUTRE_NAV, compte: '999', geste: 'favori', depuis: Date.now() - 3 * 3600000, jusqua: Date.now() - 3 * 3600000 + 60000 }, verrous: { vinted: { uid: '999', nav: AUTRE_NAV, at: Date.now() - 3 * 3600000, jusqua: Date.now() - 3 * 3600000 + 600000 } } } } });
    await tours(f, sv, 6);
    dit(repliques(f).length >= 1, 'M3 · un tour et un verrou périmés (il y a 3 h) ne retiennent rien', JSON.stringify({ n: repliques(f).length, att: lireSt(f).attente }));
  }
  console.log('\nM4. « Tout arrêter » PENDANT l’envoi (autre profil) finit l’envoi ; « Envoyer » repart, à chaque fois');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    const n1 = repliques(f).length;
    Object.assign(f.lignes, autreProfil({ ta: { on: true, at: Date.now() } }));
    await tours(f, sv, 3);
    const st = lireSt(f);
    dit(n1 >= 1 && repliques(f).length === n1 && st.actif === false && st.fin && st.fin.raison === 'arret', 'M4 · l’arrêt touché dans l’autre profil FINIT l’envoi (rien de plus ne part, aucune attente)', JSON.stringify({ n1, n: repliques(f).length, actif: st.actif, attente: st.attente, fin: st.fin }));
    for (let k = 0; k < 3; k++) {
      const n0 = repliques(f).length;
      const r = await lancerNouveau(f, ['n' + (3 + k)]);
      await tours(f, sv, 6);
      dit(r && r.ok && repliques(f).length > n0 && sansBouton(f), `M4 · « Envoyer » n° ${k + 1} après l’arrêt : part`, JSON.stringify({ ok: r && r.ok, raison: r && r.raison, n: repliques(f).length - n0, st: (({ actif, attente, fin }) => ({ actif, attente, fin }))(lireSt(f)) }));
      await f.envoyer({ from: 'vrm-action', action: 'arreter' }, sender);
    }
  }
  console.log('\nM5. Une vérification de Vinted : arrêt, phrase, puis reprise SEULE quand Vinted répond normalement');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    const n1 = repliques(f).length;
    const t0 = Date.now() - 60000;
    f.store.vrmFavorisCarte = Object.assign({}, lireSt(f), { robot: { at: t0 }, attente: null });
    // (31 déc., release) <verif-prouvee-regle> : l'arrêt tel que l'extension le pose aujourd'hui — sur un défi PROUVÉ (`poserCaptcha`,
    //    `prouve`). Les requêtes du moteur lui-même (réponses 2xx) ne le lèvent pas : seule la page de CE compte (capture) le lève.
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 403, quoi: 'captcha', prouve: true } };
    await tours(f, sv, 3);
    const a = f.store.vrmActionEnCours || {};
    dit(repliques(f).length === n1 && lireSt(f).attente === 'verification' && a.verification === true, 'M5 · vérification pas faite : rien ne part, la fenêtre dit « vérification »', JSON.stringify({ n: repliques(f).length - n1, att: lireSt(f).attente, v: a.verification }));
    await capturePage(f);   // il fait la vérification : la page Vinted de CE compte rend à nouveau ses données
    await tours(f, sv, 6);
    const st = lireSt(f);
    dit(repliques(f).length > n1 && !st.robot, 'M5 · la vérification faite, la MÊME file reprend SEULE (aucun « Reprendre »)', JSON.stringify({ n: repliques(f).length - n1, robot: st.robot, att: st.attente, cap: f.store.vrmCaptcha }));
    dit(!(f.store.vrmCaptcha || {})[UID], 'M5 · l’arrêt « captcha » de ce compte est levé par la preuve', JSON.stringify(f.store.vrmCaptcha));
  }
  console.log('\nM5b. Un arrêt « vérification » PAS prouvé (posé par une version d’avant, sur un faux signe) : une réponse normale le lève');
  {
    // Julien, 31 déc. : « ça met que le site demande une vérification alors que c'est totalement faux ». Un arrêt sans `prouve` vient
    //    d'une version d'avant (un 400 « captcha », `x-datadome: protected` seul) : la réponse NORMALE (2xx) d'une requête de la page le
    //    lève, la file reprend seule.
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    const n1 = repliques(f).length;
    const t0 = Date.now() - 60000;
    f.store.vrmFavorisCarte = Object.assign({}, lireSt(f), { robot: { at: t0 }, attente: null });
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 400, quoi: 'captcha' } };   // une version d'avant (pas de `prouve`)
    await tours(f, sv, 2);
    const n2 = repliques(f).length;
    // La réponse NORMALE d'une requête de la page (2xx, JSON lu), telle que `vintedPage` la rend à `freinsReponseVinted`.
    await f.ctx.freinsReponseVinted({ viaPage: true, ok: true, status: 200, json: { conversation: { id: 301 } } }, 'lecture', UID, null);
    await tours(f, sv, 6);
    // (la réponse normale du tour d'avant l'arrêt, plus de 15 s après son heure fictive, suffit déjà : `avant` peut être > 0)
    dit(!(f.store.vrmCaptcha || {})[UID] && repliques(f).length > n1, 'M5b · l’arrêt d’un faux signe tombe sur une réponse normale, la file reprend seule', JSON.stringify({ avant: n2 - n1, n: repliques(f).length - n1, cap: f.store.vrmCaptcha }));
  }
  console.log('\nM5c. Un défi PROUVÉ : la réponse normale d’une requête de VRM ne le lève PAS (SA vérification d’abord)');
  {
    const { f, sv } = await monde();
    await tours(f, sv, 1);
    const n1 = repliques(f).length;
    const t0 = Date.now() - 60000;
    f.store.vrmFavorisCarte = Object.assign({}, lireSt(f), { robot: { at: t0 }, attente: null });
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 403, quoi: 'captcha', prouve: true } };
    await f.ctx.freinsReponseVinted({ viaPage: true, ok: true, status: 200, json: { conversation: { id: 301 } } }, 'lecture', UID, null);
    await tours(f, sv, 6);
    dit(!!(f.store.vrmCaptcha || {})[UID] && repliques(f).length === n1, 'M5c · défi prouvé : l’arrêt tient, rien ne part', JSON.stringify({ n: repliques(f).length - n1, cap: f.store.vrmCaptcha }));
  }
  {
    const t0 = Date.now() - 60000;
    const { f, sv } = await monde({ lignes: autreProfil({ captcha: t0 }) });
    await tours(f, sv, 3);
    const n0 = repliques(f).length, st0 = lireSt(f);
    dit(n0 === 0 && st0.attente === 'verification', 'M5 · vérification posée par un AUTRE profil : rien ne part, c’est dit', JSON.stringify({ n: n0, att: st0.attente }));
    await capturePage(f);
    await tours(f, sv, 6);
    dit(repliques(f).length >= 1, 'M5 · Vinted répond normalement sur ce compte ici : l’envoi reprend seul', JSON.stringify({ n: repliques(f).length, att: lireSt(f).attente, robot: lireSt(f).robot }));
  }
  {
    const t0 = Date.now() - 2000;   // une capture arrivée 2 s après la vérification (une requête déjà en vol) ne prouve rien
    const { f, sv } = await monde();
    f.store.vrmFavorisCarte = Object.assign({}, lireSt(f), { robot: { at: t0 }, attente: 'verification' });
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 403, quoi: 'captcha' } };
    await capturePage(f);
    await tours(f, sv, 4);
    dit(repliques(f).length === 0 && lireSt(f).robot, 'M5 · une réponse arrivée juste après la vérification ne lève RIEN (l’arrêt au captcha tient)', JSON.stringify({ n: repliques(f).length, robot: lireSt(f).robot }));
  }
  console.log('\nM6. Aucun onglet Vinted, puis l’onglet revient');
  {
    const onglets = [];
    const { f, sv } = await monde({ onglets });
    await tours(f, sv, 2);
    dit(repliques(f).length === 0 && lireSt(f).attente === 'onglet', 'M6 · sans onglet : rien ne part, « ouvre Vinted » est dit', JSON.stringify({ att: lireSt(f).attente }));
    onglets.push({ id: 7, url: 'https://www.vinted.fr/', status: 'complete' });
    await tours(f, sv, 6);
    dit(repliques(f).length >= 1, 'M6 · l’onglet revenu, l’envoi part seul', repliques(f).length);
  }
  console.log('\nM7. (17 déc., mesuré : arrêt « déconnecté » posé par un 401 de la page, jamais levé) — « VRM attend », puis reprise SEULE');
  {
    const { f, sv } = await monde();
    const t0 = Date.now() - 60000;
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 401, quoi: 'deconnecte' } };
    await tours(f, sv, 3);
    const a = f.store.vrmActionEnCours || {};
    dit(repliques(f).length === 0 && lireSt(f).attente === 'vrm_attend' && a.verification !== true && a.robot !== true, 'M7 · arrêt « déconnecté » : rien ne part ; la carte dit « VRM attend », jamais « vérification de Vinted »', JSON.stringify({ n: repliques(f).length, att: lireSt(f).attente, v: a.verification, r: a.robot }));
    dit(await f.ctx.arretAvantMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }) === 'vrm_attend', 'M7 · la porte de l’envoi nomme « vrm_attend » (pas « vinted_robot »)');
    dit(!sv.terminer.some((t) => ['vinted_refus', 'vinted_robot'].includes(t.raison)), 'M7 · aucun compte rendu « Vinted a refusé » ni « vérification » envoyé à la file', JSON.stringify(sv.terminer.map((t) => t.raison)));
    await capturePage(f);   // sa page vinted.fr rend à nouveau ses données (lecture normale)
    await tours(f, sv, 6);
    const jr = Array.isArray(f.store.vrmRobotJournal) ? f.store.vrmRobotJournal : [];
    dit(!(f.store.vrmCaptcha || {})[UID], 'M7 · une lecture normale > 15 s après lève l’arrêt « déconnecté »', JSON.stringify(f.store.vrmCaptcha));
    dit(repliques(f).length >= 1 && !lireSt(f).robot, 'M7 · la MÊME file reprend seule (aucun bouton)', JSON.stringify({ n: repliques(f).length, att: lireSt(f).attente, robot: lireSt(f).robot }));
    dit(jr.some((e) => e && e.k === 'verif_passee'), 'M7 · le robot dit « c’est reparti » (verif_passee)', JSON.stringify(jr.map((e) => e && e.k)));
  }
  {
    const { f, sv } = await monde();
    const t0 = Date.now() - 2000;
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 401, quoi: 'deconnecte' } };
    await capturePage(f);
    await tours(f, sv, 3);
    dit(repliques(f).length === 0 && (f.store.vrmCaptcha || {})[UID], 'M7 · une réponse arrivée 2 s après l’arrêt ne lève rien', JSON.stringify({ n: repliques(f).length, cap: f.store.vrmCaptcha }));
  }
  {
    const { f, sv } = await monde();
    const t0 = Date.now() - 60000;
    f.store.vrmCaptcha = { [UID]: { depuis: t0, statut: 403, quoi: 'moderation' } };
    await capturePage(f);
    await tours(f, sv, 3);
    // 18 déc. (trio 5.693) : la modération est RETIRÉE (Julien le 17 déc. : « Arrête la modération », `ALERTE_MODERATION` false,
    // audit-sans-moderation, audit-orion-relais-moderation) — un arrêt « modération » rangé par une version d'avant est retiré
    // et ne bloque plus rien ; la file repart. (Avant le train, ce contrôle exigeait l'inverse : l'arrêt gardé.)
    dit(repliques(f).length >= 1 && !((f.store.vrmCaptcha || {})[UID] && (f.store.vrmCaptcha || {})[UID].quoi === 'moderation'), 'M7 · un arrêt « modération » d’avant (modération retirée) est retiré et ne bloque plus la file', JSON.stringify({ n: repliques(f).length, cap: f.store.vrmCaptcha }));
  }
  {
    const { f } = await monde();
    f.store.vrmCaptcha = { [UID]: { depuis: Date.now() - 60000, statut: 403, quoi: 'captcha' } };
    dit(await f.ctx.arretAvantMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }) === 'vinted_robot', 'M7 · un VRAI captcha reste « vinted_robot » (vérification de Vinted)');
  }
  console.log('\nM8. « Vinted a refusé » seulement sur un vrai 4xx de Vinted, avec sa raison ; une porte de VRM dit « VRM attend »');
  {
    const { sv } = await monde();
    const P = sv.P;
    const a = P.traduireResultatFavori({ ok: false, status: 0, data: { resultat: 'refuse', ecrits: 0 } });
    const b = P.traduireResultatFavori({ ok: false, status: 400, data: { resultat: 'refuse', ecrits: 2 } });
    dit(a.raison === 'vrm_attend', 'M8 · refus sans réponse de Vinted (statut 0) ⇒ « vrm_attend »', JSON.stringify(a));
    dit(b.raison === 'vinted_refus', 'M8 · refus 400 de Vinted ⇒ « vinted_refus »', JSON.stringify(b));
    dit(/^VRM attend/.test(P.RAISONS_FAVORIS.vrm_attend || '') && /recharge/i.test(P.RAISONS_FAVORIS.vrm_attend), 'M8 · la phrase se nomme « VRM attend » et donne le geste', P.RAISONS_FAVORIS.vrm_attend);
    dit(sv.F.ATTENTES_FILE.includes('vrm_attend'), 'M8 · la file du serveur tient « vrm_attend » pour une attente (rien parti), pas un refus');
  }
  {
    // une porte de VRM dans l'extension (l'autorisation rendue pour un AUTRE compte : rien ne part, aucune réponse de Vinted)
    const { f, sv } = await monde();
    const vrm0 = sv.vrm;
    f.ctx.__vrmBanc = true;
    sv.vrm = async (req) => (req.corps && req.corps.action === 'consommer' ? { status: 200, body: { ok: true, uid: '999999', travail: { itemId: '9000' } } } : vrm0(req));
    let r = null; try { r = await f.ctx.executerPourAppCoeur({ uid: UID, method: 'POST', endpoint: '/vrm/favoris', body: { jeton: '00000000-0000-4000-8000-000000000999' } }); } catch (e) { r = { leve: String(e && e.message) }; }
    const j = r && (r.json || (r.data && r.data.json) || r.data) || {};
    dit(j.resultat === 'refuse' && j.raison === 'vrm_attend' && !(Number(r.status) >= 400), 'M8 · une porte de VRM dans l’extension (statut 0) ⇒ « vrm_attend », jamais « Vinted a refusé »', JSON.stringify(r).slice(0, 400));
    dit(f.j.vinted.length === 0 || !f.j.vinted.some((v) => v.methode === 'POST'), 'M8 · rien n’est parti chez Vinted');
  }
  {
    // un VRAI refus de Vinted : la réponse au message est un 400 avec son message ⇒ « vinted_refus », cause http_400
    const { f, sv } = await monde({ vinted: (req) => (req.methode === 'POST' && /\/replies$/.test(req.chemin) ? { status: 400, body: { code: 99, message: 'refus de test' } } : vinted(req)) });
    await tours(f, sv, 3);
    const t = sv.terminer.find((x) => x.resultat === 'refuse');
    dit(t && ['vinted_refus', 'texte_refuse'].includes(t.raison) && t.cause === 'http_400', 'M8 · un 400 de Vinted au message ⇒ un refus DE VINTED (« texte refusé par Vinted », cause http_400), jamais « VRM attend »', JSON.stringify(sv.terminer));
  }
  console.log(ko ? `\n❌ les favoris marchent : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ les favoris marchent : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
