require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ANNONCES DISPARUES → REPUBLIÉE ? » (7 déc.) — src/AlerteModeration.jsx + src/republieeDisparue.js.
//  Base INVENTÉE (dépôt public), servie par la règle de table du mode exemple (src/exempleBase.js), la vraie FORME :
//  dressing `harvest_{uid}_listings` (data.payload.items), coffre `coffre_{uid}_{id}` (recreeDe lu par meta->>).
//   cinquante : UNE disparue (N°132, Nike, 42) et 50 annonces IDENTIQUES republiées dans la fenêtre ⇒ les 50 sont
//               PROPOSÉES, aucune n'est « sûre », rien n'est relié tant qu'il n'a pas touché ; « Non » en retire une ;
//               SON « Oui » écrit le lien (vrm_repub_main) et range la disparue.
//   photo     : les mêmes 50 + UNE qui porte le FICHIER photo exact de l'ancienne ⇒ elle seule est « sûre », en tête,
//               et rien n'est relié sans son toucher.
//   recree    : 50 identiques + UNE dont le coffre dit recreeDe = l'ancienne ⇒ elle seule « sûre ».
//   marque    : 50 annonces au même titre mais d'une AUTRE marque ⇒ aucune proposition.
//  390 tactile et 1512, clair et sombre. Captures dans BANC_CAPTURES (à regarder : §6.2).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4671;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-disparue-republiee');
fs.mkdirSync(CAPTURES, { recursive: true });
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION = { access_token: 'aaa.bbb.ccc', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: UID, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00.000Z' } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const H = 3600e3;
const iso = (ilYa) => new Date(Date.now() - ilYa).toISOString();
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
let servirTable;
const ligne = (id, data) => ({ id, owner: UID, data, updated_at: iso(0) });
const compte = (uid, login) => ({ id: Number(uid), vinted_user_id: String(uid), login, domain: 'www.vinted.fr', owner: UID, updated_at: iso(0) });
const T = Date.now() - 2 * H;
const AV = T - 50 * H; // la lecture d'avant : deux jours plus tôt ⇒ « entre le … et le … »
// Une vignette inventée (une couleur par paire), servie en data: — jamais une adresse Vinted.
const vignette = (i) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(${(i * 47) % 360} 12% ${55 + (i % 4) * 8}%)"/><path d="M14 52c10-2 22-14 30-14s12 8 22 8v10H14z" fill="#fff" opacity=".85"/></svg>`);
const disp = (uid, id, dt = 0) => ({ k: `disparue:${id}:${T - dt}`, s: 'disparue', t: T - dt, a: String(id), av: AV });
const MOD = (uid, e) => ligne(`moderation_vinted_${uid}`, { uid: String(uid), v: '5.350.0', e });
// N disparues sur un compte ; les fiches : N° 132, 140, 157… + photo ; la DERNIÈRE n'a pas de fiche (pas de N°, pas de photo).
function jeu(uid, n, base = 0) {
  const evts = [], fiches = {};
  for (let i = 0; i < n; i++) {
    const id = 2000000 + base + i;
    evts.push(disp(uid, id, i * 60e3));
    if (i < n - 1 || n === 1) fiches[id] = { numero: String(132 + base + i * 3), numberedAt: iso(20 * 864e5), title: `Nike Air Max 90 blanche taille ${38 + (i % 8)}`, photo: vignette(base + i) };
  }
  return { evts, fiches };
}

const ANC = '2000000';
const PHOTO_ANC = 'https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg';
const photoN = (i) => `https://images1.vinted.net/t/02_${(1000 + i).toString(36)}a_Zz${String(i).padStart(8, '0')}/f800/1.jpeg`;
const item = (i, { marque = 'Nike', photo = photoN(i) } = {}) => ({ id: 3000000 + i, title: 'Nike Air Max 90 blanche', brand_title: marque, size_title: '42',
  price: { amount: '85.0', currency_code: 'EUR' }, catalog_id: 1242, photos: [{ url: photo }], created_at_ts: Math.floor((T - 60e3 + i * 1000) / 1000) });
function base(cas) {
  const dressing = [];
  for (let i = 0; i < 50; i++) dressing.push(item(i, { marque: cas === 'marque' ? 'Adidas' : 'Nike' }));
  const coffres = [ligne(`coffre_111_${ANC}`, { title: 'Nike Air Max 90 blanche', brand: 'Nike', size: '42', price: 85, catalogId: 1242, nPhotos: 1, photos: [PHOTO_ANC] })];
  if (cas === 'photo') dressing.push(item(77, { photo: PHOTO_ANC.replace('f800', 'f310') }));
  if (cas === 'recree') { dressing.push(item(88)); coffres.push(ligne('coffre_111_3000088', { title: 'Nike Air Max 90 blanche', recreeDe: ANC })); }
  const fiches = { [ANC]: { numero: '132', numberedAt: iso(20 * 864e5), title: 'Nike Air Max 90 blanche', photo: vignette(1) } };
  return { app_data: { lignes: [
    ligne('main', { vrm_bienvenue_vue: { at: iso(30 * 864e5) }, vrm_visite: { at: iso(30 * 864e5), fin: 'fin' }, vinted_annonce_numeros: fiches }),
    ligne('harvest_111_listings', { capturedAt: iso(1 * H), nItems: dressing.length, payload: { items: dressing } }),
    ...coffres,
    MOD(111, [disp(111, ANC)]),
  ] }, vinted_accounts: { lignes: [compte(111, 'shop_cancale')] } };
}
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, { b, largeur = 390, sombre = false }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: mobile ? 2 : 1 });
  const pg = await ctx.newPage();
  const etat = { erreurs: [], ouverts: [] };
  pg.on('pageerror', (e) => etat.erreurs.push(e.message));
  ctx.on('page', (p) => { etat.ouverts.push(p.url()); p.on('framenavigated', (fr) => { if (fr === p.mainFrame()) etat.ouverts.push(fr.url()); }); });
  await pg.addInitScript(({ s, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() })); } catch (_) {} }, { s: SESSION, sombre });
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/vinted\.fr\/inbox/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/html', body: '<p>inbox</p>' })
    : ['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.(net|fr)\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...SESSION, expires_in: 3600, id: UID, email: SESSION.user.email, created_at: SESSION.user.created_at }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const url = new URL(r.request().url()), m = r.request().method();
    if (/\/rpc\//.test(url.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    const t = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const table = b[t] || { lignes: [] };
    let corps = null; try { corps = r.request().postData() ? JSON.parse(r.request().postData()) : null; } catch (_) {}
    const x = servirTable(table, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps, owner: UID });
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : JSON.stringify(x.body) });
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, etat };
}

const CARTE = '[data-moderation]';
const { ouvrirAlertesJournee } = require('./_alertes-journee.cjs');
const FEUILLE = '[data-moderation-feuille]';
const lireLS = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const cibles44 = (pg, sel) => pg.evaluate((sel) => { const p = [...document.querySelectorAll(`${sel} button`)].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 43.5); return p.length ? p.length + ' : ' + p.slice(0, 3).map((e) => e.outerHTML.slice(0, 80)).join(' | ') : 0; }, sel);

async function scenario(nav, { cas, largeur, sombre }) {
  const nom = `${cas}-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\n${nom}`);
  const { ctx, pg, etat } = await ouvrir(nav, { b: base(cas), largeur, sombre });
  try {
    const vue = await pg.locator(CARTE).first().waitFor({ state: 'attached', timeout: 25000 }).then(() => true).catch(() => false);
    dit(vue, `${nom} : la carte des disparues paraît`);
    if (!vue) return;
    await ouvrirAlertesJournee(pg);
    await pg.locator('[data-moderation-groupe="disparue"][data-moderation-compte="111"]').click();
    await pg.locator(`${FEUILLE}[data-moderation-feuille="111"]`).waitFor({ timeout: 5000 });
    await pg.waitForTimeout(1500);
    const f = pg.locator(FEUILLE);
    const bloc = f.locator(`[data-republiee="${ANC}"]`);
    if (cas === 'marque') {
      dit((await bloc.count()) === 0, `${nom} : autre marque ⇒ aucune proposition`, String(await bloc.count()));
      dit(!(await lireLS(pg, 'vrm_repub_main')), `${nom} : rien n'est relié`, JSON.stringify(await lireLS(pg, 'vrm_repub_main')));
      await pg.screenshot({ path: path.join(CAPTURES, `disparue-republiee-${nom}.png`) });
      dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
      return;
    }
    const attendus = cas === 'cinquante' ? 50 : 51;
    dit((await bloc.count()) === 1 && Number(await bloc.getAttribute('data-republiee-n')) === attendus, `${nom} : ${attendus} candidates proposées`, (await bloc.count()) ? await bloc.getAttribute('data-republiee-n') : 'pas de bloc');
    const sures = await f.locator('[data-republiee-sure="1"]').count();
    const ident = await bloc.getAttribute('data-republiee-identite');
    if (cas === 'cinquante') dit(sures === 0 && !ident, `${nom} : 50 identiques ⇒ aucune n'est désignée « sûre »`, `${sures} sûre(s), identité ${ident}`);
    else {
      const sid = cas === 'photo' ? '3000077' : '3000088';
      const premiere = await f.locator('[data-republiee-candidate]').first().getAttribute('data-republiee-candidate');
      dit(sures === 1 && ident === sid && premiere === sid, `${nom} : seule l'annonce ${cas === 'photo' ? 'au FICHIER photo exact' : 'recreeDe'} est « sûre », en tête`, `${sures} sûre(s), identité ${ident}, première ${premiere}`);
    }
    dit((await f.locator('[data-republiee-candidate]').count()) === 3 && (await f.locator(`[data-republiee-toutes="${ANC}"]`).count()) === 1, `${nom} : 3 candidates visibles puis « Voir les ${attendus} possibles »`, String(await f.locator('[data-republiee-candidate]').count()));
    // Le temps passe : rien n'est relié sans SON toucher.
    await pg.waitForTimeout(1500);
    dit(!(await lireLS(pg, 'vrm_repub_main')) && (await f.locator('[data-republiee-dit]').count()) === 0, `${nom} : sans toucher, rien n'est relié (vrm_repub_main vide)`, JSON.stringify(await lireLS(pg, 'vrm_repub_main')));
    dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
    dit((await cibles44(pg, '[data-republiee]')) === 0, `${nom} : boutons de 44 px`, String(await cibles44(pg, '[data-republiee]')));
    await bloc.scrollIntoViewIfNeeded();
    await pg.screenshot({ path: path.join(CAPTURES, `disparue-republiee-${nom}.png`) });
    if (largeur === 390 && !sombre) {
      await f.locator(`[data-republiee-toutes="${ANC}"]`).click(); await pg.waitForTimeout(300);
      dit((await f.locator('[data-republiee-candidate]').count()) === attendus, `${nom} : « Voir les possibles » ⇒ les ${attendus}`, String(await f.locator('[data-republiee-candidate]').count()));
      // « Non » : cette candidate ne revient plus, rien n'est relié.
      const non = await f.locator('[data-republiee-non]').nth(1).getAttribute('data-republiee-non');
      await f.locator(`[data-republiee-non="${non}"]`).click(); await pg.waitForTimeout(1500);   // save() est différé
      const refus = await lireLS(pg, 'vrm_republiee_non') || {};
      dit((await f.locator(`[data-republiee-candidate="${non}"]`).count()) === 0 && Object.prototype.hasOwnProperty.call(refus, `${ANC}>${non}`) && !(await lireLS(pg, 'vrm_repub_main')),
        `${nom} : « Non » ⇒ ${non} retirée, rangée dans vrm_republiee_non, rien relié`, JSON.stringify(refus).slice(0, 120));
      // SON « Oui » : le lien est écrit, la disparue rangée.
      const oui = await f.locator('[data-republiee-oui]').first().getAttribute('data-republiee-oui');
      await f.locator(`[data-republiee-oui="${oui}"]`).click(); await pg.waitForTimeout(1500);
      const liens = await lireLS(pg, 'vrm_repub_main') || {};
      dit(liens[ANC] && String(liens[ANC].nouvelId) === oui && String(liens[ANC].num) === '132' && Object.keys(liens).length === 1, `${nom} : SON « Oui » ⇒ vrm_repub_main[${ANC}] → ${oui}, N°132`, JSON.stringify(liens).slice(0, 200));
      // La case reste, avec la phrase du N° gardé ; elle se range (« C'est vu ») quand il ferme la feuille.
      const relie = f.locator(`[data-republiee="${ANC}"][data-republiee-relie]`);
      const phrase = (await relie.count()) ? await relie.innerText() : '';
      dit(/132/.test(phrase) && (await f.locator('[data-republiee-candidate]').count()) === 0, `${nom} : après SON « Oui », sa case dit le N° gardé (« ${phrase.trim()} »)`, phrase);
      await relie.scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPTURES, `disparue-republiee-${nom}-oui.png`) });
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(1500);
      const vu = await lireLS(pg, 'vrm_moderation_vu') || {};
      dit(Object.keys(vu).some((k) => k.includes(ANC)), `${nom} : feuille fermée ⇒ la disparue est rangée (vrm_moderation_vu)`, JSON.stringify(vu).slice(0, 120));
    }
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

(async () => {
  let nav;
  try {
    ({ servirTable } = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js')));
    await new Promise((okk) => srv.listen(PORT, okk));
    nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seul = (process.env.BANC_SEUL || '').split(',').filter(Boolean);
    for (const [cas, vues] of [['cinquante', [[390, false], [1512, false], [390, true], [1512, true]]], ['photo', [[390, false], [1512, true]]], ['recree', [[390, false]]], ['marque', [[390, false]]]]) {
      if (seul.length && !seul.includes(cas)) continue;
      for (const [largeur, sombre] of vues) await essaie(`${cas}-${largeur}`, () => scenario(nav, { cas, largeur, sombre }));
    }
  } finally {
    if (nav) await nav.close();
    srv.close();
    console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${CAPTURES}`);
    process.exit(ko ? 1 : 0);
  }
})();
