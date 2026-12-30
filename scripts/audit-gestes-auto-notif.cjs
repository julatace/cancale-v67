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
  'deja-dit': [['api/_lib/gestes-auto-textes.js', "const k = cleGeste(u, e);\\n      if (vus.has(k) || (dits && dits[k])) continue;", "const k = cleGeste(u, e);\\n      if (vus.has(k)) continue;"], ['api/_lib/gestes-auto-notif.js', "  const gestes = neufs.filter((x) => miens.includes(x.k));\\n  if (!gestes.length) return { status: 200", "  const gestes = neufs;\\n  if (!gestes.length) return { status: 200"], ['api/_lib/gestes-auto-notif.js', "cle: `auto:${gestes.map((x) => x.k).join('|').slice(0, 300)}`,\\n    redaction: { sorte: 'gestesAuto', gestes: donnees } });\\n  return { status: 200", "cle: `auto:${Math.random()}`,\\n    redaction: { sorte: 'gestesAuto', gestes: donnees } });\\n  return { status: 200"]],
  'main-comptee': ['api/_lib/gestes-auto-textes.js', "      if (!e || e.auto !== true || !SORTES_AUTO.includes(e.s)) continue;", "      if (!e || !SORTES_AUTO.includes(e.s)) continue;"],
  'essai-dit': ['api/_lib/gestes-auto-textes.js', "      if (e.s === 'reponse' && /essai/.test(String(e.r || ''))) continue;", ''],
  'autre-compte': ['api/_lib/gestes-auto-textes.js', "[0-9a-f]{16}$`).test(String(r.id || ''))) continue;\\n    for (const e of Array.isArray(r.e) ? r.e : []) {\\n      if (!e || e.auto !== true", "[0-9a-f]{16}$|^journal_vrm_\\\\d+_[0-9a-f]{16}$`).test(String(r.id || ''))) continue;\\n    for (const e of Array.isArray(r.e) ? r.e : []) {\\n      if (!e || e.auto !== true"],
  'vieux-dit': ['api/_lib/gestes-auto-textes.js', "      if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;\\n      const k = cleGeste(u, e);", "      const k = cleGeste(u, e);"],
  'une-par-geste': ['api/_lib/gestes-auto-notif.js', "  const gestes = neufs.filter((x) => miens.includes(x.k));\\n  if (!gestes.length) return { status: 200", "  const gestes = neufs.filter((x) => miens.includes(x.k)).slice(-1);\\n  if (!gestes.length) return { status: 200"],
  'memo-illisible': ['api/_lib/gestes-auto-notif.js', "  if (lignes === null || memoRows === null) return", "  if (lignes === null) return"],
  'prix-invente': ['api/_lib/gestes-auto-textes.js', "    if (x.s === 'offre_acceptee') return { title: T.acc(p ? eur(p, l) : null)", "    if (x.s === 'offre_acceptee') return { title: T.acc(eur(p || 0, l))"],
  'contre-recue': ['api/_lib/gestes-auto-textes.js', "    if (x.s === 'contre_offre') return { title: T.contre(v ? eur(v, l) : null)", "    if (x.s === 'contre_offre') return { title: T.contre(p ? eur(p, l) : null)"],
  'famille-ignoree': ['api/_lib/notif-textes.js', "  gesteauto: 'automatismes',", ''],
  'ext-main-notee': ['vinted-sync-extension/background.js', "if (!vcJ && ((e.auto === true && GESTES_AUTO_SORTES.includes(e.s)", "if (!vcJ && ((GESTES_AUTO_SORTES.includes(e.s)"],
  'baisse-voulu': ['api/_lib/gestes-auto-textes.js', "    if (x.s === 'baisse_prix') { const de = prixOk(x.de); return { title: T.baisse(v ? eur(v, l) : null)", "    if (x.s === 'baisse_prix') { const de = prixOk(x.de); return { title: T.baisse(de ? eur(de, l) : null)"],
  'serie-invente': ['api/_lib/gestes-auto-textes.js', "      if (!e || e.s !== 'repub_serie' || !Number.isInteger(e.n) || !Number.isInteger(e.m) || e.n + e.m === 0) continue;", "      if (!e || e.s !== 'repub_serie') continue;"],
  'serie-deux-fois': [['api/_lib/gestes-auto-textes.js', "const k = cleSerie(u, e);\\n      if (vus.has(k) || (dits && dits[k])) continue;", "const k = cleSerie(u, e);\\n      if (vus.has(k)) continue;"], ['api/_lib/gestes-auto-notif.js', "  for (const x of neuves.filter((y) => miens.includes(y.k))) {", "  for (const x of neuves) {"], ['api/_lib/gestes-auto-notif.js', "cle: `atelier:${x.k}`", "cle: `atelier:${Math.random()}`"]],
  'ebay-devise': ['api/_lib/gestes-auto-textes.js', "  const eurC = (c) => (e.devise === 'EUR' && Number.isInteger(c) && c > 0 ? c / 100 : null);", "  const eurC = (c) => (Number.isInteger(c) && c > 0 ? c / 100 : null);"],
  'ebay-refus-dit': ['api/_lib/gestes-auto-textes.js', "    if (!e || e.etat !== 'fait' || !MOTEURS_EBAY[e.moteur]) continue;", "    if (!e || !MOTEURS_EBAY[e.moteur]) continue;"],
  'ebay-deja-dit': ['api/_lib/gestes-auto-textes.js', "    const k = cleGesteEbay(e);\\n    if (vus.has(k) || (dits && dits[k])) continue;", "    const k = cleGesteEbay(e);\\n    if (vus.has(k)) continue;", "  const gestes = neufs.filter((x) => miens.includes(x.k));\\n  if (!gestes.length) return { envoye: false", "  const gestes = neufs;\\n  if (!gestes.length) return { envoye: false", 'api/_lib/gestes-auto-notif.js'],
  'ebay-moteur-muet': ['api/_lib/ebay-automatismes.js', "    if (notifierGestes) { try {", "    if (false) { try {"],
  'ext-serie-planifiee': ['vinted-sync-extension/background.js', "    if (ps.some((p) => p && (p.etape === 'cours' || p.etape === 'planifiee'))) return false;", ''],
  'ext-serie-redite': ['vinted-sync-extension/background.js', "    if (a.finDite === sig) return false;", ''],
  'ext-baisse-muette': ['vinted-sync-extension/background.js', "    const regle = s === 'baisse_prix' && msg.auto === true;", "    const regle = false;"],
  'ext-baisse-main': ['vinted-sync-extension/background.js', "    const regle = s === 'baisse_prix' && msg.auto === true;", "    const regle = s === 'baisse_prix';"],
  'ext-sans-calme': ['vinted-sync-extension/background.js', "    if (maintenant - Number(at) < GESTES_AUTO_CALME_MS) continue;", ''],
};
if (process.argv.includes('--mutations')) {
  let rouges = 0;
  for (const [nom, v] of Object.entries(MUTATIONS)) {
    // Une mutation : [fichier, avant, apres(, avant2, apres2, fichier2)] ou une LISTE d'étapes [[fichier, avant, apres], …]
    // (un garde-fou tenu à plusieurs couches se réaffaiblit couche par couche, sinon la mutation mesure la couche d'à côté).
    const etapes = Array.isArray(v[0]) ? v : [[v[0], v[1], v[2]], ...(v[3] ? [[v[5] || v[0], v[3], v[4]]] : [])];
    const nl = (x) => (x == null ? x : x.replace(/\\n/g, '\n'));
    const [fic, avant0, apres0] = etapes[0];
    const avant = nl(avant0), apres = nl(apres0);
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-gauto-'));
    try {
      for (const x of ['api', 'src', 'package.json', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !/node_modules|\.zip$|captures/.test(s) });
      fs.symlinkSync(NM, path.join(t, 'node_modules'), 'dir');
      const p = path.join(t, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${fic}`); continue; }
      if (s.split(avant).length !== 2) { console.log(`❌ mutation ${nom} : ancre pas unique dans ${fic}`); continue; }
      fs.writeFileSync(p, s.replace(avant, () => apres));
      let manque = false;
      for (const [f2, a2, b2] of etapes.slice(1)) { const p2 = path.join(t, f2); const s2 = fs.readFileSync(p2, 'utf8'); if (s2.split(nl(a2)).length !== 2) { console.log(`❌ mutation ${nom} : ancre suivante introuvable ou pas unique (${f2})`); manque = true; break; } fs.writeFileSync(p2, s2.replace(nl(a2), () => nl(b2))); }
      if (manque) continue;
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
    const cas = [[{ s: 'offre_acceptee', p: 35 }], [{ s: 'contre_offre', p: 30, vers: 42 }], [{ s: 'offre_refusee', p: 20 }], [{ s: 'offre_acceptee', p: 35 }, { s: 'offre_refusee', p: 20 }], [{ s: 'reponse', p: 25 }], [{ s: 'baisse_prix', vers: 42, num: '12' }], [{ s: 'offre_obs', vers: 38, n: 3 }]];
    const t = ['fr', 'en', 'es', 'it', 'de'].map((l) => cas.map((g) => NR.rediger({ sorte: 'gestesAuto', gestes: g }, { langue: l }))).flat();
    dit(t.every((x) => x && x.title && x.title.length <= 40 && !/…/.test(x.title)) && new Set(t.map((x) => x.title)).size === 35, 'G6 cinq langues × sept cas : 35 titres distincts, ≤ 40 caractères, jamais coupés', JSON.stringify(t.map((x) => x && x.title)));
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

  await essaie('G8', async () => {
    prepare(); journal([{ t: T - 90000, s: 'baisse_prix', a: '5011', de: 45, vers: 42, auto: true, r: 'num:12' }]);
    const r = await appel({ uid: '111' });
    const p = pushes[0] || {};
    dit(r.code === 200 && n() === 1 && /Prix baissé à 42\s€/.test(p.title || '') && /N° 12/.test(p.body || '') && /avant : 45\s€/.test(p.body || ''), 'G8 baisse par RÈGLE faite seule : « Prix baissé à 42 € » · « N° 12 · avant : 45 € » (le prix VU)', JSON.stringify(pushes));
    prepare(); journal([{ t: T - 90000, s: 'baisse_prix', a: '5011', vers: 42, auto: true, r: 'num:12' }, { t: T - 80000, s: 'baisse_prix', a: '5012', vers: 30, auto: true, r: 'num:14' }, { t: T - 70000, s: 'baisse_prix', a: '5013', vers: 20 }]);
    await appel({ uid: '111' });
    dit(n() === 1 && /^(\S+ )?2 prix baissés$/.test(pushes[0].title || '') && /N° 12, N° 14/.test(pushes[0].body || ''), 'G8 deux baisses dans la minute : « 2 prix baissés » · « N° 12, N° 14 » (une baisse à la main n’est pas comptée)', JSON.stringify(pushes));
  });
  await essaie('G9', async () => {
    prepare(); journal([{ t: T - 90000, s: 'repub_serie', n: 7, m: 1, a: '5020', r: 'code:interrompue num:12' }]);
    let r = await appel({ uid: '111' });
    let p = pushes[0] || {};
    dit(r.code === 200 && n() === 1 && /7 articles republiés, 1 pas fait/.test(p.title || '') && /N°12 : interrompue/.test(p.body || ''), 'G9 série de l’ATELIER du panneau finie : UNE notification de fin de lot « 7 articles republiés, 1 pas fait » · « N°12 : interrompue »', JSON.stringify([r.corps, pushes]));
    r = await appel({ uid: '111' });
    dit(r.code === 200 && n() === 0 && /aucun geste neuf/.test(String(r.corps && r.corps.raison)), 'G9 redemandée : la même série n’est jamais dite deux fois', JSON.stringify([r.corps, pushes]));
    prepare(); journal([{ t: T - 90000, s: 'repub_serie', n: 8, m: 0 }, { t: T - 80000, s: 'repub_serie', m: 2 }]);
    await appel({ uid: '111' });
    dit(n() === 1 && /8 articles republiés/.test(pushes[0].title || '') && !/pas fait/.test(pushes[0].title || ''), 'G9 tout fait : « ✅ 8 articles republiés » ; une entrée sans nombres LUS ne dit rien', JSON.stringify(pushes));
  });
  await essaie('G9b', async () => {
    const X = await import('file://' + path.join(R, 'api', '_lib', 'gestes-auto-textes.js'));
    const L1 = [{ id: 'journal_vrm_111_0123456789abcdef', e: [{ t: T - 9e4, s: 'repub_serie', m: 2 }, { t: T - 8e4, s: 'repub_serie', n: '8', m: 0 }, { t: T - 7e4, s: 'repub_serie', n: 0, m: 0 }] }];
    const v = X.seriesNeuves({ uid: '111', lignes: L1, dits: {}, maintenant: T });
    dit(v.length === 0, 'G9 règle : une fin de série sans nombres LUS (absents, texte, zéro article) ne dit rien', JSON.stringify(v));
  });
  await essaie('G10', async () => {
    const M = await import('file://' + path.join(R, 'api', '_lib', 'gestes-auto-notif.js'));
    const O = await import('file://' + path.join(R, 'api', '_lib', 'owner.js'));
    const E = await import('file://' + path.join(R, 'api', '_lib', 'ebay-automatismes.js'));
    const J = [{ at: T - 90000, moteur: 'offres', itemId: '2001', num: '12', devise: 'EUR', avantC: 4500, apresC: 3800, n: 3, etat: 'fait', compte: 'c1' }, { at: T - 80000, moteur: 'offres', itemId: '2002', num: '13', devise: 'EUR', apresC: 3000, etat: 'refuse', compte: 'c1' }];
    const ebay = (journal) => O.contexteVendeur.run({ owner: A }, async () => { pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} global.fetch = notreFetch; return M.notifierGestesEbay(journal); });
    prepare();
    let r = await ebay(J);
    let p = pushes[0] || {};
    dit(n() === 1 && /Offre à 38\s€ envoyée/.test(p.title || '') && /3 observateurs eBay/.test(p.body || '') && /N° 12/.test(p.body || ''), 'G10 eBay : offre aux observateurs faite par le moteur ⇒ « Offre à 38 € envoyée » · « à 3 observateurs eBay · N° 12 » (un refus d’eBay n’est pas dit)', JSON.stringify([r, pushes]));
    r = await ebay(J);
    dit(n() === 0 && r && r.n === 0 && /aucun geste neuf/.test(r.raison || ''), 'G10 eBay : le passage suivant ne la redit pas (même registre vrm_auto_dit, relu avant)', JSON.stringify([r, pushes]));
    prepare(); r = await ebay([{ ...J[0], devise: 'USD' }]);
    dit(n() === 1 && !/\d/.test(pushes[0].title || ''), 'G10 eBay : une offre en dollars ⇒ aucun montant (jamais converti)', JSON.stringify(pushes));
    // Le VRAI passage du moteur appelle la notification pour chaque vendeur traité, avec SON journal relu.
    prepare(); const vus = [];
    await E.passageAutomatismesEbay({ lire: async () => [{ owner: A }], lireDonnee: async () => ({ journal: J }), modifierDonnee: async () => true, lireReglageVendeur: async () => null, accessToken: async () => null,
      lireComptes: async () => ({}), comptesActifs: () => [], lireProjection: async () => null, maintenant: T, budgetMs: 60000, notifierGestes: async (o, j) => { vus.push([o, Array.isArray(j) ? j.length : null]); } });
    dit(vus.length === 1 && vus[0][0] === A && vus[0][1] === 2, 'G10 eBay : le passage du moteur remet SON journal à la notification, une fois par vendeur', JSON.stringify(vus));
  });
  await essaie('G11', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const f = await faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js'), connecte: true });
    const a = { uid: '111', ids: ['5001', '5002', '5003'], i: 3, etat: 'finie', lanceLe: 1000, paires: { 5001: { etape: 'fait' }, 5002: { etape: 'fait' }, 5003: { etape: 'planifiee' } } };
    const r0 = await f.ctx.atelierDireFin(a);
    a.paires['5003'] = { etape: 'arret', code: 'interrompue' }; a.etat = 'arretee'; a.arret = { id: '5003', code: 'interrompue' };
    const r1 = await f.ctx.atelierDireFin(a);
    const r2 = await f.ctx.atelierDireFin(a);
    const st = await f.ctx.chrome.storage.local.get(['vrmJournal', 'vrmGestesAutoPush']);
    const es = ((st.vrmJournal || {})['111'] || []).filter((e) => e.s === 'repub_serie');
    dit(r0 === false && r1 === true && r2 === false && es.length === 1 && es[0].n === 2 && es[0].m === 1 && /code:interrompue/.test(es[0].r || '') && (st.vrmGestesAutoPush || {})['111'], 'G11 extension : la série attend sa mise en ligne programmée, puis UNE entrée « repub_serie » (2 faites, 1 pas faite, son code), jamais deux ; l’appel au serveur est noté', JSON.stringify([r0, r1, r2, es, st.vrmGestesAutoPush]));
    // La baisse de SA RÈGLE : le vrai chemin du journal (`journalCommande`, appelé par `prixAttExecuter`) ; une baisse à la main, non.
    await f.ctx.journalCommande({ cmd: 'baisserPrixVinted', uid: '111', id: '5031', auto: true, num: '12' }, { etape: 'fait', ancien: 45, prixVu: 42 });
    await f.ctx.journalCommande({ cmd: 'baisserPrixVinted', uid: '111', id: '5032', num: '13' }, { etape: 'fait', ancien: 45, prixVu: 40 });
    const jb = (((await f.ctx.chrome.storage.local.get('vrmJournal')).vrmJournal || {})['111'] || []).filter((e) => e.s === 'baisse_prix');
    // (29 déc., revue automatisations n° 1) « fait seul » porte désormais SA clé (`prix_baisse`, liste fermée) : la même règle, plus précise.
    const auto = jb.filter((e) => e.auto === true || typeof e.auto === 'string');
    dit(jb.length === 2 && auto.length === 1 && auto[0].auto === 'prix_baisse' && auto[0].a === '5031' && auto[0].vers === 42 && auto[0].r === 'num:12', 'G11 extension : une baisse de la RÈGLE (et elle seule) est un geste « fait seul » au journal, avec le prix RELU et son N°', JSON.stringify(jb));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ audit-gestes-auto-notif : rouge' : '✅ audit-gestes-auto-notif : ce que VRM fait seul, dit une fois');
  process.exit(ko ? 1 : 0);
})();
