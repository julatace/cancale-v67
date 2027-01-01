// Banc : UNE VENTE EN LOT, LA MÊME PARTOUT (30 déc., v18-lotapp — Julien : « c'est marqué deux lots, deux articles »,
// « je vois que le premier article », « je veux le détail de mes deux articles dans l'application »).
// Ventes (Vinted) au téléphone (390 px tactile) et sur ordinateur (1512 px), clair et sombre. Données INVENTÉES, titres IDENTIQUES
// (l'identité de chaque article est SON identifiant d'annonce). Il juge la RÈGLE (data-* rendus) :
//   R1 la rangée dit « Lot · 2 articles » (jamais « Lot 2 articles » brut ni « 2 lots ») ;
//   R2 la rangée liste CHAQUE article sans toucher : N°237 et N°273 par identifiant, titre, taille ; lot de 3 : N°301, « N° — », N°303 ;
//   R3 la vignette est la pile des photos ; le prix de la rangée reste celui du LOT (une vente) ;
//   F1 la fiche de la vente (téléphone : poussée ; ordinateur : le volet) montre chaque article ouvert (photo, N°, titre, taille) ;
//   D aucun débordement, aucune erreur d'app.
// Lancer : npm run build && BANC_PORT=46xx SHOTS=<dossier> node scripts/bancs/vente-lot-partout.cjs
//          (ou BANC_URL=http://127.0.0.1:<port> : un serveur de dev déjà lancé, sans dist/)
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4627);
const SHOTS = process.env.SHOTS || '';
const URL0 = process.env.BANC_URL || `http://localhost:${PORT}`;
const SUFFIXE = process.env.SHOTS_SUFFIXE || '';

const maintenant = new Date(2026, 11, 30, 18, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `https://images1.vinted.net/t/b${id % 4}/x.jpg` } });
const VENTES = [
  vente(8001, 'Lot 2 articles', 80, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8002, 'Lot 3 articles', 90, 'Le paiement a été validé', il(1, 10), 'needs_action'),
];
const MEME = 'Nike Air Max 90 blanche';
const art = (id, title, prix, size, photo = true) => ({ id, title, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, size_title: size, photos: photo ? [{ url: `https://images1.vinted.net/t/b${id % 4}/a${id}.jpg` }] : [] });
const txn = (id, items, extra = {}) => ({ id: `harvest_${A}_txn_${id}`, data: { capturedAt: maintenant.toISOString(), payload: { transaction: { id, item_id: items[0].id, items_count: items.length, status: extra.status || 230, status_title: extra.st || 'Le paiement a été validé', status_updated_at: il(0).toISOString(), order: { items } } } } });
// Les fiches N° par IDENTIFIANT d'annonce, dans le désordre ; 7012 n'a pas de fiche (même titre que les autres : jamais deviné).
const FICHES = {
  7013: { numero: '303', title: MEME, size: '41' },
  7002: { numero: '273', title: MEME, size: '43' },
  7011: { numero: '301', title: MEME, size: '41' },
  7001: { numero: '237', title: MEME, size: '42' },
};
const cap = maintenant.toISOString();
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  txn(8001, [art(7001, MEME, 40, '42'), art(7002, MEME, 40, '43')]),
  txn(8002, [art(7011, MEME, 30, '41'), art(7012, MEME, null, null, false), art(7013, MEME, 30, '41')]),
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
if (!process.env.BANC_URL) srv.listen(PORT);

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


const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((f) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(f.F)); localStorage.setItem('vinted_dark', f.s ? 'true' : 'false'); if (!f.s) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' })); } catch (_) {} }, { F: FICHES, s: !!sombre });
  await pg.route(/^https?:\/\/[^/]*vinted\.net\//i, (r) => { const m = /\/b(\d+)\//.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: photoSvg(m ? Number(m[1]) : 0) }); });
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
  await pg.route(/\/api\/[a-z-]+(\?[^/]*)?$/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`${URL0}/?tab=cat_ventes`, { waitUntil: 'commit', timeout: 180000 });
  await pg.locator('[data-vn-rang="v:8001"], [data-vn-rang]').first().waitFor({ timeout: 240000 }).catch(async (e) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'echec-ouverture.png') }); console.log('URL', pg.url(), 'erreurs', errs.join(' | ').slice(0, 300)); throw e; });
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs };
};
const lectureLourde = [];
const RANG = (tx) => `[data-vn-rang="v:${tx}"]`;
const rangee = (pg, tx) => pg.evaluate((sel) => {
  const row = document.querySelector(sel);
  const vw = window.innerWidth, vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const pile = row && row.querySelector('[data-lot-pile]');
  const liste = row && row.querySelector('[data-lot-deux]');   // (1er janv. 2027) les articles à la place du titre
  const txt = row ? row.innerText.replace(/\s+/g, ' ') : '';
  return { existe: !!row, txt, pile: pile ? pile.getAttribute('data-lot-pile') : null,
    arts: liste ? [...liste.querySelectorAll('[data-lot-art]')].filter(vis).map((li) => ({ item: li.getAttribute('data-lot-art'), num: li.getAttribute('data-lot-art-num'), t: li.innerText.replace(/\s+/g, ' ') })) : [],
    nums: liste ? liste.getAttribute('data-lot-nums') : null, prix: row ? row.getAttribute('data-vn-prix') : null,
    hors: [...(row ? row.querySelectorAll('*') : [])].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).length,
    deb: document.documentElement.scrollWidth - vw };
}, RANG(tx));
// (30 déc., v18-lotapp2) la fiche d'un lot est la maquette 1 validée : le héros (`data-fl-heros`, photos en éventail) puis « Dans le
// colis » (`data-fl-colis`), une rangée par article (`data-lot-art`, SON N° `data-lot-art-num`).
const fiche = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const f = [...document.querySelectorAll('[data-fl-colis]')].filter(vis)[0];
  const tete = [...document.querySelectorAll('[data-fl-heros]')].filter(vis)[0];
  const titres = [...document.querySelectorAll('.n-vt-volet-titre')].filter(vis).map((e) => e.innerText.trim());
  return { titres, existe: !!f, cle: f ? f.getAttribute('data-fl-colis') : null, tete: tete ? tete.innerText.replace(/\s+/g, ' ') : '', pile: !!(tete && tete.querySelector('[data-fl-eventail]')),
    arts: f ? [...f.querySelectorAll('[data-lot-art]')].map((li) => ({ item: li.getAttribute('data-lot-art'), num: li.getAttribute('data-lot-art-num'), photo: !!li.querySelector('.vrm-fl-ph'), t: li.innerText.replace(/\s+/g, ' ') })) : [] };
});
const capture = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lotapp-${nom}${SUFFIXE}.png`) }); };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, nom] of [[{ width: 390, height: 844 }, '390'], [{ width: 1512, height: 982 }, '1512']]) for (const sombre of [false, true]) {
      const ton = sombre ? 'sombre' : 'clair';
      if (process.env.BANC_SEULS && !process.env.BANC_SEULS.split(',').includes(`${nom}-${ton}`)) continue;
      console.log(`\n— ${nom} ${ton}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie('R. la rangée', async () => {
        await pg.locator(RANG('8001')).first().waitFor({ timeout: 60000 });
        await pg.waitForTimeout(1200);
        const s = await rangee(pg, '8001'), s3 = await rangee(pg, '8002');
        dit(/Lot · 2 articles/.test(s.txt) && !/Lot 2 articles/.test(s.txt) && !/\b2 lots\b/i.test(s.txt), 'R1 « Lot · 2 articles », jamais le titre brut ni « 2 lots »', s.txt.slice(0, 160));
        dit(s.arts.map((a) => a.item + ':' + a.num).join() === '7001:237,7002:273' && /42/.test(s.arts[0] && s.arts[0].t) && /43/.test(s.arts[1] && s.arts[1].t), 'R2 la rangée liste les 2 articles : N°237 (42), N°273 (43), par identifiant', JSON.stringify(s.arts));
        dit(s3.arts.map((a) => a.item + ':' + a.num).join() === '7011:301,7012:' && s3.nums === '301,,303' && /303/.test((s3.arts[1] || {}).t || '') && /—/.test((s3.arts[1] || {}).t || ''), 'R2b lot de 3 aux titres identiques : N°301, « N° — », N°303', JSON.stringify(s3.arts));
        dit(s.pile === '2' && s3.pile === '3', 'R3 la vignette est la pile (2 et 3 photos)', `${s.pile} ${s3.pile}`);
        dit(/80/.test(String(s.prix || '')) && /90/.test(String(s3.prix || '')), 'R3b le prix de la rangée reste celui du LOT (80 €, 90 €)', `${s.prix} ${s3.prix}`);
        dit(s.deb <= 1 && s.hors === 0, 'D1 la rangée ne déborde pas', `${s.deb} px, ${s.hors}`);
        await pg.locator(RANG('8001')).first().scrollIntoViewIfNeeded();
        await capture(pg, `rangee-${nom}-${ton}`);
      });
      await essaie('F. la fiche', async () => {
        await pg.locator(RANG('8001')).first().click({ position: { x: 120, y: 18 }, force: true, timeout: 20000 });
        await pg.waitForTimeout(1500);
        const f = await fiche(pg);
        dit(f.existe && f.arts.map((a) => a.item + ':' + a.num).join() === '7001:237,7002:273', 'F1 la fiche ouvre CHAQUE article : N°237 et N°273', JSON.stringify(f));
        dit(f.arts.length === 2 && f.arts.every((a) => a.photo) && /42/.test(f.arts[0].t) && /43/.test(f.arts[1].t), 'F2 chaque article : sa case photo, son titre, sa taille', JSON.stringify(f.arts.map((a) => a.t)));
        dit(/Lot · 2 articles/.test(f.tete) && f.pile, 'F3 la tête de la fiche : « Lot · 2 articles » et les photos des articles', f.tete.slice(0, 120));
        dit(f.titres.every((t) => !/^N° ?\d/.test(t)), 'F4 le titre du volet n’est jamais le N° du premier article seul', JSON.stringify(f.titres));
        await capture(pg, `fiche-${nom}-${ton}`);
      });
      dit(lectureLourde.length === 0, 'D2 les lots se lisent en projection, jamais select=data', lectureLourde[0]);
      dit(errs.length === 0, 'D3 aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
