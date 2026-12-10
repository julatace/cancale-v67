// Banc : eBay → Promotion → « La pub rapporte-t-elle ? » (9 déc., lot ebay-instantane) — la page RENDUE (vrai dist/),
// données INVENTÉES, 390 px tactile et 1512 px, clair et sombre. Jugé sur les data-* (§6.5) :
//   · le rapport lu ⇒ ventes amenées 3, frais 13, bénéfice 25 (reçu 55 − achat 30 du N°17, par SON lien), « 1 sur 3 » ;
//     l'annonce sans prix d'achat ⇒ « — » + manque « achat » ; la remboursée ⇒ « averifier » ; frais sans annonce dits ;
//   · « Arrêter » ⇒ la confirmation d'abord ; « Annuler » ⇒ RIEN envoyé ; confirmé ⇒ UNE requête pubarreter
//     { campaignId, confirme:true } puis le rapport RELU ;
//   · Finances refusée ⇒ « — » et « Réessayer », jamais un 0 ;
//   · aucun débordement, cibles ≥ 44 px au doigt, aucune erreur de page ; captures à regarder (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4898 node scripts/bancs/ebay-pub.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4898;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-pub');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const I1 = '110012340001', I2 = '110012340002', I3 = '110012340003', I4 = '110012340004';
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const ligneA = (o) => ({ titre: '', sku: '', campagne: 'C1', campagneNom: 'Baskets automne', campagneStatut: 'RUNNING', taux: 6, statut: 'ACTIVE', sponsorisee: true, ventes: 0, sures: 0, pub: 0, recu: null, recuSur: 0, aVerifier: 0, commandes: [], ...o });
const RAPPORT = { ok: true, complet: true, depuis: new Date(Date.now() - 90 * 86400000).toISOString(), titresLus: true, devise: 'EUR', autreDevise: 0,
  campagnes: [{ id: 'C1', nom: 'Baskets automne', statut: 'RUNNING', taux: 6 }, { id: 'C2', nom: 'Anciennes paires', statut: 'PAUSED', taux: 4 }],
  sansAnnonce: { n: 1, total: 2 },
  annonces: [
    ligneA({ listingId: I1, titre: 'Nike Dunk Low gris taille 42', sku: 'VRM-17', ventes: 1, sures: 1, pub: 5, recu: 55, recuSur: 1, commandes: ['01-00001-00001'] }),
    ligneA({ listingId: I3, titre: 'Asics Gel-Kayano 14 argent taille 43 édition très longue pour voir', sku: 'VRM-19', ventes: 1, sures: 1, pub: 5, recu: 69, recuSur: 1, commandes: ['01-00003-00003'] }),
    ligneA({ listingId: I2, titre: 'Nike Dunk Low gris taille 42', sku: 'VRM-18', ventes: 1, aVerifier: 1, pub: 3, commandes: ['01-00002-00002'] }),
    ligneA({ listingId: I4, titre: 'New Balance 990v6 gris 41', sku: 'VRM-20', campagne: 'C2', campagneNom: 'Anciennes paires', campagneStatut: 'PAUSED', taux: 4 }),
  ] };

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

async function ouvrir(b, vp, sombre, cas = {}) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  // Le N° de l'annonce I1 est SON lien (« N° donné par VRM », par l'identifiant d'annonce) ; le prix d'achat est celui de CE N°.
  const liens = { [I1]: { numero: '17', propre: true }, [I2]: { numero: '18', propre: true }, [I3]: { numero: '19', propre: true } };
  const achats = { 17: 30, 18: 20 };
  const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {}, vrm_ebay_liens: liens, vinted_buyprice_by_num: achats } },
    { id: 'ebay_comptes', data: { comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'banc_ebay', principal: true, ajouteLe: Date.now() - 86400000 }] } },
    { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } }];
  await pg.addInitScript((o) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', o.s ? 'true' : 'false');
    localStorage.setItem('vrm_ebay_liens', JSON.stringify(o.liens)); localStorage.setItem('vinted_buyprice_by_num', JSON.stringify(o.achats)); } catch (_) {} }, { s: !!sombre, liens, achats });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && /select=comptes:data->comptes/.test(u)) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ comptes: r.data.comptes })));
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ ...r, updated_at: auj.toISOString() })));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map((r) => ({ ...r, updated_at: auj.toISOString() }))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    if (/^pub/.test(body.action || '')) envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'banc_ebay', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'pubrapport') return cas.refus ? j({ ok: false, reason: 'scope', error: 'eBay n\'a pas autorisé VRM à lire tes frais de pub eBay. Reconnecte ton compte eBay pour donner ce droit.' }) : j(RAPPORT);
    if (body.action === 'pubarreter') return body.confirme === true ? j({ ok: true, statut: 'PAUSED', relu: true }) : j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
    if (body.action === 'promotion') return j({ ok: true, campagnes: [{ id: 'C1', nom: 'Baskets automne', taux: 6 }], promues: [], annonces: [] });
    if (body.action === 'remises') return j({ ok: true, remises: [], annonces: [] });
    return j({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=promo`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-pub-etat]', { timeout: 30000 });
  return { ctx, pg, errs, envois };
}
const lire = (pg) => pg.evaluate(() => {
  const a = (s, n) => { const e = document.querySelector(s); return e ? e.getAttribute(n) : null; };
  return {
    etat: a('[data-pub-etat]', 'data-pub-etat'), ventes: a('[data-pub-ventes]', 'data-pub-ventes'), frais: a('[data-pub-frais]', 'data-pub-frais'),
    benefice: a('[data-pub-benefice]', 'data-pub-benefice'), connues: a('[data-pub-connues]', 'data-pub-connues'), sansAnnonce: a('[data-pub-sansannonce]', 'data-pub-sansannonce'),
    annonces: [...document.querySelectorAll('[data-pub-annonce]')].map((e) => [e.getAttribute('data-pub-annonce'), e.getAttribute('data-pub-benef'), e.getAttribute('data-pub-manque')]),
    arreter: [...document.querySelectorAll('[data-pub-arreter]')].map((e) => e.getAttribute('data-pub-arreter')),
    reessayer: !!document.querySelector('[data-pub-reessayer]'), confirmation: !!document.querySelector('.vrm-confirmation, [role="alertdialog"]'),
    texte: (document.querySelector('[data-pub-etat]') || { innerText: '' }).innerText,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-pub-etat] button, [data-pub-annonces] button, [data-pub-campagnes] button, [data-pub-reessayer]')]
  .filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44));

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 900 }, false], [{ width: 1512, height: 900 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom, async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await pg.waitForSelector('[data-pub-etat="lu"]', { timeout: 20000 });
      await pg.waitForTimeout(500);
      let s = await lire(pg);
      dit(s.ventes === '3' && s.frais === '13' && !s.mort, nom + ' : 3 ventes amenées par la pub, 13 € de frais', JSON.stringify({ v: s.ventes, f: s.frais }));
      dit(s.benefice === '25' && s.connues === '1', nom + ' : bénéfice 25 € (reçu 55 − achat 30 du N°17, par SON lien), 1 vente connue', JSON.stringify({ b: s.benefice, c: s.connues }));
      const parId = Object.fromEntries(s.annonces.map(([id, bn, m]) => [id, [bn, m]]));
      dit(parId[I1] && parId[I1][0] === '25' && parId[I3] && parId[I3][0] === '' && parId[I3][1] === 'achat' && parId[I2] && parId[I2][1] === 'averifier' && parId[I4] && parId[I4][1] === 'aucune',
        nom + ' : par annonce — 25 € ; « — » sans prix d\'achat ; remboursée à vérifier ; sans vente', JSON.stringify(s.annonces));
      dit(s.sansAnnonce === '1' && /1 sur 3|1 of 3/.test(s.texte), nom + ' : frais sans annonce dits, couverture « 1 sur 3 »', JSON.stringify({ s: s.sansAnnonce, t: s.texte.slice(0, 200) }));
      dit(JSON.stringify(s.arreter) === '["C1"]', nom + ' : seule la campagne EN COURS se propose à l\'arrêt', JSON.stringify(s.arreter));
      dit(s.sw <= s.cw + 1, nom + ' : aucun débordement horizontal', s.sw + ' > ' + s.cw);
      if (vp.width < 600 && !sombre) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }
      await pg.locator('[data-pub-etat]').first().scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPT, nom + '-rapport.png') });
      await pg.screenshot({ path: path.join(CAPT, nom + '-page.png'), fullPage: true });
      if (vp.width < 600 && !sombre) {
        await pg.click('[data-pub-arreter="C1"]');
        await pg.waitForTimeout(600);
        s = await lire(pg);
        await pg.screenshot({ path: path.join(CAPT, nom + '-confirmation.png') });
        dit(s.confirmation && !envois.some((x) => x.action === 'pubarreter'), nom + ' : « Arrêter » ⇒ la confirmation d\'abord, rien envoyé', JSON.stringify(envois));
        await pg.getByRole('button', { name: 'Annuler' }).last().click();
        await pg.waitForTimeout(500);
        dit(!envois.some((x) => x.action === 'pubarreter'), nom + ' : « Annuler » ⇒ RIEN envoyé');
        await pg.click('[data-pub-arreter="C1"]');
        await pg.waitForTimeout(500);
        await pg.getByRole('button', { name: 'Arrêter la campagne' }).last().click();
        await pg.waitForSelector('[data-pub-message]', { timeout: 15000 }).catch(() => null);
        await pg.screenshot({ path: path.join(CAPT, nom + '-apres-arret.png') });
        dit(!!(await pg.$('[data-pub-message]')), nom + ' : le résultat de l\'arrêt est dit (relu chez eBay)', await pg.evaluate(() => document.body.innerText.slice(-300)));
        const ar = envois.filter((x) => x.action === 'pubarreter');
        dit(ar.length === 1 && ar[0].campaignId === 'C1' && ar[0].confirme === true, nom + ' : confirmé ⇒ UNE requête pubarreter { C1, confirme:true }', JSON.stringify(ar));
        dit(envois.filter((x) => x.action === 'pubrapport').length >= 2, nom + ' : le rapport est RELU après l\'arrêt');
      }
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await essaie('refus', async () => {
    const { ctx, pg } = await ouvrir(b, { width: 390, height: 844 }, false, { refus: true });
    await pg.waitForSelector('[data-pub-etat="panne"]', { timeout: 20000 });
    const s = await lire(pg);
    dit(s.reessayer && s.ventes == null && !/0,00|0 €/.test(s.texte), 'refus : Finances refusée ⇒ « — » et « Réessayer », jamais un 0', JSON.stringify(s.texte.slice(0, 200)));
    await pg.locator('[data-pub-etat]').first().scrollIntoViewIfNeeded();
    await pg.screenshot({ path: path.join(CAPT, '390-refus.png') });
    await ctx.close();
  });
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
