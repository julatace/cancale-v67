// Banc : « MEILLEURE VENTE » = CE QU'IL A VENDU (30 déc., meilleure-vente). Données INVENTÉES (dépôt public), le harnais
// de scripts/bancs/stats-plus.cjs : 6 ventes Vinted faites (dont l'Air Max 1 à 115 €, livrée, PAS finalisée, et 3
// finalisées au prix d'achat connu, la meilleure +59 €), une annulée à 300 €, une Leboncoin à 40 €.
// Exige, dans Statistiques → Plus de chiffres → Mes records : la meilleure vente = 115 € (Air Max 1), jamais l'annulée ;
// sa feuille dit la règle et « connu une fois la vente finalisée » ; la carte au bénéfice s'appelle « les plus rentables ».
// Rouge sur le code d'avant (il montrait +59 €, la finalisée la plus rentable).
// Lancer : npm run build && BANC_PORT=46xx node scripts/bancs/meilleure-vente.cjs (SHOTS=<dossier>, VUES=390-sombre,1512-sombre).
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4633);
// `BANC_URL` : un serveur déjà lancé (ex. `npx vite`, quand la machine n'a pas la mémoire d'un build) ; sinon dist/ servi ici.
const BASE = process.env.BANC_URL || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.VUES ? process.env.VUES.split(',') : null;

const maintenant = new Date(2026, 10, 2, 17, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111';
let nPhoto = 0;
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString(), photo: { url: `https://images1.vinted.net/t/b${++nPhoto}/f800/${id}.jpeg?s=x` } });
const VENTES = [
  vente(8001, 'Salomon XT-6 noir taille 38,5', 70, 'Le paiement a été validé', il(0, 11), 'needs_action'),
  vente(8002, 'Adidas Samba OG noir gomme taille 40', 72, 'Le paiement a été validé', il(1, 9), 'needs_action'),
  vente(8003, 'New Balance 550 vert taille 42', 88, 'Le colis est en route', il(3, 10), 'waiting'),
  vente(8004, 'Nike Air Max 1 rouge taille 43', 115, 'Le colis a été livré', il(1, 10), 'waiting'),
  vente(8005, 'Asics Gel-Kayano 14 argent taille 44', 89, 'Commande finalisée', il(9), 'completed'),
  vente(8006, 'Nike Shox TL noir taille 41', 95, 'Commande annulée', il(1), 'failed'),
  vente(8007, 'Nike Dunk Low gris taille 42', 65, 'Commande finalisée', il(20), 'completed'),
  vente(8008, 'Vans Old Skool noir taille 40', 55, 'Commande finalisée', il(25), 'completed'),
  vente(8009, 'Jordan 4 Retro taille 44', 300, 'Commande annulée', il(2), 'failed'),
];
// Vendu de novembre, à la main : 70 + 72 + 115 (8003 et 8005 sont d'octobre, 8006 annulée).
const VINTED_NOV = 25700, LBC_NOV = 4000;
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'boutique_test', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() }];
const cap = maintenant.toISOString();
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  { id: `harvest_${A}_listings`, data: { capturedAt: cap, payload: { items: [], pagination: null } } },
  { id: `harvest_${A}_txn_8005`, data: { capturedAt: cap, payload: { transaction: { id: 8005, item_id: 8905, status: 450, status_title: 'Commande finalisée', status_updated_at: il(6, 9).toISOString() } } } },
  { id: 'lbc_ventes', data: { ventes: { T77: { txId: 'T77', isSeller: true, title: 'Nike Air Max 90 blanche', price: 4000, dateVente: il(0, 10).toISOString(), status: 'paid', account: 'lbc_test', at: cap } } } },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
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
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#dfe3e8', '#e8e1d8', '#dfe5dd'][k % 3]}"/></svg>`;

const contexte = async (b, vp, sombre) => {
  const ctx = await b.newContext({ serviceWorkers: 'block' /* servi construit, sw.js irait chercher les photos hors des routes du banc */, viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((s) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s));
    localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
    localStorage.setItem('vrm_stats_replis', JSON.stringify({ 'plus-natif': true, plus: true }));
    // Le relevé des ventes FINALISÉES, comme Ventes le publie : 8005, 8007, 8008, au prix d'achat connu (inventé).
    localStorage.setItem('vrm_stats_ventes', JSON.stringify({ v: 1, at: Date.now(), l: [['Vinted', 'boutique_test', '8005', new Date(2026, 9, 24, 12).getTime(), 89, 30, 0, 'Asics Gel-Kayano 14 argent taille 44'], ['Vinted', 'boutique_test', '8007', new Date(2026, 9, 13, 12).getTime(), 65, 20, 0, 'Nike Dunk Low gris taille 42'], ['Vinted', 'boutique_test', '8008', new Date(2026, 9, 8, 12).getTime(), 55, 15, 0, 'Vans Old Skool noir taille 40']] }));
    // (stats-plus) Un relevé de ventes finalisées de novembre (une au prix d'achat inconnu) et
    // l'âge du stock publié par Annonces — inventés, pour voir les blocs REMPLIS.
    if (!localStorage.getItem('vrm_stats_stock')) localStorage.setItem('vrm_stats_stock', JSON.stringify({ v: 1, at: Date.now(), parCatalogue: {}, dort: { total: 23, datesConnues: 21, seuils: { 30: { n: 9, valeur: 0, nCout: 0, cout: 0 }, 60: { n: 6, valeur: 0, nCout: 0, cout: 0 }, 90: { n: 4, valeur: 0, nCout: 0, cout: 0 } } } }));
    if (!localStorage.getItem('vrm_carte_stats')) localStorage.setItem('vrm_carte_stats', JSON.stringify({ v: 1, pages: { journee: { g: { id: 'vendu', p: 'jour' }, c: [{ id: 'vendu', p: 'mois' }, { id: 'ventes', p: 'mois' }, { id: 'panier' }, { id: 'aposter' }, { id: 'stock' }, { id: 'objectif' }] } } }));
    localStorage.setItem('vinted_sale_overrides', JSON.stringify({ '8004': { buyPrice: '45', numero: '23' }, '8005': { buyPrice: '30', numero: '61' }, '8001': { numero: '99', buyPrice: '28' } }));
    if (!localStorage.getItem('vrm_benefice_jours')) {
      const j = (n, ca, nCout, cout, caCouvert, frais) => [n, ca, frais, nCout, cout, caCouvert, frais, 0, 0, 0, 0, 0];
      localStorage.setItem('vrm_benefice_jours', JSON.stringify({ v: 2, jours: { '2026-10-03': j(3, 22800, 3, 10200, 22800, 0), '2026-11-01': j(2, 17800, 2, 7500, 17800, 0) } }));
      localStorage.setItem('vrm_compta', JSON.stringify({ sansDepenses: { at: Date.now() } }));
      localStorage.setItem('vinted_regime', JSON.stringify('micro'));
    }
  } catch (_) {} }, !!sombre);
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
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
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/compte?mode=abonnement*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true, lecture: true, plan: 'pro', droits: { calculs: true } }) }));
  // L'offre : accès ouvert (le banc juge Statistiques, pas l'abonnement). Enregistrée en dernier ⇒ servie la première.
  await pg.route('**/rest/v1/rpc/vrm_acces*', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ obligatoire: false, proprietaire: true, acces: true, lecture: true }) }));
  return { ctx, pg, errs };
};
const aller = async (pg, tab, attend) => {
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.locator(attend).first().waitFor({ timeout: 30000 });
  await pg.waitForTimeout(2200);
};
// La carte d'une page, lue dans le DOM (data-* et nombres rendus).
const carte = (pg, page) => pg.evaluate((page) => {
  const c = document.querySelector(`[data-carte-stats="${page}"]`);
  if (!c) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const g = c.querySelector('.vrm-fu-grand');
  const m = c.querySelector('[data-carte-modifier]');
  return {
    perimetre: c.getAttribute('data-carte-perimetre'), defaut: c.getAttribute('data-carte-defaut'), visible: vis(c),
    grand: g ? { id: g.getAttribute('data-carte-chiffre'), p: g.getAttribute('data-carte-p'), v: g.getAttribute('data-carte-valeur'), t: g.innerText.trim() } : null,
    cases: [...c.querySelectorAll('.vrm-fu-case')].map((x) => ({ id: x.getAttribute('data-carte-chiffre'), p: x.getAttribute('data-carte-p'), v: x.getAttribute('data-carte-valeur'), t: x.innerText.replace(/\n/g, ' · ') })),
    modifier: m ? Math.round(m.getBoundingClientRect().height) : 0,
    zeroMenteur: [...c.querySelectorAll('[data-carte-valeur=""]')].some((x) => /(^|\s)0(,00)?\s?€?$/.test((x.querySelector('b') || x).innerText.trim())),
  };
}, page);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);


(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, true, '1512-sombre'], [{ width: 390, height: 844 }, false, '390-clair']]) {
      if (VUES && !VUES.includes(nom)) continue;
      console.log(`\n══ ${nom}`);
      const { ctx, pg, errs } = await contexte(b, vp, sombre);
      await essaie('Mes records', async () => {
        await pg.goto(`${BASE}/?tab=dashboard`, { waitUntil: 'domcontentloaded' });
        const rec = pg.locator('[data-sp-record="vente"]').first();
        await rec.waitFor({ timeout: process.env.BANC_URL ? 180000 : 45000 }).catch(async (e) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `diag-${nom}.png`) }); const t = await pg.evaluate(() => document.body.innerText.slice(0, 600)); console.log('    page : ' + t.replace(/\s+/g, ' ')); throw e; });
        await pg.waitForFunction(() => { const r = document.querySelector('[data-sp-record="vente"]'); return r && !/je lis/.test(r.textContent || ''); }, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const R = await pg.evaluate(() => { const r = document.querySelector('[data-sp-record="vente"]'); return r ? { v: r.getAttribute('data-sp-record-v'), etat: r.getAttribute('data-sp-record-etat'), txt: (r.textContent || '').replace(/\s+/g, ' ').trim() } : null; });
        dit(!!R && R.v === '11500', 'meilleure vente : 115 € (Air Max 1, livrée, pas encore finalisée)', JSON.stringify(R));
        dit(!!R && /Air Max 1/.test(R.txt), 'son titre est celui de SA vente', R && R.txt);
        dit(!!R && R.v !== '30000', 'la Jordan annulée (300 €) n’est jamais la meilleure vente', R && R.v);
        const P = await pg.evaluate(() => { const r = document.querySelector('[data-sp-record="vente"]'); const im = r && r.querySelector('img[data-mr-photo="1"]'); const q = document.querySelector('[data-sp-record="rapide"]');
          const tuiles = [...document.querySelectorAll('[data-sp-records] > [data-sp-record]')].map((t) => Math.round(t.getBoundingClientRect().height));
          const sous = [...document.querySelectorAll('[data-sp-records] .vrm-mr-sous')].map((x) => Math.round(x.getBoundingClientRect().height));
          return { photo: im ? im.getAttribute('src') : null, rapide: q ? q.getAttribute('data-sp-record-etat') : null, rapideTxt: q ? (q.querySelector('.vrm-mr-val')?.textContent || '') : '', rapidePq: !!(q && q.querySelector('[data-n-pourquoi]')), tuiles, sous }; });
        dit(!!P.photo && /\/8004\.jpeg/.test(P.photo), 'la meilleure vente montre SA photo (transaction 8004)', JSON.stringify(P));
        dit(P.rapide === 'pas-assez' && P.rapideTxt.trim().length > 0 && P.rapideTxt.trim().split(/\s+/).length <= 2 && P.rapidePq, 'vente la plus rapide inconnue : un mot (« Bientôt ») et la raison sous « Pourquoi ? »', JSON.stringify(P));
        dit(P.tuiles.length >= 3 && Math.max(...P.tuiles) - Math.min(...P.tuiles) <= 1, 'les tuiles ont la même hauteur', JSON.stringify(P.tuiles));
        dit(P.sous.length >= 3 && P.sous.every((h) => h <= 17), 'chaque sous-titre tient sur UNE ligne', JSON.stringify(P.sous));
        const top = await pg.evaluate(() => { const c = document.querySelector('[data-sv-carte="meilleures"]'); return c ? (c.textContent || '').replace(/\s+/g, ' ').slice(0, 80) : null; });
        dit(!!top && /plus rentables/.test(top), 'la carte classée au bénéfice s’appelle « Tes 10 ventes les plus rentables »', top);
        const carteRec = pg.locator('[data-sv-carte="records"]').first();
        await carteRec.scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForTimeout(400);
        if (SHOTS) await carteRec.screenshot({ path: path.join(SHOTS, `meilleure-records-${nom}.png`) }).catch(() => {});
        if (R && R.etat == null) {
          await rec.click();
          await pg.locator('[data-sp-record-feuille="vente"]').waitFor({ timeout: 8000 });
          await pg.waitForTimeout(700);
          const F = await pg.evaluate(() => (document.querySelector('[data-sp-record-feuille="vente"]')?.textContent || '').replace(/\s+/g, ' '));
          const H = await pg.evaluate(() => { const f = document.querySelector('[data-sp-record-feuille="vente"]'); const b = f && f.querySelector('[data-mr-rang="brut"] dd'); const p = f && f.querySelector('details[data-n-pourquoi]'); return { photo: !!(f && f.querySelector('[data-mr-photo="1"]')), brut: b ? b.textContent : '', regleCachee: !!p && !p.open, rangs: f ? f.querySelectorAll('[data-mr-rang]').length : 0 }; });
          dit(H.photo && /^—/.test(H.brut.trim()) && /finalisation/.test(H.brut) && H.regleCachee && H.rangs >= 3 && H.rangs <= 4, 'feuille : photo, bénéfice « — · après finalisation », 3–4 rangées, la règle sous « Pourquoi ? » (fermé)', JSON.stringify(H));
          await pg.locator('[data-sp-record-feuille="vente"] details[data-n-pourquoi] > summary').first().click().catch(() => {});
          await pg.waitForTimeout(300);
          const F2 = await pg.evaluate(() => (document.querySelector('[data-sp-record-feuille="vente"]')?.textContent || '').replace(/\s+/g, ' '));
          dit(/finalisées ou non/.test(F2), 'ouvert, « Pourquoi ? » dit la règle (ventes faites, finalisées ou non)', F2.slice(0, 300));
          await pg.locator('[data-sp-record-feuille="vente"] details[data-n-pourquoi] > summary').first().click().catch(() => {});
          await pg.waitForTimeout(300);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `meilleure-feuille-${nom}.png`) });
        } else dit(false, 'la meilleure vente se touche (feuille)', JSON.stringify(R));
      });
      dit(!errs.length, 'aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
