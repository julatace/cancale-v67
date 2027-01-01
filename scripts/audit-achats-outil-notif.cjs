#!/usr/bin/env node
// audit-achats-outil-notif — demandé par écrit par Julien, 27 déc. au soir : une notification sur son iPhone quand des achats NOUVEAUX sont lus sur
// Kops (« Kops : 8 nouveaux achats ajoutés »), une par série, jamais pour une mise à jour seule. EXÉCUTE la vraie route /api/push
// ({ action: 'achats-outil' }) sur une base fausse, web-push intercepté, puis le VRAI background.js. Données inventées, aucun réseau. `--mutations`
//   S1 huit achats rangés ⇒ UNE notification, au pluriel, toucher ⇒ Achats ; un seul ⇒ le singulier et SON article ;
//   S2 redemandé, ou demandé par un 2e Chrome avec un achat de plus ⇒ seulement ce qui n'a pas été dit ;
//   S3 rien de prouvé (identité absente de la ligne, lecture de plus de 24 h, autre outil) ⇒ rien ; ligne ou mémo illisible ⇒ 503, rien ;
//   S4 réglage « Achats captés » : allumé par défaut, éteint ⇒ rien ; S5 cinq langues, titre ≤ 40 ;
//   E1 première lecture de l'outil ⇒ muette ; E2 un achat de plus ⇒ noté, UN appel après une minute de calme ; E3 mise à jour seule ⇒ rien ;
//   E4 lu pendant que la base ne répondait pas ⇒ dit une fois rangé ; E5 le serveur en panne ⇒ la note reste ; Souk : la même règle.
'use strict';
require('./bancs/_garde-reseau.cjs'); require('./_horloge-notif.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'), NM = path.join(__dirname, '..', 'node_modules');
const BG = 'vinted-sync-extension/background.js', SV = 'api/_lib/achats-outil-notif.js';
const MUT = {
  'deux-fois': [SV, "if (!miens.length) return", "if (false) return"], 'pas-prouve': [SV, 'const prouves = ids.filter((k) => {', 'const prouves = ids.filter((k) => { return true;'], 'vieux': [SV, '&& maintenant - t < FRAIS_MS', ''],
  'illisible': [SV, "if (ranges === null) return", "if (false) return"], 'famille': ['api/_lib/notif-textes.js', "achatsoutil: 'achatsoutil',", ''], 'pluriel': ['api/_lib/fin-lot-textes.js', 'n === 1 ? `${o} : 1 nouvel achat ajouté` : ', ''],
  'premiere-sonne': [BG, 'if (!Object.keys(base).length) o.debut = Date.now();', ''], 'maj-sonne': [BG, "} else if (v === 'maj') trace.maj++;", "} else if (v === 'maj') { trace.maj++; o.aDire = [...(o.aDire || []), neuf.cle]; }"], 'sans-calme': [BG, 'if (maintenant - Number(x.at) < TIERS_NOTIF_CALME_MS) continue;', ''],
  'reprise-sonne': [BG, 'if (!(tiersPremiere(o) || ', 'if (!('], 'muet-sans-fin': [BG, 'const TIERS_PREMIERE_MAX_MS = 24 * 3600000;', 'const TIERS_PREMIERE_MAX_MS = 9e14;'],
  'perdu-si-panne': [BG, 'if (r && r.status === 200) { delete m[code]; n++; }', 'delete m[code]; n++;'], 'deja-en-base': [BG, 'if (k && o.aDire) o.aDire = o.aDire.filter((x) => x !== k && x !== fus.cle);', ''],
};
if (process.argv.includes('--mutations')) {
  const noms = Object.keys(MUT); let rouges = 0;
  const un = (nom) => new Promise((fin) => { const [f, a, b] = MUT[nom], t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-outil-'));
    for (const d of ['api', 'src', 'scripts', 'vinted-sync-extension']) fs.cpSync(path.join(R, d), path.join(t, d), { recursive: true, filter: (s) => !/\/captures(\/|$)|\/bancs\/(?!_)|\.(zip|png)$/.test(s) || s.endsWith('/bancs') });
    fs.cpSync(path.join(R, 'public', 'legal'), path.join(t, 'public', 'legal'), { recursive: true }); fs.symlinkSync(fs.realpathSync(NM), path.join(t, 'node_modules')); fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8'), fini = (m) => { fs.rmSync(t, { recursive: true, force: true }); console.log(m); fin(); };
    if (!s.includes(a)) return fini('❌ introuvable : ' + nom);
    fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawn(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t } }); let o = ''; x.stdout.on('data', (d) => { o += d; }); x.stderr.on('data', (d) => { o += d; });
    x.on('close', (c) => { const l = o.split('\n').find((y) => /^❌/.test(y)); const r = c !== 0 && !!l && !/a levé/.test(o); if (r) rouges++; fini(`${r ? '✅ rouge' : '❌ RESTE VERT'} : ${nom}${r ? ' · ' + l.slice(0, 110) : ' ' + (l || o).slice(0, 300)}`); }); });
  (async () => { for (let i = 0; i < noms.length; i += 4) await Promise.all(noms.slice(i, i + 4).map(un)); console.log(`${rouges}/${noms.length} mutations rouges`); process.exit(rouges === noms.length ? 0 : 1); })();
} else (async () => {
  let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
  const partie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
  const { fauxInbound, A } = require(path.join(__dirname, '_faux-inbound.cjs')); const F = fauxInbound(R);
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ'; process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BNbanc';
  const wp = require(path.join(NM, 'web-push')), pushes = []; wp.setVapidDetails = () => {}; wp.sendNotification = async (s, b) => { pushes.push(JSON.parse(b)); return { statusCode: 201 }; };
  const panne = new Set(); let LANGUE = 'fr';
  const net = async (url, o = {}) => { const u = new URL(String(url)); if (u.pathname === '/auth/v1/user') return new Response(JSON.stringify({ id: A, email: 'banc@banc.test' }), { status: 200 });
    if (u.pathname.startsWith('/auth/v1/admin/users/')) return new Response(JSON.stringify({ id: A, user_metadata: { langue: LANGUE } }), { status: 200 });
    if (u.pathname === '/rest/v1/app_data' && [...panne].some((p) => decodeURIComponent(u.search).includes(p))) return new Response('x', { status: 522 }); return F.fauxFetch(url, o); };
  global.fetch = net; const route = await import('file://' + path.join(R, 'api', 'push.js')), P = await import('file://' + path.join(R, 'api', '_lib', 'push.js')).catch(() => null);
  const set = (id, d) => F.base.set(`${A}|${id}`, JSON.parse(JSON.stringify(d))), T = Date.now();
  const achat = (i, h = 0) => ['tx:91000000' + i, { cle: 'tx:91000000' + i, tx: '91000000' + i, titre: 'Veste banc ' + i, vuLe: new Date(T - h * 3600e3).toISOString() }], IDS = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => 'tx:91000000' + (a + k));
  const prepare = (n, outil = 't3', prefs = null) => { F.vider(); panne.clear(); pushes.length = 0; LANGUE = 'fr'; set('main', {}); set('push_subs', { subs: [{ endpoint: 'https://web.push.apple.com/iphone-banc', keys: { p256dh: 'x', auth: 'y' } }] }); if (prefs) set('push_prefs', prefs);
    set(`harvest_${A}_achats_tiers_${outil}`, { type: 'achats_tiers', outil, achats: Object.fromEntries(Array.from({ length: n }, (_, k) => achat(10 + k, k === 9 ? 48 : 0))) }); };
  const appel = async (b) => { pushes.length = 0; try { P && P.oublierPrefsVues && P.oublierPrefsVues(); } catch (_) {} const r = { code: null, corps: null, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; }, setHeader() {}, send() { return r; }, end() { return r; } };
    await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer aaa.bbb.ccc', origin: 'https://vrm.center' }, body: { action: 'achats-outil', ...b } }, r); return r; };
  const url = (p) => decodeURIComponent(String(p.url || (p.data && p.data.url) || ''));
  await partie('S1', async () => { prepare(8); let r = await appel({ outil: 't3', ids: IDS(10, 17) }); dit(r.code === 200 && pushes.length === 1 && /Kops : 8 nouveaux achats ajoutés/.test(pushes[0].title) && /tab=achats/.test(url(pushes[0])), 'S1 huit achats rangés ⇒ UNE notification « Kops : 8 nouveaux achats ajoutés », toucher ⇒ Achats', [r.code, r.corps, pushes]);
    r = await appel({ outil: 't3', ids: IDS(10, 17) }); dit(r.code === 200 && !pushes.length, 'S2 redemandé ⇒ rien de plus', [r.corps, pushes]);
    set(`harvest_${A}_achats_tiers_t3`, { achats: Object.fromEntries([10, 11, 18].map((k) => achat(k))) }); r = await appel({ outil: 't3', ids: ['tx:9100000010', 'tx:9100000018'] });
    dit(pushes.length === 1 && /Kops : 1 nouvel achat ajouté/.test(pushes[0].title) && /Veste banc 18/.test(pushes[0].body), 'S1 S2 un achat de plus ⇒ le singulier, SON article, jamais ceux déjà dits', pushes); });
  await partie('S1 Souk', async () => { prepare(3, 't4'); await appel({ outil: 't4', ids: IDS(10, 12) }); dit(pushes.length === 1 && /Souk : 3 nouveaux achats/.test(pushes[0].title), 'S1 Souk : la même règle', pushes); });
  await partie('S3', async () => { prepare(10); let r = await appel({ outil: 't3', ids: ['tx:9999999999', 'tx:9100000019', 'n’importe quoi'] }); dit(r.code === 200 && !pushes.length, 'S3 identité absente de la ligne, ou lue il y a deux jours ⇒ rien', [r.corps, pushes]);
    r = await appel({ outil: 'vinted', ids: IDS(10, 12) }); dit(r.code === 400 && !pushes.length, 'S3 un outil inconnu ⇒ refusé'); r = await appel({ outil: 't3', ids: [] }); dit(r.code === 200 && !pushes.length, 'S3 aucune identité neuve (mise à jour seule) ⇒ rien');
    panne.add('achats_tiers'); r = await appel({ outil: 't3', ids: IDS(10, 12) }); dit(r.code === 503 && !pushes.length, 'S3 la ligne ne se lit pas ⇒ 503, rien', [r.code, r.corps]);
    panne.clear(); panne.add('vrm_outil_dit'); r = await appel({ outil: 't3', ids: IDS(10, 12) }); dit(r.code === 503 && !pushes.length, 'S3 la mémoire ne se lit pas ⇒ 503, rien', [r.code, r.corps, pushes]); });
  await partie('S4', async () => { const X = await import('file://' + path.join(R, 'api', '_lib', 'notif-textes.js')); dit(X.FAMILLE_DE.achatsoutil === 'achatsoutil' && (X.FAMILLES.find((f) => f.id === 'achatsoutil') || {}).def === true, 'S4 réglage « Achats captés », allumé par défaut');
    prepare(3, 't3', { familles: { achatsoutil: false } }); await appel({ outil: 't3', ids: IDS(10, 12) }); dit(!pushes.length, 'S4 éteint ⇒ rien', pushes); });
  await partie('S5', async () => { const X = await import('file://' + path.join(R, 'api', '_lib', 'fin-lot-textes.js')), l = ['fr', 'en', 'es', 'it', 'de'].flatMap((g) => [1, 8, 120].map((n) => X.redigerAchatsOutil({ outil: 't4', n, article: 'x'.repeat(200) }, g))); dit(l.every((t) => t && t.title.length <= 40 && t.body.length <= 90) && new Set(l.map((t) => t.title)).size === 15, 'S5 cinq langues, titre ≤ 40', l.map((t) => t.title.length)); });

  // ── L'extension : le vrai fond ──
  const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs')), OWNER = '11111111-1111-4111-8111-111111111111';
  const mk = (code = 't3') => { const E = { lignes: {}, ko: false, appels: [], push: 200, attente: [] };
    const f = faireFond({ src: path.join(R, BG), store: { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } }, permis: () => true, permisAccorde: true }), c = f.ctx, LIG = `harvest_${OWNER}_achats_tiers_${code}`;
    c.setTimeout = (g, ms) => { if (ms > 5000) { E.attente.push(ms); return 0; } return setTimeout(g, ms); };
    c.sbHeaders = async () => ({}); c.tiersBattement = async () => ({ lis: true }); c.tiersEcrire = async (id, d) => { E.lignes[id] = JSON.parse(JSON.stringify(d)); return true; };
    c.fetch = async (u, o = {}) => { const s = String(u); if (/\/api\/push/.test(s)) { const b = JSON.parse(o.body); if (b.action === 'achats-outil') E.appels.push(b); return { ok: E.push === 200, status: E.push, json: async () => ({ ok: true }) }; }
      if (s.includes('_achats_tiers_')) return E.ko ? { ok: false, status: 522, json: async () => null } : { ok: true, status: 200, json: async () => (E.lignes[LIG] ? [{ a: E.lignes[LIG].achats, c: {}, e: {}, i: [], h: [] }] : []) }; return { ok: false, status: 404, json: async () => null }; };
    E.lire = (l) => c.tiersRangerAchats(code, { achats: l.map(([tx, statut]) => ({ cle: 'tx:' + tx, tx, items: [], titre: 'Veste banc', statut: statut || 'En livraison', devise: 'EUR', nb: 1, prixC: 1000, source: 'api' })), complements: [], comptes: [], ecartes: {}, listes: [], ecartesIds: [] });
    E.note = async () => { await c._tiersNotifFil; await new Promise((r) => setTimeout(r, 15)); const m = (await c.chrome.storage.local.get('vrmTiersNotif')).vrmTiersNotif || {}; return (m[code] || {}).ids || []; };
    E.envoyer = (t) => c.tiersNotifEnvoyer(t); E.oublier = async (h, fini = true) => { const x = await c.chrome.storage.local.get('vrmTiersAchats'), v = x.vrmTiersAchats; if (v[code]) v[code].debut = v[code].debut ? Date.now() - h * 3600e3 : 0; if (v[code] && fini) v[code].premierDit = Date.now() - h * 3600e3; await c.chrome.storage.local.set({ vrmTiersAchats: v }); }; return E; };
  for (const code of ['t3', 't4']) await partie('E ' + code, async () => { const E = mk(code), nom = code === 't3' ? 'Kops' : 'Souk';
    await E.lire([['9200000001'], ['9200000002']]); await E.lire([['9200000003']]); dit(!(await E.note()).length, `E1 ${nom} : la première lecture de l’outil (en plusieurs paquets) ne sonne pas`, await E.note());
    // 5.826 : la page fermée au milieu, rouverte deux heures après : la première lecture n'est pas finie, la suite de son passé ne sonne pas non plus.
    await E.oublier(2, false); await E.lire([['9200000006']]); dit(!(await E.note()).length, `E1 ${nom} : reprise deux heures après, pas finie ⇒ toujours rien`, await E.note());
    await E.oublier(2); await E.lire([['9200000001', 'À retirer']]); dit(!(await E.note()).length, `E3 ${nom} : une mise à jour seule ⇒ rien`, await E.note());
    await E.lire([['9200000004']]); await E.lire([['9200000005'], ['9200000004']]); const n = await E.note(); dit(n.join() === 'tx:9200000004,tx:9200000005', `E2 ${nom} : deux achats de plus ⇒ notés une fois`, n);
    await E.envoyer(Date.now()); dit(!E.appels.length, `E2 ${nom} : moins d’une minute de calme ⇒ on attend la fin de la série`, E.appels);
    E.push = 503; await E.envoyer(Date.now() + 61000); dit(E.appels.length === 1 && (await E.note()).length === 2, `E5 ${nom} : le serveur en panne ⇒ la note reste`, await E.note());
    E.push = 200; E.appels.length = 0; await E.envoyer(Date.now() + 62000); await E.envoyer(Date.now() + 63000); dit(E.appels.length === 1 && E.appels[0].outil === code && E.appels[0].ids.length === 2 && !(await E.note()).length, `E2 ${nom} : UN appel pour la série`, E.appels); });
  await partie('E1 un jour', async () => { const E = mk('t3'); await E.lire([['9200000001']]); await E.oublier(25, false); await E.lire([['9200000002']]); dit((await E.note()).join() === 'tx:9200000002', 'E1 jamais finie, mais commencée depuis plus d’un jour ⇒ un achat de plus est dit', await E.note()); });
  await partie('E4', async () => { const E = mk('t3'); E.lignes[`harvest_${OWNER}_achats_tiers_t3`] = { achats: { 'tx:9200000001': { cle: 'tx:9200000001', tx: '9200000001', items: [], titre: 'Veste banc', statut: 'En livraison', devise: 'EUR', nb: 1, source: 'api', vuLe: new Date().toISOString() } } };
    E.ko = true; await E.lire([['9200000001'], ['9200000009']]); dit(!(await E.note()).length, 'E4 la base ne répond pas ⇒ rien n’est encore dit'); E.ko = false; await E.lire([['9200000009']]);
    dit((await E.note()).join() === 'tx:9200000009', 'E4 une fois rangé : l’achat nouveau, jamais celui déjà en base', await E.note()); });
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ achats captés : une notification par série'); process.exit(ko ? 1 : 0);
})();
