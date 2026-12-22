// ════════════════════════════════════════════════════════════════════════════
//  BANC : RELIER — D'ABORD LES ARTICLES EN VENTE (15 déc., src/relierEnVente.js, src/LiaisonSites.jsx)
//  Julien : « quand je relie une annonce en ligne à une autre annonce, en règle générale, elle n'est pas vendue.
//  Propose-moi que des articles qui sont en vente. Ou alors un vendu et en vente. Et si c'est vendu, ça te dit qu'il
//  faudrait le supprimer. »
//  Rend le VRAI build (dist/) sur une base INVENTÉE (aucune donnée réelle), 390 × 844 tactile et 1512, clair et sombre.
//  Mesure par data-* et géométrie (jamais un libellé) :
//   V1  l'annonce Leboncoin « Nike Air Max 90 blanche 42 » : la grille par défaut ne montre QUE des articles EN VENTE
//       (lecture complète < 24 h) ; « à confirmer » (compte lu il y a 30 h) sous SON titre, jamais mêlé ;
//       « Vendus » (vente PROUVÉE par la transaction) REPLIÉ, avec son nombre ; aucune mise en avant hors vente ;
//   V2  ouvrir « Vendus » : chaque carte vendue porte « Vendu sur Vinted — supprime l'annonce Leboncoin » ;
//   V3  toucher un vendu ⇒ UNE question qui le dit (doutes ⊇ vendu) ; rien n'est écrit ; « Non » ⇒ rien ;
//   V4  « Oui » ⇒ relié, puis le geste qui reste : « Supprimer l'annonce Leboncoin » (un plein), « Plus tard » ;
//       la PORTE du compte de l'annonce l'éteint d'avance sans extension ; RIEN n'est supprimé seul ; « Plus tard » ⇒ l'annonce suivante ;
//   V5  toucher un article EN VENTE ⇒ relié en un toucher, sans question.
//  Partout : contrastes ≥ 4,5:1 sur le fond rendu, cibles ≥ 44 px, texte ≥ 12 px, un seul plein, aucun débordement, aucune erreur JS.
//  `BANC_DIST=<dist>` : un autre build.  `BANC_SEUL=390|1512`, `BANC_THEME=clair|sombre`, `CAPTURES=<dossier>`.
//  Lancer : BANC_PORT=$((20000+RANDOM%40000)) node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/relier-en-vente.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 9686;
const CAPT = process.env.CAPTURES || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });

const maintenant = new Date(2026, 11, 15, 15, 30, 0);
const MS = maintenant.getTime();
const iso = (h) => new Date(MS - h * 3600e3).toISOString();
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte-alpha', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
  { id: 2, vinted_user_id: '222', login: 'compte-beta', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).split('\n')[0].slice(0, 300)); } };

// Photos inventées (dessinées dans une page à part, une teinte par article).
const TEINTES = { a: '#d9d4c7', b: '#2b2f36', c: '#5d7a5a', d: '#c8b8a8', e: '#a9b4c2', f: '#e3dfd6', l: '#cfc9bd' };
const PAGE_GEN = `<!doctype html><meta charset="utf-8"><body><script>
window.__fabrique = (t) => { const out = {}; for (const [k, c] of Object.entries(t)) {
  const v = document.createElement('canvas'); v.width = 400; v.height = 400; const x = v.getContext('2d');
  x.fillStyle = '#f2f1ee'; x.fillRect(0, 0, 400, 400); x.fillStyle = c;
  x.beginPath(); x.moveTo(60, 250); x.quadraticCurveTo(80, 170, 170, 165); x.lineTo(250, 120); x.quadraticCurveTo(300, 150, 330, 215); x.quadraticCurveTo(350, 250, 340, 270); x.lineTo(60, 275); x.closePath(); x.fill();
  x.fillStyle = '#ffffff'; x.fillRect(60, 268, 282, 14); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(150, 190, 80, 8);
  out[k] = v.toDataURL('image/jpeg', 0.85).split(',')[1]; } return out; };
</script>`;
const uV = (k) => `https://images1.vinted.net/t/05_${k}_banc/f800/1.jpeg?s=inventee`;
const uL = (k) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/05_${k}_banc.jpg?rule=ad-image`;

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = (row.data && row.data.capturedAt) || maintenant.toISOString(); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v === 'object' ? JSON.stringify(v) : (/->>/.test(src) ? String(v) : v));
  }
  return out;
};

// ── Le monde inventé ──────────────────────────────────────────────────────────
//  compte-alpha (lu il y a 1 h, complet) : N°10 et N°11 EN VENTE (même titre que l'annonce Leboncoin pour N°10),
//    N°12 en vente (autre modèle), N°13 VENDU (transaction « Commande finalisée »), même titre et même taille.
//  compte-beta (lu il y a 30 h) : N°20, même titre ⇒ « à confirmer ».
//  Hors de tout dressing : N°15 VENDU (transaction), même titre.
const TITRE = 'Nike Air Max 90 blanche taille 42';
function scenario() {
  const art = (id, n, t, s, px, ph, uid) => ({ id, n, t, s, px, ph, uid });
  const alpha = [art(9101, '10', TITRE, '42', 85, 'a', '111'), art(9102, '11', 'Nike Air Max 90 blanche et grise taille 42', '42', 80, 'f', '111'), art(9103, '12', 'Adidas Samba noire taille 42', '42', 70, 'b', '111')];
  const vendu13 = art(9104, '13', TITRE, '42', 90, 'd', '111');
  const vendu15 = art(9106, '15', TITRE, '42', 75, 'e', '111');
  const beta = [art(9201, '20', TITRE, '42', 88, 'c', '222')];
  const item = (a, ferme) => ({ id: a.id, title: a.t, photo: { url: uV(a.ph) }, url: `https://www.vinted.fr/items/${a.id}-inventee`, price: { amount: String(a.px) + '.0', currency_code: 'EUR' }, size_title: a.s, brand_title: require('./_marque-banc.cjs')(a.t), is_closed: !!ferme, is_hidden: false, is_draft: false, created_at_ts: iso(300), user_id: Number(a.uid) });
  const tous = [...alpha, vendu13, vendu15, ...beta];
  const numeros = Object.fromEntries(tous.map((a) => [String(a.id), { numero: a.n, title: a.t, photo: uV(a.ph), accountId: a.uid, numberedAt: iso(500), size: a.s, price: String(a.px) }]));
  const txn = (tx, itemId) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: iso(0.5), payload: { transaction: { id: tx, item_id: itemId, status: 450, status_title: 'Commande finalisée', status_updated_at: iso(20), shipment: { status_title: 'Livré' } } } } });
  const lbcAd = (id, subject, img, price) => ({ id, account: 'lbc-account:987', accountName: 'boutique-lbc', subject, status: 'active', price, images: [uL(img)], seenAt: iso(1), url: 'https://www.leboncoin.fr/ad/chaussures/' + id });
  const lbc = { 5001: lbcAd(5001, 'Nike Air Max 90 blanche 42', 'l', 85), 5002: lbcAd(5002, 'Adidas Samba noire 42', 'b', 70) };
  const LIGNES = [
    { id: 'harvest_111_listings', data: { capturedAt: iso(1), uid: '111', payload: { items: [...alpha.map((a) => item(a)), item(vendu13, true)], pagination: { total_entries: alpha.length + 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: iso(30), uid: '222', payload: { items: beta.map((a) => item(a)), pagination: { total_entries: beta.length } } } },
    txn(71013, 9104), txn(71015, 9106),
    { id: 'lbc_listings', data: { items: lbc, lectures: { 'lbc-account:987': { at: iso(1), complet: true } } } },
    { id: 'lbc_accounts', data: { accounts: { 987: { id: 'lbc-account:987', name: 'boutique-lbc', sessionAt: iso(1) } } } },
  ];
  const main = { vinted_annonce_numeros: numeros, vrm_lbc_liens: {}, vrm_ebay_liens: {}, vrm_vc_liens: {}, vinted_used_numeros: [10, 11, 12, 13, 15, 20] };
  return { LIGNES, main };
}

async function ouvrir(b, vp, sc, { sombre = false, images }) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, deviceScaleFactor: tel ? 2 : 1, timezoneId: 'Europe/Paris', locale: 'fr-FR', ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = [], ecritures = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_prenom', JSON.stringify('Julien')); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); } catch (_) {}
    // Tout message vers l'extension est noté : une suppression partie sans SON geste se verrait ici.
    window.__versExt = []; window.addEventListener('message', (e) => { const d = e.data; if (d && typeof d === 'object' && d.__vmr && d.__vmr !== 'ping' && d.__vmr !== 'etat') window.__versExt.push(JSON.stringify(d).slice(0, 200)); });
  }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : /api-adresse|openfreemap/.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route(/^https:\/\/(images1\.vinted\.net|img\.leboncoin\.fr)\//, (r) => {
    const m = /05_([a-z])_banc/.exec(r.request().url());
    const im = m && images[m[1]];
    return im ? r.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: Buffer.from(im, 'base64') }) : r.abort();
  });
  const main = { ...sc.main, vinted_dark: sombre };
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET' && req.method() !== 'HEAD') { ecritures.push({ m: req.method(), u: u.slice(0, 160), corps: String(req.postData() || '') }); return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: main }, sel)]);
    if (eq) return j(sc.LIGNES.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const dans = /id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(sc.LIGNES.filter((r) => ids.includes(r.id)).map((r) => projette(r, sel))); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*').replace(/_/g, '.') + '$'); return j(sc.LIGNES.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await pg.route(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=leboncoin`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('.vrm-app-shell, .vrm-main, [data-tout-a-jour]') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs, ecritures };
}
const toucher = async (pg, tel, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await l.tap(); else await l.click(); };
const stock = (pg, k) => pg.evaluate((cle) => { try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch (_) { return null; } }, k);
const attendre = (pg, sel, ms = 12000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true).catch(() => false);
const imagesPretes = async (pg) => { await pg.evaluate(() => document.querySelectorAll('[data-liaison] img').forEach((i) => { i.loading = 'eager'; })).catch(() => {}); await pg.waitForFunction(() => [...document.querySelectorAll('[data-liaison] img')].slice(0, 14).every((i) => i.complete), null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(300); };
// Ce que l'écran MONTRE (data-* et géométrie, jamais un libellé).
const lire = (pg) => pg.evaluate(() => {
  const R = document.querySelector('[data-liaison]'); if (!R) return { ouvert: false };
  const lum = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const fondDe = (e) => { let x = e; const piles = []; while (x && x.nodeType === 1) { const c = lum(getComputedStyle(x).backgroundColor); if (c && c.a > 0) { piles.push(c); if (c.a >= 1) break; } x = x.parentElement; } let f = { r: 255, g: 255, b: 255 }; for (const c of piles.reverse()) f = { r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a) }; return f; };
  const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const contraste = (e) => { const t = lum(getComputedStyle(e).color), f = fondDe(e); if (!t) return 21; const tt = { r: t.r * t.a + f.r * (1 - t.a), g: t.g * t.a + f.g * (1 - t.a), b: t.b * t.a + f.b * (1 - t.a) }; const a = L(tt), b = L(f); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const dansEcran = (e) => { const r = e.getBoundingClientRect(); return visible(e) && r.bottom > 0 && r.top < innerHeight; };
  const textes = [...R.querySelectorAll('*')].filter((e) => dansEcran(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && !e.closest('[aria-disabled="true"]'));
  const faibles = textes.map((e) => ({ c: Math.round(contraste(e) * 100) / 100, t: e.textContent.trim().slice(0, 30), k: e.className })).filter((x) => x.c < 4.5);
  const petits = textes.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.className);
  const cibles = [...R.querySelectorAll('button, a, input')].filter(dansEcran).map((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), k: e.className || e.tagName }; }).filter((x) => x.h < 44 || x.w < 44);
  const cartes = [...R.querySelectorAll('[data-liaison-candidate]')].filter(visible).map((c) => ({ id: c.getAttribute('data-liaison-candidate'), numero: c.getAttribute('data-numero'), statut: c.getAttribute('data-statut'),
    groupe: (c.closest('[data-liaison-groupe]') || { getAttribute: () => '' }).getAttribute('data-liaison-groupe'), indice: (c.querySelector('[data-liaison-vendu-indice]') || { getAttribute: () => null }).getAttribute('data-liaison-vendu-indice'), deborde: c.scrollWidth > c.clientWidth + 1 }));
  const groupes = [...R.querySelectorAll('[data-liaison-groupe]')].map((g) => ({ st: g.getAttribute('data-liaison-groupe'), n: g.getAttribute('data-n'), ouvert: g.getAttribute('data-ouvert'), titre: !!g.querySelector('[data-liaison-groupe-titre]'),
    bouton: (g.querySelector('[data-liaison-groupe-ouvrir]') || { getAttribute: () => null }).getAttribute('aria-expanded') }));
  const q = R.querySelector('[data-liaison-question]');
  const ap = R.querySelector('[data-liaison-apres-vendu]');
  const an = R.querySelector('[data-liaison-annonce]');
  return { ouvert: true, annonce: an ? an.getAttribute('data-liaison-annonce') : '', cartes, groupes, avant: (R.querySelector('[data-liaison-avant]') || { getAttribute: () => null }).getAttribute('data-liaison-avant'),
    question: q ? { sorte: q.getAttribute('data-liaison-question'), doutes: q.getAttribute('data-liaison-doutes') || '', ouiVendu: !!q.querySelector('[data-liaison-question-oui][data-vendu="1"]') } : null,
    apres: ap ? { cle: ap.getAttribute('data-liaison-apres-vendu'), geste: ap.getAttribute('data-geste'), indice: !!ap.querySelector('[data-liaison-vendu-indice]'), supprimer: (R.querySelector('[data-liaison-supprimer]') || { getAttribute: () => null }).getAttribute('data-liaison-supprimer'), porte: (R.querySelector('[data-liaison-supprimer]') || { getAttribute: () => null }).getAttribute('data-porte'), tard: !!R.querySelector('[data-liaison-apres-tard]') } : null,
    pleins: [...R.querySelectorAll('[data-n-variante="plein"]')].filter(visible).length,
    faibles: faibles.slice(0, 6), petits: petits.slice(0, 4), cibles: cibles.slice(0, 6),
    deborde: document.documentElement.scrollWidth > innerWidth + 1 || [...R.querySelectorAll('*')].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }) };
});

(async () => {
  let b;
  srv.listen(PORT);
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const gen = await b.newPage();
    await gen.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE_GEN }));
    await gen.goto('http://localhost/fabrique');
    const IMG = await gen.evaluate((t) => window.__fabrique(t), TEINTES);
    await gen.close();

    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 945 }].filter((v) => !process.env.BANC_SEUL || String(v.width) === process.env.BANC_SEUL)) {
      const tel = vp.width < 600, nomVp = tel ? '390' : '1512';
      for (const sombre of [false, true].filter((x) => !process.env.BANC_THEME || (x ? 'sombre' : 'clair') === process.env.BANC_THEME)) {
        const th = sombre ? 'sombre' : 'clair', T = `${nomVp} ${th}`;
        const shot = async (pg, nom) => { if (CAPT) await pg.screenshot({ path: path.join(CAPT, `relier-en-vente-${nomVp}-${th}-${nom}.png`) }); };
        const commun = (m, ou) => {
          dit(m.faibles.length === 0, `${T} ${ou} · contrastes ≥ 4,5:1 sur le fond rendu`, JSON.stringify(m.faibles));
          dit(m.cibles.length === 0, `${T} ${ou} · cibles ≥ 44 px`, JSON.stringify(m.cibles));
          dit(!m.deborde && m.petits.length === 0 && m.pleins <= 1 && m.cartes.every((c) => !c.deborde), `${T} ${ou} · aucun débordement, rien sous 12 px (la légende du design), un seul plein`, JSON.stringify({ d: m.deborde, p: m.petits, pleins: m.pleins }));
        };
        console.log(`\n── ${T}`);
        await essaie(`V ${T}`, async () => {
          const sc = scenario();
          const { ctx, pg, errs, ecritures } = await ouvrir(b, vp, sc, { sombre, images: IMG });
          const tap = (sel) => toucher(pg, tel, sel);
          const liens = async () => (await stock(pg, 'vrm_lbc_liens')) || {};
          const suppressions = () => pg.evaluate(() => (window.__versExt || []).filter((x) => /upprim|retirer|delete/i.test(x)));
          await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:liaison-ouvrir', { detail: { site: 'Leboncoin', id: '5001' } })));
          const ok1 = await attendre(pg, '[data-liaison-annonce="Leboncoin:5001"]');
          await attendre(pg, '[data-liaison-groupe="vendu"]', 15000);
          await imagesPretes(pg);
          let m = await lire(pg);
          await shot(pg, '1-en-vente');
          const g = (st) => m.groupes.find((x) => x.st === st) || null;
          const vis = (st) => m.cartes.filter((c) => c.groupe === st).map((c) => c.numero).sort().join();
          const tete = m.cartes.filter((c) => c.groupe === 'enVente').slice(0, 2).map((c) => c.numero).sort().join();
          dit(ok1 && tete === '10,11' && !/1[35]/.test(vis('enVente')), `${T} V1 par défaut : les articles EN VENTE, le même modèle (N°10, N°11) en tête ; aucun vendu`, JSON.stringify({ ok1, en: vis('enVente'), cartes: m.cartes }));
          dit(m.cartes.filter((c) => c.groupe === 'enVente').every((c) => c.statut === 'enVente'), `${T} V1 … et seulement des cartes au statut « en vente »`, JSON.stringify(m.cartes));
          dit(g('aConfirmer') && g('aConfirmer').titre && vis('aConfirmer') === '20' && m.cartes.filter((c) => c.groupe === 'aConfirmer').every((c) => c.statut === 'aConfirmer'), `${T} V1 N°20 (compte lu il y a 30 h) : sous SON titre « à confirmer », jamais mêlé`, JSON.stringify(g('aConfirmer')));
          dit(g('vendu') && g('vendu').n === '2' && g('vendu').ouvert === '0' && g('vendu').bouton === 'false' && !m.cartes.some((c) => c.statut === 'vendu'), `${T} V1 « Vendus · 2 » (N°13, N°15 : vente PROUVÉE) REPLIÉ, aucune carte vendue visible`, JSON.stringify({ g: g('vendu'), c: m.cartes.filter((c) => c.statut === 'vendu') }));
          dit(!m.avant || ['9101', '9102'].includes(m.avant), `${T} V1 aucune mise en avant hors vente`, String(m.avant));
          dit(Object.keys(await liens()).length === 0 && !ecritures.some((e) => /vrm_lbc_liens/.test(e.corps)), `${T} V1 ouvrir : rien relié`, '');
          commun(m, 'V1');
          // V2 : il ouvre « Vendus ».
          await tap('[data-liaison-groupe-ouvrir="vendu"]'); await pg.waitForTimeout(300);
          await pg.locator('[data-liaison-candidate="9104"]').evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await imagesPretes(pg);
          m = await lire(pg); await shot(pg, '2-vendus-ouverts');
          const vendus = m.cartes.filter((c) => c.groupe === 'vendu');
          dit(vendus.map((c) => c.numero).sort().join() === '13,15' && vendus.every((c) => c.statut === 'vendu' && c.indice === 'Leboncoin'), `${T} V2 « Vendus » ouvert : N°13 et N°15, chacun « Vendu sur Vinted — supprime l'annonce Leboncoin »`, JSON.stringify(vendus));
          dit(m.cartes.filter((c) => c.statut !== 'vendu').every((c) => !c.indice), `${T} V2 l'indice « à supprimer » n'est QUE sur les vendus`, JSON.stringify(m.cartes));
          commun(m, 'V2');
          // V3 : toucher N°13 (vendu) ⇒ la question.
          await tap('[data-liaison-candidate="9104"]'); await attendre(pg, '[data-liaison-question]', 6000); await imagesPretes(pg);
          m = await lire(pg); await shot(pg, '3-question-vendu');
          dit(m.question && m.question.sorte === 'confirmer' && /vendu/.test(m.question.doutes) && m.question.ouiVendu, `${T} V3 toucher un VENDU ⇒ UNE question qui dit qu'il est vendu`, JSON.stringify(m.question));
          dit(!(await liens())[5001], `${T} V3 … rien n'est écrit avant SA réponse`, JSON.stringify(await liens()));
          commun(m, 'V3');
          await tap('[data-liaison-question-non]'); await pg.waitForTimeout(400);
          dit(!(await liens())[5001] && !(await lire(pg)).question, `${T} V3 « Non » ⇒ rien relié, retour aux candidates`, '');
          // V4 : « Oui, c'est N°13 ».
          await tap('[data-liaison-groupe-ouvrir="vendu"][aria-expanded="false"]').catch(() => {});
          await pg.waitForTimeout(200);
          await tap('[data-liaison-candidate="9104"]'); await attendre(pg, '[data-liaison-question-oui]', 6000);
          await tap('[data-liaison-question-oui]');
          await attendre(pg, '[data-liaison-apres-vendu]', 8000); await imagesPretes(pg);
          m = await lire(pg); await shot(pg, '4-a-supprimer');
          const l4 = await liens();
          dit(String(l4[5001]) === '13', `${T} V4 « Oui » ⇒ vrm_lbc_liens[5001] = 13 (SON geste)`, JSON.stringify(l4));
          dit(m.apres && m.apres.geste === 'lbc' && m.apres.supprimer === 'lbc' && m.apres.indice && m.apres.tard && m.pleins === 1, `${T} V4 puis le geste qui reste : « Supprimer l'annonce Leboncoin » (UN plein) et « Plus tard »`, JSON.stringify(m.apres));
          dit(m.apres && m.apres.porte === 'fermee', `${T} V4 extension absente ⇒ « Supprimer » éteint d'avance par la porte (rien ne peut partir)`, JSON.stringify(m.apres));
          dit((await suppressions()).length === 0, `${T} V4 RIEN n'est supprimé seul`, JSON.stringify(await suppressions()));
          commun(m, 'V4');
          await tap('[data-liaison-apres-tard]');
          const ok5 = await attendre(pg, '[data-liaison-annonce="Leboncoin:5002"]');
          dit(ok5 && !(await lire(pg)).apres && (await suppressions()).length === 0, `${T} V4 « Plus tard » ⇒ l'annonce suivante, toujours rien supprimé`, '');
          // V5 : un article EN VENTE se relie en un toucher.
          await imagesPretes(pg); m = await lire(pg);
          await shot(pg, '5-suivante');
          const c12 = m.avant === '9103' ? '[data-liaison-relier-avant]' : '[data-liaison-candidate="9103"]';
          await tap(c12); await pg.waitForTimeout(900);
          const l5 = await liens();
          dit(String(l5[5002]) === '12' && !(await lire(pg)).question, `${T} V5 un article EN VENTE : relié en UN toucher, sans question`, JSON.stringify({ l5, avant: m.avant }));
          dit(errs.length === 0, `${T} aucune erreur JS`, errs.slice(0, 2).join(' | '));
          await ctx.close();
        });
      }
    }
  } finally {
    if (b) await b.close().catch(() => {});
    srv.close();
  }
  console.log(`\n${ko ? '❌' : '✅'} relier-en-vente : ${ok} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
