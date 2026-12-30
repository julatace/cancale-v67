// Banc : UN LOT, UN ACHAT PAR ARTICLE (30 déc., v18-lotapp2 — Julien, sur la maquette 1 : « Ok pour le lot et on doit pouvoir relier
// chaque article à un achat »). La fiche d'une vente en lot (téléphone 390 px tactile : la page poussée ; ordinateur 1512 px : le volet),
// clair et sombre. Données INVENTÉES, titres IDENTIQUES (l'identité de chaque article est SON identifiant d'annonce) ; l'article 7001
// (N° 237) a SON achat relié (30 €), l'article 7002 (N° 273) n'en a pas. Il juge la RÈGLE (data-* rendus) :
//   H1 le héros : « Lot · 2 articles », le total du LOT (80), la couverture « 1/2 achats reliés » (jamais un bénéfice partiel) ;
//   C1 « Dans le colis » : une rangée par article, N°237 et N°273 par identifiant, chacun une fois ; « Acheté 30,00 € » sous 237 seul ;
//   C2 chaque rangée se touche (≥ 44 px), titre sur UNE ligne, « Taille 42 » jamais coupé ; rien ne déborde ;
//   C3 plus de « Relier un achat » global sur un lot ;
//   C4 toucher la rangée de 273 ouvre LE tableau « Relier achats et ventes » sur CET article (N° 273, jamais 237) ;
//   D aucune erreur d'app.
// Lancer : npm run build && BANC_PORT=46xx SHOTS=<dossier> node scripts/bancs/vente-lot-achats.cjs
//          (ou BANC_URL=http://127.0.0.1:<port> : un serveur de dev déjà lancé, sans dist/ ; BANC_SEULS=390-clair,1512-sombre)
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 4627);
const SHOTS = process.env.SHOTS || '';
const URL0 = process.env.BANC_URL || `http://localhost:${PORT}`;
const SUFFIXE = process.env.SHOTS_SUFFIXE || '';

const maintenant = new Date(2026, 11, 30, 18, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `${URL0}/__banc-photo/b${id % 4}/x.svg` } });
const VENTES = [
  vente(8001, 'Lot 2 articles', 80, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8002, 'Lot 3 articles', 90, 'Le paiement a été validé', il(1, 10), 'needs_action'),
];
const MEME = 'Nike Air Max 90 blanche';
const art = (id, title, prix, size, photo = true) => ({ id, title, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, size_title: size, photos: photo ? [{ url: `${URL0}/__banc-photo/b${id % 4}/a${id}.svg` }] : [] });
const txn = (id, items, extra = {}) => ({ id: `harvest_${A}_txn_${id}`, data: { capturedAt: maintenant.toISOString(), payload: { transaction: { id, item_id: items[0].id, items_count: items.length, status: extra.status || 230, status_title: extra.st || 'Le paiement a été validé', status_updated_at: il(0).toISOString(), order: { items } } } } });
// Les fiches N° par IDENTIFIANT d'annonce, dans le désordre ; 7012 n'a pas de fiche (même titre que les autres : jamais deviné).
const FICHES = {
  7013: { numero: '303', title: MEME, size: '41' },
  7002: { numero: '273', title: MEME, size: '43' },
  7011: { numero: '301', title: MEME, size: '41' },
  7001: { numero: '237', title: MEME, size: '42', buyFromId: 'achat-banc-1', buyPrice: '30' },   // SON achat relié (inventé)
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
// Une basket DESSINÉE (inventée), une couleur par photo : la capture montre des photos en couleur, jamais un pictogramme.
const basketSvg = (k) => { const c = ['#C8102E', '#1F4E9C', '#2E7D4F', '#111111'][k % 4]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><rect width="200" height="200" fill="#F1F1F3"/><ellipse cx="102" cy="150" rx="70" ry="7" fill="#000" opacity=".13"/><g transform="translate(14 6) scale(.86) rotate(-6 100 120)"><path d="M28 128 C26 112 34 98 50 92 L78 80 C86 70 96 60 108 58 L126 60 C132 70 140 80 154 86 C170 92 178 102 178 116 L178 128 Z" fill="#fff" stroke="#0000001a"/><path d="M108 58 L126 60 C130 68 134 74 140 80 L118 84 Z" fill="${c}"/><path d="M150 88 C166 94 176 104 177 118 L150 118 Z" fill="${c}"/><path d="M44 120 C70 104 104 98 140 108" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M24 128 L180 128 C182 134 180 140 172 142 L34 142 C26 142 22 136 24 128 Z" fill="#EDEDED"/><rect x="128" y="130" width="28" height="9" rx="4.5" fill="#9cc3d6"/></g></svg>`; };
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#d9d4cc', '#c9ced6', '#e2ddd4', '#cfd6cf'][k % 4]}"/><path d="M70 250 C90 190 150 180 190 200 C230 220 280 205 320 230 C345 245 340 280 300 282 L90 282 C70 282 62 268 70 250 Z" fill="rgba(30,34,40,.55)"/></svg>`;


const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((f) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(f.F)); localStorage.setItem('vinted_dark', f.s ? 'true' : 'false'); if (!f.s) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' })); } catch (_) {} }, { F: FICHES, s: !!sombre });
  await pg.route(/\/__banc-photo\//, (r) => { const m = /\/a(\d+)\.svg/.exec(r.request().url()); return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: basketSvg(m ? Number(m[1]) : 3) }); });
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
  const liste = row && row.querySelector('[data-lot-liste]');
  const txt = row ? row.innerText.replace(/\s+/g, ' ') : '';
  return { existe: !!row, txt, pile: pile ? pile.getAttribute('data-lot-pile') : null,
    arts: liste ? [...liste.querySelectorAll('[data-lot-art]')].filter(vis).map((li) => ({ item: li.getAttribute('data-lot-art'), num: li.getAttribute('data-lot-art-num'), t: li.innerText.replace(/\s+/g, ' ') })) : [],
    prix: row ? row.getAttribute('data-vn-prix') : null,
    hors: [...(row ? row.querySelectorAll('*') : [])].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).length,
    deb: document.documentElement.scrollWidth - vw };
}, RANG(tx));
const fiche = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const h = [...document.querySelectorAll('[data-fl-heros]')].filter(vis)[0];
  const c = [...document.querySelectorAll('[data-fl-colis]')].filter(vis)[0];
  const titres = [...document.querySelectorAll('.n-vt-volet-titre')].filter(vis).map((e) => e.innerText.trim());
  const vw = window.innerWidth;
  return { titres, heros: h ? h.innerText.replace(/\s+/g, ' ') : '', couv: c ? c.getAttribute('data-fl-couverture') : null,
    globalAchat: [...document.querySelectorAll('[data-vn-v4-achat], [data-vl-ligne="achat"]')].filter(vis).length,
    plaques: c ? [...c.querySelectorAll('[data-vn-plaque]')].map((e) => e.innerText.trim()) : [],
    arts: c ? [...c.querySelectorAll('[data-lot-art]')].map((li) => { const b = li.querySelector('[data-fl-relier]'); const nom = li.querySelector('.vrm-fl-nom'); const t = li.querySelector('.vrm-fl-taille');
      return { item: li.getAttribute('data-lot-art'), num: li.getAttribute('data-lot-art-num'), achat: li.getAttribute('data-fl-art-achat'), txt: li.innerText.replace(/\s+/g, ' '),
        h: b ? Math.round(b.getBoundingClientRect().height) : 0, nomH: nom ? Math.round(nom.getBoundingClientRect().height) : 0, tailleCoupee: t ? t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().height > 20 : true,
        photo: !!li.querySelector('.vrm-fl-ph'), droite: Math.round(li.getBoundingClientRect().right) }; }) : [],
    deb: document.documentElement.scrollWidth - vw };
});
const capture = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lotapp2-${nom}${SUFFIXE}.png`) }); };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, nom] of [[{ width: 390, height: 844 }, '390'], [{ width: 1512, height: 982 }, '1512']]) for (const sombre of [false, true]) {
      const ton = sombre ? 'sombre' : 'clair';
      if (process.env.BANC_SEULS && !process.env.BANC_SEULS.split(',').includes(`${nom}-${ton}`)) continue;
      console.log(`\n— ${nom} ${ton}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie('F. la fiche', async () => {
        await pg.locator(RANG('8001')).first().waitFor({ timeout: 60000 });
        await pg.waitForTimeout(1200);
        await pg.locator(RANG('8001')).first().click({ position: { x: 120, y: 18 }, force: true, timeout: 20000 });
        await pg.locator('[data-fl-colis]').first().waitFor({ timeout: 20000 });
        await pg.waitForTimeout(900);
        const f = await fiche(pg);
        dit(/Lot · 2 articles/.test(f.heros) && /80/.test(f.heros) && /1\/2 achats reliés/.test(f.heros), 'H1 le héros : « Lot · 2 articles », le total du lot, « 1/2 achats reliés »', f.heros.slice(0, 160));
        dit(f.arts.map((a) => a.item + ':' + a.num).join() === '7001:237,7002:273' && f.plaques.join() === '237,273', 'C1 une rangée par article : N°237 et N°273 par identifiant, chacun une fois', JSON.stringify({ a: f.arts.map((a) => a.item + ':' + a.num), p: f.plaques }));
        dit(f.arts.length === 2 && f.arts[0].achat === 'achete' && /Acheté 30,00/.test(f.arts[0].txt) && f.arts[1].achat === 'libre' && !/Acheté/.test(f.arts[1].txt) && f.couv === '1/2', 'C1b « Acheté 30,00 € » sous l’article 237 seul ; 273 reste à relier', JSON.stringify(f.arts.map((a) => [a.achat, a.txt])));
        dit(f.arts.every((a) => a.h >= 44 && a.nomH <= 22 && !a.tailleCoupee && a.photo && a.droite <= vp.width + 1) && f.deb <= 1, 'C2 chaque rangée se touche (≥ 44 px), titre sur une ligne, taille entière, rien ne déborde', JSON.stringify(f.arts.map((a) => [a.h, a.nomH, a.tailleCoupee, a.droite]).concat([f.deb])));
        dit(f.globalAchat === 0, 'C3 plus de « Relier un achat » global sur un lot', String(f.globalAchat));
        dit(f.titres.every((t) => !/^N° ?\d/.test(t)), 'C3b le titre du volet n’est jamais le N° du premier article', JSON.stringify(f.titres));
        await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-fl-heros]')].filter((e) => e.getBoundingClientRect().width > 0)[0]; for (let e = c; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 2) e.scrollTop = 0; window.scrollTo(0, 0); });
        await pg.waitForTimeout(300);
        await capture(pg, `fiche-${nom}-${ton}`);
        await pg.locator('[data-fl-relier="7002"]').first().click({ timeout: 10000 });
        // (30 déc., v18-relier-unique) LE tableau « Relier achats et ventes », posé sur CET article (sa ligne l:{vente}:{annonce}).
        await pg.locator('[data-relier-glisser]').first().waitFor({ timeout: 20000 });
        await pg.waitForTimeout(1500);
        const cib = await pg.evaluate(() => { const e = document.querySelector('[data-glisser-focus="1"] [data-glisser-cible]'); return e ? e.getAttribute('data-glisser-cible') + ' ' + e.innerText.replace(/\s+/g, ' ') : ''; });
        dit(/^l:8001:7002 /.test(cib) && /273/.test(cib) && !/237/.test(cib), 'C4 toucher l’article 273 ouvre LE tableau sur CET article (N° 273)', cib);
        await capture(pg, `relier-${nom}-${ton}`);
      });
      dit(lectureLourde.length === 0, 'D2 les lots se lisent en projection, jamais select=data', lectureLourde[0]);
      dit(errs.length === 0, 'D3 aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
