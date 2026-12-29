#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PRÉVIENS-MOI SUR LE TÉLÉPHONE QUAND L'EXTENSION S'ARRÊTE » (23 déc., ext. 5.779 `arretpush`)
// ════════════════════════════════════════════════════════════════════════════
// Idée 5 validée par Julien : captcha, déconnexion, frein 403/429, page changée (détecteur de forme), arrêt d'urgence ⇒
// une notification, UNE fois par arrêt, jamais répétée tant que l'état ne change pas, avec le geste ; rien pour ce qui
// se répare seul. Captcha et déconnexion sonnaient déjà (action `verification`) : on ne les double pas.
// EXÉCUTE :
//   S. la VRAIE route /api/push (api/push.js → api/_lib/arret-extension-notif.js → la vraie porte `sendPushToAll`), sur la
//      fausse base de `_faux-inbound.cjs` (forme app_data, projections, comparer-et-échanger) et un faux Web Push :
//      S1 frein long (palier 4) prouvé ⇒ UNE notification, avec le geste et l'heure ; rappelée ⇒ rien (même arrêt) ;
//      S2 frein court (palier 3) ⇒ rien (se répare seul) ; S3 frein fini ⇒ rien ; S4 nouveau frein (autre `depuis`) ⇒ une ;
//      S5 « Tout arrêter » posé il y a 30 min ⇒ rien ; 2 h 30 ⇒ une ; levé ⇒ rien ;
//      S6 page changée depuis 10 min ⇒ rien ; depuis 40 min et vue récemment ⇒ une ; vue il y a 3 h ⇒ rien ;
//      S7 le corps ne prouve rien (aucune ligne) ⇒ rien ; S8 ligne illisible ⇒ 503, rien ; mémo illisible ⇒ rien ;
//      S9 la ligne d'un AUTRE compte ne prouve rien ; S10 cinq langues ; S11 la nuit : rangée sans sonner.
//   X. le VRAI background.js (`_fond-vm.cjs`) : `arretsPushTick` demande UNE fois par arrêt (frein long, urgence, forme),
//      jamais pour une pause courte ni un « Tout arrêter » récent, ne redemande pas un arrêt dit, réessaie après 15 min
//      un arrêt « pas encore prouvé » ; `publierActions` publie le frein en cours ; la vérification (captcha) reste sur
//      `verification` (aucune demande `arret` pour elle).
//   --mutations : chaque règle réaffaiblie ⇒ rouge.
'use strict';
require('./bancs/_garde-reseau.cjs');
require('./_horloge-notif.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');

const MUTATIONS = {
  'frein-court': ['api/_lib/arret-extension-notif.js', 'export const FREIN_PALIER_MIN = 4;', 'export const FREIN_PALIER_MIN = 1;'],
  'frein-fini': ['api/_lib/arret-extension-notif.js', 'if (h > maintenant && n >= FREIN_PALIER_MIN', 'if (n >= FREIN_PALIER_MIN'],
  'deja-dit': ['api/_lib/arret-extension-notif.js', "  if (memo && memo.dits && memo.dits[a.cle]) return { dire: false,", "  if (false) return { dire: false,", "    if (dits[cleArret]) { deja = true; return undefined; }", ""],
  'urgence-recente': ['api/_lib/arret-extension-notif.js', ' || maintenant - at < URGENCE_APRES_MS) return null;', ') return null;'],
  'urgence-levee': ['api/_lib/arret-extension-notif.js', "    if (!der || der.on !== true) return null;", "    if (!der) return null;"],
  'forme-jeune': ['api/_lib/arret-extension-notif.js', ' || maintenant - depuis < FORME_APRES_MS ||', ' ||'],
  'autre-compte': ['api/_lib/arret-extension-notif.js', "new RegExp(`^actions_compte_${u}_[0-9a-f]{16}$`)", "new RegExp(`^actions_compte_\\\\d+_[0-9a-f]{16}$`)"],
  'memo-illisible': ['api/_lib/arret-extension-notif.js', "  if (memo === undefined) return { dire: false, raison: 'mémo illisible — rien' };", ''],
  'nuit': ['api/_lib/arret-extension-notif.js', 'sonner: !estNuitParis(horloge), arret: a', 'sonner: true, arret: a'],
  'ext-pause-courte': ['vinted-sync-extension/background.js', 'Number(pause.niveau) >= ARRET_FREIN_PALIER', 'Number(pause.niveau) >= 1'],
  'ext-redemande': ['vinted-sync-extension/background.js', '    if (d && (d.fini || maintenant - Number(d.at || 0) < ARRET_REESSAI_MS)) continue;', ''],
  'ext-frein-pas-publie': ['vinted-sync-extension/background.js', 'disc.frein = { h: Number(pz.jusqua)', 'disc.freinX = { h: Number(pz.jusqua)'],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, [fic, avant, apres, avant2, apres2]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-arret-'));
    try {
      for (const x of ['api', 'src', 'package.json', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !/node_modules|\.zip$|captures/.test(s) });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${fic}`); continue; }
      let s2 = s.replace(avant, () => apres);
      if (avant2) { if (!s2.includes(avant2)) { console.log(`❌ mutation ${nom} : 2e ancre introuvable`); continue; } s2 = s2.replace(avant2, () => apres2); }
      fs.writeFileSync(p, s2);
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
      const sortie = r.stdout || '';
      const fini = /\d+ vert\(s\), \d+ rouge\(s\)/.test(sortie) && !/a levé/.test(sortie);
      const rouge = r.status !== 0 && fini;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}${rouge ? '  · ' + (sortie.split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 140) : ''}`);
      if (rouge) rouges++;
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rendent le banc rouge`);
  process.exit(rouges === n ? 0 : 1);
}

// (23 déc.) L'HORLOGE DU BANC : la route prend `maintenant = Date.now()` et ne SONNE pas la nuit (Paris) — le banc était vert
// le jour, rouge après 22 h (S1, S4, S5). Le temps du banc part de midi (Paris, `_horloge-notif.cjs`) et avance au rythme
// réel ; la règle de nuit reste jugée à part, sur une heure posée (S11 ; mutation « nuit »).
// Le vrai `background.js` (X) tourne dans SA machine virtuelle, à l'heure réelle : ses essais gardent l'heure réelle (`REEL`).
const REEL = Date.now.bind(Date);
{ const MIDI0 = Date.parse(process.env.VRM_NOTIF_HORLOGE); const d0 = REEL(); if (Number.isFinite(MIDI0)) Date.now = () => MIDI0 + (REEL() - d0); }
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const { fauxInbound, A } = require(path.join(__dirname, '_faux-inbound.cjs'));

(async () => {
  const F = fauxInbound(R);
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
  process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BNbanc';
  const webpush = require(path.join(NM, 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
  let panne = new Set();
  const notreFetch = async (url, o = {}) => {
    const u = new URL(String(url));
    if (u.pathname === '/auth/v1/user') return new Response(JSON.stringify({ id: A, email: 'banc@banc.test' }), { status: 200 });
    if (u.pathname.startsWith('/auth/v1/admin/users/')) return new Response(JSON.stringify({ id: A, user_metadata: { langue: LANGUE } }), { status: 200 });
    if (u.pathname === '/rest/v1/app_data' && (o.method || 'GET') === 'GET' && [...panne].some((p) => (u.searchParams.get('id') || '').includes(p))) return new Response('<html>522</html>', { status: 522 });
    return F.fauxFetch(url, o);
  };
  let LANGUE = 'fr';
  global.fetch = notreFetch;
  const route = await import('file://' + path.join(R, 'api', 'push.js'));
  let P = null; try { P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')); } catch (_) {}
  const set = (id, d) => F.base.set(`${A}|${id}`, JSON.parse(JSON.stringify(d)));
  const get = (id) => F.base.get(`${A}|${id}`);
  const MIDI = Date.parse(process.env.VRM_NOTIF_HORLOGE);
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };
  const appel = async (corps) => {
    pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} global.fetch = notreFetch;
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer aaa.bbb.ccc', origin: 'https://vrm.center' }, body: { action: 'arret', ...corps } }, res);
    return res;
  };
  const prepare = () => {
    F.vider(); panne = new Set(); pushes.length = 0; LANGUE = 'fr';
    F.comptes.length = 0; F.comptes.push({ vinted_user_id: '111', login: 'shop_a' }, { vinted_user_id: '112', login: 'shop_b' });
    set('main', {});
    set('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] });
  };
  const ligne = (d, uid = '111', nav = '0123456789abcdef') => set(`actions_compte_${uid}_${nav}`, { uid, nav, ...d });
  const H = 3600000;
  const n = () => pushes.length;
  // Le temps du banc : l'horloge des notifications (midi, Paris) est `MIDI`. Les preuves sont posées autour de MAINTENANT.
  const T = Date.now();

  await essaie('S1', async () => {
    prepare(); ligne({ frein: { h: T + 3 * H, n: 4, d: T - 10 * 60000 } });
    const r = await appel({ uid: '111', quoi: 'frein' });
    const p = pushes[0] || {};
    dit(r.code === 200 && n() === 1 && /Pause de prudence/.test(p.title || '') && /rien à faire/i.test(p.body || '') && /\d\d:\d\d/.test(p.body || '') && /shop_a/.test(p.body || ''), 'S1 frein LONG (2 h, palier 4) prouvé par SA ligne : une notification, le geste et l’heure de reprise', JSON.stringify([r.code, r.corps, pushes]));
    const r2 = await appel({ uid: '111', quoi: 'frein' });
    dit(r2.code === 200 && n() === 0 && /déjà dit/.test(String(r2.corps && r2.corps.raison)), 'S1 … redemandé (même arrêt, un autre Chrome) : rien ne sonne une 2e fois', JSON.stringify([r2.code, r2.corps]));
  });
  await essaie('S2', async () => {
    prepare(); ligne({ frein: { h: T + 50 * 60000, n: 3, d: T - 10 * 60000 } });
    const r = await appel({ uid: '111', quoi: 'frein' });
    dit(r.code === 200 && n() === 0, 'S2 frein COURT (1 h, palier 3) : rien — il se répare seul', JSON.stringify(r.corps));
  });
  await essaie('S3', async () => {
    prepare(); ligne({ frein: { h: T - 60000, n: 5, d: T - 5 * H } });
    const r = await appel({ uid: '111', quoi: 'frein' });
    dit(r.code === 200 && n() === 0, 'S3 frein FINI : rien', JSON.stringify(r.corps));
  });
  await essaie('S4', async () => {
    prepare(); ligne({ frein: { h: T + 2 * H, n: 4, d: T - 20 * 60000 } });
    await appel({ uid: '111', quoi: 'frein' });
    ligne({ frein: { h: T + 4 * H, n: 5, d: T - 60000 } });
    const r = await appel({ uid: '111', quoi: 'frein' });
    dit(r.code === 200 && n() === 1, 'S4 un NOUVEAU frein (autre « depuis ») est un autre arrêt : il est dit', JSON.stringify(r.corps));
  });
  await essaie('S5', async () => {
    prepare(); ligne({ ta: { on: true, at: T - 30 * 60000 } });
    let r = await appel({ uid: '111', quoi: 'urgence' });
    dit(r.code === 200 && n() === 0, 'S5 « Tout arrêter » posé il y a 30 min : rien (c’est SON geste du moment)', JSON.stringify(r.corps));
    ligne({ ta: { on: true, at: T - 150 * 60000 } });
    r = await appel({ uid: '111', quoi: 'urgence' });
    dit(r.code === 200 && n() === 1 && /Reprendre/.test((pushes[0] || {}).body || ''), 'S5 … encore posé 2 h 30 après : une notification « touche Reprendre »', JSON.stringify([r.corps, pushes]));
    prepare(); ligne({ ta: { on: true, at: T - 5 * H } }); ligne({ ta: { on: false, at: T - 150 * 60000 } }, '111', 'fedcba9876543210');
    r = await appel({ uid: '111', quoi: 'urgence' });
    dit(r.code === 200 && n() === 0, 'S5 levé depuis (la plus récente des lignes fait foi) : rien', JSON.stringify(r.corps));
  });
  await essaie('S6', async () => {
    const forme = (depuisMs, vuMs) => set('harvest_111_forme_inconnue', { type: 'forme_inconnue', uid: '111', formes: { ventes: { page: 'ventes', champ: 'price', attendu: 'prix', vu: 'absent', depuis: new Date(T - depuisMs).toISOString(), vuLe: new Date(T - vuMs).toISOString(), n: 3 } } });
    prepare(); forme(10 * 60000, 60000);
    let r = await appel({ uid: '111', quoi: 'forme' });
    dit(r.code === 200 && n() === 0, 'S6 page changée depuis 10 min : rien encore', JSON.stringify(r.corps));
    forme(40 * 60000, 60000);
    r = await appel({ uid: '111', quoi: 'forme' });
    dit(r.code === 200 && n() === 1 && /mise à jour/.test((pushes[0] || {}).body || ''), 'S6 … depuis 40 min, encore vue : une notification (installer la mise à jour)', JSON.stringify([r.corps, pushes]));
    prepare(); forme(5 * H, 3 * H);
    r = await appel({ uid: '111', quoi: 'forme' });
    dit(r.code === 200 && n() === 0, 'S6 plus vue depuis 3 h (revenue ou plus lue) : rien', JSON.stringify(r.corps));
  });
  await essaie('S7', async () => {
    prepare();
    const r = await appel({ uid: '111', quoi: 'frein' });
    const r2 = await appel({ uid: '111', quoi: 'captcha' });
    dit(r.code === 200 && n() === 0 && r2.code === 400, 'S7 le corps seul ne prouve rien (aucune ligne) ; « captcha » n’est pas une sorte de cette action (déjà sur `verification`)', JSON.stringify([r.corps, r2.code]));
  });
  await essaie('S8', async () => {
    prepare(); ligne({ frein: { h: T + 3 * H, n: 4, d: T - 60000 } }); panne.add('actions');
    let r = await appel({ uid: '111', quoi: 'frein' });
    dit(r.code === 503 && n() === 0, 'S8 lignes illisibles (pas su) : 503, rien n’est envoyé', JSON.stringify([r.code, r.corps]));
    prepare(); ligne({ frein: { h: T + 3 * H, n: 4, d: T - 60000 } }); panne.add('vrm_arret_dit');
    r = await appel({ uid: '111', quoi: 'frein' });
    dit(n() === 0, 'S8 mémo illisible : rien (jamais deux fois par doute)', JSON.stringify([r.code, r.corps]));
  });
  await essaie('S9', async () => {
    prepare(); ligne({ frein: { h: T + 3 * H, n: 5, d: T - 60000 } }, '112');
    const r = await appel({ uid: '111', quoi: 'frein' });
    dit(r.code === 200 && n() === 0, 'S9 le frein d’un AUTRE compte (shop_b) ne prouve rien pour shop_a', JSON.stringify(r.corps));
  });
  await essaie('S10', async () => {
    const NR = await import('file://' + path.join(R, 'api', '_lib', 'notif-redaction.js'));
    const t = ['fr', 'en', 'es', 'it', 'de'].map((l) => ['frein', 'forme', 'urgence'].map((q) => NR.rediger({ sorte: 'arret', quoi: q, compte: 'shop_a', heure: '14:30' }, { langue: l }))).flat();
    dit(t.every((x) => x && x.title && x.body && x.title.length <= 40 && x.body.length <= 90) && new Set(t.map((x) => x.title)).size === 15, 'S10 cinq langues, trois arrêts : 15 titres distincts, dans les bornes (40 / 90)', JSON.stringify(t.filter((x) => !x || x.body.length > 90)));
  });
  await essaie('S11', async () => {
    const M = await import('file://' + path.join(R, 'api', '_lib', 'arret-extension-notif.js'));
    const nuit = Date.parse('2026-12-23T23:30:00+01:00');
    const d = M.decisionArret({ uid: '111', quoi: 'frein', lignes: [{ id: 'actions_compte_111_0123456789abcdef', frein: { h: nuit + 3 * H, n: 4, d: nuit - 60000 } }], formes: null, memo: null, maintenant: nuit });
    const j = M.decisionArret({ uid: '111', quoi: 'frein', lignes: [{ id: 'actions_compte_111_0123456789abcdef', frein: { h: MIDI + 3 * H, n: 4, d: MIDI - 60000 } }], formes: null, memo: null, maintenant: MIDI });
    const L1 = [{ id: 'actions_compte_112_0123456789abcdef', frein: { h: MIDI + 3 * H, n: 5, d: MIDI - 60000 } }];
    const autre = M.decisionArret({ uid: '111', quoi: 'frein', lignes: L1, formes: null, memo: null, maintenant: MIDI });
    const L2 = [{ id: 'actions_compte_111_0123456789abcdef', frein: { h: MIDI + 3 * H, n: 5, d: MIDI - 60000 } }];
    const sansMemo = M.decisionArret({ uid: '111', quoi: 'frein', lignes: L2, formes: null, memo: undefined, maintenant: MIDI });
    dit(autre.dire === false && sansMemo.dire === false && /mémo/.test(sansMemo.raison), 'S11 règle : la ligne d’un autre compte ne prouve rien ; mémo « pas su » ⇒ rien', JSON.stringify([autre, sansMemo]));
    dit(d.dire === true && d.sonner === false && j.sonner === true, 'S11 la nuit (23 h 30, Paris) : rangée dans la cloche sans sonner ; le jour : sonne', JSON.stringify([d, j]));
  });

  // ── X · le vrai background.js ──
  await essaie('X', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const SRC = path.join(R, 'vinted-sync-extension', 'background.js');
    const monter = (store) => {
      const f = faireFond({ src: SRC, connecte: '111', store: Object.assign({ vrmSession: { access_token: 'jeton', user_id: A } }, store), vrm: () => ({ status: 200, body: { ok: true } }) });
      const appels = [];
      f.ctx.compteConnecte = async () => '111';
      f.ctx.authToken = async () => ({ access_token: 'jeton' });
      f.ctx.publierJaugeMaintenant = async () => { appels.push('jauge'); return true; };
      f.ctx.signalerArret = async (uid, quoi) => { appels.push(quoi); return reponse(quoi); };
      return { f, appels };
    };
    let reponse = () => ({ ok: true, envoye: true });
    const t = REEL();
    let m = monter({ vrmPauseVinted: { jusqua: t + 2 * H, niveau: 4, statut: 403, depuis: t - 60000 } });
    await m.f.ctx.arretsPushTick(t);
    await m.f.ctx.arretsPushTick(t + 20 * 60000);
    dit(m.appels.filter((x) => x === 'frein').length === 1 && m.appels[0] === 'jauge', 'X1 frein long : la jauge republiée (la preuve), puis UNE demande ; le tick suivant ne redemande pas', JSON.stringify(m.appels));
    m = monter({ vrmPauseVinted: { jusqua: t + 50 * 60000, niveau: 3, statut: 429, depuis: t - 60000 }, vrmToutArrete: { on: true, at: t - 20 * 60000 } });
    await m.f.ctx.arretsPushTick(t);
    dit(m.appels.length === 0, 'X2 pause courte et « Tout arrêter » récent : aucune demande', JSON.stringify(m.appels));
    m = monter({ vrmToutArrete: { on: true, at: t - 3 * H }, vrmFormesVues: { 111: { ventes: { at: t - 5 * 60000, sig: 'price|prix|absent' } } } });
    reponse = (q) => (q === 'forme' ? { ok: true, envoye: false, raison: 'aucun arrêt prouvé' } : { ok: true, envoye: true });
    await m.f.ctx.arretsPushTick(t);
    await m.f.ctx.arretsPushTick(t + 5 * 60000);
    await m.f.ctx.arretsPushTick(t + 16 * 60000);
    dit(m.appels.filter((x) => x === 'urgence').length === 1 && m.appels.filter((x) => x === 'forme').length === 2, 'X3 urgence dite une fois ; page changée « pas encore prouvée » : réessayée après 15 min, pas avant', JSON.stringify(m.appels));
    // publierActions publie le frein EN COURS
    const f2 = faireFond({ src: SRC, connecte: '111', store: { vrmPauseVinted: { jusqua: t + 2 * H, niveau: 4, statut: 403, depuis: t - 60000 } } });
    f2.ctx.idNavigateur = async () => '0123456789abcdef';
    await f2.ctx.publierActions('111', []);
    const l = f2.lignes['actions_compte_111_0123456789abcdef'];
    dit(l && l.frein && l.frein.n === 4 && l.frein.h === t + 2 * H, 'X4 la ligne `actions_compte_` porte le frein en cours (fin, palier, depuis)', JSON.stringify(l && l.frein));
    const src = fs.readFileSync(SRC, 'utf8');
    dit(/action: 'verification'/.test(src) && !/quoi: 'captcha'/.test(src.slice(src.indexOf('function arretsCandidats'), src.indexOf('async function signalerArret'))), 'X5 captcha et déconnexion restent sur `verification` (jamais doublés par `arret`)');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-arret-push : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
