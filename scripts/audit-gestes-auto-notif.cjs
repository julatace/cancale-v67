#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « CE QUE VRM A FAIT SEUL » (23 déc., ext. 5.791 `gestesauto`)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand VRM du coup fait, enfin répond à une offre ou quelque chose comme ça, bah, la personne doit être également
// être notifiée ». EXÉCUTE la vraie route `/api/push { action: 'auto', uid }` (api/push.js → api/_lib/gestes-auto-notif.js)
// sur une base fausse (scripts/_faux-inbound.cjs) et le vrai web-push intercepté, puis le VRAI background.js (_fond-vm.cjs) :
//   G1 une offre acceptée SEULE (journal, `auto`) : UNE notification « Offre de 35 € acceptée », le titre de l'article relu
//      dans SA conversation, toucher ⇒ CETTE conversation ; redemandé ⇒ rien (une fois par geste) ;
//   G2 trois gestes dans la minute : UNE notification « 3 offres traitées » · « 2 acceptées, 1 refusée » ;
//   G3 contre-offre « Contre-offre à 42 € envoyée » (le prix ENVOYÉ, l'offre reçue au corps) ; un refus « sous ton seuil » ;
//   G4 rien de prouvé (un geste à la main, un essai, un autre compte, plus de 24 h) ⇒ AUCUNE ; prix absent ⇒ aucun chiffre ;
//   G5 « pas su » (journal ou mémo illisible) ⇒ 503, rien ; famille « Ce que VRM fait seul » coupée ⇒ rien ;
//   G6 cinq langues (sorte gestesAuto), titres ≤ 40 ;
//   G7 l'extension : un geste auto au journal ⇒ le compte noté ; après une minute de calme ⇒ UN appel `auto` ; un geste à la
//      main ⇒ rien noté ; l'entrée porte la conversation (`c`).
//   --mutations : chaque règle réaffaiblie ⇒ rouge.
'use strict';
require('./bancs/_garde-reseau.cjs');
require('./_horloge-notif.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');

const MUTATIONS = {
  'deja-dit': ['api/_lib/gestes-auto-textes.js', "      if (vus.has(k) || (dits && dits[k])) continue;", "      if (vus.has(k)) continue;"],
  'main-comptee': ['api/_lib/gestes-auto-textes.js', "      if (!e || e.auto !== true || !SORTES_AUTO.includes(e.s)) continue;", "      if (!e || !SORTES_AUTO.includes(e.s)) continue;"],
  'essai-dit': ['api/_lib/gestes-auto-textes.js', "      if (e.s === 'reponse' && /essai/.test(String(e.r || ''))) continue;", ''],
  'autre-compte': ['api/_lib/gestes-auto-textes.js', "new RegExp(`^journal_vrm_${u}_[0-9a-f]{16}$`)", "new RegExp(`^journal_vrm_\\\\d+_[0-9a-f]{16}$`)"],
  'vieux-dit': ['api/_lib/gestes-auto-textes.js', "      if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;", ''],
  'une-par-geste': ['api/_lib/gestes-auto-notif.js', "  const gestes = neufs.filter((x) => miens.includes(x.k));", "  const gestes = neufs.filter((x) => miens.includes(x.k)).slice(-1);"],
  'memo-illisible': ['api/_lib/gestes-auto-notif.js', "  if (lignes === null || memoRows === null) return", "  if (lignes === null) return"],
  'prix-invente': ['api/_lib/gestes-auto-textes.js', "    if (x.s === 'offre_acceptee') return { title: T.acc(p ? eur(p, l) : null)", "    if (x.s === 'offre_acceptee') return { title: T.acc(eur(p || 0, l))"],
  'contre-recue': ['api/_lib/gestes-auto-textes.js', "    if (x.s === 'contre_offre') return { title: T.contre(v ? eur(v, l) : null)", "    if (x.s === 'contre_offre') return { title: T.contre(p ? eur(p, l) : null)"],
  'famille-ignoree': ['api/_lib/notif-textes.js', "  gesteauto: 'automatismes',", ''],
  'ext-main-notee': ['vinted-sync-extension/background.js', "if (!vcJ && e.auto === true && GESTES_AUTO_SORTES.includes(e.s)", "if (!vcJ && GESTES_AUTO_SORTES.includes(e.s)"],
  'ext-sans-calme': ['vinted-sync-extension/background.js', "    if (maintenant - Number(at) < GESTES_AUTO_CALME_MS) continue;", ''],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, [fic, avant, apres]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-gauto-'));
    try {
      for (const x of ['api', 'src', 'package.json', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !/node_modules|\.zip$|captures/.test(s) });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${fic}`); continue; }
      fs.writeFileSync(p, s.replace(avant, () => apres));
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
  let LANGUE = 'fr';
  const notreFetch = async (url, o = {}) => {
    const u = new URL(String(url));
    if (u.pathname === '/auth/v1/user') return new Response(JSON.stringify({ id: A, email: 'banc@banc.test' }), { status: 200 });
    if (u.pathname.startsWith('/auth/v1/admin/users/')) return new Response(JSON.stringify({ id: A, user_metadata: { langue: LANGUE } }), { status: 200 });
    if (u.pathname === '/rest/v1/app_data' && (o.method || 'GET') === 'GET' && [...panne].some((p) => (u.searchParams.get('id') || '').includes(p))) return new Response('<html>522</html>', { status: 522 });
    return F.fauxFetch(url, o);
  };
  global.fetch = notreFetch;
  const route = await import('file://' + path.join(R, 'api', 'push.js'));
  let P = null; try { P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')); } catch (_) {}
  const set = (id, d) => F.base.set(`${A}|${id}`, JSON.parse(JSON.stringify(d)));
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };
  const appel = async (corps) => {
    pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} global.fetch = notreFetch;
    const res = faireRes();
    await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer aaa.bbb.ccc', origin: 'https://vrm.center' }, body: { action: 'auto', ...corps } }, res);
    return res;
  };
  const prepare = () => {
    F.vider(); panne = new Set(); pushes.length = 0; LANGUE = 'fr';
    F.comptes.length = 0; F.comptes.push({ vinted_user_id: '111', login: 'shop_a' }, { vinted_user_id: '112', login: 'shop_b' });
    set('main', {});
    set('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] });
  };
  const T = Date.now();
  const journal = (e, uid = '111', nav = '0123456789abcdef') => set(`journal_vrm_${uid}_${nav}`, { uid, nav, e });
  const conv = (cid, titre, uid = '111') => set(`harvest_${uid}_conv_${cid}`, { payload: { conversation: { id: cid, transaction: { item_title: titre } } } });
  const n = () => pushes.length;

  await essaie('G1', async () => {
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', a: '5001', x: '9001', c: '7001', p: 35, auto: true }]); conv('7001', 'Nike Air Max 90 blanches');
    const r = await appel({ uid: '111' });
    const p = pushes[0] || {};
    dit(r.code === 200 && n() === 1 && /^(✅ )?Offre de 35\s€ acceptée$/.test(String(p.title || '').replace(/^\S+\s/, (m) => (/Offre/.test(m) ? m : ''))) || (n() === 1 && /Offre de 35\s€ acceptée/.test(p.title || '')), 'G1 une offre acceptée SEULE : UNE notification « Offre de 35 € acceptée »', JSON.stringify([r.code, r.corps, pushes]));
    dit(/Nike Air Max 90 blanches/.test(p.body || '') && /conv=7001/.test(decodeURIComponent(String(p.url || (p.data && p.data.url) || ''))), 'G1 le titre de l’article relu dans SA conversation ; toucher ⇒ CETTE conversation', JSON.stringify(p));
    const r2 = await appel({ uid: '111' });
    dit(r2.code === 200 && n() === 0, 'G1 redemandé (un autre Chrome) : rien ne sonne une 2e fois', JSON.stringify([r2.code, r2.corps]));
  });
  await essaie('G2', async () => {
    prepare(); journal([{ t: T - 80000, s: 'offre_acceptee', x: '9001', c: '7001', p: 35, auto: true }, { t: T - 75000, s: 'offre_acceptee', x: '9002', c: '7002', p: 40, auto: true }, { t: T - 70000, s: 'offre_refusee', x: '9003', c: '7003', p: 20, auto: true }]);
    const r = await appel({ uid: '111' });
    const p = pushes[0] || {};
    dit(r.code === 200 && n() === 1 && /3 offres traitées/.test(p.title || '') && /2 acceptées, 1 refusée/.test(p.body || ''), 'G2 trois gestes dans la minute : UNE notification « 3 offres traitées » · « 2 acceptées, 1 refusée »', JSON.stringify(pushes));
    dit(!/conv=/.test(decodeURIComponent(String(p.url || (p.data && p.data.url) || ''))), 'G2 regroupée : toucher ⇒ les offres (pas une conversation au hasard)', JSON.stringify(p));
  });
  await essaie('G3', async () => {
    prepare(); journal([{ t: T - 90000, s: 'contre_offre', x: '9004', c: '7004', p: 30, vers: 42, auto: true }]);
    await appel({ uid: '111' });
    const p = pushes[0] || {};
    dit(n() === 1 && /Contre-offre à 42\s€ envoyée/.test(p.title || '') && /offre reçue : 30\s€/.test(p.body || ''), 'G3 contre-offre : le prix ENVOYÉ au titre, l’offre reçue au corps', JSON.stringify(pushes));
    prepare(); journal([{ t: T - 90000, s: 'offre_refusee', x: '9005', c: '7005', p: 20, auto: true }]);
    await appel({ uid: '111' });
    dit(n() === 1 && /Offre de 20\s€ refusée/.test(pushes[0].title || '') && /sous ton seuil de refus/.test(pushes[0].body || ''), 'G3 refus auto : « Offre de 20 € refusée » · « sous ton seuil de refus »', JSON.stringify(pushes));
  });
  await essaie('G4', async () => {
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', x: '9006', p: 35 }, { t: T - 80000, s: 'reponse', p: 30, auto: true, r: 'ia essai regles' }, { t: T - 30 * 3600000, s: 'offre_acceptee', x: '9007', p: 35, auto: true }]);
    journal([{ t: T - 90000, s: 'offre_acceptee', x: '9008', p: 35, auto: true }], '112');
    const r = await appel({ uid: '111' });
    dit(r.code === 200 && n() === 0, 'G4 rien de prouvé (geste à la main, essai, plus de 24 h, autre compte) : AUCUNE notification', JSON.stringify([r.corps, pushes]));
    const M = await import('file://' + path.join(R, 'api', '_lib', 'gestes-auto-notif.js'));
    const autre = M.gestesNeufs({ uid: '111', lignes: [{ id: 'journal_vrm_112_0123456789abcdef', e: [{ t: T - 9e4, s: 'offre_acceptee', x: '1', p: 35, auto: true }] }], dits: {}, maintenant: T });
    dit(autre.length === 0, 'G4 règle : le journal d’un AUTRE compte ne prouve rien pour celui-ci', JSON.stringify(autre));
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', x: '9009', auto: true }]);
    await appel({ uid: '111' });
    dit(n() === 1 && /^(\S+ )?Offre acceptée$/.test(pushes[0].title || '') && !/\d/.test(pushes[0].title || ''), 'G4 prix absent (pas su) : « Offre acceptée », aucun chiffre', JSON.stringify(pushes));
  });
  await essaie('G5', async () => {
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', x: '9010', p: 35, auto: true }]); panne.add('journal');
    let r = await appel({ uid: '111' });
    dit(r.code === 503 && n() === 0, 'G5 journal illisible : 503, rien', JSON.stringify([r.code, r.corps]));
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', x: '9010', p: 35, auto: true }]); panne.add('vrm_auto_dit');
    r = await appel({ uid: '111' });
    dit(r.code === 503 && n() === 0, 'G5 mémo illisible : rien (jamais deux fois par doute)', JSON.stringify([r.code, r.corps]));
    prepare(); journal([{ t: T - 90000, s: 'offre_acceptee', x: '9010', p: 35, auto: true }]); set('push_prefs', { familles: { automatismes: false } });
    r = await appel({ uid: '111' });
    dit(n() === 0, 'G5 « Ce que VRM fait seul » coupé dans SES réglages : rien ne sonne', JSON.stringify([r.corps, pushes]));
    const T2 = await import('file://' + path.join(R, 'api', '_lib', 'notif-textes.js'));
    dit(T2.familleDe('gesteauto') === 'automatismes' && T2.FAMILLES.some((f) => f.id === 'automatismes' && f.def === true), 'G5 sa famille « Ce que VRM fait seul », allumée par défaut', T2.familleDe('gesteauto'));
  });
  await essaie('G6', async () => {
    const NR = await import('file://' + path.join(R, 'api', '_lib', 'notif-redaction.js'));
    const cas = [[{ s: 'offre_acceptee', p: 35 }], [{ s: 'contre_offre', p: 30, vers: 42 }], [{ s: 'offre_refusee', p: 20 }], [{ s: 'offre_acceptee', p: 35 }, { s: 'offre_refusee', p: 20 }], [{ s: 'reponse', p: 25 }]];
    const t = ['fr', 'en', 'es', 'it', 'de'].map((l) => cas.map((g) => NR.rediger({ sorte: 'gestesAuto', gestes: g }, { langue: l }))).flat();
    dit(t.every((x) => x && x.title && x.title.length <= 40 && !/…/.test(x.title)) && new Set(t.map((x) => x.title)).size === 25, 'G6 cinq langues × cinq cas : 25 titres distincts, ≤ 40 caractères, jamais coupés', JSON.stringify(t.map((x) => x && x.title)));
  });
  await essaie('G7', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const src = path.join(R, 'vinted-sync-extension', 'background.js');
    const f = await faireFond({ src, connecte: true });
    const appels = [];
    const fetch0 = f.ctx.fetch;
    f.ctx.fetch = async (url, o) => { if (/vrm\.center\/api\/push/.test(String(url))) { appels.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ ok: true }) }; } return fetch0 ? fetch0(url, o) : { ok: false, status: 404, json: async () => ({}) }; };
    await f.ctx.noterJournal('111', 'offre_acceptee', { a: '5001', x: '9001', c: '7001', p: 35, auto: true });
    await f.ctx.noterJournal('112', 'offre_acceptee', { a: '5002', x: '9002', p: 35 });
    const st = await f.ctx.chrome.storage.local.get(['vrmGestesAutoPush', 'vrmJournal']);
    const m = st.vrmGestesAutoPush || {};
    const e = ((st.vrmJournal || {})['111'] || [])[0] || {};
    dit(m['111'] && !m['112'] && e.c === '7001', 'G7 extension : un geste AUTO note le compte (un geste à la main, rien) ; l’entrée porte SA conversation', JSON.stringify([m, e]));
    const n0 = await f.ctx.envoyerGestesAuto(Date.now());
    dit(n0 === 0 && appels.length === 0, 'G7 moins d’une minute de calme : rien n’est encore demandé (on regroupe)', JSON.stringify(appels));
    const n1 = await f.ctx.envoyerGestesAuto(Date.now() + 61000);
    const m2 = ((await f.ctx.chrome.storage.local.get('vrmGestesAutoPush')).vrmGestesAutoPush) || {};
    dit(n1 === 1 && appels.length === 1 && appels[0].action === 'auto' && appels[0].uid === '111' && Object.keys(appels[0]).length === 2 && !m2['111'], 'G7 après une minute de calme : UN appel `auto` (le compte seul), la note effacée', JSON.stringify([appels, m2]));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ audit-gestes-auto-notif : rouge' : '✅ audit-gestes-auto-notif : ce que VRM fait seul, dit une fois');
  process.exit(ko ? 1 : 0);
})();
