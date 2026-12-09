// Banc : eBay › RÉGLAGES DE VENTE (9 déc., lot ebay-reglages-vente) — la page RENDUE (vrai dist/), données INVENTÉES,
// 390 px tactile et 1512 px, clair et sombre. Ce qui doit rester vrai (jugé sur les data-*, §6.5) :
//   · vente à l'étranger : eBay.fr ⇒ « absent », dit, aucun bouton ;
//   · exigences acheteurs : lues ; un interrupteur DEMANDE (Annuler ⇒ rien ; Confirmer ⇒ UNE requête confirme:true) ;
//   · retours : « Appliquer à mes annonces (12) » ⇒ confirmation ⇒ la politique, puis 12 annonces par morceaux de 10,
//     chaque morceau avec le nombre VU (nVu = 12) ;
//   · enchères : la feuille d'une annonce propose une fin à 20 h ; réserve sous le plancher ⇒ bouton éteint, rien envoyé ;
//     « Voir les frais » montre la réserve ; « Mettre aux enchères » ⇒ confirmation ⇒ UNE requête confirme:true avec
//     les frais vus ; une annonce sans plancher ⇒ bouton éteint ;
//   · aucun débordement horizontal, cibles ≥ 44 px au doigt, aucune erreur de page ; captures à regarder (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4884 node scripts/bancs/ebay-reglages-vente.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4884;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-reglages-vente');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {} } }, { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } }];
const TITRES = ['Nike Dunk Low panda taille 42', 'Salomon XT-6 noir taille 41', 'Asics Gel 1130 argent taille 39 — un titre très long pour voir la coupe', 'New Balance 550 blanc vert T43', 'Adidas Samba OG T40', 'Puma Suede rouge T42', 'Vans Old Skool T41', 'Converse 70 Hi T38', 'Reebok Club C T44', 'Nike Air Max 1 T42', 'Asics Kayano 14 T42', 'On Cloud 5 T40'];
const ANNONCES = TITRES.map((t, i) => ({ itemId: String(140000000001 + i), titre: t, prixC: 6000 + i * 500, devise: 'EUR', num: i === 2 ? '' : String(61 + i), plancherC: i === 1 ? null : i === 2 ? null : 5000 + i * 300, photo: '', url: 'https://www.ebay.fr/itm/' + (140000000001 + i) }));
const LECTURE = () => ({ ok: true, international: { etat: 'absent', site: 'EBAY_FR', verifieLe: '2026-12-09' }, exigences: { pays: false, impayes: { actif: false, nombre: null, periode: null } },
  retours: { politiquesActives: true, politiques: [{ id: '6100000001', nom: 'Retours 14 j', acceptes: true, jours: 14, payePar: 'Buyer' }] }, annonces: ANNONCES, nAnnonces: ANNONCES.length, enEuros: true, planchers: 'ok' });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d && !c ? ' — ' + d : '')); };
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
  let exig = { pays: false, impayes: { actif: false, nombre: null, periode: null } };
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
    if (body.action === 'ventelire') return j({ ...LECTURE(), exigences: exig });
    if (body.action === 'venteexigences') { if (body.confirme !== true) return j({ ok: false, reason: 'confirmation' }, 400); exig = { ...exig, ...(body.exigences.pays != null ? { pays: body.exigences.pays } : {}) }; return j({ ok: true, etat: 'fait', exigences: exig }); }
    if (body.action === 'venteretour') return j({ ok: true, politiqueId: '6100000077', cree: true });
    if (body.action === 'venteappliquer') return j({ ok: true, faites: (body.itemIds || []).length, lignes: (body.itemIds || []).map((i) => ({ itemId: i, etat: 'fait' })) });
    if (body.action === 'encherefrais') {
      const d = Date.parse(body.fin) - body.duree * 864e5;
      return j({ ok: true, frais: { totalC: 335, reserveC: body.reserve ? 300 : 0, lignes: [{ nom: 'InsertionFee', c: 35 }, ...(body.reserve ? [{ nom: 'ReserveFee', c: 300 }] : [])] }, num: '61', plancherC: 5000, debut: new Date(d).toISOString(), fin: body.fin, titre: 'x' });
    }
    if (body.action === 'encherelancer') return body.confirme === true ? j({ ok: true, itemId: '140000009999', termine: body.itemId, fin: body.fin }) : j({ ok: false, reason: 'confirmation' }, 400);
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
const lirePage = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-evente]');
  const a = (s, at) => { const e = document.querySelector(s); return e ? e.getAttribute(at) : null; };
  return { etat: r ? r.getAttribute('data-evente') : null, intl: a('[data-evente-intl]', 'data-evente-intl'), pays: a('[data-evente-exig="pays"]', 'data-evente-actif'),
    appliquer: a('[data-evente-appliquer]', 'data-evente-appliquer'), annonces: document.querySelectorAll('[data-evente-annonce]').length,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
const petites = (pg, racine) => pg.evaluate((rc) => [...document.querySelectorAll(`${rc} button, ${rc} a, ${rc} input, ${rc} [role=radio]`)]
  .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const x = (e.tagName === 'INPUT' && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44), racine);
const confirmer = async (pg, motif) => { await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 }); await pg.locator('.vrm-confirmation button', { hasText: motif }).first().click(); await pg.waitForTimeout(900); };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 900 }, false], [{ width: 1512, height: 900 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom, async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-vente')));
      await pg.waitForSelector('[data-evente="pret"]', { timeout: 30000 });
      await pg.waitForTimeout(600);
      const s = await lirePage(pg);
      dit(s.etat === 'pret' && !s.mort, nom + ' : la page est rendue', JSON.stringify(s));
      dit(s.intl === 'absent', nom + ' : vente à l’étranger : le programme d’eBay est dit ABSENT pour eBay.fr', String(s.intl));
      dit(s.pays === '0' && s.appliquer === '12' && s.annonces === 12, nom + ' : exigences lues, « Appliquer à mes annonces (12) », 12 annonces', JSON.stringify(s));
      dit(s.sw <= s.cw + 1, nom + ' : aucun débordement horizontal', s.sw + ' > ' + s.cw);
      await pg.screenshot({ path: path.join(CAPT, nom + '-haut.png'), fullPage: false });
      await pg.screenshot({ path: path.join(CAPT, nom + '-page.png'), fullPage: true });
      if (vp.width < 600 && !sombre) { const p = await petites(pg, '[data-evente]'); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }

      // Exigences : Annuler ⇒ rien ; Confirmer ⇒ UNE requête confirme:true.
      await pg.click('[data-evente-exig="pays"] input[role="switch"], [data-evente-exig="pays"]', { force: true });
      await confirmer(pg, /Annuler|Cancel/);
      dit(!envois.some((x) => x.action === 'venteexigences'), nom + ' : « Annuler » ⇒ aucune exigence envoyée', '');
      await pg.click('[data-evente-exig="pays"] input[role="switch"], [data-evente-exig="pays"]', { force: true });
      await confirmer(pg, /Confirmer|Confirm/);
      const ex = envois.filter((x) => x.action === 'venteexigences');
      dit(ex.length === 1 && ex[0].confirme === true && ex[0].exigences.pays === true && (await lirePage(pg)).pays === '1', nom + ' : « Confirmer » ⇒ UNE requête confirme:true, relue', JSON.stringify(ex));

      // Retours : 30 j, payé par moi ⇒ confirmation ⇒ politique + 2 morceaux (10 + 2), nVu = 12.
      await pg.click('[data-evente-retour="30"]');
      await pg.click('[data-evente-paye="Seller"]');
      await pg.click('[data-evente-appliquer]');
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      await pg.screenshot({ path: path.join(CAPT, nom + '-retours-confirmation.png') });
      await confirmer(pg, /Changer|Change/);
      await pg.waitForTimeout(1200);
      const pol = envois.filter((x) => x.action === 'venteretour'), app = envois.filter((x) => x.action === 'venteappliquer');
      dit(pol.length === 1 && pol[0].retour === '30' && pol[0].payePar === 'Seller' && pol[0].confirme === true, nom + ' : la politique « 30 j, payé par moi » est demandée, confirmée', JSON.stringify(pol));
      dit(app.length === 2 && app[0].itemIds.length === 10 && app[1].itemIds.length === 2 && app.every((x) => x.nVu === 12 && x.politiqueId === '6100000077' && x.confirme === true), nom + ' : 12 annonces en deux morceaux (10 + 2), chacun avec le nombre VU', JSON.stringify(app.map((x) => [x.itemIds.length, x.nVu])));

      // Enchères : la feuille, la fin à 20 h, la réserve sous le plancher, les frais, le lancement.
      await pg.click('[data-evente-annonce="140000000001"]');
      await pg.waitForSelector('[data-evente-feuille]', { timeout: 8000 });
      await pg.waitForTimeout(500);
      const fin = await pg.inputValue('[data-evente-fin]');
      const dep = await pg.inputValue('[data-evente-depart]');
      dit(/T20:00$/.test(fin) && dep === '50', nom + ' : la fin proposée est à 20 h, le départ au plancher (50 €)', fin + ' · ' + dep);
      await pg.fill('[data-evente-reserve]', '45');
      await pg.waitForTimeout(300);
      const eteint = await pg.getAttribute('[data-evente-voir-frais]', 'aria-disabled');
      await pg.click('[data-evente-voir-frais]', { force: true });
      await pg.waitForTimeout(500);
      dit(eteint === 'true' && !envois.some((x) => x.action === 'encherefrais'), nom + ' : réserve 45 € sous le plancher 50 € ⇒ bouton éteint, RIEN envoyé', String(eteint));
      await pg.fill('[data-evente-reserve]', '90');
      await pg.waitForTimeout(300);
      await pg.click('[data-evente-voir-frais]');
      await pg.waitForSelector('[data-evente-frais]', { timeout: 8000 });
      const fees = await pg.evaluate(() => [...document.querySelectorAll('[data-evente-fee]')].map((e) => e.getAttribute('data-evente-fee')));
      dit(fees.includes('ReserveFee'), nom + ' : les frais d’eBay sont montrés AVANT, dont la réserve', JSON.stringify(fees));
      await pg.screenshot({ path: path.join(CAPT, nom + '-enchere-frais.png') });
      await pg.click('[data-evente-lancer]');
      await confirmer(pg, /Lancer|Start/);
      await pg.waitForTimeout(900);
      const la = envois.filter((x) => x.action === 'encherelancer');
      dit(la.length === 1 && la[0].confirme === true && la[0].fraisVusC === 335 && la[0].reserve === '90' && la[0].plancherC === 5000 && /^[0-9A-F]{32}$/.test(la[0].uuid), nom + ' : « Mettre aux enchères » ⇒ UNE requête confirme:true, frais vus, UUID', JSON.stringify(la));
      // Une annonce sans plancher : le bouton reste éteint.
      await pg.click('[data-evente-annonce="140000000002"]');
      await pg.waitForSelector('[data-evente-feuille]', { timeout: 8000 });
      await pg.waitForTimeout(400);
      dit((await pg.getAttribute('[data-evente-voir-frais]', 'aria-disabled')) === 'true', nom + ' : une annonce sans plancher ⇒ « Voir les frais » éteint', '');
      await pg.screenshot({ path: path.join(CAPT, nom + '-sans-plancher.png') });
      if (vp.width < 600 && !sombre) { const p = await petites(pg, '[data-evente-feuille]'); dit(!p.length, nom + ' : la feuille : cibles ≥ 44 px', JSON.stringify(p.slice(0, 6))); }
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
