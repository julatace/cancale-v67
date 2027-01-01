// Banc : UNE VENTE EN LOT, DÉPLIÉE EN SES ARTICLES (29 déc., lot vente-lot — « décomposer le lot … relier à 2 numéros »).
// Ventes (Vinted), au téléphone (390 px tactile) et sur ordinateur (1512 px). Données INVENTÉES.
// Il juge la RÈGLE (data-* et nombres rendus) :
//   A. la vignette du lot = la pile de photos (2, « +N » au-delà) ;
//   B. « Voir les 2 articles » déplie une sous-ligne par article : N°237 et N°273 par identifiant d'annonce, prix affiché,
//      part du lot au prorata (34,30 € + 27,70 € = 62,00 €) ; le prix de la ligne (le CA) reste 62 € ;
//   C. un prix affiché pas lu ⇒ part « — » ; un article sans fiche ⇒ « N° — » + « Relier » (SON clic), relié ensuite ;
//   D. aucun débordement, aucune erreur d'app.
// Lancer : npm run build && BANC_PORT=46xx SHOTS=<dossier> node scripts/bancs/vente-lot-deplie.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4627);
const SHOTS = process.env.SHOTS || '';

const maintenant = new Date(2026, 10, 11, 15, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `https://images1.vinted.net/t/b${id % 4}/x.jpg` } });
const VENTES = [
  vente(8001, 'Lot 2 articles', 62, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8002, 'Lot 3 articles', 90, 'Le paiement a été validé', il(1, 10), 'needs_action'),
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
const RANG = (tx) => `[data-vn-rang="v:${tx}"], [data-vn-route="v:${tx}"], .vrm-sale-row[data-tx="${tx}"]`;
const sous = (pg, tx) => pg.evaluate((sel) => {
  const row = document.querySelector(sel);
  const d = row && row.querySelector('[data-lot-deplie]');
  const pile = row && row.querySelector('[data-lot-pile]');
  const vw = window.innerWidth, vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return { pile: pile ? pile.getAttribute('data-lot-pile') : null, plus: pile ? pile.getAttribute('data-lot-pile-plus') : null,
    photos: pile ? [...pile.querySelectorAll('[data-lot-pile-photo]')].map((x) => x.getAttribute('data-lot-pile-photo')).join('') : '',
    prixLigne: row ? (row.getAttribute('data-vn-prix') || (row.querySelector('[data-prix-vente]') || { getAttribute: () => '' }).getAttribute('data-prix-vente')) : null,
    ouvert: d ? d.getAttribute('data-lot-ouvert') : null, somme: d ? d.getAttribute('data-lot-somme-parts') : null,
    regle: (d && d.querySelector('[data-lot-regle]') || { getAttribute: () => null }).getAttribute('data-lot-regle'),
    arts: d ? [...d.querySelectorAll('[data-lot-sous]')].map((li) => ({ item: li.getAttribute('data-lot-sous'), num: li.getAttribute('data-lot-sous-num'), part: li.getAttribute('data-lot-sous-part'), prix: li.getAttribute('data-lot-sous-prix'), relier: !!li.querySelector('[data-lot-relier]') })) : [],
    petites: d ? [...d.querySelectorAll('button, input')].filter(vis).filter((e) => e.getBoundingClientRect().height < 31.5).map((e) => (e.innerText || '').trim().slice(0, 20)) : [],
    hors: [...(row ? row.querySelectorAll('*') : [])].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).length,
    deb: document.documentElement.scrollWidth - vw };
}, RANG(tx));
const deplier = async (pg, tx) => { const b = pg.locator(`:is(${RANG(tx)}) [data-lot-voir]`).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await pg.waitForTimeout(450); };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, nom] of [[{ width: 390, height: 844 }, '390'], [{ width: 1512, height: 982 }, '1512']]) {
      console.log(`\n— ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp);
      await essaie('A. la pile', async () => {
        const s = await sous(pg, '8001'), s3 = await sous(pg, '8002');
        dit(s.pile === '2' && s.photos === '11' && !s.plus, 'A1 lot de 2 : deux photos empilées', JSON.stringify(s));
        dit(s3.pile === '3' && s3.plus === '1', 'A2 lot de 3 : deux photos + « +1 »', JSON.stringify(s3));
        dit(s.ouvert === '0' && s.arts.length === 0, 'A3 replié par défaut');
        if (SHOTS) { await pg.locator(RANG('8001')).first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(SHOTS, `lot-pile-${nom}.png`) }); }
      });
      await essaie('B. le lot déplié', async () => {
        // (1er janv. 2027) Au téléphone : les photos remplissent la colonne de gauche sur toute la hauteur de la carte ; rien ne recouvre les articles.
        const forme = (tx) => pg.evaluate((sel) => { const r = document.querySelector(sel); if (!r) return null; const b = (e) => e.getBoundingClientRect(), c = b(r);
          const ph = [...r.querySelectorAll('[data-lot-pile-photo]')].map(b), fait = r.querySelector('.n-vn-il-bloc, .n-vn-il, .n-bouton'), f = fait ? b(fait) : null;
          const textes = [...r.querySelectorAll('.vrm-lot-li-nom, .vrm-lot-li-taille, .vrm-lot-voir, .vrm-lot-art-l2, .vrm-lot-relier-b')].filter((e) => e.getClientRects().length).map(b);
          return { couvre: ph.reduce((n, x) => n + x.height, 0) / c.height, large: Math.min(...ph.map((x) => x.width)), dessous: f ? textes.filter((t) => t.right > f.left + 1 && t.left < f.right - 1 && t.bottom > f.top + 1 && t.top < f.bottom - 1).length : 0 }; }, RANG(tx));
        const tel390 = pg.viewportSize().width < 744;
        if (tel390) { const f = await forme('8001'), g = await forme('8002'); dit(f && g && f.couvre > 0.95 && g.couvre > 0.95 && f.large >= 80, 'A4 les photos remplissent la hauteur de la carte', JSON.stringify([f, g])); dit(f && g && !f.dessous && !g.dessous, 'A5 le bouton du colis ne recouvre aucun texte (replié)', JSON.stringify([f, g])); }
        await deplier(pg, '8001');
        if (tel390) { const f = await forme('8001'); dit(f && !f.dessous && f.couvre > 0.95, 'A6 ni déplié', JSON.stringify(f)); }
        const s = await sous(pg, '8001');
        dit(s.arts.length === 2 && s.arts.map((a) => a.num).join() === '237,273', 'B1 deux sous-lignes, N°237 et N°273 par identité', JSON.stringify(s.arts));
        dit(s.regle === 'prorata' && s.arts.map((a) => a.part).join() === '3430,2770' && s.somme === '6200', 'B2 parts au prorata 34,30 + 27,70 = 62,00 €', JSON.stringify(s));
        dit(s.arts.map((a) => a.prix).join() === '5200,4200', 'B3 prix affichés 52 € et 42 €');
        dit(/^(6200|62[,.]00\s*€)$/.test(String(s.prixLigne || '').replace(/\u00a0/g, ' ').trim()), 'B4 le prix de la ligne (CA) reste 62 €', s.prixLigne);
        dit(s.deb <= 1 && s.hors === 0, 'B5 aucun débordement', `${s.deb} px, ${s.hors}`);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lot-deplie-${nom}.png`) });
      });
      await essaie('C. prix inconnu, article à relier', async () => {
        await deplier(pg, '8002');
        const s = await sous(pg, '8002');
        dit(s.regle === 'inconnu' && s.arts.every((a) => a.part === ''), 'C1 un prix affiché pas lu ⇒ part « — » partout', JSON.stringify(s.arts));
        dit(s.arts.map((a) => a.num).join() === '301,,' && s.arts.map((a) => a.relier).join() === 'false,true,true', 'C2 sans fiche (même titre) : « N° — » + « Relier », jamais deviné', JSON.stringify(s.arts));
        if (SHOTS) { await pg.locator(RANG('8002')).first().scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(SHOTS, `lot-inconnu-${nom}.png`) }); }
        await pg.locator(`:is(${RANG('8002')}) [data-lot-relier="6203"]`).first().click();
        await pg.locator(`:is(${RANG('8002')}) [data-lot-saisie="6203"] input`).first().fill('320');
        await pg.locator(`:is(${RANG('8002')}) [data-lot-valider="6203"]`).first().click();
        await pg.waitForTimeout(600);
        const liens = await pg.evaluate(() => JSON.parse(localStorage.getItem('vrm_lot_liens') || '{}'));
        dit(liens['8002'] && liens['8002']['6203'] === '320', 'C3 « Relier » (SON N°) rangé par transaction et identifiant d’annonce', JSON.stringify(liens));
        const s2 = await sous(pg, '8002');
        dit(s2.arts.length === 0 || (s2.arts[2] && s2.arts[2].num === '320'), 'C4 la sous-ligne suit', JSON.stringify(s2.arts));
      });
      dit(lectureLourde.length === 0, 'D1 les lots se lisent en projection, jamais select=data', lectureLourde[0]);
      dit(errs.length === 0, 'D2 aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
