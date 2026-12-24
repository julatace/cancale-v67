// Banc : eBAY « DE OUF » À L'ÉCRAN (9 déc.) — Vendre en Europe · Soldes · Authenticité garantie. Données INVENTÉES, dans
// la forme que rend la VRAIE route (`europeprep`, `europeverif`, `europepublier`, `soldesapercu`, `remises`,
// `poserremise`, `retirerremise`, `authenticite` : api/ebay.js, exécutée par scripts/audit-ebay-europe.cjs).
// Il rend eBay → Promotion et eBay → Ventes à 390 (tactile) et 1512 px, clair et sombre, et juge les `data-*` et ce
// qui PART vers `/api/ebay` :
//   · Europe : seules les annonces en euros avec un N° sont proposées ; (23 déc.) eBay.co.uk au prix en LIVRES saisi par
//     lui (rien sans saisie, jamais converti), SA règle par pays sur eBay.de (+10 % ⇒ 132 €), jamais eBay.com ; chaque site dit
//     son état et son geste (politique absente, port offert…) ; la traduction passe par le traducteur du NAVIGATEUR
//     (absent ⇒ dit) ; « Annuler » n'envoie rien ; la confirmation dit le prix, « l'acheteur » paie le port, « une
//     vente sur un site retire les autres » ; ce qui part : le prix VU, `confirme:true`, aucun champ de port ;
//   · Soldes : les paires sans plancher ou qui passeraient dessous sont EXCLUES et dites, jamais envoyées ; rien sans
//     SA case ; la confirmation montre les chiffres ; `vus` = les prix soldés vus ; l'arrêt part en UN toucher ;
//   · Authenticité : « Garantie » seulement sur la réponse d'eBay ; le parcours de la commande est LU ;
//   · aucun débordement, aucune erreur de page.
//        BANC_PORT=6823 SHOT=/tmp/x node scripts/bancs/ebay-europe-ecran.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 6823;
const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const A1 = '110000000001', A2 = '110000000002', A3 = '110000000003';
const ORDRE = { orderId: '12-77777-88888', creationDate: auj.toISOString(), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', buyer: { username: 'acheteur_de' },
  pricingSummary: { total: { value: '240.00', currency: 'EUR' } }, totalDueSeller: { value: '240.00', currency: 'EUR' }, totalMarketplaceFee: { value: '24.00', currency: 'EUR' },
  lineItems: [{ lineItemId: '9001', legacyItemId: A1, sku: 'VRM-12', title: 'Nike Dunk Low Panda 42 essai', quantity: 1, lineItemFulfillmentStatus: 'FULFILLED',
    lineItemCost: { value: '240.00', currency: 'EUR' }, program: { authenticityVerification: { status: 'PENDING' } } }] };
const rows = [
  { id: 'main', data: {} },
  { id: 'ebay_comptes', data: { comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'paire_perso', principal: true }] } },
  { id: 'ebay_listings', data: { capturedAt: Date.now(), items: [
    { itemId: A1, sku: 'VRM-12', title: 'Nike Dunk Low Panda 42 essai', price: '120.0', currency: 'EUR' },
    { itemId: A2, sku: 'VRM-B7', title: 'Asics Gel-1130 argent 41 essai', price: '95.0', currency: 'EUR' },
    { itemId: A3, sku: '', title: 'Annonce sans numéro essai', price: '60.0', currency: 'EUR' }] } },
  { id: 'ebay_orders', data: { orders: [ORDRE], capturedAt: Date.now() } },
];
const PREP = { ok: true, source: { itemId: A1, titre: 'Nike Dunk Low Panda 42 essai', description: 'Très bon état, boîte d’origine.', prixC: 12000, devise: 'EUR', num: '12', sku: 'VRM-12', site: 'FR', langue: 'fr', photo: '', categorie: 'Baskets' },
  sites: [
    { site: 'DE', nom: 'eBay.de', langue: 'de', devise: 'EUR', regle: { mode: 'meme' }, prixC: 12000, etat: 'pret', politique: { id: '600000001', nom: 'Versand DE' }, politiques: [{ id: '600000001', nom: 'Versand DE' }, { id: '600000002', nom: 'Versand schnell' }], aspects: [{ nom: 'Marke', requis: true, valeur: 'Nike', depuis: 'Marque' }, { nom: 'EU-Schuhgröße', requis: true, valeur: '42', depuis: 'Pointure EU' }, { nom: 'Farbe', requis: false, valeur: '', depuis: '' }] },
    { site: 'IT', nom: 'eBay.it', langue: 'it', etat: 'politique-absente', politique: null, aspects: null },
    { site: 'ES', nom: 'eBay.es', langue: 'es', etat: 'port-offert', politique: null, aspects: null },
    { site: 'GB', nom: 'eBay.co.uk', langue: 'en', devise: 'GBP', regle: { mode: 'saisi' }, prixC: null, prixRaison: 'a-saisir', etat: 'pret', politique: { id: '600000004', nom: 'Postage buyer' }, politiques: [{ id: '600000004', nom: 'Postage buyer' }], aspects: [{ nom: 'Brand', requis: true, valeur: 'Nike', depuis: 'Marque' }] }] };
const APERCU = (pct) => ({ ok: true, pct, lignes: [
  { itemId: A1, titre: 'Nike Dunk Low Panda 42 essai', photo: '', num: '12', prixC: 12000, apresC: Math.floor(12000 * (100 - pct) / 100), plancherC: 8000, plancherDe: 'mini', ok: true, aConfirmer: false, raison: '' },
  { itemId: A2, titre: 'Asics Gel-1130 argent 41 essai', photo: '', num: 'B7', prixC: 9500, apresC: Math.floor(9500 * (100 - pct) / 100), plancherC: 9000, plancherDe: 'achat', ok: false, aConfirmer: false, raison: 'sous-plancher' },
  { itemId: A3, titre: 'Annonce sans numéro essai', photo: '', num: '', prixC: 6000, apresC: Math.floor(6000 * (100 - pct) / 100), plancherC: null, plancherDe: null, ok: false, aConfirmer: false, raison: 'sans-plancher' }] });
let envois = [], ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 180)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, { sombre, traducteur }) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([s, t]) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {}
    // Le traducteur intégré du navigateur, simulé (l'API Translator de Chrome) — ou ABSENT.
    if (t) window.Translator = { availability: async () => 'available', create: async (o) => ({ translate: async (x) => '[' + o.targetLanguage + '] ' + x, destroy() {} }) };
    else { try { delete window.Translator; } catch (_) {} window.Translator = undefined; }
  }, [sombre, traducteur]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString() });
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (24 déc.) eBay est fermé à tous : le banc joue le propriétaire (sites ouverts)
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    const a = body.action;
    envois.push(body);
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'paire_perso', principal: true, relie: true, site: 'FR' }] });
    if (a === 'europeprep') return j(PREP);
    if (a === 'europeverif') return j({ ok: true, site: body.site, fraisC: 0, prixC: body.prixVuC, politique: 'Versand DE' });
    if (a === 'europepublier') return body.confirme === true ? j({ ok: true, site: body.site, itemId: body.site === 'GB' ? '120000000078' : '120000000077', url: body.site === 'GB' ? 'https://www.ebay.co.uk/itm/120000000078' : 'https://www.ebay.de/itm/120000000077', sku: 'VRM-12', prixC: body.prixVuC, devise: body.site === 'GB' ? 'GBP' : 'EUR', range: true }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (a === 'remises') return j({ ok: true, remises: [{ id: 'PROMO123', nom: 'VRM soldes', etat: 'RUNNING', type: 'periode', debut: auj.toISOString(), fin: new Date(Date.now() + 5 * 86400000).toISOString() }] });
    if (a === 'soldesapercu') return j(APERCU(Number(body.pct)));
    if (a === 'poserremise') return j({ ok: true, id: 'PROMO456', type: 'periode', fin: body.fin, n: (body.listingIds || []).length });
    if (a === 'retirerremise') return j({ ok: true });
    if (a === 'authenticite') return j({ ok: true, site: 'FR', etats: { [A1]: true, [A2]: false, [A3]: null } });
    if (a === 'promotion') return j({ ok: true, campagnes: [], promues: [], annonces: [] });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const dialogue = (pg) => pg.locator('div[style*="z-index: 2000"]');
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const section = async (pg, s) => { await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=${s}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1500); };
const SHOT = process.env.SHOT;
const capture = async (pg, nom) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await pg.screenshot({ path: path.join(SHOT, nom + '.png'), fullPage: false }); } };
const capteEl = async (pg, sel, nom) => { if (SHOT) { const el = await pg.$(sel); if (el) { await el.scrollIntoViewIfNeeded(); await pg.waitForTimeout(200); await capture(pg, nom); } } };
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const VUES = [[{ width: 390, height: 844 }, false, false], [{ width: 1512, height: 950 }, true, true], [{ width: 390, height: 844 }, true, true], [{ width: 1512, height: 950 }, false, false], [{ width: 360, height: 780 }, false, true]];   // (23 déc.) + Samsung 360×780
    for (const [vp, sombre, traducteur] of VUES.filter((_, i) => !process.env.BANC_VUES || process.env.BANC_VUES.split(',').includes(String(i)))) {
      const tag = vp.width + (sombre ? '-sombre' : '-clair');
      console.log(`── ${tag}${traducteur ? ' · traducteur' : ' · sans traducteur'}`);
      envois = [];
      const { ctx, pg, errs } = await ouvrir(b, vp, { sombre, traducteur });
      await essaie('Vendre en Europe', async () => {
        await section(pg, 'promo');
        await pg.waitForSelector('[data-europe-annonce]', { timeout: 15000 });
        const ids = await pg.$$eval('[data-europe-annonce]', (l) => l.map((e) => e.getAttribute('data-europe-annonce')));
        dit(ids.length === 2 && !ids.includes(A3), 'seules les annonces avec un N° sont proposées (sans N° : pas d’identité, pas de retrait ailleurs)', ids.join(','));
        await capteEl(pg, '[data-europe]', 'europe-liste-' + tag);
        await pg.click(`[data-europe-annonce="${A1}"]`);
        await pg.waitForSelector('[data-europe-site="DE"]', { timeout: 10000 });
        const etats = await pg.$$eval('[data-europe-site]', (l) => l.map((e) => e.getAttribute('data-europe-site') + ':' + e.getAttribute('data-europe-etat')));
        dit(etats.join(',') === 'DE:pret,IT:politique-absente,ES:port-offert,GB:pret', 'chaque site dit son état (politique absente, port offert…) ; eBay.co.uk proposé', etats.join(','));
        const txt = await pg.$eval('[data-europe]', (e) => e.innerText);
        dit(!/ebay\.com\b|USD|\$/i.test(txt), 'jamais eBay.com ni de dollar', '');
        dit(/Prix à poser/.test(await pg.$eval('[data-europe-site="GB"]', (e) => e.innerText)), 'eBay.co.uk : « Prix à poser » (aucun prix en livres proposé)');
        dit(/politique d’expédition/.test(txt) && /l’acheteur paie/.test(txt), 'le geste est dit : créer une politique, en choisir une où l’acheteur paie');
        await capteEl(pg, '[data-europe]', 'europe-sites-' + tag);
        await pg.click('[data-europe-preparer="DE"]');
        await pg.waitForSelector('[data-europe-feuille="DE"]', { timeout: 8000 });
        const trad = await pg.$eval('[data-europe-trad]', (e) => e.getAttribute('data-europe-trad'));
        if (!traducteur) {
          dit(trad === 'absent' && /traduis à la main/.test(await pg.$eval('[data-europe-trad]', (e) => e.innerText)), 'sans traducteur dans le navigateur : c’est dit, il traduit à la main', trad);
        } else {
          await pg.click('[data-europe-traduire="DE"]'); await pg.waitForTimeout(400);
          const t = await pg.$eval('[data-europe-titre="DE"]', (e) => e.value);
          dit(t.startsWith('[de] ') && t.length <= 80, 'la traduction vient du traducteur DU NAVIGATEUR (aucun service), le titre reste ≤ 80', t);
          dit(!envois.some((x) => /tradu|translate|ai/i.test(String(x.action))), 'aucun appel serveur pour traduire');
        }
        const asp = await pg.$$eval('[data-europe-aspect]', (l) => l.map((e) => e.getAttribute('data-europe-aspect') + '=' + e.value));
        dit(asp.includes('Marke=Nike') && asp.includes('EU-Schuhgröße=42'), 'les caractéristiques du site sont pré-remplies depuis l’annonce française', asp.join(' · '));
        // (23 déc.) SA règle pour l'Allemagne : +10 % ⇒ 132,00 €, recalculé à l'écran avec la règle du serveur.
        await pg.click('[data-europe-mode="pourcent"]'); await pg.fill('[data-europe-ecart="DE"]', '10'); await pg.waitForTimeout(200);
        dit(await pg.$eval('[data-europe-prix="DE"]', (e) => e.getAttribute('data-europe-prix-c')) === '13200', 'règle +10 % : 132,00 € affichés', await pg.$eval('[data-europe-prix-final]', (e) => e.innerText));
        await pg.fill('[data-europe-ecart="DE"]', 'dix'); await pg.waitForTimeout(150);
        dit(await pg.$eval('[data-europe-publier="DE"]', (e) => e.disabled || e.getAttribute('aria-disabled') === 'true'), 'un écart illisible : « Publier » éteint (rien deviné)');
        await pg.fill('[data-europe-ecart="DE"]', '10'); await pg.waitForTimeout(150);
        if ((await pg.$$('[data-europe-politique="DE"] option')).length === 2) await pg.selectOption('[data-europe-politique="DE"]', '600000002');
        await capture(pg, 'europe-prix-de-' + tag);
        await pg.click('[data-europe-verifier="DE"]'); await pg.waitForTimeout(500);
        dit(await pg.$eval('[data-europe-frais]', (e) => e.getAttribute('data-europe-frais')) === '0', 'vérifier : les frais d’insertion dits par eBay');
        await capture(pg, 'europe-feuille-' + tag);
        const avant = envois.filter((x) => x.action === 'europepublier').length;
        await pg.click('[data-europe-publier="DE"]');
        await dialogue(pg).getByRole('button', { name: 'Annuler' }).waitFor({ timeout: 5000 });
        const conf = (await dialogue(pg).innerText()).replace(/\s+/g, ' ');
        dit(/132,00\s*€/.test(conf) && /payé par l’acheteur/.test(conf) && /retire les autres/.test(conf) && !/gratuit/i.test(conf), 'la confirmation dit SON prix (132 €), que l’acheteur paie le port, qu’une vente retire les autres', conf.slice(0, 220));
        await capture(pg, 'europe-confirmation-' + tag);
        await dialogue(pg).getByRole('button', { name: 'Annuler' }).click(); await pg.waitForTimeout(400);
        dit(envois.filter((x) => x.action === 'europepublier').length === avant, '« Annuler » : rien n’est publié');
        await pg.click('[data-europe-publier="DE"]');
        await dialogue(pg).getByRole('button', { name: 'Publier', exact: true }).click({ timeout: 5000 }); await pg.waitForTimeout(800);
        const e = envois.filter((x) => x.action === 'europepublier').pop() || {};
        dit(e.confirme === true && e.site === 'DE' && e.itemId === A1 && e.prixVuC === 13200 && e.regle && e.regle.mode === 'pourcent' && e.regle.valeur === 10 && e.politiqueId === '600000002', 'publier : SON toucher, le prix VU (132 €), SA règle et SA politique (le serveur refait tout)', JSON.stringify({ c: e.confirme, s: e.site, p: e.prixVuC, r: e.regle, pol: e.politiqueId }));
        dit(!Object.keys(e).some((k) => /ship|port|livraison|label|etiquette|free|prix$/i.test(k)), 'aucun champ de port, d’étiquette ou de livraison gratuite ne part du navigateur', Object.keys(e).join(','));
        dit(await pg.$eval('[data-europe-site="DE"]', (x) => x.getAttribute('data-europe-etat')) === 'deja', 'après : eBay.de « en ligne », avec son lien');
        // eBay.co.uk : SON prix en livres, rien sans saisie.
        await pg.click('[data-europe-preparer="GB"]'); await pg.waitForSelector('[data-europe-feuille="GB"]', { timeout: 8000 });
        dit(await pg.$eval('[data-europe-publier="GB"]', (e) => e.disabled || e.getAttribute('aria-disabled') === 'true') && (await pg.$eval('[data-europe-prix="GB"]', (e) => e.innerText)).includes('Pose ton prix en livres'), 'eBay.co.uk sans saisie : « Publier » éteint, « Pose ton prix en livres »');
        await pg.fill('[data-europe-livres="GB"]', '105'); await pg.waitForTimeout(150);
        const fin = await pg.$eval('[data-europe-prix-final]', (e) => e.innerText);
        dit(/£/.test(fin) && /105/.test(fin) && !/€/.test(fin), 'son prix s’affiche en livres, tel quel (105 £), aucun euro calculé', fin);
        await capture(pg, 'europe-prix-gb-' + tag);
        await pg.click('[data-europe-publier="GB"]');
        await dialogue(pg).getByRole('button', { name: 'Publier', exact: true }).click({ timeout: 5000 }); await pg.waitForTimeout(800);
        const g = envois.filter((x) => x.action === 'europepublier').pop() || {};
        dit(g.site === 'GB' && g.prixSaisiC === 10500 && g.prixVuC === 10500 && !g.regle, 'ce qui part pour eBay.co.uk : 10 500 pence saisis, aucune règle de conversion', JSON.stringify({ s: g.site, ps: g.prixSaisiC, p: g.prixVuC, r: g.regle }));
      });
      await essaie('Soldes', async () => {
        await pg.waitForSelector('[data-soldes-encours="PROMO123"]', { timeout: 10000 });
        await pg.fill('[data-soldes-pct]', '20');
        await pg.click('[data-soldes-voir]');
        await pg.waitForSelector(`[data-soldes-ligne="${A1}"]`, { timeout: 8000 });
        const ex = await pg.$$eval('[data-soldes-exclue]', (l) => l.map((e) => e.getAttribute('data-soldes-exclue') + ':' + e.getAttribute('data-soldes-raison')));
        dit(ex.join(',') === `${A2}:sous-plancher,${A3}:sans-plancher`, 'sous le plancher ou sans plancher : EXCLUES, chacune dite', ex.join(','));
        const exTxt = await pg.$eval(`[data-soldes-exclue="${A2}"]`, (e) => e.innerText);
        dit(/90,00\s*€/.test(exTxt), 'l’exclusion nomme le plancher', exTxt.replace(/\s+/g, ' '));
        dit(await pg.$(`[data-soldes-exclue] input[type=checkbox]`) == null, 'une paire exclue n’a pas de case : elle ne peut pas partir');
        dit(await pg.$eval('[data-soldes-poser]', (e) => e.getAttribute('data-soldes-poser')) === '0', 'rien de coché d’office');
        await capteEl(pg, '[data-soldes]', 'soldes-' + tag);
        await pg.click(`[data-soldes-ligne="${A1}"] input[type=checkbox]`);
        await pg.click('[data-soldes-poser] button, button[data-soldes-poser]');
        await dialogue(pg).getByRole('button', { name: 'Solder' }).waitFor({ timeout: 5000 });
        const conf = (await dialogue(pg).innerText()).replace(/\s+/g, ' ');
        dit(/120,00\s*€\s*→\s*96,00\s*€/.test(conf) && /−20\s*%/.test(conf) && /7 jours/.test(conf) && /plancher/.test(conf), 'la confirmation montre les chiffres (120 € → 96 €, −20 %, 7 jours, le plancher)', conf.slice(0, 200));
        await capture(pg, 'soldes-confirmation-' + tag);
        await dialogue(pg).getByRole('button', { name: 'Solder' }).click(); await pg.waitForTimeout(700);
        const p = envois.filter((x) => x.action === 'poserremise').pop() || {};
        dit(p.confirme === true && JSON.stringify(p.listingIds) === JSON.stringify([A1]) && p.remise === 20 && p.vus && p.vus[A1] === 9600 && p.type === 'periode', 'ce qui part : SA sélection seule, −20 %, le prix soldé vu (le serveur relit tout)', JSON.stringify({ l: p.listingIds, r: p.remise, v: p.vus }));
        dit(!(p.listingIds || []).includes(A2) && !(p.listingIds || []).includes(A3), 'aucune paire exclue n’est envoyée');
        const avant = envois.length;
        await pg.click('[data-soldes-arreter="PROMO123"]'); await pg.waitForTimeout(600);
        const r = envois.slice(avant).find((x) => x.action === 'retirerremise') || {};
        dit(r.id === 'PROMO123' && r.confirme === true && (await dialogue(pg).count()) === 0, 'arrêter : UN toucher, sans confirmation', JSON.stringify(r));
      });
      await essaie('Authenticité', async () => {
        await pg.click('[data-ag-lire]'); await pg.waitForTimeout(700);
        const e = await pg.$$eval('[data-ag-annonce]', (l) => l.map((x) => x.getAttribute('data-ag-annonce') + ':' + x.getAttribute('data-ag-etat')));
        dit(e.includes(A1 + ':garantie') && e.includes(A2 + ':non') && e.includes(A3 + ':pas-su'), '« Garantie » seulement sur la réponse d’eBay ; pas su reste pas su', e.join(','));
        dit((await pg.$$('[data-ag-badge]')).length === 1, 'un seul badge, sur l’annonce qu’eBay a dite garantie');
        const a = envois.filter((x) => x.action === 'authenticite').pop() || {};
        dit(Array.isArray(a.itemIds) && a.itemIds.length === 3 && a.itemIds[0] === A1, 'les annonces lues : les siennes, la plus chère d’abord', JSON.stringify(a.itemIds));
        await capteEl(pg, '[data-ag]', 'authenticite-' + tag);
      });
      dit((await deborde(pg)) <= 1, 'aucun débordement horizontal (Promotion)');
      await essaie('Parcours de la commande', async () => {
        await section(pg, 'ventes');
        await pg.waitForTimeout(1500);
        const toutes = pg.getByText('Toutes', { exact: true }).last(); if (await toutes.count()) { await toutes.click(); await pg.waitForTimeout(1200); }
        await capture(pg, 'ventes-' + tag);
        // La commande s'ouvre d'un toucher sur sa ligne (le tableau des ventes, toutes plateformes) : son détail porte le parcours.
        await pg.getByText('Nike Dunk Low Panda 42 essai').first().click({ timeout: 15000 }); await pg.waitForTimeout(1500);
        await capture(pg, 'fiche-' + tag);
        await pg.waitForSelector('[data-ag-parcours]', { timeout: 8000 });
        const et = await pg.$$eval('[data-ag-etape]', (l) => l.map((x) => x.getAttribute('data-ag-etape') + ':' + x.getAttribute('data-ag-etape-etat')));
        dit(et.join(',') === 'vendue:fait,envoyee:fait,verifiee:encours,acheteur:attente', 'le parcours LU : vendue → envoyée → vérification en cours → acheteur à venir', et.join(','));
        await capteEl(pg, '[data-ag-parcours]', 'parcours-' + tag);
        dit((await deborde(pg)) <= 1, 'aucun débordement horizontal (Ventes)');
      });
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ eBay Europe à l’écran : ${ko} rouge(s)` : '\n✅ eBay Europe à l’écran : sites, traduction, soldes au plancher, authenticité, chaque geste sur son toucher');
  process.exit(ko ? 1 : 0);
})();
