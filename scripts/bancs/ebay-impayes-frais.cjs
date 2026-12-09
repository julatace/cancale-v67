// Banc : Ventes — « Acheteurs qui n'ont pas payé » ; eBay → Argent — « Frais eBay par vente » (9 déc., lot ebay-impayes-frais).
// La page RENDUE (vrai dist/), données INVENTÉES (aucune fx/), 390 px tactile et 1512 px, clair et sombre. Jugé sur
// les data-* (§6.5) :
//   I. une commande impayée depuis 6 jours ⇒ prête, « Annuler » ; une impayée depuis 2 jours ⇒ en attente, AUCUN
//      bouton ; une payée ⇒ absente. « Annuler » ⇒ la feuille de confirmation, AUCUNE requête avant SON « oui » ;
//      « Garder » ⇒ rien ; « Annuler la commande » ⇒ UNE requête `annulerimpaye {orderId, confirme:true}` ; la route
//      rend « envoyée, pas encore relue CANCELED » ⇒ jamais « fait » ; puis « fait » relu ⇒ dit fait.
//   F. les frais du mois : la vente comptée (payé, frais de vente, fixe, pub, reçu) aux nombres de la route ; la vente
//      en dollars MISE À PART et nommée ; « au moins » + « 1 ventes sur 2 » ; le CSV téléchargé = les mêmes nombres ;
//      aucun « encaissé », aucun mot de chaussure ; route en panne ⇒ « Réessayer », jamais un 0.
//   aucun débordement, cibles ≥ 44 px au doigt, aucune erreur de page ; captures à REGARDER (BANC_CAPTURE).
// Lancer : npm run build, puis BANC_PORT=4911 node scripts/bancs/ebay-impayes-frais.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = (() => { try { return require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); } catch (_) { return require('playwright'); } })();   // un worktree n'a pas son node_modules
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4911;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-impayes-frais');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const MAINTENANT = Date.parse('2026-12-09T11:00:00.000Z'), J = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const commande = (id, jours, paiement, titre, sku) => ({ orderId: id, legacyOrderId: id, creationDate: iso(MAINTENANT - jours * J), orderPaymentStatus: paiement,
  orderFulfillmentStatus: paiement === 'PAID' ? 'FULFILLED' : 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  pricingSummary: { total: { value: '120.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '108.45', currency: 'EUR' } }, totalMarketplaceFee: { value: '11.55', currency: 'EUR' },
  lineItems: [{ lineItemId: 'L' + id, title: titre, sku, legacyItemId: '1100' + id.slice(-1), quantity: 1 }] });
const U1 = '12-00001-00001', U2 = '12-00001-00002', P1 = '12-00001-00003', P2 = '12-00001-00004';
const COMMANDES = [commande(U1, 6, 'PENDING', 'Lampe de bureau en laiton', 'VRM-21'), commande(U2, 2, 'PENDING', 'Montre automatique acier', 'VRM-22'),
  commande(P1, 7, 'PAID', 'Veste en laine bleu marine', 'VRM-23'), commande(P2, 5, 'PAID', 'Appareil photo argentique', 'VRM-24')];
// Les transactions de la Finances API (forme de la documentation) ⇒ lignes par le VRAI module.
const TRANSACTIONS = [
  { transactionId: 'T1', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: P1, transactionDate: iso(MAINTENANT - 7 * J), amount: { value: '108.45', currency: 'EUR' }, totalFeeBasisAmount: { value: '120.00', currency: 'EUR' }, totalFeeAmount: { value: '11.55', currency: 'EUR' },
    orderLineItems: [{ lineItemId: 'L', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: { value: '11.20', currency: 'EUR' } }, { feeType: 'FINAL_VALUE_FEE_FIXED_PER_ORDER', amount: { value: '0.35', currency: 'EUR' } }] }] },
  { transactionId: 'A1', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', transactionDate: iso(MAINTENANT - 6 * J), amount: { value: '3.00', currency: 'EUR' }, references: [{ referenceId: P1, referenceType: 'ORDER_ID' }] },
  { transactionId: 'T2', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: P2, transactionDate: iso(MAINTENANT - 5 * J), amount: { value: '80.00', currency: 'USD' }, totalFeeBasisAmount: { value: '90.00', currency: 'USD' }, totalFeeAmount: { value: '10.00', currency: 'USD' },
    orderLineItems: [{ lineItemId: 'L', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: { value: '10.00', currency: 'USD' } }] }] },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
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

// `cas` : { panne, issue: 'envoye' | 'fait' }
async function ouvrir(b, vp, sombre, cas, M) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: sombre ? 'dark' : 'light', acceptDownloads: true, serviceWorkers: 'block', ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  const envois = [];
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vinted_dark', JSON.stringify(!!s)); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  const rows = [{ id: 'main', data: {} }, { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique-banc', type: 'professionnel', site: 'FR' }] } },
    { id: 'ebay_orders', data: { orders: COMMANDES, capturedAt: MAINTENANT - 5 * 60000, complet: true, lues: 4, total: 4 } },
    { id: 'ebay_listings', data: { items: [], capturedAt: MAINTENANT - 5 * 60000, complet: true } }];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  let annulations = 0;
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    const a = body.action;
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique-banc', principal: true, relie: true, type: 'professionnel', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (a === 'argent') return j({ ok: true, solde: null, versements: [], commandes: {}, horsVente: {}, complet: true });
    if (a === 'fraisventes') {
      if (cas.panne) return j({ ok: false, reason: 'pas-su', error: 'eBay n’a pas rendu tes frais.' });
      return j({ ok: true, mois: body.mois, complet: true, lignes: body.mois === '2026-12' ? M.fraisParCommande(TRANSACTIONS).map(({ vente, ...l }) => l) : [] });
    }
    if (a === 'annulerimpaye') {
      if (body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      annulations++;
      return j(cas.issue === 'fait' ? { ok: true, fait: true, orderId: body.orderId, commandeRangee: true } : { ok: true, fait: false, envoye: true, orderId: body.orderId, etat: 'CANCEL_REQUESTED' });
    }
    return j({ ok: true });
  });
  const aller = async (q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
  await aller('tab=ventes');
  return { ctx, pg, errs, envois, aller, nAnnul: () => annulations };
}
const lire = (pg) => pg.evaluate(() => {
  const a = (e, k) => (e ? e.getAttribute(k) : null);
  const frais = document.querySelector('[data-eif-frais]');
  return {
    impayes: [...document.querySelectorAll('[data-eif-impaye]')].map((e) => ({ id: a(e, 'data-eif-impaye'), etat: a(e, 'data-eif-etat'), bouton: !!e.querySelector('[data-eif-annuler]'), txt: e.innerText })),
    frais: a(frais, 'data-eif-frais'),
    total: a(document.querySelector('[data-eif-total]'), 'data-eif-total'), n: a(document.querySelector('[data-eif-total]'), 'data-eif-n'), sur: a(document.querySelector('[data-eif-total]'), 'data-eif-sur'),
    ventes: [...document.querySelectorAll('[data-eif-vente]')].map((e) => ({ id: a(e, 'data-eif-vente'), recu: a(e, 'data-eif-recu'),
      champs: Object.fromEntries([...e.querySelectorAll('[data-eif-champ]')].map((c) => [a(c, 'data-eif-champ'), a(c.querySelector('[data-eif-val]'), 'data-eif-val')])) })),
    apart: [...document.querySelectorAll('[data-eif-apart]')].map((e) => ({ id: a(e, 'data-eif-apart'), raison: a(e, 'data-eif-raison'), txt: e.innerText })),
    csv: !!document.querySelector('[data-eif-csv]'), reessayer: !!document.querySelector('[data-eif-reessayer]'),
    confirmation: !!document.querySelector('.vrm-confirmation'),
    texte: [...document.querySelectorAll('.eif-impayes, .eif-frais')].map((e) => e.innerText).join('\n'),
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('.eif-impayes button, .eif-frais button, .eif-frais select')]
  .filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height), w: Math.round(r.width) }; })
  .filter((c) => c.h > 0 && (c.h < 44 || c.w < 44)));
const toucher = async (pg, sel, tel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (tel) await l.tap(); else await l.click(); };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const M = await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'ebay-impayes-frais.js'));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair'), tel = vp.width < 600;
    await essaie(nom, async () => {
      const { ctx, pg, errs, envois, aller, nAnnul } = await ouvrir(b, vp, sombre, { issue: 'envoye' }, M);
      await pg.waitForSelector('[data-eif-impaye]', { timeout: 30000 });
      let s = await lire(pg);
      const i1 = s.impayes.find((x) => x.id === U1), i2 = s.impayes.find((x) => x.id === U2);
      dit(i1 && i1.etat === 'pret' && i1.bouton && /6 jours/.test(i1.txt), `${nom} I1 impayée depuis 6 j ⇒ prête, « Annuler »`, JSON.stringify(s.impayes));
      dit(i2 && i2.etat === 'attente' && !i2.bouton, `${nom} I2 délai pas fini ⇒ en attente, aucun bouton`, JSON.stringify(i2));
      dit(!s.impayes.some((x) => x.id === P1 || x.id === P2), `${nom} I3 une commande payée n’y est pas`);
      dit(s.sw <= s.cw + 1, `${nom} Ventes : aucun débordement horizontal`, s.sw + ' > ' + s.cw);
      if (tel) { const p = await petites(pg); dit(!p.length, `${nom} Ventes : cibles ≥ 44 px au doigt`, JSON.stringify(p)); }
      await pg.locator('.eif-impayes').first().scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPT, nom + '-impayes.png') });
      // L'annulation : rien avant SON « oui ».
      await toucher(pg, `[data-eif-annuler="${U1}"]`, tel);
      await pg.waitForSelector('.vrm-confirmation', { timeout: 5000 });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(CAPT, nom + '-confirmation.png') });
      dit(nAnnul() === 0, `${nom} I4 « Annuler » ⇒ la confirmation, aucune requête avant SON oui`);
      await toucher(pg, '.vrm-confirmation button:has-text("Garder")', tel);
      await pg.waitForTimeout(500);
      dit(nAnnul() === 0 && !(await lire(pg)).confirmation, `${nom} I5 « Garder » ⇒ rien n’est envoyé`);
      await toucher(pg, `[data-eif-annuler="${U1}"]`, tel);
      await pg.waitForSelector('.vrm-confirmation', { timeout: 5000 });
      await toucher(pg, '.vrm-confirmation button:has-text("Annuler la commande")', tel);
      await pg.waitForSelector(`[data-eif-impaye="${U1}"][data-eif-etat="envoye"]`, { timeout: 10000 });
      const env = envois.filter((x) => x.action === 'annulerimpaye');
      s = await lire(pg);
      dit(env.length === 1 && env[0].orderId === U1 && env[0].confirme === true && nAnnul() === 1, `${nom} I6 SON oui ⇒ UNE requête annulerimpaye {orderId, confirme:true}`, JSON.stringify(env));
      const e1 = s.impayes.find((x) => x.id === U1);
      dit(e1 && e1.etat === 'envoye' && !e1.bouton && !/relue chez eBay/.test(e1.txt), `${nom} I7 pas relue CANCELED ⇒ jamais « fait »`, JSON.stringify(e1));
      await pg.locator('.eif-impayes').first().scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPT, nom + '-envoye.png') });
      // eBay → Argent : les frais par vente.
      await aller('tab=plat_ebay&section=argent');
      await pg.waitForSelector('[data-eif-frais="lu"]', { timeout: 30000 });
      s = await lire(pg);
      const v = s.ventes.find((x) => x.id === P1) || { champs: {} };
      dit(s.ventes.length === 1 && v.recu === '105.45' && v.champs.paye === '120.00' && v.champs.fvf === '11.20' && v.champs.fixe === '0.35' && v.champs.pub === '3.00' && !('autres' in v.champs), `${nom} F1 la vente : payé, frais de vente, fixe, pub, reçu (aux nombres d’eBay)`, JSON.stringify(s.ventes));
      dit(s.apart.length === 1 && s.apart[0].id === P2 && s.apart[0].raison === 'devise:USD' && /USD/.test(s.apart[0].txt) && /Appareil photo/.test(s.apart[0].txt), `${nom} F2 la vente en dollars mise à part, nommée, pas convertie`, JSON.stringify(s.apart));
      dit(s.total === '105.45' && s.n === '1' && s.sur === '2' && /au moins/i.test(s.texte) && /1 ventes sur 2/.test(s.texte), `${nom} F3 « au moins » et la couverture (1 sur 2)`, JSON.stringify({ t: s.total, n: s.n, sur: s.sur }));
      dit(!/encaiss/i.test(s.texte) && !/paire|pointure|sneaker|basket/i.test(s.texte), `${nom} F4 ni « encaissé » ni mot de chaussure`);
      dit(s.sw <= s.cw + 1, `${nom} Argent : aucun débordement horizontal`, s.sw + ' > ' + s.cw);
      if (tel) { const p = await petites(pg); dit(!p.length, `${nom} Argent : cibles ≥ 44 px au doigt`, JSON.stringify(p)); }
      await pg.locator('.eif-frais').first().scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(CAPT, nom + '-frais.png') });
      // Le CSV : téléchargé, les mêmes nombres.
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }), toucher(pg, '[data-eif-csv]', tel)]);
      const f = await dl.path(); const csv = fs.readFileSync(f, 'utf8');
      const rangs = csv.replace(/^﻿/, '').trim().split('\r\n').map((r) => r.split(';'));
      const r1 = rangs.find((r) => r[1] === P1) || [];
      dit(/ebay-frais-2026-12\.csv$/.test(dl.suggestedFilename()) && r1.slice(2, 8).join('|') === '120,00|11,20|0,35|3,00|0,00|105,45', `${nom} F5 le CSV du mois : les mêmes nombres`, dl.suggestedFilename() + ' ' + r1.join(';'));
      dit(rangs.some((r) => r[1] === P2 && r[9] && /USD/.test(r[9])) && rangs[rangs.length - 1][1] === '1/2' && rangs[rangs.length - 1][7] === '105,45', `${nom} F6 le CSV : la mise à part nommée, le total « au moins » et la couverture`, rangs.map((r) => r.join(';')).join(' / '));
      dit(!errs.length, `${nom} : aucune erreur de page`, errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  const vp = { width: 390, height: 844 };
  await essaie('fait', async () => {
    const { ctx, pg } = await ouvrir(b, vp, false, { issue: 'fait' }, M);
    await pg.waitForSelector(`[data-eif-annuler="${U1}"]`, { timeout: 30000 });
    await toucher(pg, `[data-eif-annuler="${U1}"]`, true);
    await pg.waitForSelector('.vrm-confirmation', { timeout: 5000 });
    await toucher(pg, '.vrm-confirmation button:has-text("Annuler la commande")', true);
    await pg.waitForSelector(`[data-eif-impaye="${U1}"][data-eif-etat="fait"]`, { timeout: 10000 });
    const e = (await lire(pg)).impayes.find((x) => x.id === U1);
    dit(e && /relue chez eBay/.test(e.txt) && !e.bouton, 'I8 relue CANCELED par la route ⇒ « Annulée, relue chez eBay »', JSON.stringify(e));
    await pg.locator('.eif-impayes').first().scrollIntoViewIfNeeded();
    await pg.screenshot({ path: path.join(CAPT, '390-fait.png') });
    await ctx.close();
  });
  await essaie('panne', async () => {
    const { ctx, pg, aller } = await ouvrir(b, vp, true, { panne: true }, M);
    await aller('tab=plat_ebay&section=argent');
    await pg.waitForSelector('[data-eif-frais="panne"]', { timeout: 30000 });
    const s = await lire(pg);
    dit(s.reessayer && s.total == null && !s.csv && !/0,00\s*€/.test(s.texte.split('Frais eBay')[1] || ''), 'F7 frais pas lus ⇒ « Réessayer », aucun total ni 0, pas d’export', JSON.stringify({ r: s.reessayer, t: s.total, csv: s.csv }));
    await pg.locator('.eif-frais').first().scrollIntoViewIfNeeded();
    await pg.screenshot({ path: path.join(CAPT, '390-sombre-panne.png') });
    await ctx.close();
  });
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
