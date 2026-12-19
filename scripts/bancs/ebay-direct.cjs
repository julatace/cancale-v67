// Banc : Réglages → eBay → « eBay en direct » (4 déc., lot ebay-temps-reel) — la page RENDUE (vrai dist/), données
// INVENTÉES, 390 px tactile et 1512 px, clair et sombre. Jugé sur les data-* (§6.5) :
//   · éteint chez eBay ⇒ data-edirect="eteint", l'interrupteur à 0 ; SON toucher ⇒ UNE requête `directregler`
//     { actif:true, confirme:true }, aucune feuille de confirmation (§2.10), puis l'état RELU ⇒ "actif", les nouvelles
//     reçues listées (vente, offre, question) et l'heure de la dernière ;
//   · le serveur sans clé de signature ⇒ "indispo" : l'interrupteur ne part pas (aucune requête) ;
//   · eBay pas lu (actif:null) ⇒ "inconnu", jamais « allumé », « Réessayer » ; route en panne ⇒ "panne" ;
//   · deux comptes eBay reliés ⇒ deux groupes, chacun SON compte dans la requête ; le principal sous-entendu
//     (sans identité) n'en a pas ;
//   · aucun débordement, cibles ≥ 44 px au doigt, aucune erreur de page ; captures à regarder (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4899 node scripts/bancs/ebay-direct.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4899;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-direct');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const CLE2 = 'abcdefabcdef0123';
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// (11 déc., ebay-incroyable) La vente annoncée « en direct » est AUSSI dans les commandes lues (la vraie forme :
// `ebay_orders` porte `complet` posé par la synchronisation) : l'écran ne peut plus dire « Aucune vente » à côté d'elle.
const iso = (t) => new Date(t).toISOString();
const eur = (v) => ({ value: v, currency: 'EUR' });
const COMMANDE = { orderId: '12-34567-89012', creationDate: iso(Date.now() - 5 * 60000), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  lineItems: [{ sku: 'VRM-12', title: 'Nike Dunk Low panda taille 42', quantity: 1, legacyItemId: '110000000044' }],
  pricingSummary: { total: eur('101.00'), priceSubtotal: eur('95.00') }, paymentSummary: { totalDueSeller: eur('95.00') }, totalMarketplaceFee: eur('12.10') };
const DERNIERS = [
  { sorte: 'vente', id: '12-34567-89012', titre: 'Nike Dunk Low panda taille 42', eur: 95, at: Date.now() - 5 * 60000, retrait: { masquer: 1, retirer: 1 } },
  { sorte: 'offre', id: '5012345678', titre: 'Salomon XT-6 noir taille 41', eur: 70, at: Date.now() - 40 * 60000 },
  { sorte: 'message', id: '2100000001', titre: 'Asics Gel 1130 argent taille 39', eur: null, at: Date.now() - 90 * 60000 },
];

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

// `cas` : { pret, actif, panne, deux, implicite }
const projette = (row, sel) => {
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre, cas) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  const etat = { actif: { principal: cas.actif, [CLE2]: false } };
  const comptes = cas.implicite ? [] : [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'banc_ebay', principal: true, relie: true }, ...(cas.deux ? [{ cle: CLE2, pseudo: 'banc_ebay_deux', principal: false, relie: true }] : [])];
  const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {} } }, { id: 'ebay_comptes', data: { comptes: comptes.map((c) => ({ cle: c.cle, pseudo: c.pseudo, principal: c.principal, ajouteLe: Date.now() - 86400000 })) } },
    { id: 'ebay_listings', data: { items: [], complet: true, capturedAt: Date.now() } },
    { id: 'ebay_orders', data: cas.pasLues ? { orders: [], capturedAt: Date.now() } : { orders: [COMMANDE], complet: true, capturedAt: Date.now() } }];
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    // La vraie forme : le registre est lu PROJETÉ (`select=comptes:data->comptes`, src/App.jsx lireRegistreEbayBrut).
    if (eq && /select=comptes:data->comptes/.test(u)) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ comptes: r.data.comptes })));
    // (11 déc.) La VRAIE forme d'une lecture projetée (`select=orders:data->orders,complet:data->complet…`, lireEbayTous) :
    // sans projection, `ligne.orders` n'existait pas et la commande servie n'était jamais lue (§6.3).
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (eq && sel && !/^(\*|data|id,data)(,|$)/.test(sel)) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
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
    if (/^direct/.test(body.action || '')) envois.push(body);
    const ref = body.compte || 'principal';
    if (body.action === 'status') return j({ ok: true, connected: !cas.implicite, comptes: comptes.map((c) => ({ ...c, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } })) });
    if (body.action === 'directlire') {
      if (cas.panne) return j({ ok: false, reason: 'base', error: 'Je n\'ai pas pu relire VRM.' }, 503);
      const a = etat.actif[ref];
      return j({ ok: true, pret: cas.pret !== false, actif: a, partiel: a === null ? null : false, depuis: a ? Date.now() - 3600000 : null, recuLe: a ? DERNIERS[0].at : null, derniers: a ? DERNIERS : [],
        // (18 déc., ebay-direct-defaut) qui a choisi : le banc sert « vendeur » par défaut (le parcours de SON toucher)
        choix: cas.choix !== undefined ? cas.choix : 'vendeur', essai: cas.essai || null });
    }
    if (body.action === 'directregler') {
      if (body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      etat.actif[ref] = body.actif === true;
      return j({ ok: true, actif: body.actif === true, relu: true });
    }
    return j({ ok: true });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=compte`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-sous-ecran="ebay"]:not([hidden]) [data-ebay-compte-section]', { timeout: 30000 });
  return { ctx, pg, errs, envois };
}
const lire = (pg) => pg.evaluate(() => ({
  groupes: [...document.querySelectorAll('[data-edirect]')].map((e) => ({ etat: e.getAttribute('data-edirect'), compte: e.getAttribute('data-edirect-compte'),
    inter: (e.querySelector('[data-edirect-interrupteur]') || { getAttribute: () => null }).getAttribute('data-edirect-interrupteur'),
    evenements: [...e.querySelectorAll('[data-edirect-evenement]')].map((x) => x.getAttribute('data-edirect-evenement')),
    retrait: (e.querySelector('[data-edirect-evenement="vente"]') || { getAttribute: () => null }).getAttribute('data-edirect-retrait'),
    recu: (e.querySelector('[data-edirect-recu]') || { getAttribute: () => null }).getAttribute('data-edirect-recu'),
    reessayer: !!e.querySelector('[data-edirect-reessayer]') })),
  confirmation: !!document.querySelector('.vrm-confirmation'),
  // (11 déc.) l'écran « eBay relié » : en-tête qui ne colle pas, UN seul Actualiser (le rond), l'argent ne dit pas
  // « aucune vente » à côté d'une vente, pas de « (1) », pas de paragraphe sous « En direct ».
  argent: (document.querySelector('[data-ebay-argent-recu]') || { getAttribute: () => null }).getAttribute('data-ebay-argent-recu'),
  teteColle: [...document.querySelectorAll('[data-sous-ecran="ebay"]:not([hidden]) .ss-tete')].some((e) => getComputedStyle(e).position === 'sticky'),
  actualiser: [...document.querySelectorAll('[data-sous-ecran="ebay"]:not([hidden]) button, [data-sous-ecran="ebay"]:not([hidden]) [role="button"]')]
    .filter((e) => e.getClientRects().length && (/actualiser/i.test(e.innerText || '') || e.hasAttribute('data-ebay-actualiser'))).length,
  parenthese: [...document.querySelectorAll('[data-edirect]')].some((e) => /\(\d+\)/.test(e.innerText)),
  ordre: (() => { const a = document.querySelector('[data-ebay-argent-recu]'), d = document.querySelector('[data-edirect]');
    return a && d ? !!(a.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) : null; })(),
  mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
}));
const attendre = (pg, sel) => pg.waitForSelector(sel, { timeout: 20000 });
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-edirect] button, [data-edirect] input, [data-edirect] label')]
  .filter((e) => e.offsetParent !== null).map((e) => { const x = (e.tagName === 'INPUT' && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44));

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  // 1. Le parcours : éteint ⇒ SON toucher ⇒ allumé, relu.
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 900 }, false], [{ width: 1512, height: 900 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom, async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre, { pret: true, actif: false });
      await attendre(pg, '[data-edirect="eteint"]');
      await pg.locator('[data-edirect]').first().scrollIntoViewIfNeeded();
      let s = await lire(pg);
      dit(s.groupes.length === 1 && s.groupes[0].etat === 'eteint' && s.groupes[0].inter === '0' && !s.mort, nom + ' : éteint chez eBay ⇒ dit éteint, interrupteur à 0', JSON.stringify(s.groupes));
      dit(s.sw <= s.cw + 1, nom + ' : aucun débordement horizontal', s.sw + ' > ' + s.cw);
      await pg.screenshot({ path: path.join(CAPT, nom + '-eteint.png') });
      if (vp.width < 600 && !sombre) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }
      await pg.click('[data-edirect] [data-edirect-rangee]', { force: true });
      await attendre(pg, '[data-edirect="actif"]');
      await pg.waitForTimeout(400);
      s = await lire(pg);
      const reg = envois.filter((x) => x.action === 'directregler');
      dit(reg.length === 1 && reg[0].actif === true && reg[0].confirme === true && !reg[0].compte, nom + ' : SON toucher ⇒ UNE requête directregler {actif:true, confirme:true}', JSON.stringify(reg));
      dit(!s.confirmation, nom + ' : aucune feuille de confirmation (rien ne se vend)');
      dit(s.groupes[0].etat === 'actif' && s.groupes[0].inter === '1' && s.groupes[0].recu === '1' && JSON.stringify(s.groupes[0].evenements) === '["vente","offre","message"]', nom + ' : relu ⇒ allumé, dernière nouvelle et les 3 nouvelles listées', JSON.stringify(s.groupes[0]));
      dit(envois.filter((x) => x.action === 'directlire').length >= 2, nom + ' : l\'état est RELU après le geste');
      dit(s.groupes[0].retrait === '2', nom + ' : la vente dit ce qu\'elle a fait partir (masquée sur Vinted, retirée de Leboncoin)', String(s.groupes[0].retrait));
      dit(s.argent !== null && s.argent !== 'aucune', nom + ' : une vente lue ⇒ jamais « Aucune vente eBay »', String(s.argent));
      dit(s.argent === '82.90', nom + ' : la commande lue en entier ⇒ l’argent reçu (95 € − 12,10 € de frais = 82,90 €)', String(s.argent));
      dit(!s.teteColle, nom + ' : l\'en-tête « eBay relié » ne colle pas (rien ne passe dessous)');
      dit(s.actualiser === 1, nom + ' : UN seul « Actualiser » (le rond de l\'en-tête)', String(s.actualiser));
      dit(!s.parenthese, nom + ' : aucun « (1) » dans « En direct »');
      dit(s.ordre === true, nom + ' : l\'argent avant l\'état technique (« En direct » en bas)', String(s.ordre));
      await pg.locator('[data-edirect]').first().scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPT, nom + '-actif.png') });
      await pg.screenshot({ path: path.join(CAPT, nom + '-page.png'), fullPage: true });
      await pg.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(CAPT, nom + '-haut.png') });
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  // 2. Les états où l'on ne peut pas promettre.
  const vp = { width: 390, height: 844 };
  await essaie('indispo', async () => {
    const { ctx, pg, envois } = await ouvrir(b, vp, false, { pret: false, actif: false });
    await pg.waitForSelector('[data-edirect="indispo"]', { state: 'attached', timeout: 20000 });
    await pg.waitForTimeout(700);
    const s = await lire(pg);
    // (11 déc.) pas servi ⇒ AUCUN groupe, aucun interrupteur (il ne ferait rien) ; rien envoyé.
    const vu = await pg.evaluate(() => [...document.querySelectorAll('[data-edirect-rangee], [data-edirect-interrupteur]')].filter((e) => e.getClientRects().length).length);
    dit(s.groupes[0].etat === 'indispo' && s.groupes[0].inter === null && vu === 0 && !envois.some((x) => x.action === 'directregler'), 'indispo : clé absente sur le serveur ⇒ aucun groupe ni interrupteur, rien envoyé', JSON.stringify({ vu, envois }));
    await pg.screenshot({ path: path.join(CAPT, '390-indispo.png') });
    await ctx.close();
  });
  // (18 déc., ebay-direct-defaut) Allumé PAR DÉFAUT : personne n'a choisi ⇒ « VRM l'allume dans l'heure » ; un essai raté ⇒
  // « nouvel essai » ; allumé par VRM ⇒ « Allumé par VRM », l'interrupteur reste à SON toucher.
  for (const [nom, cas0, attendu, texte] of [
    ['defaut-bientot', { pret: true, actif: false, choix: null }, 'eteint', /VRM l'allume dans l'heure/],
    ['defaut-essai', { pret: true, actif: false, choix: null, essai: { at: Date.now(), raison: 'refus' } }, 'eteint', /nouvel essai dans l'heure/],
    ['defaut-auto', { pret: true, actif: true, choix: 'auto' }, 'actif', /Allumé par VRM/],
  ]) {
    await essaie(nom, async () => {
      const { ctx, pg } = await ouvrir(b, vp, nom === 'defaut-auto', cas0);
      await attendre(pg, `[data-edirect="${attendu}"]`);
      await pg.locator('[data-edirect]').first().scrollIntoViewIfNeeded();
      const t = await pg.evaluate(() => { const e = document.querySelector('[data-edirect]'); return { choix: e.getAttribute('data-edirect-choix'), texte: e.innerText, inter: (e.querySelector('[data-edirect-interrupteur]') || { getAttribute: () => null }).getAttribute('data-edirect-interrupteur') }; });
      dit(texte.test(t.texte) && t.choix === (cas0.choix || '') && t.inter === (attendu === 'actif' ? '1' : '0'), nom + ' : la ligne dit ce que VRM fait (allumé par défaut)', JSON.stringify(t).slice(0, 200));
      await pg.screenshot({ path: path.join(CAPT, '390-' + nom + '.png') });
      await ctx.close();
    });
  }
  await essaie('pas-lues', async () => {
    const { ctx, pg } = await ouvrir(b, vp, true, { pret: true, actif: true, pasLues: true });
    await attendre(pg, '[data-ebay-argent-recu]');
    const s = await lire(pg);
    dit(s.argent === 'pas-lues', 'pas-lues : commandes pas lues en entier ⇒ « pas encore lues », jamais « Aucune vente »', String(s.argent));
    await pg.screenshot({ path: path.join(CAPT, '390-sombre-pas-lues.png') });
    await ctx.close();
  });
  await essaie('inconnu', async () => {
    const { ctx, pg, envois } = await ouvrir(b, vp, false, { pret: true, actif: null });
    await attendre(pg, '[data-edirect="inconnu"]');
    const s = await lire(pg);
    dit(s.groupes[0].inter === '0' && s.groupes[0].reessayer && !envois.some((x) => x.action === 'directregler'), 'inconnu : eBay pas lu ⇒ jamais « allumé », « Réessayer » proposé', JSON.stringify(s.groupes));
    await ctx.close();
  });
  await essaie('panne', async () => {
    const { ctx, pg } = await ouvrir(b, vp, false, { panne: true });
    await attendre(pg, '[data-edirect="panne"]');
    const s = await lire(pg);
    dit(s.groupes[0].reessayer && s.groupes[0].inter === '0', 'panne : la route a échoué ⇒ dit, « Réessayer »', JSON.stringify(s.groupes));
    await pg.locator('[data-edirect]').first().scrollIntoViewIfNeeded();
    await pg.screenshot({ path: path.join(CAPT, '390-panne.png') });
    await ctx.close();
  });
  await essaie('deux', async () => {
    const { ctx, pg, envois } = await ouvrir(b, { width: 1512, height: 900 }, false, { pret: true, actif: true, deux: true });
    await attendre(pg, `[data-edirect-compte="${CLE2}"][data-edirect="eteint"]`);
    let s = await lire(pg);
    dit(s.groupes.length === 2 && s.groupes[0].compte === 'principal' && s.groupes[0].etat === 'actif', 'deux comptes : deux groupes, chacun SON état', JSON.stringify(s.groupes.map((g) => [g.compte, g.etat])));
    await pg.click(`[data-edirect-compte="${CLE2}"] [data-edirect-rangee]`, { force: true });
    await attendre(pg, `[data-edirect-compte="${CLE2}"][data-edirect="actif"]`);
    const reg = envois.filter((x) => x.action === 'directregler');
    dit(reg.length === 1 && reg[0].compte === CLE2, 'deux comptes : le geste porte SON compte', JSON.stringify(reg));
    await ctx.close();
  });
  await essaie('implicite', async () => {
    const { ctx, pg, envois } = await ouvrir(b, vp, false, { implicite: true });
    await pg.waitForTimeout(2500);
    const s = await lire(pg);
    dit(s.groupes.length === 0 && !envois.length, 'aucun compte eBay relié ⇒ aucun groupe, aucune requête', JSON.stringify(s.groupes));
    await ctx.close();
  });
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
