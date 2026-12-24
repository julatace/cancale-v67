require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════
//  BANC « COMPTE BLOQUÉ : REPUBLIER SUR UN AUTRE COMPTE » (24 déc.) — src/CompteBloque.jsx (la carte de la coque),
//  src/enAttente/EnAttente.jsx (le dossier, la feuille « Reprendre »), règle src/enAttente/republierAilleurs.js.
//  Julien (23 déc.) : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre compte ».
//  Le harnais (base INVENTÉE servie par la règle du mode exemple, src/exempleBase.js) est celui du banc compte-restreint.
//   F. boutique_a RESTREINT, boutique_b relié : la carte porte « Republier mes 3 annonces sur boutique_b » (le nombre LU,
//      `meta->>nItems`) ; son toucher ouvre la reprise de boutique_a, « Où » = boutique_b pré-choisi, RIEN d'écrit ; son
//      toucher « Reprendre » écrit les fiches : N° de CHAQUE annonce gardé (par identité), photos d'origine, cible boutique_b.
//      390 tactile et 1512, clair et sombre.
//   G. boutique_a restreint, AUCUN autre compte relié ⇒ aucun geste (la carte d'avant, OK plein).
//   H. boutique_a BANNI + boutique_b : la question « mettre en pause ? » garde son plein ; le geste est un 2ᵉ bouton.
//   I. boutique_b est un compte d'ACHATS ⇒ pas une cible ⇒ aucun geste.
//  Captures dans livraison/compte-bloque-republier/ (à regarder : §6.2). Tout est inventé (dépôt public).
// ═════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4691;
const CAPTURES = process.env.BANC_CAPTURES || path.join(RACINE, 'livraison', 'compte-bloque-republier');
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
const NUMEROS = { 1000041: { numero: '230', at: iso(20 * 864e5) }, 1000042: { numero: '231', at: iso(20 * 864e5) }, 1000043: { numero: '232', at: iso(20 * 864e5) }, 2000051: { numero: '233', at: iso(20 * 864e5) } };
const BANNI = { etat: 'banni', at: iso(H), preuve: 'champ profil is_account_banned', depuis: DEPUIS };
const ACTIF = { etat: 'actif', at: iso(60e3), preuve: 'champ profil is_account_banned', depuis: iso(60e3) };
const article = (id, titre) => ({ id, title: titre, price: { amount: '65.0', currency_code: 'EUR' }, url: `https://www.vinted.fr/items/${id}`, photo: null, status: 'Très bon état', is_closed: false, is_hidden: false, is_reserved: false, is_draft: false, created_at_ts: iso(10 * 864e5) });
const dressing = (uid, items) => { const cap = iso(10 * 60e3); return ligne(`harvest_${uid}_listings`, { capturedAt: cap, nItems: items.length, complet: true, payload: { items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } } }, { capturedAt: cap, nItems: String(items.length) }); };
const base = ({ etat111 = BANNI, choix = null, panne = false, seul = false, roles = null } = {}) => ({ app_data: { lignes: [
  ligne('main', { vrm_bienvenue_vue: { at: iso(30 * 864e5) }, vrm_visite: { at: iso(30 * 864e5), fin: 'fin' }, vinted_annonce_numeros: NUMEROS, ...(roles ? { vrm_roles_comptes: roles } : {}), ...(choix ? { vrm_comptes_bloques: choix } : {}) }),
  ligne('panel_comptes_etat', { comptes: { 111: etat111, 222: { etat: 'actif', at: iso(H), preuve: 'champ profil is_account_banned' } } }),
  dressing(111, [article(1000041, 'Nike Air Max 90 blanche'), article(1000042, 'Adidas Samba noire'), article(1000043, 'New Balance 550')]),
  dressing(222, [article(2000051, 'Asics Gel-Kayano 14')]),
] }, vinted_accounts: { lignes: seul ? [compte(111, 'boutique_a')] : [compte(111, 'boutique_a'), compte(222, 'boutique_b')] } });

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
const avec = (e111, o = {}) => base({ etat111: e111, ...o });
const pasDeRouge = (pg) => pg.evaluate((sel) => [...document.querySelectorAll(`${sel}, ${sel} *`)].map((e) => getComputedStyle(e).color + '|' + getComputedStyle(e).backgroundColor).join(' '), CARTE_R).then((c) => !/rgb\(2[0-5]\d, [0-6]\d, [0-6]\d\)/.test(c));


const GESTE = '[data-cb-republier-ailleurs]';
const lireLS = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const mesureFeuille = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-ea-reprise]'); const dlg = (f && f.closest('[role="dialog"]')) || f || document.body;
  const cibles = []; for (const el of dlg.querySelectorAll('button, [role="button"], .n-rangee[tabindex]')) { const b = el.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight) continue; if (b.height < 43.5 || b.width < 43.5) cibles.push((el.textContent || '').trim().slice(0, 20) + ':' + Math.round(b.width) + 'x' + Math.round(b.height)); }
  return { pleins: dlg.querySelectorAll('[data-n-variante="plein"]').length, debord: document.documentElement.scrollWidth - innerWidth, cibles };
});

async function scenarioF(nav, largeur, sombre) {
  const nom = `F-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nF · restreint + boutique_b ⇒ republier sur boutique_b · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR()), largeur, sombre });
  try {
    dit(await attendre(pg, GESTE), `${nom} : le geste paraît sur la carte`);
    await ouvert(pg);
    await pg.waitForFunction((s) => { const b = document.querySelector(s); return b && b.getAttribute('data-cb-ailleurs-n') === '3'; }, GESTE, { timeout: 10000 }).catch(() => {});
    const g = pg.locator(GESTE).first();
    const txt = (await g.innerText()).trim();
    dit(await g.getAttribute('data-cb-republier-ailleurs') === '111' && await g.getAttribute('data-cb-ailleurs-cible') === '222' && (await pg.locator(GESTE).count()) === 1, `${nom} : UN geste, compte restreint 111 ⇒ cible 222`);
    dit(txt === 'Republier mes 3 annonces sur boutique_b', `${nom} : « Republier mes 3 annonces sur boutique_b » (le nombre lu)`, txt);
    dit((await pg.locator(`${CARTE_R} .vrm-cb-plein`).count()) === 1 && /vrm-cb-plein/.test(await g.getAttribute('class')), `${nom} : un seul plein sur la carte, le geste`);
    dit((await cibles44(pg)) === 0 && await pg.evaluate(() => [...document.querySelectorAll('[data-compte-restreint] button')].every((b) => b.getBoundingClientRect().height >= 43.5)), `${nom} : cibles de 44 px`);
    dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
    await g.scrollIntoViewIfNeeded().catch(() => {});
    await capture(pg, `${nom}-carte`);
    const avant = await lireLS(pg, 'vrm_fiches_neuves');
    await g.click();
    dit(await attendre(pg, '[data-ea-reprise="111"]', 20000), `${nom} : son toucher ouvre la reprise de boutique_a`);
    await pg.waitForSelector('[data-ea-reprise-lignes]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(600);
    const r = await pg.evaluate(() => ({ ou: (document.querySelector('[data-ea-reprise] [data-ea-ou]') || {}).getAttribute?.('data-ea-ou'),
      lignes: [...document.querySelectorAll('[data-ea-reprise-ligne]')].map((x) => x.getAttribute('data-ea-reprise-ligne') + ':' + x.getAttribute('data-ea-reprise-raison')).sort().join(','),
      ok: (document.querySelector('[data-ea-reprise-ok]') || {}).getAttribute?.('data-ea-reprise-ok') }));
    dit(r.ou === 'v:222', `${nom} : « Où » = boutique_b, pré-choisi`, r);
    dit(r.lignes === '1000041:ok,1000042:ok,1000043:ok' && r.ok === '3', `${nom} : les 3 annonces de boutique_a, rien de l’autre compte`, r);
    const pendant = await lireLS(pg, 'vrm_fiches_neuves');
    dit(JSON.stringify(pendant) === JSON.stringify(avant), `${nom} : rien d’écrit avant SON toucher`);
    const m = await mesureFeuille(pg);
    dit(m.pleins === 1 && m.debord <= 1, `${nom} : un seul plein dans la feuille, aucun débordement`, m);
    if (largeur < 600) dit(!m.cibles.length, `${nom} : cibles ≥ 44 dans la feuille`, m.cibles);
    await capture(pg, `${nom}-reprise`);
    const nums = await lireLS(pg, 'vinted_annonce_numeros');
    await pg.locator('[data-ea-reprise-ok]').first().click();
    await pg.waitForFunction(() => { try { const f = JSON.parse(localStorage.getItem('vrm_fiches_neuves') || '{}'); return Object.values(f).filter((x) => x && x.reprise).length >= 3; } catch (_) { return false; } }, null, { timeout: 8000 }).catch(() => {});
    const fiches = Object.values((await lireLS(pg, 'vrm_fiches_neuves')) || {}).filter((x) => x && x.reprise);
    const juste = fiches.length === 3 && fiches.every((f) => nums && nums[f.reprise.itemId] && f.numero === nums[f.reprise.itemId].numero && f.compte === '222' && f.reprise.uid === '111' && !('marquees' in f));
    dit(juste && fiches.map((f) => f.numero).sort().join() === '230,231,232', `${nom} : 3 fiches, le N° de CHAQUE annonce gardé (230, 231, 232), vers boutique_b, aucune marque`, fiches.map((f) => ({ n: f.numero, it: f.reprise && f.reprise.itemId, c: f.compte })));
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioG(nav, largeur) {
  const nom = `G-${largeur}`;
  console.log(`\nG · aucun autre compte ⇒ aucun geste · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR(), { seul: true }), largeur });
  try {
    dit(await attendre(pg, CARTE_R), `${nom} : la carte paraît`);
    await ouvert(pg); await pg.waitForTimeout(2500);
    dit((await pg.locator(GESTE).count()) === 0, `${nom} : aucun geste « Republier » (aucun autre compte relié)`);
    dit((await pg.locator(`${CARTE_R} [data-compte-restreint-geste="ok"].vrm-cb-plein`).count()) === 1, `${nom} : OK reste le plein`);
    await capture(pg, `${nom}-seul`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioH(nav, largeur) {
  const nom = `H-${largeur}`;
  console.log(`\nH · banni + boutique_b · ${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(BANNI), largeur });
  try {
    dit(await attendre(pg, GESTE), `${nom} : le geste paraît sous la question`);
    await ouvert(pg);
    const c = pg.locator('[data-compte-bloque]').first();
    const g = c.locator(GESTE).first();
    dit((await c.locator('.vrm-cb-plein').count()) === 1 && await c.locator('[data-compte-bloque-geste="pause"]').getAttribute('class').then((x) => /vrm-cb-plein/.test(x)) && !/vrm-cb-plein/.test(await g.getAttribute('class')), `${nom} : « Oui » garde le seul plein ; le geste est un 2ᵉ bouton`);
    dit(await g.getAttribute('data-cb-ailleurs-cible') === '222', `${nom} : cible boutique_b`);
    dit((await cibles44(pg)) === 0, `${nom} : cibles de 44 px`);
    await g.scrollIntoViewIfNeeded().catch(() => {});
    await capture(pg, `${nom}-banni`);
    await g.click();
    dit(await attendre(pg, '[data-ea-reprise="111"] [data-ea-ou="v:222"]', 20000), `${nom} : la reprise s’ouvre, boutique_b pré-choisi`);
    dit((await choixLu(pg)) == null, `${nom} : aucun choix de pause écrit par le geste`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}
async function scenarioI(nav) {
  console.log('\nI · boutique_b compte d’achats ⇒ aucun geste');
  const { ctx, pg, etat } = await ouvrir(nav, { b: avec(RESTR(), { roles: { 222: 'achats' } }), largeur: 390 });
  try {
    dit(await attendre(pg, CARTE_R), 'I : la carte paraît');
    await ouvert(pg); await pg.waitForTimeout(2500);
    dit((await pg.locator(GESTE).count()) === 0, 'I : un compte d’achats n’est pas une cible ⇒ aucun geste');
    dit(!etat.erreurs.length, 'I : aucune erreur d’app', etat.erreurs.join(' | ').slice(0, 300));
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
    if (veut('F')) for (const [l, s] of [[390, false], [1512, false], [390, true], [1512, true]]) await essaie(`F-${l}`, () => scenarioF(nav, l, s));
    if (veut('G')) for (const l of [390, 1512]) await essaie(`G-${l}`, () => scenarioG(nav, l));
    if (veut('H')) for (const l of [390, 1512]) await essaie(`H-${l}`, () => scenarioH(nav, l));
    if (veut('I')) await essaie('I', () => scenarioI(nav));
  } finally {
    if (nav) await nav.close();
    srv.close();
    console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${CAPTURES}`);
    process.exit(ko ? 1 : 0);
  }
})();
