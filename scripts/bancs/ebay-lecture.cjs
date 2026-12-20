// Banc : eBay sans aller sur eBay — la LECTURE (30 nov. 2026, lot ebay-complet-lecture —
// docs/passation/2026-11-30-ebay-complet-lecture.md). Rendu réel (dist/), FAUX eBay (/api/ebay rend la forme de la route :
// `status` avec `lecture` par compte, `favoris`, `messages`), données INVENTÉES (dépôt public). 390 tactile clair et
// sombre, 1512 clair et sombre. Captures : SHOT=prefixe (jamais commitées).
//   BANC_PORT=4893 SHOT=/tmp/lec node scripts/bancs/ebay-lecture.cjs
// On exige :
//   L1  eBay refuse la connexion : UNE carte « eBay ne se lit plus » sur Aujourd'hui, Ventes et Messages (le pseudo
//       du compte dit), son toucher mène à Réglages → Comptes eBay (`vrm:aller` vers `section=compte`) ;
//   L2  tout va bien (`lecture` sans raison) : AUCUNE carte ;
//   L3  eBay muet depuis 2 jours : la carte « eBay ne répond plus », son toucher RELIT eBay (`relire` envoyé) ;
//   L4  Ventes · eBay : les ventes eBay rangées se voient (la vente du jour, son titre) ;
//   L5  « Mes favoris eBay » (WatchList), prix et devise tels quels — (20 déc.) avec eBay (« Recherches et alertes eBay »), plus
//       en bas d'Achats : Achats · eBay n'en montre AUCUN ;
//   Q   pas de défilement de côté, la carte ≥ 44 px, aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4893;
const MAINTENANT = Date.parse('2026-11-30T09:00:00.000Z'), JOUR = 86400000, H = 3600000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');

const commande = (id, t, titre, sku) => ({ orderId: id, legacyOrderId: id, creationDate: iso(t), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  cancelStatus: { cancelState: 'NONE_REQUESTED' }, buyer: { username: 'acheteur_banc' },
  pricingSummary: { priceSubtotal: { value: '120.00', currency: 'EUR' }, total: { value: '120.00', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '120.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '15.60', currency: 'EUR' },
  lineItems: [{ lineItemId: 'L' + id, title: titre, sku, legacyItemId: '1100' + id.slice(-2), quantity: 1, lineItemCost: { value: '120.00', currency: 'EUR' },
    lineItemFulfillmentInstructions: { shipByDate: iso(t + 3 * JOUR) } }] });
const COMMANDES = [commande('27-00009-0001', MAINTENANT - 2 * H, 'Nike Dunk Low Panda 42 neuve', 'VRM-12'), commande('27-00009-0002', MAINTENANT - 3 * JOUR, 'Adidas Samba OG noire 43', 'VRM-7')];
const FAVORIS = [
  { itemId: '2200000001', titre: 'New Balance 550 blanc vert 43', prix: 89.9, devise: 'EUR', fin: iso(MAINTENANT + 3 * JOUR), photo: null, vendeur: 'boutique_x', enchere: false, offres: 0 },
  { itemId: '2200000002', titre: 'Air Jordan 1 Mid Chicago 44', prix: 40, devise: 'GBP', fin: iso(MAINTENANT + 1 * JOUR), photo: null, vendeur: 'uk_seller', enchere: true, offres: 3 },
];
const MESSAGES = [{ id: '7001', itemId: '110000000001', titre: 'Nike Dunk Low Panda 42 neuve', sender: 'acheteur_banc', subject: 'Question', body: 'Bonjour, elle taille normal ?', responses: [], status: 'Unanswered', date: iso(MAINTENANT - H), type: 'AskSellerQuestion' }];
const LECTURES = {
  reconnecter: { okA: MAINTENANT - 4 * JOUR, essaiA: MAINTENANT - 10 * 60000, raison: 'reconnecter', echecs: 3, depuis: MAINTENANT - 4 * JOUR },
  ok: { okA: MAINTENANT - 5 * 60000, essaiA: MAINTENANT - 5 * 60000, raison: null, echecs: 0, depuis: null },
  muet: { okA: MAINTENANT - 2 * JOUR, essaiA: MAINTENANT - 30 * 60000, raison: 'ebay', echecs: 12, depuis: MAINTENANT - 2 * JOUR },
};

let envois = [], lecture = 'reconnecter';
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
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
async function ouvrir(b, tel, sombre) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: sombre ? 'dark' : 'light', ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_dark', JSON.stringify(!!sombre));
    window.__aller = []; window.addEventListener('vrm:aller', (e) => { window.__aller.push(String(e.detail || '')); }, true);
  } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  const rows = [{ id: 'main', data: {} }, { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'julien-sneakers', type: 'professionnel', site: 'FR' }] } },
    { id: 'ebay_orders', data: { orders: COMMANDES, capturedAt: MAINTENANT - 5 * 60000, complet: true, lues: 2, total: 2 } },
    { id: 'ebay_listings', data: { items: [], capturedAt: MAINTENANT - 5 * 60000, complet: true } }];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    const a = body.action;
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'julien-sneakers', principal: true, relie: true, type: 'professionnel', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null, lecture: LECTURES[lecture] }] });
    if (a === 'relire') return j({ ok: true, lu: { commandes: true } });
    if (a === 'favoris') return j({ ok: true, favoris: FAVORIS, total: 2 });
    if (a === 'achats') return j({ ok: true, achats: [] });
    if (a === 'messages') return j({ ok: true, messages: MESSAGES, page: 1, totalPages: 1 });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (process.env.SHOT) { await pg.waitForTimeout(400); await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png` }).catch(() => {}); } };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const carte = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && r.width > 0 && r.height > 0; };
  const c = [...document.querySelectorAll('[data-ebay-connexion]')].filter(vis);
  const g = c[0] && c[0].querySelector('[data-ebay-connexion-geste]');
  return { n: c.length, cle: c[0] ? c[0].getAttribute('data-ebay-connexion') : null, txt: c[0] ? c[0].textContent : '', h: g ? Math.round(g.getBoundingClientRect().height) : 0, sw: document.documentElement.scrollWidth, iw: innerWidth };
});
// La ligne « N choses à régler » d'Aujourd'hui : attendre qu'elle compte au moins une alerte, puis ouvrir sa feuille.
const ouvrirAlertes = async (pg, tel) => {
  await pg.waitForFunction(() => { const l = document.querySelector('[data-alertes-ligne]'); return l && Number(l.getAttribute('data-alertes-ligne')) > 0; }, null, { timeout: 30000 }).catch(() => {});
  const o = pg.locator('[data-alertes-ouvrir]').first();
  if (await o.count()) { if (tel) await o.tap().catch(() => {}); else await o.click().catch(() => {}); await pg.waitForTimeout(600); }
};
const attendreCarte = (pg) => pg.waitForSelector('[data-ebay-connexion]', { timeout: 30000 }).catch(() => {});

async function rendu(b, { tel, sombre, nom }) {
  const t = nom;
  envois = []; lecture = 'reconnecter';
  const { ctx, pg, errs } = await ouvrir(b, tel, sombre);
  try {
    for (const [q, ecran] of [['tab=journee', 'aujourdhui'], ['tab=ventes&site=ebay', 'ventes'], ['tab=messages&site=ebay', 'messages']]) {
      await aller(pg, q);
      // Aujourd'hui (30 nov., « alertes en une ligne ») : la carte vit dans la feuille « N choses à régler ».
      if (ecran === 'aujourdhui') await ouvrirAlertes(pg, tel);
      await attendreCarte(pg);
      const c = await carte(pg);
      dit(c.n === 1 && c.cle === 'reconnecter' && /julien-sneakers/.test(c.txt) && c.h >= 44 && c.sw <= c.iw + 1, `${t} L1 — ${ecran} : UNE carte « eBay ne se lit plus » (le compte nommé, ≥ 44 px, pas de défilement de côté)`, JSON.stringify({ ...c, txt: c.txt.slice(0, 120) }));
      await shot(pg, `${nom}-${ecran}-reconnecter`);
      if (ecran === 'ventes') {
        await pg.waitForSelector('text=Nike Dunk Low Panda', { timeout: 20000 }).catch(() => {});
        const vu = await pg.evaluate(() => /Nike Dunk Low Panda/.test(document.body.innerText));
        dit(vu, `${t} L4 — Ventes · eBay : la vente eBay du jour se voit (son titre)`);
      }
    }
    await pg.click('[data-ebay-connexion-geste="reconnecter"]');
    await pg.waitForTimeout(400);
    const al = await pg.evaluate(() => window.__aller || []);
    dit(al.some((x) => /tab=plat_ebay/.test(x) && /section=compte/.test(x)), `${t} L1 — son toucher mène à Réglages → Comptes eBay`, JSON.stringify(al));
    await ctx.close();

    // L2 — tout va bien : aucune carte.
    lecture = 'ok';
    const o2 = await ouvrir(b, tel, sombre);
    await aller(o2.pg, 'tab=journee'); await o2.pg.waitForTimeout(6000); await ouvrirAlertes(o2.pg, tel);
    const c2 = await carte(o2.pg);
    dit(c2.n === 0 && envois.some((e) => e.action === 'status'), `${t} L2 — connexion bonne : AUCUNE carte (l'état a bien été lu)`, JSON.stringify(c2));
    await o2.ctx.close();

    // L3 — muet depuis 2 jours : « Réessayer » relit eBay.
    lecture = 'muet'; envois = [];
    const o3 = await ouvrir(b, tel, sombre);
    await aller(o3.pg, 'tab=journee'); await ouvrirAlertes(o3.pg, tel); await attendreCarte(o3.pg);
    const c3 = await carte(o3.pg);
    dit(c3.n === 1 && c3.cle === 'muet', `${t} L3 — eBay muet depuis 2 jours : la carte « eBay ne répond plus »`, JSON.stringify({ ...c3, txt: c3.txt.slice(0, 120) }));
    await shot(o3.pg, `${nom}-aujourdhui-muet`);
    const avant = envois.filter((e) => e.action === 'relire').length;
    await o3.pg.click('[data-ebay-connexion-geste="reessayer"]').catch(() => {});
    await o3.pg.waitForTimeout(2500);
    dit(envois.filter((e) => e.action === 'relire').length > avant, `${t} L3 — son toucher RELIT eBay (\`relire\` envoyé)`, String(envois.filter((e) => e.action === 'relire').length));
    // L5 — (20 déc., Julien : « mes favoris eBay tout en bas d'Achats, je sais pas pourquoi c'est là ») Achats · eBay n'en montre aucun ;
    // ils sont sur la page eBay « Recherches et alertes eBay » (`vrm:ebay-recherches`, Paramètres → eBay).
    await aller(o3.pg, 'tab=achats&site=ebay');
    await o3.pg.waitForTimeout(6000);
    const dansAchats = await o3.pg.evaluate(() => document.querySelectorAll('[data-ebay-favoris], [data-ebay-favori]').length);
    dit(dansAchats === 0, `${t} L5 — Achats · eBay : aucun « Mes favoris eBay »`, String(dansAchats));
    await o3.pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-recherches')));
    await o3.pg.waitForSelector('[data-ebay-recherches] [data-ebay-favori]', { timeout: 30000 }).catch(() => {});
    const f = await o3.pg.evaluate(() => ({ ids: [...document.querySelectorAll('[data-ebay-favori]')].map((e) => e.getAttribute('data-ebay-favori')), txt: (document.querySelector('[data-ebay-favoris]') || {}).textContent || '' }));
    dit(f.ids.join() === '2200000001,2200000002' && /89,90/.test(f.txt) && /GBP/.test(f.txt) && /Mes favoris eBay/.test(f.txt), `${t} L5 — eBay (Recherches et alertes) : « Mes favoris eBay », prix et devise tels quels (GBP jamais converti)`, JSON.stringify({ ids: f.ids, txt: f.txt.slice(0, 200) }));
    await o3.pg.locator('[data-ebay-favoris]').first().scrollIntoViewIfNeeded().catch(() => {});
    await shot(o3.pg, `${nom}-achats-favoris`);
    const sw = await o3.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    dit(sw <= 1, `${t} Q — Achats : pas de défilement de côté`, String(sw));
    dit(!errs.length && !o3.errs.length, `${t} Q — aucune erreur de page`, [...errs, ...o3.errs].slice(0, 2).join(' | '));
    await o3.ctx.close();
  } catch (e) { dit(false, `${t} — exécuté`, String(e && e.stack || e).slice(0, 300)); try { await ctx.close(); } catch (_) {} }
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  await new Promise((ok) => srv.listen(PORT, ok));
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [tel, sombre, nom] of [[true, false, '390-clair'], [true, true, '390-sombre'], [false, false, '1512-clair'], [false, true, '1512-sombre']]) await rendu(b, { tel, sombre, nom });
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
