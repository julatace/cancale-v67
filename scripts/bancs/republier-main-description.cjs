// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER À LA MAIN » : LA DESCRIPTION DE L'ANNONCE D'ORIGINE (20 déc. 2026, repub-description)
//  Julien (essai réel, 20 déc. ~18:30 UTC) : « la description, VRM ne me l'a pas donnée ».
//  Cause mesurée sur main : la feuille « Republier à la main » ne lisait la description QUE dans le coffre
//  (`coffre_{uid}_{id}.desc`), jamais dans la fiche lue sur la page de l'annonce (`vinted_item_details[id].description`,
//  là où l'extension la range ; mesuré le 15 août : coffre 0/25, fiches 23/23). Et l'écran simple (pas 2 « Supprime
//  l'ancienne ») ne disait RIEN d'une description inconnue avant la suppression ; au pas 3 elle était repliée.
//  La vraie app construite (dist/), données INVENTÉES (dépôt public), l'infrastructure de republier-main-candidates :
//    D1 coffre SANS description, fiche AVEC : pas 2, aucune alerte « pas lue » ; au pas 3 le texte de la fiche est dans
//       « Titre, description, prix » ;
//    D2 même scène, pas 3 : un bouton « Copier la description » VISIBLE (hors repli), il copie le texte de la fiche ;
//    D3 ni fiche ni coffre : pas 2, « Description pas lue : copie-la avant. » VISIBLE avant la suppression ;
//    D4 même scène, pas 3 : dit (data-rgs-desc="manque"), aucun bouton de copie, le champ ne se copie jamais vide
//       (ni le N° seul présenté comme la description) ;
//    D5 coffre seul : la description du coffre est copiée (rien de cassé).
//  §6.1 : rouge sur origin/main (ab83e81dc3) : D1 (texte absent), D2, D3, D4.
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
const etat = { partie: false, suivi: SUIVI(), marque: false, posts: [], desc: 'fiche' };
const DESC_FICHE = 'MB.01 portées deux fois, semelle propre, boîte d’origine. Envoi rapide.';
const DESC_COFFRE = 'Puma MB.01 du coffre, très bon état, lacets d’origine.';
const PHOTOS = Array.from({ length: 4 }, (_, i) => `https://images1.vinted.net/t/r/f800/${i}.jpeg`);
const lignes = () => {
  const mnt = Math.floor(Date.now() / 1000);
  const i111 = ITEMS_111.map((x) => (RECENT[x.id] ? { ...x, created_at_ts: mnt - RECENT[x.id] } : x)).map((x) => (x.id === 9500 && etat.partie ? { ...x, is_closed: true } : x));
  const i222 = ITEMS_222.map((x) => ({ ...x, created_at_ts: mnt - RECENT[x.id] }));
  return [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: i111, pagination: { total_entries: i111.length } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: i222, pagination: { total_entries: i222.length } } } },
    { id: 'vinted_item_details', data: { 9500: { ...(etat.desc === 'fiche' ? { description: DESC_FICHE } : {}), photos: PHOTOS } } },
    ...(etat.marque ? [{ id: 'photo_marque_111', data: { type: 'photo_marques', payload: { version: 1, marques: { 9605: 'k4242', 9602: 'k9999' } } } }] : []),
    { id: 'coffre_111_9500', data: { title: ANCIENNE.title, ...(etat.desc === 'coffre' ? { desc: DESC_COFFRE } : {}), brand: 'Puma', size: '45', etat: 'Très bon état', price: 74, photos: PHOTOS } },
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

const pas = (pg, F) => attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs]`); return x ? x.getAttribute('data-rgs') : null; }, 15000, F);
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((x) => !x.closest('[hidden]') && !x.closest('details:not([open])') && x.getBoundingClientRect().height > 0), sel);
const texteReplie = (pg, F) => pg.evaluate((f) => { const d = document.querySelector(`${f} [data-rgs-textes]`); return d ? d.textContent : ''; }, F);
const versPas3 = async (pg, F) => { etat.partie = true; await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); return !!(await attendre(pg, (f) => { const x = document.querySelector(`${f} [data-rgs]`); return x && x.getAttribute('data-rgs') === '3' ? 1 : null; }, 40000, F)); };
(async () => {
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const scene = async (T, sombre, nom, desc, f) => {
    etat.partie = false; etat.marque = false; etat.suivi = SUIVI(); etat.posts = []; etat.desc = desc;
    const { ctx, pg, errs } = await contexte(b, { width: 390, height: 844 }, sombre);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
    await pg.addInitScript(() => { try { const w = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText.bind(navigator.clipboard) : null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copie = String(t); if (w) { try { await w(t); } catch (_) {} } }, readText: async () => window.__copie || '' } }); } catch (_) {} });
    const cap = (x) => path.join(SHOTS, `republier-main-description-390-${sombre ? 'sombre' : 'clair'}-${x}.png`);
    try {
      const F = await ouvrir(pg, 9500);
      dit(!!F, `${T} ${nom} : la feuille « Republier à la main » s’ouvre`);
      if (!F) throw new Error('feuille absente');
      await pg.waitForTimeout(2500);
      await f(pg, F, cap);
      dit(!errs.length, `${T} ${nom} : aucune erreur de page`, errs.slice(0, 3));
    } catch (e) { dit(false, `${T} ${nom} : la scène se joue`, e.message); await pg.screenshot({ path: cap(`${nom}-erreur`) }).catch(() => {}); }
    finally { await ctx.close(); }
  };
  try {
    for (const sombre of [true, false]) {
      const T = `390 ${sombre ? 'sombre' : 'clair'}`;
      console.log('── ' + T);
      await scene(T, sombre, 'fiche', 'fiche', async (pg, F, cap) => {
        const p2 = await pas(pg, F);
        await pg.waitForTimeout(1500);
        const alerte = await visible(pg, `${F} [data-rgs-desc="manque"], ${F} [data-rg-garde="description"]`);
        dit(p2 === '2' && !alerte, `D1 ${T} coffre sans description, fiche avec : pas 2, aucune alerte « pas lue » (VRM l'a)`, { p2, alerte });
        await pg.screenshot({ path: cap('1-fiche-pas2') });
        const ok3 = await versPas3(pg, F);
        await pg.waitForTimeout(800);
        const bt = await visible(pg, `${F} [data-rgs-copier-desc]`);
        if (bt) await clic(pg, `${F} [data-rgs-copier-desc]`);
        await pg.waitForTimeout(400);
        const c = await pg.evaluate(() => window.__copie || '');
        const t = await texteReplie(pg, F);
        dit(t.includes(DESC_FICHE), `D1 ${T} pas 3 : le texte de la fiche est dans « Titre, description, prix »`);
        dit(ok3 && bt && c.includes(DESC_FICHE), `D2 ${T} pas 3 : « Copier la description » visible, il copie la description de la fiche`, { ok3, bt, c: c.slice(0, 80) });
        await pg.screenshot({ path: cap('2-fiche-pas3') });
      });
      await scene(T, sombre, 'aucune', 'aucune', async (pg, F, cap) => {
        const p2 = await pas(pg, F);
        await pg.waitForTimeout(1500);
        const al2 = await visible(pg, `${F} [data-rgs-desc="manque"]`);
        dit(p2 === '2' && al2, `D3 ${T} ni fiche ni coffre : « Description pas lue » dit AVANT la suppression (pas 2)`, { p2, al2 });
        await pg.screenshot({ path: cap('3-aucune-pas2') });
        const ok3 = await versPas3(pg, F);
        await pg.waitForTimeout(800);
        const al3 = await visible(pg, `${F} [data-rgs-desc="manque"]`);
        const bt = await visible(pg, `${F} [data-rgs-copier-desc]`);
        const copiable = await pg.evaluate((f) => !!document.querySelector(`${f} [data-main-champ="description"] [data-main-copier]`), F);
        dit(ok3 && al3 && !bt && !copiable, `D4 ${T} pas 3 : dit, aucune copie d’une description vide ou du N° seul`, { ok3, al3, bt, copiable });
        await pg.screenshot({ path: cap('4-aucune-pas3') });
      });
      await scene(T, sombre, 'coffre', 'coffre', async (pg, F) => {
        await pas(pg, F);
        const ok3 = await versPas3(pg, F);
        await pg.waitForTimeout(800);
        if (await visible(pg, `${F} [data-rgs-copier-desc]`)) await clic(pg, `${F} [data-rgs-copier-desc]`);
        await pg.waitForTimeout(400);
        const c = await pg.evaluate(() => window.__copie || '');
        const t = await texteReplie(pg, F);
        dit(ok3 && (c.includes(DESC_COFFRE) || t.includes(DESC_COFFRE)) && c.includes(DESC_COFFRE), `D5 ${T} coffre seul : sa description est copiée`, { ok3, c: c.slice(0, 80) });
      });
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();
