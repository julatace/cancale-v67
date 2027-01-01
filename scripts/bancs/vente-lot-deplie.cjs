// Banc : UNE VENTE EN LOT, DÉPLIÉE EN SES ARTICLES (29 déc., lot vente-lot — « décomposer le lot … relier à 2 numéros »).
// Ventes (Vinted), au téléphone (390 px tactile) et sur ordinateur (1512 px). Données INVENTÉES.
// Il juge la RÈGLE (data-* et nombres rendus) :
//   A. la vignette du lot = la pile de photos (2, « +N » au-delà) ;
//   A'. (1er janv. 2027, Julien : « ça doit prendre la taille d'une vente classique ») la rangée d'un lot n'est pas plus haute qu'une vente d'un
//      seul article, dans À expédier ET Terminées ; deux photos côte à côte qui se recouvrent ; ses deux articles lisibles, rien à déplier ;
//   B. SA fiche porte le détail : N°237 et N°273 par identifiant d'annonce, prix affiché, part du lot au prorata
//      (34,30 € + 27,70 € = 62,00 €) ; le prix de la ligne (le CA) reste 62 € ;
//   C. un prix affiché pas lu ⇒ jamais une part inventée ; un article sans fiche ⇒ « N° — » + SON clic pour poser le N° ;
//   D. aucun débordement, aucune erreur d'app.
// Lancer : npm run build && BANC_PORT=46xx SHOTS=<dossier> node scripts/bancs/vente-lot-deplie.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4627);
const SHOTS = process.env.SHOTS || '';

const maintenant = new Date(2026, 10, 11, 15, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `https://images1.vinted.net/t/b${id % 4}/x.jpg` } });
const VENTES = [
  vente(8001, 'Lot 2 articles', 62, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8002, 'Lot 3 articles', 90, 'Le paiement a été validé', il(1, 10), 'needs_action'),
  vente(8003, 'Adidas Samba vert taille 41', 45, 'Le paiement a été validé', il(1, 12), 'needs_action'),
  vente(8011, 'Lot 2 articles', 70, 'Commande finalisée', il(9, 11), 'completed'),
  vente(8012, 'Adidas Samba gris taille 42', 40, 'Commande finalisée', il(10, 11), 'completed'),
];
const art = (id, title, prix, size) => ({ id, title, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, size_title: size, photos: [{ url: `https://images1.vinted.net/t/b${id % 4}/a${id}.jpg` }] });
const txn = (id, items, extra = {}) => ({ id: `harvest_${A}_txn_${id}`, data: { capturedAt: maintenant.toISOString(), payload: { transaction: { id, item_id: items[0].id, items_count: items.length, status: extra.status || 230, status_title: extra.st || 'Le paiement a été validé', status_updated_at: il(0).toISOString(), order: { items } } } } });
const FICHES = {
  6101: { numero: '237', buyPrice: '20', title: 'Adidas Samba blanc et argenté', size: '36' },
  6102: { numero: '273', buyPrice: '18', title: 'Adidas Samba beige/Leopard', size: '35,5' },
  6201: { numero: '301', buyPrice: '15', title: 'Nike Dunk Low', size: '40' },
};
const cap = maintenant.toISOString();
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  txn(8001, [art(6101, 'Adidas Samba blanc et argenté taille 36', 52, '36'), art(6102, 'Adidas Samba beige/Leopard Taille 35,5', 42, '35,5')]),
  // 8002 : trois articles, un prix pas lu, un sans fiche (même titre qu'un autre : jamais deviné), une photo absente.
  txn(8003, [art(6301, 'Adidas Samba vert taille 41', 45, '41')]), txn(8012, [art(6302, 'Adidas Samba gris taille 42', 40, '42')], { status: 450, st: 'Commande finalisée' }),
  txn(8011, [art(6401, 'Adidas Gazelle bleu', 40, '39'), art(6402, 'Puma Suede noir', 35, '40')], { status: 450, st: 'Commande finalisée' }),
  txn(8002, [art(6201, 'Nike Dunk Low', 30, '40'), art(6202, 'Nike Dunk Low', null, '40'), { ...art(6203, 'New Balance 550', 25, '41'), photos: [] }]),
];
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'boutique_banc', domain: 'www.vinted.fr', updated_at: cap }];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#d9d4cc', '#c9ced6', '#e2ddd4', '#cfd6cf'][k % 4]}"/><path d="M70 250 C90 190 150 180 190 200 C230 220 280 205 320 230 C345 245 340 280 300 282 L90 282 C70 282 62 268 70 250 Z" fill="rgba(30,34,40,.55)"/></svg>`;


const ouvrir = async (b, vp) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((f) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(f)); } catch (_) {} }, FICHES);
  await pg.route(/^https?:\/\/[^/]*vinted\.net\//i, (r) => { const m = /\/b(\d+)\//.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(m ? Number(m[1]) : 0) }); });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1|[^/]*vinted\.net)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    // ⚠️ La vraie forme de la lecture des lots : `id=in.(…)` + projection (jamais `select=data`).
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { if (/[?&]select=data(&|$)/.test(u)) lectureLourde.push(u); const ids = dans[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  await pg.locator('[data-lot-pile]').first().waitFor({ timeout: 30000 }).catch(async (e) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'echec-ouverture.png') }); console.log('URL', pg.url(), 'erreurs', errs.join(' | ').slice(0, 300)); throw e; });
  await pg.waitForTimeout(800);
  return { ctx, pg, errs };
};
const lectureLourde = [];
const RANG = (tx) => `[data-vn-rang="v:${tx}"], [data-toutes-id="${tx}"]`;
const rangee = (pg, tx) => pg.evaluate((sel) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, vw = window.innerWidth;
  const row = [...document.querySelectorAll(sel)].filter(vis)[0]; if (!row) return null;
  const b = (e) => { const r = e.getBoundingClientRect(); return { g: r.left, d: r.right, h: r.top, b: r.bottom }; }, pile = row.querySelector('[data-lot-pile]');
  const ph = pile ? [...pile.querySelectorAll('[data-lot-pile-photo]')].map(b).sort((x, y) => x.g - y.g) : [], R = b(row);
  const f = row.querySelector('.n-vn-il-bloc, .n-vn-il'), fb = f ? b(f) : null;
  const textes = [...row.querySelectorAll('[data-lot-art-titre], .vrm-lot-deux-n, .n-v3-ligne-valeur, .n-vn-a-generer, .n-v4-ech')].filter(vis).map(b);
  const croise = (x, y) => Math.min(x.d, y.d) - Math.max(x.g, y.g) > 1 && Math.min(x.b, y.b) - Math.max(x.h, y.h) > 2;
  const arts = [...row.querySelectorAll('[data-lot-deux] [data-lot-art]')].filter(vis), val = row.querySelector('.n-v3-ligne-valeur');
  return { h: Math.round(R.b - R.h), pile: pile && pile.getAttribute('data-lot-pile'), plus: pile && pile.getAttribute('data-lot-pile-plus'), photos: pile ? [...pile.querySelectorAll('[data-lot-pile-photo]')].map((x) => x.getAttribute('data-lot-pile-photo')).join('') : '',
    cote: ph.length === 2 && ph[1].g > ph[0].g + 8 && ph[1].g < ph[0].d && Math.abs(ph[0].h - ph[1].h) < 1, arts: arts.map((a) => a.getAttribute('data-lot-art-num')).join(), nums: (row.querySelector('[data-lot-nums]') || { getAttribute: () => null }).getAttribute('data-lot-nums'),
    lisible: arts.map((a) => Math.round(a.querySelector('[data-lot-art-titre]').getBoundingClientRect().width)), prix: row.getAttribute('data-vn-prix') || (val ? val.innerText : ''),
    sousBouton: fb ? textes.filter((t) => croise(t, fb)).length : 0, surPrix: val ? arts.filter((a) => [...a.children].some((c) => croise(b(c), b(val)))).length : 0, deplier: !!row.querySelector('[data-lot-voir], .vrm-lot-liste'),
    hors: [...row.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).length, deb: document.documentElement.scrollWidth - vw };
}, RANG(tx));
const fiche = (pg) => pg.evaluate(() => { const c = [...document.querySelectorAll('[data-fl-colis]')].filter((e) => e.getClientRects().length)[0]; if (!c) return null;
  return { arts: [...c.querySelectorAll('li[data-lot-art]')].map((li) => ({ item: li.getAttribute('data-lot-art'), num: li.getAttribute('data-lot-art-num'), part: li.querySelector('[data-fl-prix]').getAttribute('data-fl-prix'), affiche: (li.querySelector('[data-fl-affiche]') || { getAttribute: () => '' }).getAttribute('data-fl-affiche'), relier: !!li.querySelector('[data-lot-relier]') })), deb: document.documentElement.scrollWidth - innerWidth }; });
const ouvrirFiche = async (pg, tx) => { const r = pg.locator(RANG(tx)).filter({ visible: true }).first(); await r.scrollIntoViewIfNeeded(); await r.click({ position: { x: 130, y: 16 }, force: true }); await pg.locator('[data-fl-colis]').filter({ visible: true }).first().waitFor({ timeout: 15000 }); await pg.waitForTimeout(500); };
const photo = (pg, nom) => (SHOTS ? pg.screenshot({ path: path.join(SHOTS, nom + '.png') }) : null);

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, nom] of [[{ width: 390, height: 844 }, '390'], [{ width: 1512, height: 982 }, '1512']]) {
      console.log(`\n— ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp);
      const tel = vp.width < 744;
      const juge = (cas, l, seul) => {
        dit(l && seul && l.h <= seul.h + 1, `${cas}1 un lot n'est pas plus haut qu'une vente d'un seul article`, JSON.stringify([l && l.h, seul && seul.h]));
        dit(l && l.cote, `${cas}2 deux photos côte à côte qui se recouvrent`, JSON.stringify(l));
        dit(l && !l.deplier && l.lisible.length === 2 && l.lisible.every((w) => w >= 90), `${cas}3 les deux articles se lisent dans la rangée, rien à déplier`, JSON.stringify(l));
        dit(l && !l.sousBouton && !l.surPrix && !l.hors && l.deb <= 1, `${cas}4 aucun texte sous le bouton ni sous le prix, aucun débordement`, JSON.stringify(l));
      };
      await essaie('A. la rangée, À expédier', async () => {
        const s = await rangee(pg, '8001'), s3 = await rangee(pg, '8002'), un = await rangee(pg, '8003');
        juge('A', s, un); dit(s3 && un && s3.h <= un.h + 1, 'A5 un lot de 3 non plus', JSON.stringify([s3 && s3.h, un && un.h]));
        dit(s.pile === '2' && s.photos === '11' && !s.plus && s.arts === '237,273', 'A6 lot de 2 : ses deux photos, N°237 et N°273 par identité', JSON.stringify(s));
        dit(s3.pile === '3' && s3.plus === '1' && s3.nums === '301,,', 'A7 lot de 3 : deux photos, « +1 », un N° inconnu jamais deviné', JSON.stringify(s3));
        dit(/^62[,.]00\s*€$/.test(String(s.prix).replace(/\u00a0/g, ' ').trim()), 'B4 le prix de la ligne (CA) reste 62 €', s.prix);
        await photo(pg, `lot-pile-${nom}`);
      });
      await essaie('B. la fiche du lot', async () => {
        await ouvrirFiche(pg, '8001'); const f = await fiche(pg);
        dit(f.arts.map((a) => a.num).join() === '237,273', 'B1 une ligne par article, N°237 et N°273 par identité', JSON.stringify(f));
        dit(f.arts.map((a) => a.part).join() === '3430,2770', 'B2 parts au prorata 34,30 + 27,70 = 62,00 €', JSON.stringify(f));
        dit(f.arts.map((a) => a.affiche).join() === '5200,4200', 'B3 prix affichés 52 € et 42 €', JSON.stringify(f));
        dit(f.deb <= 1, 'B5 aucun débordement'); await photo(pg, `lot-fiche-${nom}`);
        await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' }); await pg.locator('[data-lot-pile]').first().waitFor({ timeout: 30000 }); await pg.waitForTimeout(800);
      });
      await essaie('C. prix inconnu, article à relier', async () => {
        await ouvrirFiche(pg, '8002'); const f = await fiche(pg);
        dit(f.arts[1].affiche === '' && f.arts.every((a) => !a.part || ['3000', '2500'].includes(a.part)), 'C1 un prix affiché pas lu ⇒ aucune part inventée', JSON.stringify(f));
        dit(f.arts.map((a) => a.num).join() === '301,,' && f.arts.map((a) => a.relier).join() === 'false,true,true', 'C2 sans fiche (même titre) : SON N° à poser, jamais deviné', JSON.stringify(f));
        await photo(pg, `lot-inconnu-${nom}`);
        await pg.locator('[data-lot-relier="6203"]').filter({ visible: true }).first().click();
        await pg.locator('[data-lot-saisie="6203"] input').filter({ visible: true }).first().fill('320');
        await pg.locator('[data-lot-valider="6203"]').filter({ visible: true }).first().click(); await pg.waitForTimeout(600);
        const liens = await pg.evaluate(() => JSON.parse(localStorage.getItem('vrm_lot_liens') || '{}'));
        dit(liens['8002'] && liens['8002']['6203'] === '320', 'C3 SON N° rangé par transaction et identifiant d’annonce', JSON.stringify(liens));
        const s2 = await fiche(pg); dit(s2 && s2.arts[2].num === '320', 'C4 la ligne suit', JSON.stringify(s2));
      });
      await essaie('E. Terminées', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' }); await pg.locator('[data-vq-case="terminees"]').first().waitFor({ timeout: 30000 });
        await pg.locator('[data-vq-case="terminees"]').filter({ visible: true }).first().click(); await pg.locator('[data-toutes-id="8011"]').filter({ visible: true }).first().waitFor({ timeout: 20000 }); await pg.waitForTimeout(1200);
        const l = await rangee(pg, '8011'), un = await rangee(pg, '8012'); juge('E', l, un); await photo(pg, `lot-terminees-${nom}`);
      });
      dit(lectureLourde.length === 0, 'D1 les lots se lisent en projection, jamais select=data', lectureLourde[0]);
      dit(errs.length === 0, 'D2 aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
