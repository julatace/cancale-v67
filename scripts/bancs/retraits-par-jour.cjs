// BANC — ACHATS → RETIRÉS : « RETRAITS PAR JOUR » (29 déc. 2026, lot notif-retraits), base INVENTÉE (_base-achats-tel.cjs : des retirés
// prouvés par le transporteur sur trois mois) + un retrait vu sur le SUIVI VINTED aujourd'hui, réseau fermé. 390 × 844 tactile et 1512 × 950,
// clair et sombre. On lit les NOMBRES rendus (data-rj-*), jamais un libellé :
//   J1 la section est en tête de « Retirés » ; aujourd'hui · semaine · 30 jours ; 30 barres dont la somme = « 30 jours » ;
//   J2 la preuve Vinted (« Ton colis a été récupéré », daté) compte, au jour de Paris, avec sa source ; le transporteur aussi ;
//   J3 rien ne déborde (ni la page, ni une case, ni un libellé coupé) ; aucune erreur de page.
//   BANC_PORT=… : une app déjà servie ; sinon le dist (BANC_DIST). PHOTOS=<dossier> garde les captures.
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), enrichir = require('./_base-achats-tel.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), EXT = Number(process.env.BANC_PORT) || 0, PORT = EXT || 10547, PHOTOS = process.env.PHOTOS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e9', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 700))); };
const TXV = 89300001;
function ajouter(b) {
  const uid = String(b.accounts[0].vinted_user_id), l = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`).data.payload.my_orders;
  const at = new Date(Date.now() - 2 * 3600e3).toISOString();
  l.push({ transaction_id: TXV, conversation_id: TXV + 500, title: 'Mocassins du Banc cuir 41', price: { amount: '27', currency_code: 'EUR' }, status: 'Commande livrée !', transaction_user_status: 'needs_action', date: new Date(Date.now() - 6 * 864e5).toISOString() });
  const etape = { t: 'Ton colis a été récupéré', at };
  b.rows.push({ id: `harvest_${uid}_suivi_${TXV}`, data: { v: 1, tx: String(TXV), source: 'journey', capturedAt: at, etapes: [etape], dernier: { ...etape, code: 'x' }, transporteur: 'Vinted Go', livraison: 'point' } });
}
async function ouvrir(nav, { largeur, sombre }) {
  const b = fabriquer({ comptes: 3 }), at = '2026-11-01T10:00:00.000Z'; enrichir(b); ajouter(b);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  const tel = largeur < 900;
  const ctx = await nav.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: tel ? 844 : 950 }, isMobile: tel, hasTouch: tel, deviceScaleFactor: PHOTOS ? 2 : 1, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(), err = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 200)));
  await pg.addInitScript(([uid, dark]) => { const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } }; for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: dark ? 'true' : 'false', vrm_design_v2: '1', vrm_banc_vends: '1', vrm_bienvenue_vue: '{"at":"b"}', vrm_visite_vue: '{"at":"b"}' })) localStorage.setItem(k, v); localStorage.removeItem('vrm_banc_dom_ancien'); }, [UID, sombre]);
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#8a94a3"/></svg>' });
    if (!/\/rest\/v1\//.test(u)) return r.abort(); if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (!['GET', 'HEAD'].includes(q.method())) return r.fulfill(J([]));
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), decodeURIComponent(metaVersData(u)), q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : r.fulfill(J(/abonnement/.test(r.request().url()) ? { ok: true, proprietaire: true, acces: true } : {}))));
  await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForSelector('[data-av3-tuile="retires"], [data-av-pastille="retires"]', { timeout: 120000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await pg.evaluate(() => { const e = document.querySelector('[data-av3-tuile="retires"], [data-av-pastille="retires"]'); if (e) e.click(); });
  await pg.waitForSelector('[data-rj]', { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(1500);
  return { ctx, pg, err };
}
(async () => {
  const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      const { ctx, pg, err } = await ouvrir(nav, { largeur, sombre });
      const m = await pg.evaluate(() => {
        const s = document.querySelector('[data-rj]'); if (!s) return null;
        const a = (k) => s.getAttribute('data-rj-' + k);
        const jours = (s.querySelector('[data-rj-jours]') || { getAttribute: () => '' }).getAttribute('data-rj-jours');
        const cases = [...s.querySelectorAll('[data-rj-case]')].map((c) => ({ k: c.getAttribute('data-rj-case'), n: c.getAttribute('data-rj-n') }));
        // Un libellé coupé (« Aujourd… ») : la largeur de SON texte rendu dépasse sa boîte (une ellipse ne change pas scrollWidth partout).
        const largeurTexte = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; };
        const coupes = [...s.querySelectorAll('.n-v4-case-l, .n-v4-case-v, .n-v4-r span, .n-rj-note')].filter((e) => e.scrollWidth > e.clientWidth + 1 || largeurTexte(e) > e.getBoundingClientRect().width + 1).map((e) => e.textContent);
        // Les dates sous les barres ne se chevauchent pas (« 2829 »).
        const dates = [...s.querySelectorAll('.n-rj-barres > div > span')].filter((e) => e.textContent.trim()).map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left, b.right, e.textContent]; });
        const chevauchent = dates.slice(1).filter((d, i) => d[0] < dates[i][1] + 2).map((d) => d[2]);
        const r = s.getBoundingClientRect();
        // Le premier enfant de la liste « Retirés » : la section est en tête (avant la première carte).
        const premiereCarte = document.querySelector('[data-av4-groupe="retires"], [data-av-rangee]');
        const avant = !premiereCarte || !!(s.compareDocumentPosition(premiereCarte) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { chevauchent, auj: +a('auj'), semaine: +a('semaine'), trente: +a('trente'), total: +a('total'), sansDate: +a('sans-date'), sources: a('sources'), jours: jours ? jours.split(',').map(Number) : [], cases, coupes, avant,
          deborde: document.documentElement.scrollWidth > window.innerWidth + 1, large: r.width, gauche: r.left, droite: window.innerWidth - r.right, titre: !!s.querySelector('[data-rj-titre]') };
      });
      dit(!!m && m.titre && m.avant, `${nom} · J1 « Retraits par jour » en tête de Retirés`, m);
      if (m) {
        dit(m.jours.length === 30 && m.jours.reduce((x, y) => x + y, 0) === m.trente && m.trente >= 3 && m.auj >= 1 && m.semaine >= m.auj && m.trente >= m.semaine && m.total >= m.trente,
          `${nom} · J1 trente barres, somme = 30 jours (${m.trente}) ; aujourd’hui ${m.auj} ≤ semaine ${m.semaine} ≤ 30 jours`, m);
        dit(/vinted:1\b/.test(m.sources || '') && /transporteur:\d/.test(m.sources || '') && m.jours[29] >= 1, `${nom} · J2 la preuve Vinted compte aujourd’hui, le transporteur aussi (${m.sources})`, m);
        dit(!m.deborde && !m.coupes.length && !m.chevauchent.length && m.droite >= 0 && m.gauche >= 0, `${nom} · J3 rien ne déborde, aucun libellé coupé, aucune date sur une autre`, m);
      }
      dit(!err.length, `${nom} · aucune erreur de page`, err);
      if (PHOTOS) { const s = await pg.$('[data-rj]'); if (s) await s.screenshot({ path: path.join(PHOTOS, `retraits-${nom}.png`) }); await pg.screenshot({ path: path.join(PHOTOS, `page-${nom}.png`) }); }
      await ctx.close();
    }
  } finally { await nav.close(); if (srv) srv.close(); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a planté — ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
