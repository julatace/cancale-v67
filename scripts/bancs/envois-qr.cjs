// Banc : « ENVOIS SANS IMPRESSION » (9 déc. 2026) — données INVENTÉES (dépôt public), à la FORME mesurée dans la base :
// `lbc_ventes.data.ventes[*].label` = { qrUrl: https://api.leboncoin.fr/api/shippingproxy/v1/parcels/{uuid}/qrcode.png,
// voucherUrl: …/parcels/{le même uuid}/label, reference, trackingUrl } (Mondial Relay).
// Base : trois ventes Leboncoin IDENTIQUES (même titre, même prix, même photo, même compte) à poster :
//   T1 et T2 portent CHACUNE leur QR de dépôt (deux colis distincts) ; T3 n'a que son PDF (pas lisible au téléphone : « pas su »).
// Pour chaque rendu (390 tactile, 1512 souris, sombre) :
//   Q1  Ventes · À envoyer : la ligne « À présenter au dépôt · QR » compte 2 (`data-vn-qr`) et dit « rien à imprimer »
//       (`data-vn-qr-rien=1`) ; aucun plein « Imprimer N » (rien de prêt à imprimer) ;
//   Q2  son toucher ouvre la feuille (`data-gd`) : 2 diapositives, celle de T1 montre l'adresse du QR de T1 (jamais celle de T2),
//       celle de T2 celle de T2 ; T3 n'y est pas ; N° gravé de CHAQUE vente (par son annonce) ;
//   Q3  la feuille tient l'écran allumé (Wake Lock demandé, `data-gd-veille`) et se ferme (×) ;
//   Q4  la publication `vrm_envois_qr` : 2 envois, ni prix ni compte ; Aujourd'hui montre la même ligne (`data-v2-qr` = 2) ;
//   Q5  aucune erreur de page.
// Preuve : `BANC_DIST=<build d'origin/main>` ⇒ rouge (ni ligne ni feuille). Lancer : BANC_PORT=8981 node scripts/bancs/envois-qr.cjs
// Captures : SHOT=/chemin/prefixe
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();
const PNG = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'icon-192.png'));

const UUID = { T1: '11111111-aaaa-4bbb-8ccc-000000000001', T2: '22222222-aaaa-4bbb-8ccc-000000000002', T3: '33333333-aaaa-4bbb-8ccc-000000000003' };
const qrDe = (t) => `https://api.leboncoin.fr/api/shippingproxy/v1/parcels/${UUID[t]}/qrcode.png`;
const pdfDe = (t) => `https://api.leboncoin.fr/api/shippingproxy/v1/parcels/${UUID[t]}/label`;
const vente = (t, item, qr) => ({ txId: t, itemId: item, isSeller: true, title: 'Nike Air Force 1 blanche 42', price: 6000, prixListe: 6000, dateVente: iso(AUJ - J),
  stepStatus: 'validation', stepLabel: 'Colis à envoyer', parcelColor: 'pending', parcelStatus: 'waiting', deliveryMethod: 'mondial_relay', deliveryLabel: 'Mondial Relay', account: 'lbc-banc', accountName: 'compte-banc',
  image: 'https://img.example/meme-photo.jpg', at: iso(AUJ - J),
  label: { reference: 'REF' + item, trackingUrl: 'https://www.example.com/suivi?ens=X', voucherUrl: pdfDe(t), ...(qr ? { qrUrl: qrDe(t) } : {}) } });
const MAIN = {
  vinted_annonce_numeros: { L1: { numero: '41', title: 'Nike Air Force 1 blanche 42' }, L2: { numero: '42', title: 'Nike Air Force 1 blanche 42' }, L3: { numero: '43', title: 'Nike Air Force 1 blanche 42' } },
  vinted_used_numeros: ['41', '42', '43'],
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  { id: 'lbc_ventes', data: { updatedAt: iso(AUJ - 3600e3), ventes: { T1: vente('T1', 'L1', true), T2: vente('T2', 'L2', true), T3: vente('T3', 'L3', false) } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const PORT = Number(process.env.BANC_PORT) || 0;
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};

async function ouvrir(b, port, tel) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, locale: 'fr-FR', colorScheme: 'dark' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try {
    window.__wl = 0;
    const wl = { request: async () => { window.__wl++; return { release: async () => {}, addEventListener: () => {} }; } };
    Object.defineProperty(navigator, 'wakeLock', { value: wl, configurable: true });
  } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  // Posée APRÈS le fourre-tout : Playwright essaie la dernière route d'abord. L'image du QR de Leboncoin (une image de banc).
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{}' }));
  await pg.route(/api\.leboncoin\.fr\/api\/shippingproxy\/v1\/parcels\/[^/]+\/qrcode\.png$/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));   // APRÈS `**/api/**` : Playwright essaie la dernière route d'abord (le QR a « /api/ » dans son chemin)
  await pg.addInitScript(({ m }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1');   // le design de production (Aujourd’hui natif) for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
  } catch (_) {} }, { m: MAIN });
  return { ctx, pg, errs };
}
const toucher = async (pg, tel, sel) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await l.tap(); else await l.click(); return true; };

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const tel of [true, false]) {
      const nom = tel ? '390' : '1512';
      const r = await ouvrir(b, port, tel);
      await r.pg.goto(`http://localhost:${port}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
      await r.pg.waitForSelector('[data-vn-qr]', { timeout: 45000 }).catch(() => {});
      await r.pg.waitForTimeout(1200);
      const l = await r.pg.evaluate(() => { const e = document.querySelector('[data-vn-qr]'); const o = document.querySelector('[data-vn-qr-ouvrir]');
        return e ? { n: e.getAttribute('data-vn-qr'), rien: o && o.getAttribute('data-vn-qr-rien'), txt: e.textContent.replace(/\s+/g, ' ').trim(), plein: (() => { const p = document.querySelector('[data-vn-plein]'); return p ? p.getAttribute('data-vn-plein') : null; })() } : null; });
      dit(!!l && l.n === '2' && l.rien === '1' && /présenter au dépôt/i.test(l.txt) && /rien à imprimer/i.test(l.txt), `${nom} : Q1 — « À présenter au dépôt · QR » = 2, « rien à imprimer »`, JSON.stringify(l));
      // v4 (9 déc.) : le bouton « Imprimer » est là dès la 1re image, à 0 quand rien n'est à imprimer ; la règle = les QR n'y comptent pas.
      dit(!!l && (l.plein == null || l.plein === '0'), `${nom} : Q1 — aucun « Imprimer N » (les QR ne comptent pas : 0)`, JSON.stringify(l && l.plein));
      if (process.env.SHOT) await r.pg.screenshot({ path: `${process.env.SHOT}-${nom}-ventes.png` }).catch(() => {});
      await toucher(r.pg, tel, '[data-vn-qr-ouvrir]');
      await r.pg.waitForSelector('[data-gd] [data-gd-qr="lu"] img', { timeout: 8000 }).catch(() => {});
      await r.pg.waitForTimeout(800);
      const f = await r.pg.evaluate(() => { const g = document.querySelector('[data-gd]'); if (!g) return null;
        return { n: g.getAttribute('data-gd-n'), veille: g.getAttribute('data-gd-veille'), wl: window.__wl,
          diapos: [...g.querySelectorAll('[data-gd-diapo]')].map((d) => ({ tx: d.getAttribute('data-gd-tx'), num: d.getAttribute('data-gd-num'), img: (d.querySelector('img') || {}).src || '', plaque: (d.querySelector('[data-n-plaque],.n-plaque') || { textContent: '' }).textContent.trim() })) }; });
      const d1 = f && f.diapos.find((d) => d.tx === 'T1'), d2 = f && f.diapos.find((d) => d.tx === 'T2');
      dit(!!f && f.n === '2' && f.diapos.length === 2 && !f.diapos.some((d) => d.tx === 'T3'), `${nom} : Q2 — la feuille : 2 envois au QR, pas la vente sans QR`, JSON.stringify(f && f.diapos.map((d) => d.tx)));
      dit(!!d1 && d1.img.includes(UUID.T1) && !d1.img.includes(UUID.T2) && !!d2 && d2.img.includes(UUID.T2) && !d2.img.includes(UUID.T1), `${nom} : Q2 — chaque vente identique montre SON QR (par son colis)`, JSON.stringify([d1 && d1.img.slice(-50), d2 && d2.img.slice(-50)]));
      dit(!!d1 && d1.num === '41' && !!d2 && d2.num === '42', `${nom} : Q2 — le N° de CHAQUE vente (par son annonce)`, JSON.stringify([d1 && d1.num, d2 && d2.num]));
      dit(!!f && f.veille === 'actif' && f.wl >= 1, `${nom} : Q3 — l’écran reste allumé (Wake Lock)`, JSON.stringify(f && [f.veille, f.wl]));
      if (process.env.SHOT) await r.pg.screenshot({ path: `${process.env.SHOT}-${nom}-feuille.png` }).catch(() => {});
      await toucher(r.pg, tel, '[data-gd-fermer]');
      await r.pg.waitForTimeout(500);
      dit(!(await r.pg.$('[data-gd]')), `${nom} : Q3 — la feuille se ferme`);
      const pub = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_envois_qr')); } catch (_) { return null; } });
      const envois = pub && Array.isArray(pub.envois) ? pub.envois : [];
      dit(envois.length === 2 && envois.every((e) => !('price' in e) && !('accountName' in e) && !('image' in e)), `${nom} : Q4 — \`vrm_envois_qr\` : 2 envois, ni prix ni compte ni photo`, JSON.stringify(envois.map((e) => Object.keys(e).join('|'))));
      await r.pg.goto(`http://localhost:${port}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await r.pg.waitForSelector('[data-v2-qr]', { timeout: 30000 }).catch(() => {});
      await r.pg.waitForTimeout(800);
      const a = await r.pg.evaluate(() => { const e = document.querySelector('[data-v2-qr]'); return e ? e.getAttribute('data-v2-qr') : null; });
      dit(a === '2', `${nom} : Q4 — Aujourd’hui : la même ligne (2)`, String(a));
      if (process.env.SHOT) await r.pg.screenshot({ path: `${process.env.SHOT}-${nom}-journee.png` }).catch(() => {});
      dit(!r.errs.length, `${nom} : Q5 — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nenvois-qr : tout est vert');
  process.exit(ko ? 1 : 0);
})();
