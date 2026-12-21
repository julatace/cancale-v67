require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « UN COMPTE AJOUTÉ » (19 déc., lot compte-ajoute ; src/compteAjoute/, ext. 5.724 `compteajoute`)
//
//  Julien : « une animation dans VRM quand un compte est ajouté, lorsqu'on est sur l'app et quand l'extension capte un
//  nouveau compte » ; puis : « la VRAIE photo de profil du compte, en grand, au centre ; l'initiale seulement sans photo ».
//  L'app construite (dist/), base INVENTÉE servie par la règle de table du mode exemple (src/exempleBase.js : `select=`
//  projeté, filtres, écritures gardées). L'extension : le VRAI panneau (vrm-badge.js) parle au VRAI fond (_pont-panneau).
//   A. APP — premier chargement avec un compte déjà là : RIEN ; l'extension annonce un compte (`vrm:ext · maj · comptes`),
//      la base porte un compte NEUF avec sa photo de profil ⇒ UNE carte : son pseudo, Vinted, « Ajouté par l'extension »,
//      la photo au centre (data-ca-photo=photo, image chargée, ≥ 88 px), la PLUS GRANDE taille (jamais la vignette 50) ;
//      elle se referme seule ; le même compte relu ⇒ rien ; rechargé ⇒ rien. 390 tactile et 1512, clair et sombre.
//   B. APP — un compte neuf SANS photo ⇒ l'initiale (data-ca-photo=initiale), jamais une image cassée.
//   C. APP — trois comptes d'un coup (dont un dont la photo ne se charge pas) ⇒ UNE carte groupée « 3 comptes ajoutés ».
//   D. APP — mouvement réduit ⇒ des fondus (data-ca-reduit=1, aucune animation de l'anneau).
//   E. EXTENSION — le fond note un compte capté (et un de Kops) ⇒ la carte dans le panneau, une fois ; rouvert ⇒ rien.
//  Tout est inventé (dépôt public) : pseudos, photos dessinées par le banc.
//  `BANC_EXT=<arbre>/vinted-sync-extension` et dist/ d'un autre arbre (§6.1) : rouge attendu sur origin/main.
//  Captures dans BANC_CAPTURES (défaut : un dossier temporaire).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4631;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-compte-ajoute');
fs.mkdirSync(CAPTURES, { recursive: true });
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION = { access_token: 'aaa.bbb.ccc', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: UID, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00.000Z' } };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const M = 60e3, H = 3600e3;
const iso = (ilYa) => new Date(Date.now() - ilYa).toISOString();

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };

// Des photos de profil DESSINÉES par le banc (aucune vraie personne) : un fond dégradé et une basket stylisée, 640 px.
const avatar = (a, b, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="640" fill="url(#g)"/><circle cx="470" cy="150" r="90" fill="#fff" opacity=".18"/><path d="M110 400 C150 330 230 300 290 320 L360 345 C400 358 440 350 470 360 C520 377 545 410 540 445 L535 470 L115 470 Z" fill="${c}"/><path d="M115 470 L535 470 L530 500 L120 500 Z" fill="#fff" opacity=".92"/><path d="M250 330 L280 380 M290 322 L315 372 M330 335 L350 378" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/></svg>`;
const PHOTOS = {
  'lea-full.svg': avatar('#F4D7C7', '#C98B6B', '#2B2F36'),
  'lea-50.svg': avatar('#ff0000', '#ff0000', '#000'),     // la petite vignette : rouge vif, se verrait tout de suite si elle était prise
  'nord-full.svg': avatar('#CFE3D8', '#5E8F7A', '#1E2A24'),
  'sud-full.svg': avatar('#D9DCF2', '#6E77B5', '#1D2033'),
};
const photo = (nom) => `https://images1.vinted.net/banc/${nom}`;

let servirTable;
const ligne = (id, data) => ({ id, owner: UID, data, updated_at: iso(0) });
const compte = (uid, login) => ({ id: Number(uid), vinted_user_id: String(uid), login, domain: 'www.vinted.fr', owner: UID, updated_at: iso(0) });
const profil = (uid, login, ph) => ligne(`harvest_${uid}_profile`, { capturedAt: iso(M), payload: { user: { id: Number(uid), login, photo: ph } } });
// Ce que l'accueil « compte relié » (8 nov.) sait déjà : tout est connu (sa feuille ne joue pas ici, elle a son banc).
const relies = (uids) => ligne('vrm_comptes_relies', { v: 1, bases: { vinted: Date.now() - 30 * 864e5, leboncoin: Date.now() - 30 * 864e5, vestiaire: Date.now() - 30 * 864e5, ebay: Date.now() - 30 * 864e5 },
  connus: Object.fromEntries(uids.map((u) => [`vinted:${u}`, { at: Date.now() - 20 * 864e5, base: true, accueilli: Date.now() }])), rev: 3 });
const baseDepart = () => ({ app_data: { lignes: [
  ligne('main', { vrm_bienvenue_vue: { at: iso(30 * 864e5) }, vrm_visite: { at: iso(30 * 864e5), fin: 'fin' } }),
  ligne('harvest_111_listings', { capturedAt: iso(H), nItems: 40, payload: { items: [] } }),
  profil(111, 'shop_connu', { url: photo('sud-full.svg') }),
  relies([111, 222, 333, 444, 555, 666]),
] }, vinted_accounts: { lignes: [compte(111, 'shop_connu')] } });

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, { base, largeur = 390, sombre = false, reduit = false, ctxExistant = null }) {
  const mobile = largeur < 600;
  const ctx = ctxExistant || await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const etat = { erreurs: [], photos: [] };
  pg.on('pageerror', (e) => etat.erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() })); } catch (_) {} }, { s: SESSION, sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route(/^https:\/\/images1\.vinted\.net\/banc\//, (r) => {
    const nom = r.request().url().split('/').pop().split('?')[0];
    etat.photos.push(nom); if (process.env.BANC_DEBUG) console.log('   [debug photo]', nom);
    if (!PHOTOS[nom]) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: PHOTOS[nom] });
  });
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...SESSION, expires_in: 3600, id: UID, email: SESSION.user.email, created_at: SESSION.user.created_at }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const url = new URL(r.request().url()), m = r.request().method();
    if (/\/rpc\//.test(url.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
    const t = url.pathname.slice('/rest/v1/'.length).split('/')[0];
    const table = base[t] || { lignes: [] };
    let corps = null; try { corps = r.request().postData() ? JSON.parse(r.request().postData()) : null; } catch (_) {}
    const x = servirTable(table, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps, owner: UID });
    if (process.env.BANC_DEBUG && /profile/.test(url.search)) console.log('   [debug]', m, decodeURIComponent(url.search).slice(0, 300), x.status, JSON.stringify(x.body).slice(0, 300));
    return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : JSON.stringify(x.body) });
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=confidentialite/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: UID }) });
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, etat };
}
const CARTE = '[data-compte-ajoute]';
const attendreCarte = (pg, ms = 12000) => pg.locator(CARTE).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
const annoncer = (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'comptes' } })));
const capture = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, `compte-ajoute-${nom}.png`) }).catch(() => {});
const appPrete = (pg) => pg.waitForFunction(() => !!document.querySelector('.vrm-main, [data-ecran], main'), null, { timeout: 30000 }).catch(() => {});
// La photo au centre : chargée pour de vrai, à sa taille, et quelle image (la grande ou la vignette).
const photoCentre = (pg) => pg.evaluate((sel) => {
  const c = document.querySelector(sel); if (!c) return null;
  const av = c.querySelector('[data-ca-av]'); const img = av && av.querySelector('img');
  const r = av ? av.getBoundingClientRect() : null, cr = c.getBoundingClientRect();
  return { mode: av && av.getAttribute('data-ca-photo'), src: img ? img.currentSrc || img.src : '', charge: !!(img && img.complete && img.naturalWidth > 0), nat: img ? img.naturalWidth : 0,
    w: r ? Math.round(r.width) : 0, centre: r ? Math.abs((r.left + r.width / 2) - (cr.left + cr.width / 2)) < 2 : false, texte: c.innerText };
}, CARTE);

async function scenarioA(nav, largeur, sombre) {
  const nom = `A-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nA · un compte neuf avec sa photo · ${nom}`);
  const base = baseDepart();
  const { ctx, pg, etat } = await ouvrir(nav, { base, largeur, sombre });
  try {
    await appPrete(pg);
    dit(!(await attendreCarte(pg, 7000)), `${nom} : premier chargement, compte déjà là ⇒ AUCUNE carte`);
    await annoncer(pg); await pg.waitForTimeout(400);
    dit(!(await attendreCarte(pg, 2500)), `${nom} : l’extension annonce sans compte neuf ⇒ rien`);
    // L'extension capte « sneakers_lea » : la ligne de compte et son profil (photo : grande + vignettes) arrivent en base.
    base.vinted_accounts.lignes.push(compte(222, 'sneakers_lea'));
    base.app_data.lignes.push(profil(222, 'sneakers_lea', { url: photo('lea-50.svg'), full_size_url: photo('lea-full.svg'), thumbnails: [{ type: 'thumb50', url: photo('lea-50.svg') }, { type: 'thumb310', url: photo('lea-full.svg') }] }));
    await pg.waitForTimeout(5200);   // la relecture « au plus toutes les 5 s »
    await annoncer(pg);
    dit(await attendreCarte(pg), `${nom} : le compte neuf ⇒ la carte paraît`);
    const c = pg.locator(CARTE).first();
    dit(await c.getAttribute('data-compte-ajoute') === 'vinted:id:222' && await c.getAttribute('data-ca-n') === '1' && await c.getAttribute('data-ca-sites') === 'vinted', `${nom} : UN compte, le neuf seulement (vinted:id:222)`, await c.getAttribute('data-compte-ajoute'));
    await pg.waitForTimeout(1300);
    const p = await photoCentre(pg);
    dit(p && p.mode === 'photo' && p.charge && /lea-full\.svg/.test(p.src), `${nom} : SA photo de profil, chargée, la plus grande (jamais la vignette 50)`, JSON.stringify(p));
    dit(p && p.w >= 80 && p.centre, `${nom} : en grand (≥ 80 px) et au centre de la carte`, JSON.stringify(p && { w: p.w, centre: p.centre }));
    dit(p && /sneakers_lea/.test(p.texte) && /Vinted/.test(p.texte) && /extension/i.test(p.texte), `${nom} : pseudo, plateforme et source dits`, p && p.texte);
    dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
    if (process.env.BANC_DEBUG) console.log(await pg.evaluate(() => { const b = document.querySelector('.n-ca-site'); const sv = b && b.querySelector('svg'); const r = (e) => e ? JSON.stringify(e.getBoundingClientRect()) : ''; return b ? b.outerHTML.slice(0, 600) + ' badge=' + r(b) + ' svg=' + r(sv) + ' font=' + getComputedStyle(b).fontSize : 'none'; }));
    await pg.waitForTimeout(700);
    await capture(pg, `${nom}-photo`);
    // Elle ne bloque rien : la zone laisse passer le toucher hors de la carte.
    dit(await pg.evaluate(() => getComputedStyle(document.querySelector('[data-compte-ajoute-zone]')).pointerEvents === 'none'), `${nom} : la zone ne prend aucun toucher (rien n’est bloqué)`);
    const parti = await pg.locator(CARTE).first().waitFor({ state: 'detached', timeout: 9000 }).then(() => true).catch(() => false);
    dit(parti, `${nom} : elle se referme seule`);
    await annoncer(pg); await pg.waitForTimeout(5600); await annoncer(pg);
    dit(!(await attendreCarte(pg, 3000)), `${nom} : le même compte relu ⇒ rien`);
    await pg.reload({ waitUntil: 'domcontentloaded' }); await appPrete(pg);
    dit(!(await attendreCarte(pg, 7000)), `${nom} : rechargé ⇒ rien (une fois par compte)`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

async function scenarioB(nav, largeur, sombre) {
  const nom = `B-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nB · un compte neuf SANS photo · ${nom}`);
  const base = baseDepart();
  const { ctx, pg, etat } = await ouvrir(nav, { base, largeur, sombre });
  try {
    await appPrete(pg);
    dit(!(await attendreCarte(pg, 7000)), `${nom} : premier chargement ⇒ aucune carte`);
    base.vinted_accounts.lignes.push(compte(333, 'atelier_nord'));
    await pg.waitForTimeout(5200); await annoncer(pg);
    dit(await attendreCarte(pg), `${nom} : la carte paraît`);
    await pg.waitForTimeout(1300);
    const p = await photoCentre(pg);
    dit(p && p.mode === 'initiale' && !p.src && /A/.test(await pg.locator(`${CARTE} [data-ca-av]`).first().innerText()), `${nom} : pas de photo ⇒ l’initiale « A », aucune image cassée`, JSON.stringify(p));
    dit(p && p.w >= 80 && p.centre, `${nom} : l’initiale en grand, au centre`);
    await pg.waitForTimeout(900);
    await capture(pg, `${nom}-initiale`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

async function scenarioC(nav, largeur, sombre) {
  const nom = `C-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nC · trois comptes d’un coup · ${nom}`);
  const base = baseDepart();
  const { ctx, pg, etat } = await ouvrir(nav, { base, largeur, sombre });
  try {
    await appPrete(pg);
    dit(!(await attendreCarte(pg, 7000)), `${nom} : premier chargement ⇒ aucune carte`);
    base.vinted_accounts.lignes.push(compte(444, 'kicks_nord'), compte(555, 'drop_sud'), compte(666, 'vintage_ouest'));
    base.app_data.lignes.push(profil(444, 'kicks_nord', { url: photo('nord-full.svg') }), profil(555, 'drop_sud', { url: photo('sud-full.svg') }), profil(666, 'vintage_ouest', { url: photo('casse.svg') }));
    await pg.waitForTimeout(5200); await annoncer(pg);
    dit(await attendreCarte(pg), `${nom} : la carte paraît`);
    await pg.waitForTimeout(1300);
    dit((await pg.locator(CARTE).count()) === 1 && await pg.locator(CARTE).first().getAttribute('data-ca-n') === '3', `${nom} : UNE carte groupée pour trois`);
    const t = await pg.locator(CARTE).first().innerText();
    dit(/3 comptes/.test(t), `${nom} : « 3 comptes ajoutés »`, t);
    const modes = await pg.$$eval(`${CARTE} [data-ca-av]`, (l) => l.map((e) => e.getAttribute('data-ca-photo')));
    dit(modes.length === 3 && modes.filter((x) => x === 'photo').length === 2 && modes.includes('initiale'), `${nom} : deux photos, et la photo qui ne se charge pas ⇒ l’initiale`, modes.join(','));
    await pg.waitForTimeout(900);
    await capture(pg, `${nom}-groupe`);
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

async function scenarioD(nav) {
  const nom = 'D-reduit';
  console.log('\nD · mouvement réduit');
  const base = baseDepart();
  const { ctx, pg, etat } = await ouvrir(nav, { base, largeur: 390, reduit: true });
  try {
    await appPrete(pg); await pg.waitForTimeout(6000);
    base.vinted_accounts.lignes.push(compte(222, 'sneakers_lea'));
    await annoncer(pg);
    dit(await attendreCarte(pg), `${nom} : la carte paraît`);
    await pg.waitForTimeout(800);
    dit(await pg.locator(CARTE).first().getAttribute('data-ca-reduit') === '1', `${nom} : data-ca-reduit=1`);
    const anim = await pg.evaluate((sel) => [...document.querySelectorAll(`${sel}, ${sel} *`)].map((e) => getComputedStyle(e).animationName).filter((a) => a && a !== 'none'), CARTE);
    dit(anim.length === 0, `${nom} : aucune animation (des fondus seulement)`, anim.join(','));
    dit(!etat.erreurs.length, `${nom} : aucune erreur d’app`, etat.erreurs.join(' | ').slice(0, 300));
  } finally { await ctx.close(); }
}

// ═══════════════════════════════ E. LE PANNEAU DE L'EXTENSION ═══════════════════════════════
async function scenarioE(nav, largeur, sombre) {
  const nom = `E-panneau-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\nE · le panneau de l’extension · ${nom}`);
  const { monde, ouvrir: ouvrirPanneau } = require('./_pont-panneau.cjs');
  const m = await monde({ lignes: { harvest_7001_profile: { payload: { user: { id: 7001, login: 'sneakers_lea', photo: { url: photo('lea-50.svg'), thumbnails: [{ type: 'thumb50', url: photo('lea-50.svg') }, { type: 'thumb310', url: photo('lea-full.svg') }] } } } } } });
  const t = await ouvrirPanneau(nav, m, { largeur, hauteur: largeur < 600 ? 844 : 900, mobile: largeur < 600, scheme: sombre ? 'dark' : 'light' });
  const SEL = '[data-compte-ajoute]';
  const dans = (sel) => t.pg.evaluate((s) => { const h = document.getElementById('vrm-badge'); const x = h && h.shadowRoot && h.shadowRoot.querySelector(s); if (!x) return null;
    const av = x.querySelector('[data-ca-photo]'); const img = av && av.querySelector('img');
    return { n: x.getAttribute('data-ca-n'), cles: x.getAttribute('data-compte-ajoute'), mode: av && av.getAttribute('data-ca-photo'), src: img ? img.src : '', charge: !!(img && img.complete && img.naturalWidth > 0), texte: x.innerText }; }, sel);
  try {
    await t.ctx.route(/^https:\/\/images1\.vinted\.net\/banc\//, (r) => { const n = r.request().url().split('/').pop(); return PHOTOS[n] ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: PHOTOS[n] }) : r.fulfill({ status: 404, body: '' }); });
    await t.pg.waitForTimeout(1500);
    dit(!(await dans(SEL)), `${nom} : rien à montrer ⇒ aucune carte`);
    if (typeof m.f.ctx.noterComptesAjoutes !== 'function') { dit(false, `${nom} : le fond note un compte ajouté`, 'noterComptesAjoutes absente'); return; }
    await m.f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7001', nom: 'sneakers_lea', source: 'extension' }]);
    await t.pg.waitForTimeout(1600);
    const a = await dans(SEL);
    dit(a && a.n === '1' && a.cles === 'vinted:id:7001', `${nom} : le compte capté ⇒ la carte dans le panneau`, JSON.stringify(a));
    dit(a && a.mode === 'photo' && a.charge && /lea-full\.svg/.test(a.src), `${nom} : sa photo, la plus grande`, JSON.stringify(a && { mode: a.mode, src: a.src, charge: a.charge }));
    dit(a && /sneakers_lea/.test(a.texte) && /Vinted/.test(a.texte), `${nom} : pseudo et plateforme dits`, a && a.texte);
    await t.pg.waitForTimeout(1000);
    await t.pg.screenshot({ path: path.join(CAPTURES, `compte-ajoute-${nom}-photo.png`) }).catch(() => {});
    await t.pg.waitForTimeout(6000);
    dit(!(await dans(SEL)), `${nom} : elle se referme seule`);
    // Kops : un compte sans photo.
    await m.f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7002', nom: 'drop_marseille', source: 'outil', via: 'kops' }]);
    await t.pg.waitForTimeout(1600);
    const b = await dans(SEL);
    dit(b && b.mode === 'initiale' && /Kops/.test(b.texte), `${nom} : Kops, sans photo ⇒ l’initiale et « Kops »`, JSON.stringify(b));
    await t.pg.waitForTimeout(1000);
    await t.pg.screenshot({ path: path.join(CAPTURES, `compte-ajoute-${nom}-initiale.png`) }).catch(() => {});
    await t.pg.waitForTimeout(6000);
    // Le même compte redit, puis le panneau rouvert : rien.
    await m.f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7001', nom: 'sneakers_lea', source: 'extension' }]);
    await t.pg.reload(); await t.pg.waitForTimeout(400);
    await t.fermer();
    const t2 = await ouvrirPanneau(nav, m, { largeur, scheme: sombre ? 'dark' : 'light' });
    await t2.pg.waitForTimeout(2000);
    const c = await t2.pg.evaluate((s) => { const h = document.getElementById('vrm-badge'); return !!(h && h.shadowRoot && h.shadowRoot.querySelector(s)); }, SEL);
    dit(!c, `${nom} : panneau rouvert, compte déjà montré ⇒ rien`);
    dit(!t.erreurs.length && !t2.erreurs.length, `${nom} : aucune erreur du panneau`, t.erreurs.concat(t2.erreurs).join(' | ').slice(0, 300));
    await t2.fermer();
  } finally { await t.fermer().catch(() => {}); }
}

(async () => {
  let nav;
  try {
    ({ servirTable } = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js')));
    await new Promise((ok) => srv.listen(PORT, ok));
    nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seul = (process.env.BANC_SEUL || '').split(',').filter(Boolean);
    const veut = (x) => !seul.length || seul.includes(x);
    if (veut('A')) for (const [l, s] of (process.env.BANC_UN ? [[390, false]] : [[390, false], [1512, false], [390, true], [1512, true]])) await essaie(`A-${l}`, () => scenarioA(nav, l, s));
    if (veut('B')) for (const [l, s] of [[390, false], [1512, false], [390, true], [1512, true]]) await essaie(`B-${l}`, () => scenarioB(nav, l, s));
    if (veut('C')) for (const [l, s] of [[390, false], [1512, true]]) await essaie(`C-${l}`, () => scenarioC(nav, l, s));
    if (veut('D')) await essaie('D', () => scenarioD(nav));
    if (veut('E')) for (const [l, s] of [[1512, false], [390, true]]) await essaie(`E-${l}`, () => scenarioE(nav, l, s));
  } catch (e) { dit(false, 'le banc s’exécute', String((e && e.stack) || e).slice(0, 300)); }
  finally {
    if (nav) await nav.close(); srv.close();
    console.log(`\n${ko ? '❌' : '✅'} compte-ajoute : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPTURES}`);
    process.exit(ko ? 1 : 0);
  }
})();
