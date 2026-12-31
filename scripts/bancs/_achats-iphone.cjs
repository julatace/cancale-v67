// L'écran Achats de l'iPhone pour un banc : base INVENTÉE, réseau fermé, 390 × 844 tactile (ou `largeur`). BANC_PORT=… : une app déjà servie ; sinon le dist.
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs');
const DIST = path.resolve(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist')), EXT = Number(process.env.BANC_PORT) || 0;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
const vignette = (u) => { let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},22%,58%)"/><path d="M130 90h140l50 70-40 30v130H120V190l-40-30z" fill="#eef1f4"/></svg>`; };
const demarrer = async (port) => { const P = EXT || port; const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = [path.join(DIST, f), path.join(__dirname, '..', '..', 'public', f)].find((x) => fs.existsSync(x)); if (!p || f.includes('..')) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(P);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process,dbus'] }); return { nav, port: P, fermer: async () => { await nav.close().catch(() => {}); if (srv) srv.close(); } }; };
// `preparer(b)` : complète la base ; `routes(pg)` : posées après la garde ; `url`, `attendre` (sélecteur).
async function ouvrir({ nav, port }, { preparer = null, routes = null, url = '/?tab=achats', attendre = '[data-av-rangee]', largeur = 390, reduit = false, dpr = 2, stockage = {}, repos = 2500, comptes = 3 } = {}) {
  const b = fabriquer({ comptes }), at = '2026-11-01T10:00:00.000Z'; if (preparer) preparer(b);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' }, ...(b.poser || {}) });
  const tel = largeur < 600, ctx = await nav.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: tel ? 844 : 900 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: tel ? dpr : 1, colorScheme: 'dark', reducedMotion: reduit ? 'reduce' : 'no-preference', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(), err = [], ecrits = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 200)));
  await pg.addInitScript(({ uid, stockage }) => { localStorage.removeItem('vrm_banc_dom_ancien'); if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1'); const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } };
    for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: 'true', vrm_design_v2: '1', vrm_banc_vends: '1', vrm_bienvenue_vue: '{"at":"b"}', vrm_visite_vue: '{"at":"b"}', vrm_glisse_retire_vu: '1', ...stockage })) localStorage.setItem(k, v); }, { uid: UID, stockage });
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) });
    if (!/\/rest\/v1\//.test(u)) return r.abort(); if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (!['GET', 'HEAD'].includes(q.method())) { ecrits.push(q.postData() || ''); return r.fulfill(J([])); }
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), decodeURIComponent(metaVersData(u)), q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : r.fulfill(J(/abonnement/.test(r.request().url()) ? { ok: true, proprietaire: true, acces: true } : {}))));
  if (routes) await routes(pg);
  await pg.goto(`http://localhost:${port}${url}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await pg.waitForSelector(attendre, { timeout: 180000 }).catch(() => {}); await pg.waitForTimeout(repos);
  return { ctx, pg, err, ecrits, b, cdp: await ctx.newCDPSession(pg) };
}
const juge = () => { let ko = 0; return { dit: (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 700))); return c; }, n: () => ko }; };
// Un doigt : appui, glisser en `pas` étapes, lever. (dx, dy) en px d'écran.
async function glisser(cdp, x, y, dx, dy, { pas = 12, ms = 16, tenir = 0 } = {}) { const T = (type, X, Y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y, id: 1 }] });
  await T('touchStart', x, y); for (let i = 1; i <= pas; i++) { await T('touchMove', x + dx * i / pas, y + dy * i / pas); if (ms) await new Promise((r) => setTimeout(r, ms)); } if (tenir) await new Promise((r) => setTimeout(r, tenir)); await T('touchEnd'); }
module.exports = { demarrer, ouvrir, juge, glisser, UID };
