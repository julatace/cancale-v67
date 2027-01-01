// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE N° FRAPPÉ » (29 déc.) — src/natif/frappeNumero.js, src/natif/frappe.css.
//  Julien : « je voudrais une animation de quand le numéro est attribué par VRM automatiquement ».
//  L'app (dist) sur Annonces, une lecture complète d'un compte avec trois articles neufs sans N° (une veste, une paire, un sac) :
//   1. chacun reçoit son N° et SA plaque porte l'animation (`data-n-frappe`, `animation-name: n-frappe-entree`) ;
//   2. rechargé : aucune plaque ne la rejoue (mémoire de l'appareil) ;
//   3. mouvement réduit : un fondu seul (`n-frappe-fondu`, aucun reflet) ;
//   4. aucune erreur d'app, aucun débordement de côté.
//  390 px tactile et 1512 px. Captures + bande d'images (BANC_CAPTURES). Rien de réel : tout est inventé.
// ════════════════════════════════════════════════════════════════════════════
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const { routeMain, ecritesMain, attendre } = require('./_base-ecritures.cjs');

const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // jamais un chemin absolu (§6.1)
const PORT = Number(process.env.BANC_PORT) || (7000 + Math.floor(Math.random() * 900));
const CAPTURES = process.env.BANC_CAPTURES || path.join(require('os').tmpdir(), 'banc-numero-frappe');
try { fs.mkdirSync(CAPTURES, { recursive: true }); } catch (_) {}
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const JETON = 'jeton-de-banc';
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'vendeur@exemple.fr' }, totp: [] };
const UID = '900000001';
const COMPTE = { vinted_user_id: UID, login: 'compte-de-banc', access_token: 'x', refresh_token: 'x', csrf_token: 'x', updated_at: new Date().toISOString() };
const item = (id, t) => ({ id, title: t || ('Paire ' + id), price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, photos: [], brand: 'Nike', size: '42' });
// (1er déc.) La lecture du dressing porte son total, comme les vraies (`pagination.total_entries`, mesuré le 29 oct. sur ses
// 12 dressings) : depuis le 15 nov. (src/numerosNouvelles.js, `numeroNeufPermis`) un N° NEUF n'est donné que sur une lecture
// COMPLÈTE du compte. Sans total, l'« autre neuve » de B ne recevait plus rien et C était vert sans rien prouver.
const LISTINGS = (ids) => ({ id: `harvest_${UID}_listings`, data: { capturedAt: new Date().toISOString(), payload: { items: ids.map((i) => item(i.id, i.t)), pagination: { current_page: 1, total_pages: 1, total_entries: ids.length, per_page: 96 } } } });

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const ecouter = () => new Promise((res, rej) => {
  srv.once('error', (e) => rej(e.code === 'EADDRINUSE' ? new Error(`le port ${PORT} est déjà pris — relance ce banc seul`) : e));
  srv.listen(PORT, () => res());
});

// `etat` : { main, listings, ecritures[], ebay: { brouillons, listings } | null, panneEcriture }
// (5 nov.) `main` à la VRAIE forme (`routeMain`, _base-ecritures.cjs) : PATCH
// conditionnel sur `data->>rev`, écriture acceptée gardée. Avant, ce banc ne
// comptait qu'un corps `{ id: 'main' }` (l'ancien upsert) et ne jugeait aucune
// écriture : « le N°74 » n'était vérifié que dans le navigateur.
async function brancher(pg, etat) {
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: JETON, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const req = r.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const json = (d, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/0' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return json([]);
    if (!etat.ecritures) etat.ecritures = [];
    if (etat.panneEcriture) etat.panne = () => true;
    const m = routeMain(req, etat); if (m) return r.fulfill({ status: m.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof m.body === 'string' ? m.body : JSON.stringify(m.body) });
    if (req.method() !== 'GET') {
      if (etat.panneEcriture && /app_data/.test(u)) return json({ code: '57014', message: 'canceling statement due to statement timeout' }, 500);
      return json([]);
    }
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json([COMPTE]);
    if (/orders_/.test(u) && /harvest_/.test(u) && etat.ventes) {
      const rows = [{ id: `harvest_${UID}_orders_sold`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: etat.ventes || [] } } }, { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } }];
      return json(rows.filter((x) => /like\./.test(u) || u.includes(x.id)).map((x) => ({ ...x, cap: x.data.capturedAt, n: String(x.data.payload.my_orders.length) })));
    }
    if (/_listings/.test(u) && /harvest_/.test(u)) return json([{ ...etat.listings, cap: etat.listings.data.capturedAt }]);
    if (/panel_num_reserves/.test(u)) return etat.resa === 'ko' ? json({ message: 'boom' }, 503) : json(etat.resa ? [{ id: 'panel_num_reserves', data: etat.resa }] : []);
    if (/ebay_brouillons/.test(u)) return json(etat.ebay ? [{ id: 'ebay_brouillons', items: etat.ebay.brouillons }] : []);
    if (/ebay_listings/.test(u)) return json(etat.ebay ? [{ id: 'ebay_listings', items: etat.ebay.listings }] : []);
    return json([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await pg.route('**://*.vinted.net/**', (r) => r.abort());
}

// Toute plaque qui a porté l'animation, vue par un observateur posé AVANT l'app (une animation de 600 ms ne s'attrape pas par sondage).
const ESPION = () => {
  window.__frappes = [];
  const vu = (e) => { if (!e || !e.getAttribute || e.getAttribute('data-n-frappe') !== '1' || e.__vu) return; e.__vu = 1;
    const cs = getComputedStyle(e), apres = getComputedStyle(e, '::after');
    window.__frappes.push({ n: (e.textContent || '').replace(/\D+/g, ''), anim: cs.animationName, duree: cs.animationDuration, reflet: apres.content !== 'none' ? apres.animationName : 'aucun', t: performance.now() }); };
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'attributes') vu(m.target); for (const x of m.addedNodes || []) { if (x.nodeType === 1) { vu(x); x.querySelectorAll && x.querySelectorAll('[data-n-frappe]').forEach(vu); } } } })
    .observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-n-frappe'] });
};

// La bande d'images de la gravure elle-même : la VRAIE feuille de style servie (dist), une plaque « N° 128 », l'animation arrêtée
// à 0, 60, 120… 600 ms (Web Animations : currentTime), une capture par instant — la capture d'écran est trop lente pour 600 ms.
async function bandeGravure(nav, largeur, sombre) {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 120 }, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  const css = await pg.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href));
  await pg.setContent(`<!doctype html><html ${sombre ? 'data-vrm-dark="1" class="dark"' : ''}><head>${css.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}</head><body style="margin:0;display:flex;gap:24px;align-items:center;justify-content:center;height:120px;background:var(--n-page)"><span class="n-plaque n-frappe" role="img"><span class="n-plaque-prefixe">N°</span><span class="n-plaque-numero">128</span></span><span class="n-plaque n-plaque-grand n-frappe" role="img"><span class="n-plaque-prefixe">N°</span><span class="n-plaque-numero">128</span></span></body></html>`, { waitUntil: 'load' });
  const n = await pg.evaluate(() => { const a = document.getAnimations({ subtree: true }); a.forEach((x) => x.pause()); return a.length; });
  const fichiers = [];
  for (const t of [0, 60, 120, 200, 300, 400, 500, 600, 780]) {
    await pg.evaluate((t) => document.getAnimations().forEach((x) => { x.currentTime = t; }), t);
    const f = path.join(CAPTURES, `gravure-${sombre ? 'sombre' : 'clair'}-${String(t).padStart(3, '0')}ms.png`);
    await pg.screenshot({ path: f }); fichiers.push(f);
  }
  await ctx.close();
  return { n, fichiers };
}
(async () => {
  try { await ecouter(); } catch (e) { console.log('  ❌ ' + e.message); process.exit(1); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    if (!process.env.BANC_CAS) { const g = await bandeGravure(nav, 360, true); dit(g.n >= 4, 'la gravure se décompose (entrée + reflet sur les deux plaques)', String(g.n)); }
    for (const [largeur, reduit] of (process.env.BANC_CAS ? JSON.parse(process.env.BANC_CAS) : [[1512, false], [390, false], [390, true], [1512, true]])) {
      console.log(`\n── ${largeur} px${reduit ? ' · mouvement réduit' : ''}`);
      const etat = { main: { vinted_annonce_numeros: { '4001': { numero: '127', auto: true, numberedAt: '2026-12-01T10:00:00.000Z', title: 'Ancienne de banc' } }, vinted_used_numeros: Array.from({ length: 127 }, (_, i) => i + 1), vinted_accounts_hidden: [] },
        listings: LISTINGS([{ id: 4001, t: 'Ancienne de banc' }, { id: 10499999991, t: 'Veste en jean bleu taille M' }, { id: 10499999992, t: 'Nike Air Max 90 blanc taille 42' }, { id: 10499999993, t: 'Sac à main cuir camel' }]),
        ventes: [], ecrits: [], ebay: null, panneEcriture: false, resa: { attente: {}, items: {} } };
      const mobile = largeur < 700;
      const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: reduit ? 'reduce' : 'no-preference', locale: 'fr-FR' });
      await ctx.addInitScript((s) => { try { if (!localStorage.getItem('vrm_session')) localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_langue', JSON.stringify('fr')); } catch (_) {} }, SESSION);
      await ctx.addInitScript(ESPION);
      const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await brancher(pg, etat);
      await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' });
      // La bande d'images : dès que la première plaque frappe, une capture toutes les 100 ms.
      const nom = `${largeur}${reduit ? '-reduit' : ''}`;
      const t0 = Date.now(); let bande = 0;
      while (Date.now() - t0 < 45000) { const n = await pg.evaluate(() => (window.__frappes || []).length); if (n) break; await pg.waitForTimeout(80); }
      const el = await pg.$('[data-n-frappe="1"]');
      if (el) { try { await el.scrollIntoViewIfNeeded({ timeout: 500 }); } catch (_) {} }
      for (let i = 0; i < 8 && el; i++) {
        try { const b = await el.boundingBox(); if (b) await pg.screenshot({ path: path.join(CAPTURES, `${nom}-bande-${i}.png`), clip: { x: Math.max(0, b.x - 120), y: Math.max(0, b.y - 40), width: Math.min(largeur, 380), height: 110 } }); bande++; } catch (_) {}
        await pg.waitForTimeout(100);
      }
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(CAPTURES, `${nom}-apres.png`) });
      const fr = await pg.evaluate(() => window.__frappes || []);
      const loc = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); } catch (_) { return {}; } });
      const nums = ['10499999991', '10499999992', '10499999993'].map((k) => String((loc[k] || {}).numero || ''));
      dit(nums.every(Boolean) && new Set(nums).size === 3 && nums.slice().sort().join(',') === '128,129,130', 'veste, paire, sac : N° 128, 129, 130 (après le plus haut)', JSON.stringify(nums));
      if (!fr.length) console.log('    (diag)', JSON.stringify(await pg.evaluate(() => ({ store: localStorage.getItem('vrm_numeros_frappes'), toastVu: localStorage.getItem('vrm_toast_numeros_vu'), el: (() => { const e = [...document.querySelectorAll('*')].find((x) => x.children.length <= 2 && /128/.test(x.textContent || '') && (x.textContent || '').length < 12); return e ? e.outerHTML.slice(0, 300) : null; })() }))));
      dit(fr.length > 0, 'au moins une plaque du N° neuf porte l’animation (data-n-frappe)', JSON.stringify(fr).slice(0, 200));
      dit(fr.every((x) => ['128', '129', '130'].includes(x.n)), 'seuls les N° neufs se gravent (jamais le 127 déjà là)', JSON.stringify(fr.map((x) => x.n)));
      if (reduit) dit(fr.length && fr.every((x) => x.anim === 'n-frappe-fondu' && x.reflet === 'aucun'), 'mouvement réduit : un fondu seul, aucun reflet (la durée suit la règle globale du mouvement réduit)', JSON.stringify(fr.map((x) => [x.anim, x.reflet])));
      else dit(fr.length && fr.every((x) => x.anim === 'n-frappe-entree' && x.reflet === 'n-frappe-reflet' && x.duree === '0.6s'), 'la gravure : entrée 600 ms et reflet', JSON.stringify(fr.map((x) => [x.anim, x.reflet, x.duree])));
      dit(bande >= 3 || reduit, 'la bande d’images est prise', String(bande));
      // Rechargé : rien ne se rejoue.
      await pg.evaluate(() => { window.__frappes = []; });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(9000);
      const fr2 = await pg.evaluate(() => window.__frappes || []);
      const plaques = await pg.evaluate(() => [...document.querySelectorAll('.n-plaque, .n-etiq, [data-inv-n]')].map((e) => (e.textContent || '').replace(/\D+/g, '')).filter((n) => ['128', '129', '130'].includes(n)).length);
      dit(fr2.length === 0, 'rechargé : aucune plaque ne rejoue l’animation', JSON.stringify(fr2));
      dit(plaques > 0, 'rechargé : les N° neufs sont affichés (sans animation)', String(plaques));
      await pg.screenshot({ path: path.join(CAPTURES, `${nom}-recharge.png`) });
      const larg = await pg.evaluate(() => document.documentElement.scrollWidth);
      dit(larg <= largeur, 'aucun débordement de côté', String(larg));
      // (30 déc. soir, décision de Julien) Le réglage : Réglages → Numéros, « Donner le N° tout seul » ALLUMÉ par défaut (aucun choix posé).
      if (!reduit) {
        await pg.goto(`http://localhost:${PORT}/?tab=settings&reglage=numeros`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-numeros-accord-reglage] [data-num-toujours]', { timeout: 20000 }).catch(() => {});
        const rg = await pg.evaluate(() => { const e = document.querySelector('[data-numeros-accord-reglage] [data-num-toujours]'); const b = e && e.closest('[data-numeros-accord-reglage]'); return e ? { etat: e.getAttribute('data-num-toujours'), t: (b.textContent || '').replace(/\s+/g, ' ').trim() } : null; });
        const el2 = await pg.$('[data-numeros-accord-reglage]'); if (el2) { try { await el2.scrollIntoViewIfNeeded({ timeout: 800 }); } catch (_) {} }
        await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(CAPTURES, `${nom}-reglage.png`) });
        dit(rg && rg.etat === 'on' && /Donner le N° tout seul/.test(rg.t) && /demande à chaque fois/.test(rg.t), 'Réglages → Numéros : « Donner le N° tout seul » allumé par défaut (« Sinon, VRM te demande à chaque fois »)', JSON.stringify(rg));
      }
      dit(!errs.length, 'aucune erreur d’app', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu\'au bout', String(e && e.message).slice(0, 160)); }
  finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}`);
  console.log(ko ? `\n❌ le N° frappé : ${ko} rouge(s)` : '\n✅ le N° frappé : tout est vert');
  process.exit(ko ? 1 : 0);
})();
