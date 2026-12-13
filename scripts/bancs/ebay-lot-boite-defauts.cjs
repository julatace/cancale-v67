// BANC de rendu — eBay : vendre un lot, boîte et accessoires, défauts (9 déc., ebay-lot-boite-defauts).
//   node scripts/bancs/ebay-lot-boite-defauts.cjs   (après `npm run build` ; captures dans SHOTS, sinon un dossier temporaire)
// Le vrai `dist/` dans Chromium, à 390 px tactile et 1512 px, clair ET sombre. Données INVENTÉES (trois articles qui ne
// sont pas des chaussures), eBay simulé (forme de `pubinfo` = `lireAspects`). On exige :
//   LB1 « Vendre un lot » : SES touchers choisissent les N°401 et 403 (pas la 402, même titre) ; « Préparer le lot (2) » ;
//       le titre « Lot de 2 articles », les photos de CHAQUE article ;
//   LB2 le plancher = somme des prix mini (30 + 25 = 55,00 €), et « sous ce plancher » à 50 € ;
//   LB3 boîte cochée et un défaut (texte + SA photo) rangés par N° (`vrm_ebay_details`), rien d'autre ;
//   LB4 « Vérifier » envoie le lot (401, 403), le bloc des défauts EN TÊTE de la description (photo 3 = la place de 401-2
//       dans l'annonce, photos en alternance 401-1, 403-1, 401-2…), ConditionDescription, la
//       boîte dite pour la N°401 seule, et aucune caractéristique « Boîte d'origine » (la 403 ne l'a pas cochée) ;
//   LB5 « Publier » DEMANDE (la confirmation nomme N°401 et N°403) ; « Annuler » ⇒ rien ne part ; « Oui » ⇒ UN publish ;
//   LB6 cibles ≥ 44 px au doigt (390), aucun débordement de côté, aucune erreur de page, aucun « paire » à l'écran.
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-eblot-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4351;
srv.listen(PORT);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const NUMS = {
  '111': { numero: '401', title: 'Veste en jean bleue M', photo: 'https://img.example/401-1.jpg', numberedAt: Date.now(), min: '30' },
  '112': { numero: '402', title: 'Veste en jean bleue M', photo: 'https://img.example/402-1.jpg', numberedAt: Date.now(), min: '28' },
  '113': { numero: '403', title: 'Sac à main cuir noir', photo: 'https://img.example/403-1.jpg', numberedAt: Date.now(), min: '25' },
};
const DETAILS = {
  '111': { description: 'Veste', photos: ['https://img.example/401-1.jpg', 'https://img.example/401-2.jpg', 'https://img.example/401-3.jpg'] },
  '112': { description: 'Veste', photos: ['https://img.example/402-1.jpg'] },
  '113': { description: 'Sac', photos: ['https://img.example/403-1.jpg', 'https://img.example/403-2.jpg'] },
};
const ACCOUNTS = [{ vinted_user_id: 'u1', login: 'moi' }];
const it = (id, prix) => ({ id, is_closed: false, nPhotos: 2, status: 'Très bon état', price: { amount: String(prix), currency_code: 'EUR' } });
const LISTINGS = { data: { capturedAt: new Date().toISOString(), payload: { items: [it('111', 45), it('112', 45), it('113', 40)] } } };
const LIGNES = { ebay_comptes: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] }, ebay_listings: { items: [], capturedAt: new Date().toISOString(), complet: true } };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
let envois = [];

async function page(b, largeur, sombre) {
  const pg = await b.newPage({ viewport: { width: largeur, height: largeur < 500 ? 1600 : 1100 }, locale: 'fr-FR', hasTouch: largeur < 500, isMobile: largeur < 500, colorScheme: sombre ? 'dark' : 'light' });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([nums, sombre]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['401', '402', '403'])); localStorage.setItem('vinted_dark', JSON.stringify(sombre)); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); localStorage.setItem('vrm_je_vends', JSON.stringify({ vu: true, categories: ['vetements', 'sacs'] })); } catch (_) {} }, [NUMS, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const t = r.request().resourceType(); if (t === 'image') return r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); if (t === 'media' || t === 'font') return r.abort(); return r.continue(); });
  await pg.route('**/rest/v1/**', (route) => { const u = metaVersData(route.request().url()); const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(u, DETAILS));
    if (/id=eq\.harvest_u1_listings/.test(u)) return j([LISTINGS]);
    const ids = Object.keys(LIGNES).filter((id) => { const m = /[?&]id=([^&]+)/.exec(u); if (!m) return false; const f = decodeURIComponent(m[1]);
      return f.startsWith('eq.') ? f.slice(3) === id : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(id) : f.startsWith('like.') ? new RegExp('^' + f.slice(5).replace(/[%*]/g, '.*') + '$').test(id) : false; });
    if (ids.length) {
      const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1]; const cols = sel ? decodeURIComponent(sel).split(',') : ['data'];
      return j(ids.map((id) => { const o = {}; for (const c of cols) { const [al, ex] = c.includes(':') ? c.split(':') : [c, c];
        if (ex === 'id') o[al] = id; else if (ex === 'owner') o[al] = null; else if (ex === 'data') o[al] = LIGNES[id];
        else { const k = ex.replace(/^data->>?/, ''); o[al] = LIGNES[id][k] === undefined ? null : LIGNES[id][k]; } } return o; }));
    }
    return j([]); });
  await pg.route('**/api/**', (r2) => /mode=demarrage/.test(r2.request().url()) ? r2.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }) : r2.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await pg.route('**/api/ebay**', (route) => { const req = route.request(); const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true });
    if (body.action === 'pubverify') return j({ ok: true, fees: '0.00', frais: { total: 0, parNom: { ListingFee: 0 } }, avertissements: [] });
    if (body.action === 'publish') return j({ ok: true, itemId: '146000000777', url: 'https://www.ebay.fr/itm/146000000777', sku: 'VRM-LOT-401-403', compte: '' });
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: '57988', suggeree: { categoryId: '57988', categoryName: 'Lots de vêtements' } },
      categories: [{ categoryId: '57988', categoryName: 'Lots de vêtements' }], conditions: [{ id: '1000', label: 'Neuf' }, { id: '3000', label: "D'occasion" }],
      attributs: [
        { nom: 'Marque', requis: true, recommande: false, multi: false, mode: 'FREE_TEXT', longueurMax: 65, valeurs: [], complete: true },
        { nom: "Boîte d'origine", requis: false, recommande: true, multi: false, mode: 'SELECTION_ONLY', longueurMax: 65, valeurs: ['Oui', 'Non'], complete: true },
      ], attributsObligatoires: ['Marque'] });
    return j({ ok: true }); });
  return { pg, errs };
}
const cibles = (pg, sel) => pg.$$eval(sel, (l) => l.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 30) }; }).filter((x) => x.h < 44 || x.w < 44));

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const LARGEURS = process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 1512];
  for (const largeur of LARGEURS) for (const sombre of [false, true]) {
    const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
    envois = [];
    const { pg, errs } = await page(b, largeur, sombre);
    await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-eg-ecran]', { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const puce = await pg.$('[data-fp-site="ebay"]');
    const filtreTt = await pg.$('[data-tt-filtre="site"]');
    if (filtreTt) { await filtreTt.click(); await pg.waitForTimeout(400); await pg.getByText('eBay', { exact: true }).last().click().catch(() => {}); }
    else if (puce) await puce.click();
    else { const f = await pg.$('[data-eg-filtre]'); if (f) { await f.click(); await pg.waitForTimeout(400); await pg.getByText('eBay', { exact: true }).last().click().catch(() => {}); } }
    await pg.waitForTimeout(600);
    const act = await pg.$('[data-eg-actions]'); if (act && !(await pg.$('[data-eg-ecran-site="ebay"]'))) { await act.click(); await pg.waitForTimeout(600); const av = await pg.$('[data-eg-avance]'); if (av) { await av.click(); await pg.waitForTimeout(600); } }
    const ecran = await pg.waitForSelector('[data-eg-ecran-site="ebay"]', { timeout: 8000 }).catch(() => null);
    if (ecran) await ecran.click();
    await pg.waitForSelector('[data-poster="ebay"]', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const ouvrir = await pg.$('[data-poster="ebay"]');
    if (ouvrir) await ouvrir.click();
    // ── LB1 : le lot, par SES touchers ──
    const lotBtn = await pg.waitForSelector('[data-ebay-vendre-lot]', { timeout: 15000 }).catch(() => null);
    dit(!!lotBtn, `${nom} · « Vendre un lot » est proposé`);
    if (lotBtn) await lotBtn.click();
    await pg.waitForSelector('[data-ebay-lot-article="401"]', { timeout: 8000 }).catch(() => {});
    await pg.click('[data-ebay-lot-article="401"]').catch(() => {});
    await pg.click('[data-ebay-lot-article="403"]').catch(() => {});
    await pg.waitForTimeout(200);
    const choix = await pg.$$eval('[data-ebay-lot-article][data-choisi="1"]', (l) => l.map((x) => x.getAttribute('data-ebay-lot-article')).sort());
    dit(choix.join() === '401,403', `${nom} · SES touchers : N°401 et 403 choisis, pas la 402 (même titre)`, choix.join());
    const choixEl = await pg.$('[data-ebay-lot-choix]');
    if (choixEl) { await choixEl.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(SHOTS, `lot-choix-${nom}.png`) }); }
    if (largeur < 500) { const petits = await cibles(pg, '[data-ebay-lot-choix] button'); dit(!petits.length, `${nom} · cibles du choix ≥ 44 px`, JSON.stringify(petits.slice(0, 3))); }
    await pg.click('[data-ebay-lot-preparer]').catch(() => {});
    const lot = await pg.waitForSelector('[data-ebay-lot]', { timeout: 5000 }).catch(() => null);
    const titreVal = await pg.$eval('input[maxlength="80"]', (x) => x.value).catch(() => '');
    const nPh = await pg.$eval('[data-ebay-photos-n]', (x) => x.getAttribute('data-ebay-photos-n')).catch(() => '');
    dit(!!lot && (await lot.getAttribute('data-ebay-lot')) === '401,403' && titreVal === 'Lot de 2 articles' && nPh === '5', `${nom} · lot préparé : N°401,403, « Lot de 2 articles », 5 photos (de chaque article)`, `${titreVal} · ${nPh}`);
    // La catégorie d'abord (le prix se pose après, comme lui).
    const trouver = pg.getByRole('button', { name: 'Trouver la catégorie eBay' });
    if (await trouver.count()) { await trouver.scrollIntoViewIfNeeded().catch(() => {}); await trouver.click().catch(() => {}); }
    await pg.waitForSelector('[data-ebay-aspect="requis"]', { timeout: 15000 }).catch(() => {});
    const marque = await pg.$('[data-ebay-aspect="requis"]:has(label:text("Marque")) input');
    if (marque) await marque.fill('Diverses');
    // ── LB2 : le plancher ──
    const prix = pg.locator('input[placeholder="ex. 74"]').first();
    await prix.fill('50').catch(() => {});
    await pg.waitForTimeout(200);
    const pl = await pg.$('[data-ebay-lot-plancher]');
    const plT = pl ? await pl.innerText() : '';
    dit(!!pl && (await pl.getAttribute('data-ebay-lot-plancher')) === '5500' && /55,00/.test(plT) && (await pl.getAttribute('data-sous')) === '1', `${nom} · plancher 55,00 € (30 + 25), « sous ce plancher » à 50 €`, plT.replace(/\s+/g, ' '));
    await prix.fill('80').catch(() => {});
    // ── LB3 : boîte + défaut pour la N°401 ──
    const d401 = '[data-ebay-details="401"]';
    await pg.click(`${d401} [data-ebay-acc="boite"] input`).catch(() => {});
    await pg.click(`${d401} [data-ebay-defaut-ajouter]`).catch(() => {});
    await pg.fill(`${d401} [data-ebay-defaut-texte="0"]`, 'Petite tache au col').catch(() => {});
    await pg.click(`${d401} [data-ebay-defaut-photo="0"]`).catch(() => {});
    await pg.click(`${d401} [data-ebay-defaut-photo-choix="2"]`).catch(() => {});
    await pg.waitForTimeout(2000);
    const reg = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_ebay_details') || '{}'); } catch (_) { return {}; } });
    const r401 = reg['401'] || {};
    dit(r401.acc && r401.acc.boite === true && Object.keys(r401.acc).length === 1 && r401.defauts && r401.defauts.length === 1 && r401.defauts[0].texte === 'Petite tache au col' && r401.defauts[0].photo === 'https://img.example/401-2.jpg' && !reg['403'], `${nom} · rangé par N° : boîte + « Petite tache au col » (photo 401-2), rien pour la 403`, JSON.stringify(reg).slice(0, 200));
    const det = await pg.$('[data-ebay-details="401"]');
    if (det) { await det.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(SHOTS, `defauts-${nom}.png`) }); }
    const deborde = await pg.$$eval('[data-ebay-details]', (l) => l.flatMap((d) => { const R = d.parentElement.getBoundingClientRect(); return [...d.querySelectorAll('*')].filter((x) => x.offsetParent && x.getBoundingClientRect().right > R.right + 1).map((x) => x.tagName + ':' + (x.textContent || '').trim().slice(0, 20)); }));
    dit(!deborde.length, `${nom} · cases et défauts tiennent dans leur bloc (rien ne dépasse à droite)`, deborde.slice(0, 3).join(' | '));
    if (largeur < 500) { const petits = await cibles(pg, '[data-ebay-details] button, [data-ebay-details] label'); dit(!petits.length, `${nom} · cibles des cases et défauts ≥ 44 px`, JSON.stringify(petits.slice(0, 3))); }
    // ── LB4 : Vérifier ──
    await pg.waitForTimeout(200);
    const verif = pg.getByRole('button', { name: /^Vérifier/ }).first();
    if (await verif.count()) { await verif.scrollIntoViewIfNeeded().catch(() => {}); await verif.click().catch(() => {}); await pg.waitForTimeout(800); }
    const v = envois.filter((x) => x.action === 'pubverify').pop();
    const vi = (v && v.item) || {};
    const desc = String(vi.description || '');
    dit(JSON.stringify(vi.lot) === '["401","403"]' && !vi.numero && String(vi.quantity) === '1', `${nom} · « Vérifier » envoie le lot 401, 403 (aucun N° seul), quantité 1`, JSON.stringify({ lot: vi.lot, numero: vi.numero, q: vi.quantity }));
    dit(desc.indexOf('Défauts') >= 0 && desc.indexOf('Défauts') < desc.indexOf('Ce lot contient') && /N°401 : Petite tache au col \(photo 3\)/.test(desc) && /N°401 — Veste en jean bleue M · Fourni avec : Boîte d'origine\./.test(desc) && /<li>N°403 — Sac à main cuir noir<\/li>/.test(desc), `${nom} · description : défauts EN TÊTE, chaque N°, boîte dite pour la 401 seule`, desc.slice(0, 160));
    dit(vi.conditionDescription === 'Défauts : N°401 : Petite tache au col (photo 3)' && !(vi.aspects && vi.aspects["Boîte d'origine"]), `${nom} · ConditionDescription = ses mots ; pas de « Boîte d'origine : Oui » (la 403 ne l'a pas)`, String(vi.conditionDescription));
    // ── LB5 : Publier DEMANDE ──
    const pub = pg.getByRole('button', { name: /^Publier/ }).last();
    const avantPub = envois.filter((x) => x.action === 'publish').length;
    if (await pub.count()) { await pub.scrollIntoViewIfNeeded().catch(() => {}); await pub.click().catch(() => {}); }
    // (11 déc., lot ebay-publier) Le RÉCAPITULATIF remplace la confirmation : sa ligne « Lot » nomme les N° vendus
    // ensemble ; sa croix le ferme sans rien publier ; son « Publier » publie le lot.
    const conf = await pg.waitForSelector('[data-ebay-recap="pret"]', { timeout: 12000 }).catch(() => null);
    const confT = conf ? await pg.$eval('[data-ebay-recap-ligne="lot"]', (e) => e.innerText).catch(() => '') : '';
    dit(!!conf && /N°401, N°403/.test(confT), `${nom} · le récapitulatif nomme N°401 et N°403, vendus ensemble`, confT.replace(/\s+/g, ' '));
    if (conf) await pg.screenshot({ path: path.join(SHOTS, `confirmation-${nom}.png`) });
    await pg.locator('[data-ebay-recap] .n-feuille-croix').first().click().catch(() => {});
    await pg.waitForTimeout(400);
    dit(envois.filter((x) => x.action === 'publish').length === avantPub, `${nom} · fermer le récapitulatif ⇒ rien n'est publié`);
    await pg.click('[data-publier-ebay="1"]').catch(() => {});
    await pg.click('[data-ebay-recap-publier="1"]', { timeout: 12000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const pubs = envois.filter((x) => x.action === 'publish');
    dit(pubs.length === avantPub + 1 && pubs[pubs.length - 1].confirme === true && JSON.stringify(pubs[pubs.length - 1].item.lot) === '["401","403"]', `${nom} · « Oui » ⇒ UN publish confirmé du lot`, String(pubs.length - avantPub));
    // ── LB6 ──
    const deb = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    dit(deb <= 1, `${nom} · aucun débordement de côté`, String(deb));
    const texte = await pg.evaluate(() => document.body.innerText);
    dit(!/\bpaires?\b|pointure/i.test(texte), `${nom} · aucun « paire » ni « pointure » à l'écran`);
    dit(errs.length === 0, `${nom} · aucune erreur de page`, errs.slice(0, 1).join(''));
    await pg.close();
  }
  console.log('\nCaptures : ' + SHOTS);
  console.log(ko ? `\n${ko} contrôle(s) non conforme(s).` : '\n✅ ebay-lot-boite-defauts : tout est vert.');
  await b.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
