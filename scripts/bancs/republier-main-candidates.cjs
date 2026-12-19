// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER À LA MAIN » : LES BONNES CANDIDATES « C'EST CELLE-CI » (18 déc. 2026, republier-main-propre)
//  Julien (capture de SON iPhone, sombre) : il republie à la main une Puma (« Chaussures de basketball Puma MB.01 Low noir
//  taille 45 ») ; à « Étape 2 sur 4 · Supprime l'ancienne annonce », VRM lui propose quatre NIKE avec « C'est celle-ci ».
//  Ce banc rejoue la scène, données INVENTÉES (dépôt public), la vraie app construite (dist/), sans extension :
//    · l'ancienne Puma (compte 111) et, sur le MÊME compte, des Nike mises en ligne APRÈS le début (dont une qui partage
//      « basketball » et « low » : seule la MARQUE l'écarte), une Nike ancienne, une Puma MB.01 mise en ligne AVANT le début
//      (seule la DATE l'écarte), une Puma Suede récente (aucun mot de modèle commun) ; sur l'AUTRE compte (222), une Puma
//      MB.01 récente (seul le COMPTE l'écarte) ; la vraie nouvelle annonce (Puma MB.01, compte 111, après le début) ;
//  (18 déc., même jour — Julien : « fais des choses simples ») l'écran est devenu UN écran de trois pas, une question « C'est
//  elle ? » avec la photo, « Retrouvée · N° 152 » quand l'identité (la marque invisible) relie seule. Scènes : S1 photos pas
//  encore enregistrées (pas 1) ; S2 l'ancienne en ligne (pas 2) puis supprimée (pas 3, la question) ; S3 la nouvelle porte la
//  marque ⇒ reliée SANS question.
//  et vérifie, à 390 px tactile, sombre (« comme Julien », `_comme-julien.cjs` : son mode sombre, ses vignettes de baskets
//  dessinées) et clair :
//    K1 à l'étape 2 (ancienne encore en ligne) : AUCUNE candidate, aucune liste « C'est celle-ci » ;
//    K2 les icônes du suivi sont DISTINCTES : fait = coche, en cours = anneau, à venir = vide (jamais deux formes pareilles
//       pour deux états différents, jamais un point plein sur un pas à venir) ;
//    K3 l'ancienne supprimée (relue sans toucher) : la liste paraît, et SEULE la vraie nouvelle y est :
//         aucune Nike (marque), aucune annonce de l'autre compte, aucune plus vieille que le début, jamais l'ancienne ;
//    K4 aucune carte de la feuille n'a de contour (candidates, suivi, tête de l'article) ;
//    K5 le titre d'une candidate a DEUX lignes (pas coupé à une), le bouton « C'est celle-ci » fait au moins 44 px ;
//    K6 un seul bouton plein visible, rien ne déborde, aucune erreur de page.
//  (18 déc., soir — Julien : « tout retrouvé automatiquement par le filigrane ; ça ne doit même pas me proposer une annonce à
//  relier ») K3 devient : AUCUNE liste ni question au pas 3, même avec des annonces récentes ; S3 retrouvée (ancienne supprimée) ⇒
//  « Bravo », aucune question ; S4 retrouvée, l'ancienne encore en ligne ⇒ « Supprimée ? » Oui / Non (« Non » ⇒ l'ouvrir,
//  « Oui » ⇒ noté par lui, aucune commande) ; K8 chaque pas dit son geste (≤ 8 mots) ; K9 jamais le mot « relier ».
//  §6.1 : rouge sur le code d'avant (les Nike proposées dès l'étape 2) et sur origin/main (c4e43f5c8f : la question « C'est elle ? »).
// ════════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
let J = null; try { J = require('./_comme-julien.cjs'); } catch (_) { J = null; }
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || (9300 + Math.floor(Math.random() * 500));
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s0 = Math.floor(auj / 1000);
const DEBUT = Date.now() - 10 * 60000;   // il a commencé il y a 10 min
const ph = (k) => `https://images1.vinted.net/t/banc_${k}/f800/1.jpeg`;
const ann = (id, o) => Object.assign({ id, price: { amount: '68.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, size_title: '45', status: 'Très bon état',
  view_count: 10, favourite_count: 1, nPhotos: 4, descLen: 60, color1: 'Noir', catalog_id: 1242, photo: { url: ph(id) }, created_at_ts: s0 - 40 * 86400 }, o);
// Les dates « après le début » sont posées au moment où la page LIT (un banc lent ne les fait pas passer « avant »).
const RECENT = { 9601: 300, 9602: 280, 9605: 120, 9606: 200, 9701: 150 };
const ANCIENNE = ann(9500, { title: 'Chaussures de basketball Puma MB.01 Low noir taille 45', brand_title: 'Puma', price: { amount: '74.0', currency_code: 'EUR' } });
const ITEMS_111 = [
  ANCIENNE,
  ann(9601, { title: 'Nike x Sacai x Undercover LDWaffle noir taille 45', brand_title: 'Nike', price: { amount: '66.0', currency_code: 'EUR' } }),
  ann(9602, { title: 'Chaussures de basketball Nike LeBron Low noir taille 45', brand_title: 'Nike', price: { amount: '68.0', currency_code: 'EUR' } }),
  ann(9603, { title: 'Nike Dunk Low noir taille 45', brand_title: 'Nike', created_at_ts: s0 - 30 * 86400 }),
  ann(9604, { title: 'Puma MB.01 Low noir taille 45', brand_title: 'Puma', created_at_ts: s0 - 3 * 86400 }),
  ann(9605, { title: 'Chaussures de basketball Puma MB.01 Low noir taille 45', brand_title: 'Puma', price: { amount: '74.0', currency_code: 'EUR' } }),
  ann(9606, { title: 'Puma Suede Classic noir taille 45', brand_title: 'Puma' }),
];
const ITEMS_222 = [ann(9701, { title: 'Chaussures de basketball Puma MB.01 Low noir taille 45', brand_title: 'Puma' })];
const ATTENDUE = '9605';
const INTERDITES = { marque: ['9601', '9602', '9603'], compte: ['9701'], date: ['9604', '9603'], modele: ['9606'], ancienne: ['9500'] };
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'shop_banc', domain: 'www.vinted.fr', updated_at: auj.toISOString() }, { id: 2, vinted_user_id: '222', login: 'autre_banc', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const SUIVI = (o = {}) => ({ 9500: { uid: '111', num: '152', titre: ANCIENNE.title, domain: 'www.vinted.fr', at: new Date(DEBUT).toISOString(), photosAt: new Date(DEBUT + 60000).toISOString(), marquees: true, idMax: 9500, ...o } });
const MAIN = () => ({ vinted_annonce_numeros: { 9500: { numero: '152' }, 9601: { numero: '386', auto: true }, 9602: { numero: '369', auto: true }, 9604: { numero: '243', auto: true }, 9605: { numero: '391', auto: true } },
  vinted_used_numeros: [152, 243, 369, 386, 391], ...(etat.suivi ? { vrm_repub_main: etat.suivi } : {}), vrm_cle_marque: { v: 1, cle: 'ab'.repeat(32), at: auj.toISOString() } });
const etat = { partie: false, suivi: SUIVI(), marque: false, posts: [] };
const PHOTOS = Array.from({ length: 4 }, (_, i) => `https://images1.vinted.net/t/r/f800/${i}.jpeg`);
const lignes = () => {
  const mnt = Math.floor(Date.now() / 1000);
  const i111 = ITEMS_111.map((x) => (RECENT[x.id] ? { ...x, created_at_ts: mnt - RECENT[x.id] } : x)).map((x) => (x.id === 9500 && etat.partie ? { ...x, is_closed: true } : x));
  const i222 = ITEMS_222.map((x) => ({ ...x, created_at_ts: mnt - RECENT[x.id] }));
  return [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: i111, pagination: { total_entries: i111.length } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: i222, pagination: { total_entries: i222.length } } } },
    { id: 'vinted_item_details', data: { 9500: { description: 'MB.01 portées deux fois, boîte d’origine.', photos: PHOTOS } } },
    ...(etat.marque ? [{ id: 'photo_marque_111', data: { type: 'photo_marques', payload: { version: 1, marques: { 9605: 'k4242', 9602: 'k9999' } } } }] : []),
    { id: 'coffre_111_9500', data: { title: ANCIENNE.title, desc: 'MB.01 portées deux fois, boîte d’origine.', brand: 'Puma', size: '45', etat: 'Très bon état', price: 74, photos: PHOTOS } },
  ];
};
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
const svgDe = (k) => (J && typeof J.vignette === 'function' ? J.vignette(k) : '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#777"/></svg>');
async function contexte(b, vp, sombre) {
  const ua = J && typeof J.contexte === 'function' ? (J.contexte(vp.width) || {}) : {};
  const ctx = await b.newContext({ serviceWorkers: 'block', locale: 'fr-FR', viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...(ua.userAgent ? { userAgent: ua.userAgent } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const lsJ = J && typeof J.ls === 'function' ? J.ls() : {};
  await pg.addInitScript(([sb, lsJ, suivi]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false');
    for (const [k, v] of Object.entries(lsJ || {})) localStorage.setItem(k, v);
    if (!localStorage.getItem('vrm_repub_main') && suivi) localStorage.setItem('vrm_repub_main', JSON.stringify(suivi));
  } catch (_) {} }, [sombre, lsJ, etat.suivi]);
  await pg.addInitScript(() => { navigator.canShare = () => true; navigator.share = async () => {}; });
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const t = r.request().resourceType(), u = r.request().url();
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: svgDe(u) });
    if (['image', 'media', 'font'].includes(t)) return r.abort();
    return r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(); const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { try { const corps = JSON.parse(req.postData() || 'null'); for (const l of Array.isArray(corps) ? corps : corps ? [corps] : []) if (l && /^cmd_dist_/.test(String(l.id || ''))) etat.posts.push(l.id); } catch (_) {} return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date().toISOString(), cap: r.data.capturedAt });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
// (18 déc., revue d'accompagnement) K8 : le pas en cours dit SON geste en une ligne de 8 mots au plus (data-rgs-aide, jamais un libellé jugé).
const aideDuPas = (pg, F) => pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgm-suivi-ici] [data-rgs-aide]`); if (!x || x.getBoundingClientRect().height <= 0) return null; const t = x.textContent.trim(); return { k: x.getAttribute('data-rgs-aide'), mots: t.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length, t }; }, F);
const attendre = async (pg, f, ms = 8000, arg) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); };
const { decouvrirGestes } = require('./_gestes-rangee.cjs');
// Ouvrir « Republier à la main » sur l'ancienne, depuis Annonces (le même chemin que republier-main-parcours).
async function ouvrir(pg, id) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  const g = `[data-ad-gestes="vinted#${id}"]`;
  await pg.waitForSelector(`${g}, [data-eg-actions], [data-tt-ouvre="action"], [data-tt-ligne^="vinted#${id}"]`, { timeout: 30000 });
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(1200);
  for (let k = 0; k < 6; k++) { const c = pg.locator('button', { hasText: /^\s*Compris\s*$/ }).filter({ visible: true }).first(); if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(500); } else break; }
  if (await pg.$(g)) {
    await decouvrirGestes(pg, g); await clic(pg, g);
    await pg.waitForSelector('[data-ad-geste="action:recreer"]', { timeout: 6000 }).catch(() => {});
    await clic(pg, '[data-ad-geste="action:recreer"]');
    await pg.waitForSelector('[data-choix-republier-option="main"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-choix-republier-option="main"]');
  } else if (await pg.$('[data-tt-ouvre="action"]')) {
    await clic(pg, '[data-tt-ouvre="action"]');
    await pg.waitForSelector('[data-tt-action="main"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-tt-action="main"]'); await pg.waitForTimeout(300);
    await clic(pg, `[data-tt-ligne^="vinted#${id}|"] input.n-tt-coche, [data-tt-ligne="vinted#${id}"] input.n-tt-coche`);
    await attendre(pg, () => (document.querySelector('[data-tt-lancer="main"][data-tt-lancer-n="1"]') ? 1 : null), 6000);
    await clic(pg, '[data-tt-lancer="main"]');
  } else {
    await clic(pg, '[data-eg-actions]');
    await pg.waitForSelector('[data-eg-action="main"]', { timeout: 8000 }).catch(() => {});
    await clic(pg, '[data-eg-action="main"] button, [data-eg-action="main"]');
    await pg.waitForSelector(`[data-eg-article="vinted#${id}"]`, { timeout: 8000 }).catch(() => {});
    await clic(pg, `[data-eg-article="vinted#${id}"] button, [data-eg-article="vinted#${id}"]`);
    await attendre(pg, () => (document.querySelector('[data-eg-lancer="main"][data-eg-n="1"]') ? 1 : null), 6000);
    await clic(pg, '[data-eg-lancer="main"]');
  }
  const F = `[data-repub-main="${id}"]`;
  return (await attendre(pg, (f) => (document.querySelector(f) ? 1 : null), 12000, F)) ? F : null;
}
// Va à l'étape « Fini » (le suivi) si la feuille n'y est pas.
const versFini = (pg, F) => attendre(pg, (f) => { const fe = document.querySelector(f); if (!fe) return null; const b = fe.querySelector('[data-main-aller="fini"]'); if (fe.getAttribute('data-main-etape') !== 'fini' && b) { b.click(); return null; } return fe.querySelector('[data-rgm-suivi]') ? 1 : null; }, 15000, F);
const lireCands = (pg, F) => pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-main-candidat]`)].filter((x) => !x.closest('[hidden]')).map((x) => x.getAttribute('data-main-candidat')), F);
// Les contours VISIBLES des cartes : largeur de bordure calculée (> 0 et couleur non transparente) ou ombre en anneau.
const contours = (pg, F) => pg.evaluate((f) => {
  const fe = document.querySelector(f); if (!fe) return null;
  const sels = ['.vrm-sel-ligne', '.rgm-suivi', '.vrm-rm-tete', '.rg2-tete', '.rgm-tete', '[data-rg-article]', '[data-main-article]', '.vrm-rm-article', '.rg3-article'];
  const out = [];
  for (const el of fe.querySelectorAll(sels.join(','))) {
    if (el.closest('[hidden]') || !el.getBoundingClientRect().height) continue;
    const cs = getComputedStyle(el);
    const bord = ['Top', 'Right', 'Bottom', 'Left'].some((c) => parseFloat(cs[`border${c}Width`]) > 0 && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(cs[`border${c}Color`]));
    const anneau = /inset|0px 0px 0px [0-9.]+px/.test(cs.boxShadow || '') && cs.boxShadow !== 'none';
    if (bord || anneau) out.push({ cl: el.className.toString().slice(0, 40), b: cs.borderTopWidth + ' ' + cs.borderTopColor, s: cs.boxShadow.slice(0, 60) });
  }
  return out;
}, F);
const pleinsVus = (pg, F) => pg.$$eval(`${F} [data-n-variante="plein"], ${F} .vrm-b-primaire`, (l) => l.filter((x) => !x.closest('[hidden]') && !x.closest('details:not([open])') && x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 40)));

const lireSuivi = (pg) => pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9500']) || null; } catch (_) { return null; } });
const icones = (pg, F) => pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rgm-suivi-pas]`)].filter((li) => !li.closest('[hidden]')).map((li) => {
  const p = li.querySelector('.rgm-suivi-point'); const cs = getComputedStyle(p), apres = getComputedStyle(p, '::after');
  return { icone: p.getAttribute('data-rgm-suivi-icone'), forme: `${!!p.querySelector('svg')}|${cs.borderTopWidth}|${cs.backgroundColor}|${cs.borderTopColor}|${cs.opacity}`, point: apres.content !== 'none' && apres.content !== '' && parseFloat(apres.width) > 0 };
}), F);
const formesDistinctes = (ic) => { const m = {}; ic.forEach((x) => { (m[x.icone] = m[x.icone] || new Set()).add(x.forme); }); const v = Object.values(m); return v.every((st) => st.size === 1) && new Set(v.map((st) => [...st][0])).size === v.length; };

(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const scene = async (T, sombre, nom, suivi, f, o = {}) => {
    etat.partie = false; etat.marque = !!o.marque; etat.suivi = suivi; etat.posts = [];
    const { ctx, pg, errs } = await contexte(b, { width: 390, height: 844 }, sombre);
    const cap = (x) => path.join(SHOTS, `republier-main-candidates-390-${sombre ? 'sombre' : 'clair'}-${x}.png`);
    try {
      const F = await ouvrir(pg, 9500);
      dit(!!F, `${T} ${nom} : la feuille « Republier à la main » s’ouvre sur la Puma`);
      if (!F) throw new Error('feuille absente');
      await pg.waitForTimeout(1500);
      await f(pg, F, cap);
      dit(!(await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `K6 ${T} ${nom} : rien ne déborde`);
      dit(!errs.length, `K6 ${T} ${nom} : aucune erreur de page`, errs.slice(0, 3));
    } catch (e) { dit(false, `${T} ${nom} : la scène se joue`, e.message); await pg.screenshot({ path: cap(`${nom}-erreur`) }).catch(() => {}); }
    finally { await ctx.close(); }
  };
  try {
    for (const sombre of [true, false]) {
      const T = `390 ${sombre ? 'sombre' : 'clair'}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(T.replace(' ', '-'))) continue;
      console.log('── ' + T);
      // ── S1 : les photos pas encore enregistrées (pas 1) ──
      await scene(T, sombre, 'S1', null, async (pg, F, cap) => {
        const pas = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs]`); return x ? x.getAttribute('data-rgs') : null; }, 10000, F);
        const ic = await icones(pg, F);
        dit(pas === '1' && ic.map((x) => x.icone).join(',') === 'anneau,vide,vide', `S1 ${T} pas 1 : trois pas, le premier en cours (anneau), les deux autres vides`, { pas, ic: ic.map((x) => x.icone) });
        dit(!(await pg.$(`${F} [data-rg3-rang], ${F} .rg3-traits`)), `S1 ${T} une seule frise : plus de barre d’étapes en double de la liste`);
        await pg.waitForTimeout(1500);
        await pg.screenshot({ path: cap('0-pas1-photos') });
      });
      // ── S2 : pas 2 (l'ancienne en ligne), puis pas 3 (supprimée) : une question, jamais un lien seul ──
      await scene(T, sombre, 'S2', SUIVI(), async (pg, F, cap) => {
        const pas = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs]`); return x ? x.getAttribute('data-rgs') : null; }, 10000, F);
        const q0 = await pg.$$eval(`${F} [data-rgs-question], ${F} [data-main-candidat], ${F} [data-main-lier]`, (l) => l.filter((x) => !x.closest('[hidden]')).length);
        dit(pas === '2' && q0 === 0, `K1 ${T} pas 2 « Supprime l’ancienne sur Vinted » : aucune candidate, aucune question`, { pas, q0 });
        const ic = await icones(pg, F);
        dit(ic.map((x) => x.icone).join(',') === 'coche,anneau,vide' && formesDistinctes(ic) && !ic.some((x) => x.point), `K2 ${T} icônes : fait = coche, en cours = anneau, à venir = vide (trois formes distinctes, aucun point plein)`, ic);
        const pied = await pg.evaluate((f) => [...document.querySelectorAll(`${f} [data-rg-pied] a, ${f} [data-rg-pied] button`)].filter((x) => x.getBoundingClientRect().height > 0).map((x) => ({ t: x.textContent.trim(), href: x.getAttribute('href') || '' })), F);
        dit(pied.length === 1 && /items\/9500/.test(pied[0].href), `K2 ${T} pas 2 : UN bouton, « Ouvrir sur Vinted » sur l’ancienne annonce`, pied);
        const a2 = await aideDuPas(pg, F);
        dit(!!a2 && a2.k === '2' && a2.mots >= 3 && a2.mots <= 8, `K8 ${T} pas 2 : une ligne dit le geste (supprimer, puis « C’est fait »), 8 mots au plus`, a2);
        await pg.screenshot({ path: cap('1-pas2-supprimer') });
        // Ses photos restent à portée : « Photos enregistrées » se touche et rouvre la section des photos (retouche, ordre), puis la referme.
        await clic(pg, `${F} [data-rgs-voir-photos]`); await pg.waitForTimeout(300);
        const vu = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-main-section="photos"]`); return !!x && !x.hidden && x.getBoundingClientRect().height > 0; }, F);
        await clic(pg, `${F} [data-rgs-voir-photos]`); await pg.waitForTimeout(300);
        const ferme = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-main-section="photos"]`); return !x || x.hidden; }, F);
        dit(vu && ferme, `K2 ${T} « Photos enregistrées » se touche : ses photos se rouvrent, puis se referment`, { vu, ferme });
        // L'ancienne supprimée : relue sans toucher (retour au premier plan).
        etat.partie = true;
        await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        const pas3 = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs]`); return x && x.getAttribute('data-rgs') === '3' ? 1 : null; }, 30000, F);
        dit(!!pas3, `K3 ${T} l’ancienne n’est plus lue : pas 3 « Publie la nouvelle » (relu sans toucher)`);
        // K3 (18 déc., Julien : « ça ne doit même pas me proposer une annonce à relier : c'est elle que je republie ») des annonces
        // récentes existent (dont la vraie nouvelle, sans marque lisible) : AUCUNE liste, AUCUNE question, jamais un lien ;
        // on observe 12 s (plusieurs relectures seules).
        await pg.evaluate((f) => { window.__vuListe = []; const o = new MutationObserver(() => { for (const x of document.querySelectorAll(`${f} [data-rgs-question], ${f} [data-main-candidat], ${f} [data-main-lier], ${f} [data-rgs-oui]`)) if (!x.closest('[hidden]')) window.__vuListe.push(x.getAttribute('data-rgs-question') || x.getAttribute('data-main-candidat') || x.getAttribute('data-main-lier') || 'oui'); }); o.observe(document.body, { subtree: true, childList: true, attributes: true }); }, F);
        await pg.waitForTimeout(12000);
        const vuListe = await pg.evaluate((f) => window.__vuListe.concat([...document.querySelectorAll(`${f} [data-rgs-question], ${f} [data-main-candidat], ${f} [data-main-lier]`)].filter((x) => !x.closest('[hidden]')).map((x) => 'dom')), F);
        const s1 = await lireSuivi(pg);
        dit(vuListe.length === 0 && !(s1 && s1.nouvelId), `K3 ${T} pas 3, des annonces récentes du même compte : AUCUNE liste ni question « relier », aucun lien posé`, { vuListe: [...new Set(vuListe)], nouvelId: s1 && s1.nouvelId });
        // (18 déc.) jamais le mot « relier » sur l'écran.
        const relierVu = await pg.evaluate((f) => { const x = document.querySelector(f); return x ? (x.innerText.match(/\breli(?:er|e|ée|ez)\b[^\n]{0,40}/i) || [null])[0] : 'feuille absente'; }, F);
        dit(relierVu === null, `K9 ${T} pas 3 : jamais le mot « relier »`, relierVu);
        const vide = await pg.$(`${F} [data-rgs-pas-vue]`);
        dit(!!vide, `K3 ${T} sans marque reconnue : « Pas encore retrouvée · VRM relit seul », rien à choisir`);
        dit(!!(await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs-relire="auto"]`) ? 1 : null), 5000, F)), `K3 ${T} … et VRM relit seul (relecture automatique en cours)`);
        const ct = await contours(pg, F);
        dit(Array.isArray(ct) && ct.length === 0, `K4 ${T} aucune carte de la feuille n’a de contour`, ct);
        const pl = await pleinsVus(pg, F);
        dit(pl.length <= 1, `K6 ${T} un seul bouton plein visible au plus`, pl);
        // K7 : « Relire » reste à portée, au doigt.
        const relire = vide ? await vide.evaluate(el => { const b = el.querySelector('[data-main-relire]'); const r = b && b.getBoundingClientRect(); return { b: !!b, h: r ? r.height : 0, vis: !!(r && r.width > 0) }; }) : null;
        dit(!!relire && relire.b && relire.vis && relire.h >= 44, `K7 ${T} « Relire » à portée, au doigt ≥ 44 px (${relire && relire.h})`);
        await pg.screenshot({ path: cap('3-pas3-pas-vue') });
      });
      // ── S3 : l'ancienne supprimée, la nouvelle porte la MARQUE de l'article ⇒ retrouvée seule, « Bravo », sans question ──
      await scene(T, sombre, 'S3', SUIVI({ marqueId: 4242 }), async (pg, F, cap) => {
        etat.partie = true;
        await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        const ret = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs-retrouvee]`); if (document.querySelector(`${f} [data-rgs-question], ${f} [data-main-candidat]`)) window.__vuQ = true; return x ? x.textContent.trim() : null; }, 30000, F);
        const vuQ = await pg.evaluate(() => !!window.__vuQ);
        const s3 = await lireSuivi(pg);
        const nouv = await pg.evaluate((f) => { const x = document.querySelector(`${f} [data-rgs-nouvelle]`); return x ? x.getAttribute('data-rgs-nouvelle') : null; }, F);
        dit(!!ret && /152/.test(ret) && nouv === ATTENDUE && !vuQ, `S3 ${T} retrouvée par sa marque : la vraie nouvelle (${ATTENDUE}), le N° 152 dit, AUCUNE question`, { ret, nouv, vuQ, s3: s3 && { nouvelId: s3.nouvelId, par: s3.par } });
        dit(!(await pg.$(`${F} [data-rgs-ancienne]`)), `S3 ${T} l’ancienne supprimée : aucune question sur l’ancienne`);
        for (let k = 0; k < 6; k++) { const c = pg.locator('button', { hasText: /^\s*Compris\s*$/ }).filter({ visible: true }).first(); if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(400); } else break; }
        if (await pg.$(F)) await pg.screenshot({ path: cap('4-retrouvee') });
        const ferme = await attendre(pg, (f) => (document.querySelector(f) ? null : 1), 12000, F);
        dit(true, `S3 ${T} (info) la feuille se ferme seule une fois le N° passé : ${ferme ? 'oui' : 'pas dans les 12 s (le N° attend la reprise)'}`);
      }, { marque: true });
      // ── S4 : retrouvée par sa marque AVANT que l'ancienne soit supprimée ⇒ « Bravo », puis « L'ancienne est encore en ligne.
      //    Supprimée ? » Oui / Non ; « Non » ⇒ « Ouvrir l'ancienne » (items/9500) ; « Oui » ⇒ SON « c'est fait », noté « moi ». ──
      await scene(T, sombre, 'S4', SUIVI({ marqueId: 4242 }), async (pg, F, cap) => {
        const ret = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs-retrouvee]`); if (document.querySelector(`${f} [data-rgs-question]:not([data-rgs-ancienne]), ${f} [data-main-candidat]`)) window.__vuQ = true; return x ? x.textContent.trim() : null; }, 30000, F);
        const vuQ = await pg.evaluate(() => !!window.__vuQ);
        const q = await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs-ancienne]`); return x ? x.getAttribute('data-rgs-ancienne') : null; }, 8000, F);
        const bs = await pg.$$eval(`${F} [data-rgs-ancienne] a, ${F} [data-rgs-ancienne] button`, (l) => l.filter((x) => x.getBoundingClientRect().height > 0).map((x) => ({ k: x.hasAttribute('data-rgs-ancienne-oui') ? 'oui' : x.hasAttribute('data-rgs-ancienne-non') ? 'non' : '?', h: Math.round(x.getBoundingClientRect().height) })));
        dit(!!ret && !vuQ && q === 'question' && bs.map((x) => x.k).join(',') === 'oui,non' && bs.every((x) => x.h >= 44), `S4 ${T} retrouvée, l’ancienne encore en ligne : « Bravo » puis UNE question sur l’ancienne, Oui / Non (≥ 44 px), aucune liste`, { ret, vuQ, q, bs });
        const ic = await icones(pg, F);
        dit(ic.map((x) => x.icone).join(',') === 'coche,anneau,coche', `S4 ${T} le pas « Supprime l’ancienne » reste ouvert (jamais coché sans preuve)`, ic.map((x) => x.icone));
        const pl = await pleinsVus(pg, F);
        dit(pl.length <= 1, `S4 ${T} un seul bouton plein visible au plus`, pl);
        await pg.screenshot({ path: cap('5-retrouvee-ancienne-en-ligne') });
        await clic(pg, `${F} [data-rgs-ancienne-non]`); await pg.waitForTimeout(300);
        const lien = await pg.evaluate((f) => { const a = document.querySelector(`${f} [data-rgs-ancienne-ouvrir]`); return a ? a.getAttribute('href') : null; }, F);
        dit(!!lien && /items\/9500/.test(lien) && etat.posts.length === 0, `S4 ${T} « Non » ⇒ « Ouvrir l’ancienne » sur Vinted (items/9500), rien n’est supprimé par VRM`, { lien, posts: etat.posts.length });
      }, { marque: true });
      // S4 bis : « Oui » ⇒ SON « c'est fait », noté « par lui », la question part.
      await scene(T, sombre, 'S4b', SUIVI({ marqueId: 4242 }), async (pg, F) => {
        await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs-ancienne-oui]`) ? 1 : null), 30000, F);
        await clic(pg, `${F} [data-rgs-ancienne-oui]`);
        const s4 = await attendre(pg, () => { try { const r = JSON.parse(localStorage.getItem('vrm_repub_main') || '{}')['9500']; return r && r.supp ? r.supp : null; } catch (_) { return null; } }, 5000);
        const parti = await attendre(pg, (f) => (document.querySelector(`${f} [data-rgs-ancienne]`) ? null : 1), 5000, F);
        dit(!!s4 && s4.voie === 'moi' && !!parti && etat.posts.length === 0, `S4 ${T} « Oui » ⇒ noté « supprimée par lui », la question part, aucune commande`, { s4, parti: !!parti, posts: etat.posts.length });
      }, { marque: true });
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ republier à la main : simple, et jamais la mauvaise annonce');
  process.exit(ko ? 1 : 0);
})();
