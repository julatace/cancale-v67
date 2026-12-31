// LA MÉMOIRE SUR UN PARCOURS (31 déc. 2026, écran blanc de Julien) — une mesure et UN verdict (du 2e tour au dernier, tas et nœuds ≤ +6 % par tour : ce qui grandit à chaque tour est une fuite), app installée simulée, 390 tactile.
//   REEL=<copie locale, jamais committée> (sinon base INVENTÉE) BANC_DIST=<dist> TOURS=3 node scripts/bancs/memoire-parcours.cjs
// À chaque tour il passe par les mêmes écrans (sans recharger), défile, puis : ramasse-miettes forcé, tas JavaScript, nœuds DOM (tous, et ceux
// de la page : l'écart = nœuds détachés), écouteurs, images décodées (largeur × hauteur × 4), canvas. LECTURES=1 : les lectures du démarrage et
// leurs doublons (même adresse, propriétaires et dates remplacés). Rien ne sort : réseau fermé, identifiants masqués à l'impression.
'use strict';
require('./_garde-reseau.cjs'); require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), { fabriquer } = require('./_base-volume.cjs'), R = require('./outils/_base-reelle.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), PORT = Number(process.env.BANC_PORT) || 10991, TOURS = Number(process.env.TOURS) || 4;
const ECRANS = (process.env.ECRANS || 'journee,annonces,ventes,achats,messages,favoris,garage,compta').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7', SESSION = { access_token: 'jeton', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', user_metadata: { full_name: 'Camille Exemple' } } };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); r.end(fs.readFileSync(p)); });
const masquer = (u) => u.replace(/\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:?\d\d)?/g, '<date>').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '<id>').replace(/\d{7,}/g, '<n>');
// Une photo d'annonce fait 800 × 1060 à l'écran de Vinted : une image de CETTE taille, sinon la mémoire décodée serait fausse.
const PHOTO = (() => { const zlib = require('zlib'), W = 800, H = 1060; const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return (~c) >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const x = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(x)); return Buffer.concat([l, x, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 0; const raw = Buffer.alloc((W + 1) * H, 120); for (let y = 0; y < H; y++) raw[y * (W + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]); })();
(async () => {
  const b = R.baseReelle() || fabriquer({ comptes: 7 }); const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
  await new Promise((ok) => srv.listen(PORT, '127.0.0.1', ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'dark', serviceWorkers: 'block', locale: 'fr-FR' });
  const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 160)));
  const lectures = []; let octets = 0; const t0 = Date.now();
  await pg.addInitScript((s) => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); if (!localStorage.getItem('vrm_session')) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue']) localStorage.setItem(k, '{"at":"banc"}'); localStorage.setItem('vrm_aide_installation_vue', '1'); } } catch (_) {} }, SESSION);
  const json = (r, d, h = {}) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', ...h }, body: d });
  const base = (r) => { const q = r.request(), u = decodeURIComponent(q.url()); const m = q.method(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    lectures.push({ t: Date.now() - t0, m, u: masquer(u.replace(/^https?:\/\/[^/]+/, '')) });
    if (/\/auth\/v1\//.test(u)) return json(r, JSON.stringify({ access_token: 'jeton', refresh_token: 'r', expires_in: 3600, user: SESSION.user })); if (/\/rpc\//.test(u)) return json(r, 'null');
    if (m !== 'GET' && m !== 'HEAD') return json(r, '[]'); if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(r, JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/\/rest\/v1\/app_data/.test(u)) return json(r, '[]');
    const x = servir(R.lignesUtiles(lignes, q.url()), decodeURIComponent(metaVersData(q.url())), q.headers()); const c = JSON.stringify(x.body); octets += c.length; return json(r, c, { 'content-range': x.range || '0-0/0' }); };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const q = r.request(); if (/\/(rest|auth)\/v1\//.test(q.url())) return base(r); if (q.resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/png', body: PHOTO }); return r.abort(); });
  await pg.route(/^https?:\/\/(localhost|127\.0\.0\.1)[^/]*\/(rest|auth)\/v1\//, base);
  await pg.route('**/api/**', (r) => { const u = r.request().url(); lectures.push({ t: Date.now() - t0, m: 'API', u: masquer(u.replace(/^https?:\/\/[^/]+/, '')) }); return json(r, /mode=abonnement/.test(u) ? '{"ok":true,"proprietaire":true,"acces":true,"plan":"pro"}' : '{}'); });
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 }); await pg.waitForSelector('.vrm-main', { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(Number(process.env.ATT) || 12000);
  if (process.env.LECTURES) { const c = new Map(); for (const l of lectures) { const k = l.m + ' ' + l.u; c.set(k, (c.get(k) || 0) + 1); } const D = [...c].filter((x) => x[1] > 1).sort((a, z) => z[1] - a[1]);
    console.log(`DÉMARRAGE : ${lectures.length} lectures, ${c.size} différentes, ${(octets / 1e6).toFixed(1)} Mo de JSON ; ${lectures.length - c.size} en double`);
    const fam = new Map(); for (const l of lectures) { const k = l.m + ' ' + ((/id=(?:eq|like|in)\.\(?([a-z_]*)/i.exec(l.u) || [])[1] || l.u.split('?')[0].slice(0, 60)) + (/<n>(_\w+)/.exec(l.u) || ['', ''])[1]; fam.set(k, (fam.get(k) || 0) + 1); }
    for (const [k, n] of [...fam].sort((a, z) => z[1] - a[1]).slice(0, 40)) console.log(String(n).padStart(4), k); console.log('— identiques :'); for (const [k, n] of D.slice(0, 40)) console.log(String(n).padStart(4), k.slice(0, 260)); }
  const fins = [];
  const mesurer = async (nom, fin) => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); await pg.waitForTimeout(300); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const d = await pg.evaluate(() => ({ dom: document.getElementsByTagName('*').length, img: [...document.images].length, dec: [...document.images].reduce((n, i) => n + i.naturalWidth * i.naturalHeight * 4, 0), cv: [...document.querySelectorAll('canvas')].reduce((n, c) => n + c.width * c.height * 4, 0), ls: Object.keys(localStorage).reduce((n, k) => n + k.length + (localStorage.getItem(k) || '').length, 0) }));
    if (fin) fins.push({ tas: m.JSHeapUsedSize, noeuds: m.Nodes, ecouteurs: m.JSEventListeners });
    console.log([nom.padEnd(16), `tas ${(m.JSHeapUsedSize / 1e6).toFixed(0)} Mo`, `nœuds ${m.Nodes} (page ${d.dom})`, `écouteurs ${m.JSEventListeners}`, `documents ${m.Documents}`, `images ${d.img} = ${(d.dec / 1e6).toFixed(0)} Mo`, `canvas ${(d.cv / 1e6).toFixed(1)} Mo`, `stockage ${(d.ls / 1e6).toFixed(1)} Mo`].join(' · ')); };
  await mesurer('départ');
  for (let t = 1; t <= TOURS; t++) { for (const e of ECRANS) { await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + x })), e); await pg.waitForTimeout(2600);
      await pg.evaluate(async () => { const m = document.querySelector('.vrm-main'); if (!m) return; for (let i = 0; i < 10; i++) { m.scrollTop += 700; await new Promise((r) => setTimeout(r, 90)); } }); await pg.waitForTimeout(400);
      if (t === 1 || process.env.TOUT) await mesurer(`${t} ${await pg.evaluate(() => (document.querySelector('.vrm-main') || { getAttribute: () => '?' }).getAttribute('data-ecran'))}`); }
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' }))); await pg.waitForTimeout(2500); await mesurer(`fin du tour ${t}`, true); }
  let ko = 0; if (fins.length >= 3) { const a = fins[1], z = fins[fins.length - 1], n = fins.length - 2; for (const [k, q] of [['tas', 'le tas JavaScript'], ['noeuds', 'les nœuds DOM'], ['ecouteurs', 'les écouteurs']]) { const p = (z[k] / a[k] - 1) / n * 100, ok = p <= 6; if (!ok) ko++; console.log(`  ${ok ? '✅' : '❌'} ${q} : ${p >= 0 ? '+' : ''}${p.toFixed(1)} % par tour (≤ 6)`); } }
  if (erreurs.length) console.log('erreurs', [...new Set(erreurs)]); await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('tombé', e); process.exit(1); });
