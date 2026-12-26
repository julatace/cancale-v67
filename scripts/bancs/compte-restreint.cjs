require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════
//  BANC « COMPTE RESTREINT · L'APP » (5 déc., ext. 5.553) — src/CompteBloque.jsx (la carte de la coque),
//  src/extension/EcranExtension.jsx (la rangée du compte), règle src/compteRestreint.js. Le harnais (base INVENTÉE servie
//  par la règle du mode exemple, src/exempleBase.js) est celui du banc compte-bloque, recopié tel quel.
//   A. Vinted a RESTREINT boutique_a jusqu'au 9 décembre (bandeau lu par l'extension, `panel_comptes_etat`) : UNE carte
//      « Vinted a restreint boutique_a jusqu'au 9 décembre · Rien d'automatique jusqu'à la levée », OK la range (dite une
//      fois) ; l'autre compte : rien. 390 tactile et 1512, clair et sombre.
//   B. Page Extension (« Détails » ouvert d'un toucher) : la rangée du compte « Restreint par Vinted jusqu'au 9 décembre ».
//   C. Levée (il y a 1 h) : « boutique_a : restriction levée · L'automatique reprend selon tes réglages ».
//   D. Suspendu : « Vinted a suspendu boutique_a ».
//   E. État illisible (503) : aucune carte (pas su ≠ restreint).
//  Captures dans livraison/compte-restreint/ (à regarder : §6.2). Tout est inventé (dépôt public).
// ═════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4673;
const CAPTURES = process.env.BANC_CAPTURES || path.join(RACINE, 'livraison', 'compte-restreint');
fs.mkdirSync(CAPTURES, { recursive: true });
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION = { access_token: 'aaa.bbb.ccc', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: UID, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00.000Z' } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const H = 3600e3;
const iso = (ilYa) => new Date(Date.now() - ilYa).toISOString();
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
let servirTable;
const ligne = (id, data, meta) => ({ id, owner: UID, data, updated_at: iso(0), ...(meta ? { meta } : {}) });
const compte = (uid, login) => ({ id: Number(uid), vinted_user_id: String(uid), login, domain: 'www.vinted.fr', owner: UID, updated_at: iso(0) });
const DEPUIS = iso(5 * H);
const BANNI = { etat: 'banni', at: iso(H), preuve: 'champ profil is_account_banned', depuis: DEPUIS };
const ACTIF = { etat: 'actif', at: iso(60e3), preuve: 'champ profil is_account_banned', depuis: iso(60e3) };
const article = (id, titre) => ({ id, title: titre, price: { amount: '65.0', currency_code: 'EUR' }, url: `https://www.vinted.fr/items/${id}`, photo: null, status: 'Très bon état', is_closed: false, is_hidden: false, is_reserved: false, is_draft: false, created_at_ts: iso(10 * 864e5) });
const dressing = (uid, items) => { const cap = iso(10 * 60e3); return ligne(`harvest_${uid}_listings`, { capturedAt: cap, nItems: items.length, complet: true, payload: { items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } } }, { capturedAt: cap, nItems: String(items.length) }); };
const base = ({ etat111 = BANNI, choix = null, panne = false } = {}) => ({ app_data: { lignes: [
  ligne('main', { vrm_bienvenue_vue: { at: iso(30 * 864e5) }, vrm_visite: { at: iso(30 * 864e5), fin: 'fin' }, ...(choix ? { vrm_comptes_bloques: choix } : {}) }),
  ligne('panel_comptes_etat', { comptes: { 111: etat111, 222: { etat: 'actif', at: iso(H), preuve: 'champ profil is_account_banned' } } }),
  dressing(111, [article(1000041, 'Nike Air Max 90 blanche'), article(1000042, 'Adidas Samba noire'), article(1000043, 'New Balance 550')]),
  dressing(222, [article(2000051, 'Asics Gel-Kayano 14')]),
] }, vinted_accounts: { lignes: [compte(111, 'boutique_a'), compte(222, 'boutique_b')] } });

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// (24 déc., train app 7) La carte vit dans Mes comptes (`?tab=vintedaccounts`), plus sur la coque.
async function ouvrir(nav, { b, largeur = 390, sombre = false, panne = false, tab = 'vintedaccounts' }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const etat = { erreurs: [], lectures: 0 };
  pg.on('pageerror', (e) => etat.erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() })); } catch (_) {} }, { s: SESSION, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...SESSION, expires_in: 3600, id: UID, email: SESSION.user.email, created_at: SESSION.user.created_at }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const url = new URL(r.request().url()), m = r.request().method();
    if (/\/rpc\//.test(url.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    const t = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const table = b[t] || { lignes: [] };
    const brut = decodeURIComponent(url.search);
    if (/panel_comptes_etat/.test(brut)) { etat.lectures++; if (panne) return r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }); }
    let corps = null; try { corps = r.request().postData() ? JSON.parse(r.request().postData()) : null; } catch (_) {}
    const x = servirTable(table, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps, owner: UID });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : JSON.stringify(x.body) });
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, etat };
}
const CARTE = '[data-compte-bloque]';
const attendre = (pg, sel = CARTE, ms = 25000) => pg.locator(sel).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
const capture = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, `app-${nom}.png`) }).catch(() => {});
const cibles44 = (pg) => pg.evaluate((sel) => [...document.querySelectorAll(`${sel} button, ${sel} a`)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 43.5).length, CARTE);
// L'écran d'ouverture (#vrm-demarrage) couvre tout tant que l'app démarre : on mesure et on capture APRÈS.
const ouvert = (pg) => pg.waitForFunction(() => !document.getElementById('vrm-demarrage') && !document.documentElement.hasAttribute('data-vrm-boot'), null, { timeout: 30000 }).then(() => true).catch(() => false);
// La carte est-elle VUE (rien par-dessus son bouton plein) ?
const vue = (pg) => pg.evaluate(() => { const b = document.querySelector('[data-compte-bloque] .vrm-cb-plein'); if (!b) return false; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && b.contains(e); });
const choixLu = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_comptes_bloques') || 'null'); } catch (_) { return null; } });


const CARTE_R = '[data-compte-restreint]';
const RESTR = (plus) => ({ etat: 'actif', at: iso(H), preuve: 'champ profil is_account_banned', depuis: iso(30 * 864e5), restriction: Object.assign({ sorte: 'restreint', jusqua: '2026-12-09', depuis: iso(2 * H), vu: iso(H), preuve: 'bandeau de la page Vinted' }, plus) });
const avec = (e111) => base({ etat111: e111 });
const pasDeRouge = (pg) => pg.evaluate((sel) => [...document.querySelectorAll(`${sel}, ${sel} *`)].map((e) => getComputedStyle(e).color + '|' + getComputedStyle(e).backgroundColor).join(' '), CARTE_R).then((c) => !/rgb\(2[0-5]\d, [0-6]\d, [0-6]\d\)/.test(c));

async function scenarioA(nav, largeur, sombre) {
  const nom = `A-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nA · restreint jusqu’au 9 décembre · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR()), largeur, sombre });
  try {
    dit(await attendre(pg, CARTE_R), `${nom} : la carte paraît`);
    dit(await ouvert(pg), `${nom} : l’écran d’ouverture est parti`);
    const c = pg.locator(CARTE_R).first();
    await c.scrollIntoViewIfNeeded().catch(() => {});
    const txt = await c.innerText();
    dit(await c.getAttribute('data-compte-restreint') === '111' && await c.getAttribute('data-compte-restreint-jusqua') === '2026-12-09' && (await pg.locator(CARTE_R).count()) === 1, `${nom} : une carte, le compte restreint seulement, sa date`);
    dit(/Vinted a restreint boutique_a jusqu’au 9 décembre/.test(txt) && /Rien d’automatique jusqu’à la levée/.test(txt), `${nom} : « Vinted a restreint boutique_a jusqu’au 9 décembre · Rien d’automatique jusqu’à la levée. »`, txt);
    dit((await pg.locator('[data-compte-bloque]').count()) === 0, `${nom} : pas la question « compte bloqué » (il n’est pas banni)`);
    dit((await cibles44(pg)) === 0, `${nom} : cibles de 44 px`);
    dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
    dit(await pasDeRouge(pg), `${nom} : aucun rouge (§7)`);
    await capture(pg, `${nom}-restreint`);
    await c.locator('[data-compte-restreint-geste="ok"]').click();
    await pg.waitForTimeout(500);
    dit((await pg.locator(CARTE_R).count()) === 0, `${nom} : OK ⇒ la carte s’en va (dite une fois)`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioB(nav, largeur) {
  const nom = `B-${largeur}`;
  console.log(`\nB · page Extension · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR()), largeur, tab: 'extension' });
  try {
    await ouvert(pg);
    // La liste des comptes est repliée sous « Détails » (un toucher) : on l'ouvre comme lui.
    await pg.locator('[data-ext-details] > summary').first().waitFor({ timeout: 25000 }).catch(() => {});
    await pg.locator('[data-ext-details] > summary').first().click().catch(() => {});
    const vu = await attendre(pg, '[data-ext-restreint="111"]', 25000);
    const r = vu ? await pg.locator('[data-ext-restreint="111"]').first().innerText() : '';
    dit(vu && /Restreint par Vinted jusqu’au 9 décembre/.test(r) && /Rien d’automatique jusqu’à la levée/.test(r), `${nom} : la rangée du compte « Restreint par Vinted jusqu’au 9 décembre »`, r || (await pg.evaluate(() => document.body.innerText.slice(0, 400))));
    dit((await pg.locator('[data-ext-restreint="222"]').count()) === 0, `${nom} : l’autre compte, rien`);
    if (vu) await pg.locator('[data-ext-restreint="111"]').first().scrollIntoViewIfNeeded().catch(() => {});
    await capture(pg, `${nom}-extension`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioC(nav, largeur) {
  const nom = `C-${largeur}`;
  console.log(`\nC · levée · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR({ jusqua: '2026-12-04', fin: iso(H) })), largeur });
  try {
    dit(await attendre(pg, CARTE_R), `${nom} : la carte paraît`);
    await ouvert(pg);
    const c = pg.locator(CARTE_R).first();
    const txt = await c.innerText();
    dit(await c.getAttribute('data-compte-restreint-phase') === 'levee' && /boutique_a : restriction levée/.test(txt) && /L’automatique reprend selon tes réglages/.test(txt), `${nom} : « boutique_a : restriction levée · L’automatique reprend selon tes réglages. »`, txt);
    await capture(pg, `${nom}-levee`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioD(nav) {
  console.log('\nD · suspendu');
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR({ sorte: 'suspendu', jusqua: null })), largeur: 390 });
  try {
    dit(await attendre(pg, CARTE_R), 'D : la carte paraît');
    await ouvert(pg);
    const txt = await pg.locator(CARTE_R).first().innerText();
    dit(/Vinted a suspendu boutique_a/.test(txt), 'D : « Vinted a suspendu boutique_a »', txt);
    await capture(pg, 'D-390-suspendu');
    dit(!etat.erreurs.length, 'D : aucune erreur d’app', etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioE(nav) {
  console.log('\nE · état illisible (503)');
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR()), largeur: 1512, panne: true });
  try {
    await pg.waitForTimeout(7000);
    dit(etat.lectures > 0 && (await pg.locator(CARTE_R).count()) === 0, 'E : lu, illisible ⇒ aucune carte (pas su ≠ restreint)', String(etat.lectures));
    dit(!etat.erreurs.length, 'E : aucune erreur d’app', etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

(async () => {
  let nav;
  try {
    ({ servirTable } = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js')));
    await new Promise((ok) => srv.listen(PORT, ok));
    nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seul = (process.env.BANC_SEUL || '').split(',').filter(Boolean);
    const veut = (x) => !seul.length || seul.includes(x);
    if (veut('A')) for (const [l, s] of [[390, false], [1512, false], [390, true], [1512, true]]) await essaie(`A-${l}`, () => scenarioA(nav, l, s));
    if (veut('B')) for (const l of [390, 1512]) await essaie(`B-${l}`, () => scenarioB(nav, l));
    if (veut('C')) await essaie('C', () => scenarioC(nav, 390));
    if (veut('D')) await essaie('D', () => scenarioD(nav));
    if (veut('E')) await essaie('E', () => scenarioE(nav));
  } finally {
    if (nav) await nav.close();
    srv.close();
    console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${CAPTURES}`);
    process.exit(ko ? 1 : 0);
  }
})();
