// Banc : eBay › Automatismes › « Publier sur eBay chaque nouvelle annonce Vinted » (9 déc., lot vinted-vers-ebay) — la
// page RENDUE (vrai dist/), données INVENTÉES, 390 px tactile et 1512 px, clair et sombre. Ce qui doit rester vrai (data-*) :
//   · le réglage est ÉTEINT par défaut (data-eauto-moteur="vinted", data-eauto-actif="0") ;
//   · l'allumer DEMANDE (la confirmation dit ce qui va se passer) : « Annuler » ⇒ rien n'est envoyé ; « Allumer » ⇒ UNE
//     requête `autoregler` { vinted: { actif: true } } avec `confirme: true` ;
//   · « + 10 % » ensuite : une requête, sans redemander ; le résumé dit le prix ;
//   · le journal dit la publication (« publiée sur eBay ») et ce qui a été sauté, avec la raison ;
//   · aucun débordement horizontal, cibles ≥ 44 px au doigt, aucune erreur de page ; captures à regarder (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4884 node scripts/bancs/vinted-vers-ebay.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4884;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-vinted-vers-ebay');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {} } }, { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } }];
const ANNONCES = [
  { itemId: '120000000001', titre: 'Nike Dunk Low panda taille 42', prixC: 10000, devise: 'EUR', num: '41', plancherC: 8000, observateurs: 3, photo: '', url: 'https://www.ebay.fr/itm/120000000001' },
  { itemId: '120000000002', titre: 'Salomon XT-6 noir taille 41', prixC: 8500, devise: 'EUR', num: '43', plancherC: 8000, observateurs: 0, photo: '', url: 'https://www.ebay.fr/itm/120000000002' },
  { itemId: '120000000003', titre: 'Asics Gel 1130 argent taille 39 — une annonce au titre très long pour voir la coupe', prixC: 7000, devise: 'EUR', num: '', plancherC: null, observateurs: 2, photo: '', url: 'https://www.ebay.fr/itm/120000000003' },
];
const JOURNAL = [
  { at: Date.now() - 1800000, moteur: 'vinted', vinted: '9003', itemId: '330000000000', num: '43', avantC: 6000, apresC: 6600, plancherC: 4000, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 1900000, moteur: 'vinted', vinted: '9005', num: '44', etat: 'saute', raison: 'sous-plancher', plancherC: 7000, compte: 'principal' },
  { at: Date.now() - 2000000, moteur: 'vinted', etat: 'saute', raison: 'annonces-pas-sues', compte: 'principal' },
  { at: Date.now() - 3600000, moteur: 'baisse', itemId: '120000000009', num: '38', avantC: 9000, apresC: 8100, plancherC: 7000, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 7200000, moteur: 'offres', itemId: '120000000008', num: '36', avantC: 6000, apresC: 5400, pct: 10, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 9000000, moteur: 'relance', itemId: '120000000007', num: '77', etat: 'saute', raison: 'pas-prouvee', compte: 'principal' },
];
const REGLAGES = { baisse: { actif: false, pct: 5, jours: 14 }, offres: { actif: false, pct: 10, heures: 48, periode: 7 }, paliers: { actif: false, preset: 'standard' }, relance: { actif: false, parJour: 3, gratuitSeul: true }, seuil: { actif: false }, vinted: { actif: false, pct: 0, gratuitSeul: true, depuis: null } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);

async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  let reglages = JSON.parse(JSON.stringify(REGLAGES));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ ...r, updated_at: auj.toISOString() })));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: '', pseudo: 'banc_ebay', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'autolire') return j({ ok: true, reglages, dernier: { at: Date.now() - 1800000, gestes: 1 }, journal: JOURNAL, planchers: { etat: 'ok', at: Date.now() - 2 * 3600000, n: 12 }, majoration: 0, annonces: body.annonces ? ANNONCES : null, ...(body.sources ? { sourcesVinted: [{ uid: '111', enLigne: 12, lu: Date.now() - 600000, ailleurs: null }] } : {}) });
    if (body.action === 'autoregler' && body.reglages && body.reglages.vinted && body.reglages.vinted.sources) {
      // (22 déc. soir, ebay-fini) l'interrupteur est PAR COMPTE Vinted : sources { uid: true } ; allumer exige confirme.
      const v = { ...reglages.vinted, sources: { ...(reglages.vinted.sources || {}) } };
      const neufs = Object.entries(body.reglages.vinted.sources).filter(([u, on]) => on && !v.sources[u]);
      if (neufs.length && body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      for (const [u, on] of Object.entries(body.reglages.vinted.sources)) { if (on) v.sources[u] = true; else delete v.sources[u]; }
      v.actif = Object.keys(v.sources).length > 0; reglages = { ...reglages, vinted: v }; return j({ ok: true, reglages, allumes: [] });
    }
    if (body.action === 'autoregler') {
      const avant = reglages; const m = Object.keys(body.reglages || {})[0];
      const apres = { ...reglages, [m]: { ...reglages[m], ...body.reglages[m] } };
      if (!avant[m].actif && apres[m].actif && body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      reglages = apres; return j({ ok: true, reglages, allumes: [] });
    }
    if (body.action === 'masse') return j({ ok: true, op: body.op, faites: (body.lignes || []).length, lignes: (body.lignes || []).map((l) => ({ itemId: l.itemId, ok: true, etat: 'fait' })) });
    if (body.action === 'similaire') return j({ ok: true, brouillon: 'b-sim-1', photos: 1 });
    if (body.action === 'autolancer') return j({ ok: true, bilan: { gestes: 0 } });
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
const lirePage = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-eauto]');
  return { etat: r ? r.getAttribute('data-eauto') : null,
    moteurs: [...document.querySelectorAll('[data-eauto-moteur]')].map((e) => [e.getAttribute('data-eauto-moteur'), e.getAttribute('data-eauto-actif')]),
    plancher: (document.querySelector('[data-eauto-plancher]') || { getAttribute: () => null }).getAttribute('data-eauto-plancher'),
    annonces: document.querySelectorAll('[data-eauto-annonce]').length, journal: document.querySelectorAll('[data-eauto-journal]').length,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-eauto] button, [data-eauto] a, [data-eauto] input, [data-eauto] [role=radio]')]
  .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const x = (e.tagName === 'INPUT' && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44));

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 900 }, false], [{ width: 1512, height: 900 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom, async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-automatismes')));
      await pg.waitForSelector('[data-eauto="pret"]', { timeout: 30000 });
      await pg.waitForTimeout(600);
      const s = await lirePage(pg);
      const vi = () => lirePage(pg).then((x) => (x.moteurs.find(([m]) => m === 'vinted') || [])[1]);
      dit(s.etat === 'pret' && !s.mort, nom + ' : la page est rendue', JSON.stringify(s));
      dit((await vi()) === '0', nom + ' : « Publier sur eBay chaque nouvelle annonce Vinted » est ÉTEINT par défaut', JSON.stringify(s.moteurs));
      dit(s.sw <= s.cw + 1, nom + ' : aucun débordement horizontal', s.sw + ' > ' + s.cw);
      // Un débordement dans un conteneur qui défile ne se voit pas sur la page : chaque groupe doit tenir dans l'écran.
      const bords = await pg.evaluate(() => [...document.querySelectorAll('[data-eauto-groupe]')].map((g) => [g.getAttribute('data-eauto-groupe'), Math.round(g.getBoundingClientRect().left), Math.round(g.getBoundingClientRect().right)]));
      dit(bords.length > 0 && bords.every(([, l, r]) => l >= -1 && r <= vp.width + 1), nom + ' : chaque groupe tient dans la largeur de l’écran', JSON.stringify(bords) + ' · coupables : ' + JSON.stringify(await pg.evaluate((w) => {
        const racine = document.querySelector('[data-eauto]');
        const chaine = []; for (let e = racine; e && chaine.length < 8; e = e.parentElement) chaine.push(e.tagName + '.' + String(e.className || '').slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width));
        const larges = [...racine.querySelectorAll('*')].filter((e) => e.scrollWidth > w - 20 && ![...e.children].some((c) => c.scrollWidth > w - 20));
        return { chaine, larges: larges.slice(0, 6).map((e) => e.tagName + '.' + String(e.className || '').slice(0, 50) + ' «' + String(e.textContent || '').slice(0, 30) + '» ' + e.scrollWidth) };
      }, vp.width)));
      const groupe = pg.locator('[data-efi-sources]');
      await groupe.scrollIntoViewIfNeeded();
      await groupe.screenshot({ path: path.join(CAPT, nom + '-reglage-eteint.png') });
      if (vp.width < 600 && !sombre) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }
      const n0 = envois.filter((x) => x.action === 'autoregler').length;
      await pg.click('[data-efi-source="111"] input[role="switch"], [data-efi-source="111"] [role="switch"]', { force: true });
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      const texte = await pg.locator('.vrm-confirmation').innerText();
      await pg.screenshot({ path: path.join(CAPT, nom + '-confirmation.png') });
      dit(/eBay/.test(texte) && /(plancher|floor|mínimo|minimo|Untergrenze)/i.test(texte) && !/paire|pointure/i.test(texte), nom + ' : la confirmation explique (eBay, le plancher) sans parler de « paire »', texte.slice(0, 240));
      await pg.locator('.vrm-confirmation button', { hasText: /Annuler|Cancel/ }).first().click();
      await pg.waitForTimeout(600);
      dit(envois.filter((x) => x.action === 'autoregler').length === n0 && (await vi()) === '0', nom + ' : « Annuler » ⇒ rien n’est envoyé, le réglage reste éteint', '');
      await pg.click('[data-efi-source="111"] input[role="switch"], [data-efi-source="111"] [role="switch"]', { force: true });
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      await pg.locator('.vrm-confirmation button', { hasText: /Mettre sur eBay|Put on eBay/ }).first().click();
      await pg.waitForTimeout(1200);
      const reg = envois.filter((x) => x.action === 'autoregler');
      const der = reg[reg.length - 1] || {};
      dit(reg.length === n0 + 1 && der.confirme === true && der.reglages && der.reglages.vinted && der.reglages.vinted.sources && der.reglages.vinted.sources['111'] === true && der.reglages.vinted.depuis === undefined && (await vi()) === '1', nom + ' : « Allumer » ⇒ UNE requête avec confirme:true (l’heure d’allumage n’est pas envoyée), le réglage s’allume', JSON.stringify(der));
      await pg.click('[data-eauto-reglages="vinted"] [data-eauto-choix="10"]');
      await pg.waitForTimeout(900);
      const reg2 = envois.filter((x) => x.action === 'autoregler');
      const d2 = reg2[reg2.length - 1] || {};
      const resume = await pg.locator('[data-eauto-moteur="vinted"]').innerText();
      dit(reg2.length === n0 + 2 && d2.reglages.vinted.pct === 10 && !d2.confirme && !(await pg.$('.vrm-confirmation')) && /10/.test(resume), nom + ' : « + 10 % » : une requête, sans redemander ; le résumé le dit', JSON.stringify(d2) + ' | ' + resume.replace(/\s+/g, ' ').slice(0, 120));
      await pg.locator('[data-eauto-groupe="vinted"]').screenshot({ path: path.join(CAPT, nom + '-reglage-allume.png') });
      const jour = await pg.evaluate(() => [...document.querySelectorAll('[data-eauto-journal="vinted"]')].map((e) => [e.getAttribute('data-eauto-etat'), e.innerText.replace(/\s+/g, ' ').trim()]));
      dit(jour.length === 3 && jour[0][0] === 'fait' && /eBay/.test(jour[0][1]) && /43/.test(jour[0][1]) && jour.every(([, t]) => !/eauto\.|undefined|[{}]|^\s*pas publiée/i.test(t)), nom + ' : le journal dit la publication et ce qui a été sauté, avec la raison', JSON.stringify(jour));
      await pg.locator('[data-eauto-groupe="journal"]').screenshot({ path: path.join(CAPT, nom + '-journal.png') });
      await pg.screenshot({ path: path.join(CAPT, nom + '-page.png'), fullPage: true });
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
