// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LITIGE ⇒ COÛT D'ACHAT » (16 déc. 2026, lot litiges-cout). Julien : « quand on fait un litige et qu'on a une
//  indemnisation, tu l'impactes sur le prix d'achat : j'ai acheté 20 €, j'ai eu 5 € d'indemnité ». Vrai `dist/`, données
//  INVENTÉES (harnais de cout-vente.cjs), 390 tactile et 1512, clair et sombre ; data-* et nombres rendus :
//    L1 prix posé DEPUIS LE REÇU (7102, 30 €) + 10 € remboursés lus ⇒ dans SA fiche « 30 € − 10 € remboursés = 20 € », rien à toucher ;
//       bénéfice 70 € (90 − 20) : la ligne compte le coût NET, comme le bénéfice publié ;
//    L2 prix TAPÉ (7101, 20 €) + 5 € remboursés lus ⇒ JAMAIS touché (achat 20 €, bénéfice 100 €), le calcul PROPOSÉ et un bouton ;
//       SON toucher ⇒ la vente porte 15 € et la trace « 8801:500:2000 » (la fiche garde 20 €) ; achat 15 €, bénéfice 105 €,
//       « appliqué », plus de bouton ; « Remettre le prix d'avant » le défait ;
//    L5 au téléphone, la case « Achat » dit le MÊME prix que la carte : reçu ⇒ 20 € (« 30 € − 10 € » dessous), proposé ⇒ 20 €,
//       appliqué ⇒ 15 € (« 20 € − 5 € » dessous), sans remboursement ⇒ 40 € — jamais « — » au-dessus d'un calcul qui cite un prix ;
//    L3 aucun remboursement lu (7103) ⇒ rien ne s'affiche, rien ne change ;
//    L4 aucun débordement, aucune erreur.
//  SHOTS=<dossier> : les captures. BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CAP = process.env.SHOTS || process.env.BANC_CAPTURES || os.tmpdir();
fs.mkdirSync(CAP, { recursive: true });

const maintenant = new Date(2026, 11, 16, 15, 30, 0);
const iso = (h) => new Date(maintenant.getTime() - h * 3600e3).toISOString();
const A = '111';
let nPhoto = 0;
const vente = (id, titre, prix, statut, h, tus) => ({ transaction_id: id, conversation_id: 50000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(h), photo: { url: `https://images1.vinted.net/t/b${++nPhoto}/f800/${id}.jpeg?s=x` } });
const VENTES = [
  vente(7101, 'Nike Air Max 90 blanche taille 42', 120, 'Commande finalisée', 30, 'completed'),
  vente(7102, 'Adidas Samba OG noir taille 40', 90, 'Commande finalisée', 50, 'completed'),
  vente(7103, 'New Balance 550 blanc vert taille 43', 70, 'Commande finalisée', 70, 'completed'),
];
// Trois achats INVENTÉS : 8801 (20 €, 5 € remboursés après un litige), 8802 (30 €, 10 € remboursés), 8803 (40 €, rien).
const achat = (id, titre, prix, h) => ({ transaction_id: id, conversation_id: 60000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: 'Commande finalisée', date: iso(h), photo: { url: `https://images1.vinted.net/t/b${id % 4}/f800/${id}.jpeg` } });
const ACHATS = [achat(8801, 'Nike Air Max 90 blanche 42', 20, 400), achat(8802, 'Adidas Samba OG noir 40', 30, 420), achat(8803, 'New Balance 550 blanc vert 43', 40, 440)];
// 7101 : un prix TAPÉ (jamais touché) relié à 8801 ; 7102 : le prix posé DEPUIS LE REÇU de 8802 ; 7103 : 8803, rien de remboursé.
const OV = {
  '7101': { buyPrice: '20', buyFromId: '8801', fraisComplets: true },
  '7102': { buyPrice: '30', buyPriceSource: 'recu', buyPriceRecuTx: '8802', buyFromId: '8802', fraisComplets: true },
  '7103': { buyPrice: '40', buyFromId: '8803', fraisComplets: true },
};
const annonce = (id, titre, prix, cache = false) => ({ id, url: 'https://www.vinted.fr/items/' + id, title: titre, brand: 'Nike', size: '42', price: { amount: prix, currency_code: 'EUR' },
  photo: { url: `https://images1.vinted.net/t/b${id % 4}/f800/${id}.jpeg` }, created_at_ts: Math.floor((maintenant.getTime() - 5 * 86400e3) / 1000), is_closed: false, is_draft: false, is_hidden: cache, favourite_count: 1, view_count: 12 });
const ITEMS = [annonce(901, 'Nike Dunk Low panda 42', '95.0')];
const NUMEROS = {};
const cap = maintenant.toISOString();
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: VENTES } } },
  { id: `harvest_${A}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: ACHATS } } },
  // Les remboursements LUS (forme de api/email-inbound.js : « La commande … a été remboursée ! », par SON n°).
  { id: 'email_rembachat_8801', data: { type: 'remboursement-achat', sens: 'achat', transaction: '8801', montant: 5, estime: '', article: 'Nike Air Max 90', account: 'boutique_test', receivedAt: iso(100) } },
  { id: 'email_rembachat_8802', data: { type: 'remboursement-achat', sens: 'achat', transaction: '8802', montant: 10, estime: '', article: 'Adidas Samba', account: 'boutique_test', receivedAt: iso(100) } },
  { id: `harvest_${A}_listings`, data: { uid: A, type: 'listings', nItems: ITEMS.length, capturedAt: cap, payload: { items: ITEMS, pagination: { total_entries: ITEMS.length } } } },
];
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'boutique_test', domain: 'www.vinted.fr', updated_at: cap }];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 220)); } };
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
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : (Array.isArray(v) && /^-?\d+$/.test(seg) ? v[Number(seg) < 0 ? v.length + Number(seg) : Number(seg)] : v[seg]);
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${['#d9d4cc', '#c9ced6', '#e2ddd4', '#cfd6cf'][k % 4]}"/><path d="M70 250 C90 190 150 180 190 200 C230 220 280 205 320 230 C345 245 340 280 300 282 L90 282 C70 282 62 268 70 250 Z" fill="rgba(30,34,40,.55)"/></svg>`;

const ouvrir = async (b, tel, sombre, url) => {
  const vp = tel ? { width: 390, height: 844 } : { width: 1512, height: 950 };
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(({ s, ov, n }) => { try {
    if (sessionStorage.getItem('__banc')) return; sessionStorage.setItem('__banc', '1');
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s));
    localStorage.setItem('vinted_sale_overrides', JSON.stringify(ov)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(n));
    localStorage.setItem('vrm_stats_replis', JSON.stringify({ argent: true }));
  } catch (_) {} }, { s: !!sombre, ov: OV, n: NUMEROS });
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
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/${url}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
};
const toucher = async (pg, tel, loc) => { if (tel) await loc.tap(); else await loc.click(); };
// La vente s'ouvre comme Julien l'ouvre : Ventes → « Terminées » → toucher SA rangée ⇒ SA fiche (ficheLigne, `data-fiche-ligne-cle`).
const ongletTerminees = async (pg) => {
  await pg.waitForSelector('[data-colis-onglet-choix="terminees"]', { timeout: 20000 });
  await pg.evaluate(() => { const b = document.querySelector('[data-colis-onglet-choix="terminees"]'); if (b) b.click(); });
  await pg.waitForSelector('[data-vt-rang="vinted:7101"], [data-tt-ligne="vinted:7101"]', { timeout: 15000 });
};
const ouvrirVente = async (pg, tel, tx) => {
  const fermer = pg.locator('[data-fiche-ligne-cle] [data-n-retour], [data-fiche-ligne-cle] .n-retour').first();
  if (await pg.locator('[data-fiche-ligne-cle]').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
  if (await pg.locator('[data-fiche-ligne-cle]').count()) { await fermer.click().catch(() => {}); await pg.waitForTimeout(500); }
  const rang = pg.locator(`[data-vt-rang="vinted:${tx}"], [data-tt-ligne="vinted:${tx}"]`).first();
  await rang.scrollIntoViewIfNeeded();
  const corps = rang.locator('.n-v3-ligne-corps, td:not(:has(button, input, a, [data-vt-achat]))');
  if (await corps.count()) { if (tel) await corps.first().tap(); else await corps.first().click(); }
  else { if (tel) await rang.tap(); else await rang.click(); }
  await pg.waitForSelector('[data-fiche-ligne-cle]', { timeout: 10000 });
  await pg.waitForTimeout(700);
};
const lireVente = (pg, tx) => pg.evaluate((tx) => {
  const f = document.querySelector('[data-fiche-ligne-cle]'); const r = f ? f.querySelector('[data-remb-achat]') : null;
  const at = (a) => (r ? r.getAttribute(a) : null);
  const cel = document.querySelector(`[data-tt-ligne="vinted:${tx}"] [data-vt-achat]`);
  const cases = f ? [...f.querySelectorAll('[data-fd-v4-cases] .n-v4-case')] : [];
  const caseA = cases[1] || null;
  return { tuile: caseA ? (caseA.querySelector('.n-v4-case-v') || {}).textContent : null, tuileSous: caseA && caseA.querySelector('.n-v4-case-s') ? caseA.querySelector('.n-v4-case-s').textContent.trim() : null,
    ouverte: !!f, remb: at('data-remb-achat'), rembNet: at('data-remb-net'), rembMontant: at('data-remb-montant'), rembAvant: at('data-remb-avant'), geste: at('data-remb-geste'),
    rembTexte: r ? r.innerText.replace(/\s+/g, ' ') : '', cellule: cel ? cel.innerText.replace(/\s+/g, ' ') : null, deb: f ? f.scrollWidth - f.clientWidth : 0 };
}, tx);
async function ventes(b, tel, sombre) {
  const T = `${tel ? 390 : 1512} ${sombre ? 'sombre' : 'clair'}`, N = `${tel ? 390 : 1512}-${sombre ? 'sombre' : 'clair'}`;
  const r = await ouvrir(b, tel, sombre, '?tab=cat_ventes');
  try {
    await ongletTerminees(r.pg);
    if (!tel) {   // le tableau de l'ordinateur : la colonne « Achat » montre le coût NET (la même règle, `achatNatifDe`)
      const c = await r.pg.evaluate(() => { const t = (x) => { const e = document.querySelector(`[data-tt-ligne="vinted:${x}"] [data-vt-achat]`); return e ? e.innerText.replace(/\s+/g, ' ') : null; }; return [t(7101), t(7102), t(7103)]; });
      dit(c[0] && /20,00/.test(c[0]) && c[1] && /20,00/.test(c[1]) && !/30,00/.test(c[1]) && c[2] && /40,00/.test(c[2]), `${T} L1 colonne « Achat » : 20 € tapé gardé, 30 € − 10 € ⇒ 20 €, 40 € inchangé`, JSON.stringify(c));
    }
    const eur = '(?:,00)?\\s?€';
    await essaie(`${T} 7102`, async () => {
      await ouvrirVente(r.pg, tel, 7102);
      await r.pg.waitForSelector('[data-fiche-ligne-cle] [data-remb-achat]', { timeout: 8000 }).catch(() => {});
      const v = await lireVente(r.pg, 7102);
      dit(v.remb === 'applique' && v.rembAvant === '3000' && v.rembMontant === '1000' && v.rembNet === '2000' && new RegExp('30' + eur + '.*−.*10' + eur + ' remboursés = 20' + eur).test(v.rembTexte) && !v.geste,
        `${T} L1 reçu 30 € + 10 € remboursés : « 30 € − 10 € remboursés = 20 € », déjà retiré, rien à toucher`, JSON.stringify(v));
      if (tel) dit(/^20,00\s?€$/.test(String(v.tuile).trim()) && /30,00\s?€ − 10,00\s?€/.test(v.tuileSous || ''), `${T} L5 reçu : case « Achat » 20 €, « 30 € − 10 € » dessous`, JSON.stringify([v.tuile, v.tuileSous]));
      if (!tel) {   // le détail du bénéfice de la fiche compte le MÊME coût net (une seule règle)
        const d = await r.pg.evaluate(() => { const f = document.querySelector('[data-fiche-ligne-cle]'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
        dit(/Prix d.achat[^€]*− ?20 €/.test(d) && !/− ?30 €/.test(d) && /Après frais de vente 70 €/.test(d), `${T} L1 le détail de la fiche compte 20 € d’achat : 70 € après frais`, d.slice(0, 400));
      }
      await r.pg.screenshot({ path: path.join(CAP, `litiges-cout-${N}-recu.png`) });
    });
    await essaie(`${T} 7101`, async () => {
      await ouvrirVente(r.pg, tel, 7101);
      await r.pg.waitForSelector('[data-fiche-ligne-cle] [data-remb-achat]', { timeout: 8000 }).catch(() => {});
      const v = await lireVente(r.pg, 7101);
      const ov0 = await r.pg.evaluate(() => JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}')['7101'] || null);
      dit(v.remb === 'propose' && v.geste === 'appliquer' && v.rembNet === '1500' && new RegExp('20' + eur + '.*−.*5' + eur + ' remboursés = 15' + eur).test(v.rembTexte) && ov0 && ov0.buyPrice === '20',
        `${T} L2 prix tapé 20 € : jamais touché, « 20 € − 5 € remboursés = 15 € » proposé`, JSON.stringify([v, ov0]));
      if (tel) dit(/^20,00\s?€$/.test(String(v.tuile).trim()) && !v.tuileSous, `${T} L5 proposé : case « Achat » 20 € (le prix connu)`, JSON.stringify([v.tuile, v.tuileSous]));
      await r.pg.screenshot({ path: path.join(CAP, `litiges-cout-${N}-propose.png`) });
      await toucher(r.pg, tel, r.pg.locator('[data-fiche-ligne-cle] [data-remb-achat] [data-remb-bouton]'));
      await r.pg.waitForFunction(() => { const e = document.querySelector('[data-fiche-ligne-cle] [data-remb-achat]'); return e && e.getAttribute('data-remb-achat') === 'applique'; }, null, { timeout: 5000 }).catch(() => {});
      await r.pg.waitForFunction(() => { const o = JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}')['7101']; return o && o.buyPriceRemb; }, null, { timeout: 6000 }).catch(() => {});
      const ov = await r.pg.evaluate(() => JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}')['7101'] || null);
      dit(ov && ov.buyPrice === '15,00' && ov.buyPriceRemb === '8801:500:2000' && ov.buyFromId === '8801', `${T} L2 SON toucher pose 15 € SUR LA VENTE, avec la trace`, JSON.stringify(ov));
      const v2 = await lireVente(r.pg, 7101);
      dit(v2.remb === 'applique' && v2.geste === 'defaire' && v2.rembNet === '1500', `${T} L2 appliqué : 15 €, « Remettre le prix d’avant »`, JSON.stringify(v2));
      if (tel) dit(/^15,00\s?€$/.test(String(v2.tuile).trim()) && /20,00\s?€ − 5,00\s?€/.test(v2.tuileSous || ''), `${T} L5 appliqué : case « Achat » 15 €, « 20 € − 5 € » dessous`, JSON.stringify([v2.tuile, v2.tuileSous]));
      await r.pg.screenshot({ path: path.join(CAP, `litiges-cout-${N}-applique.png`) });
      await toucher(r.pg, tel, r.pg.locator('[data-fiche-ligne-cle] [data-remb-achat] [data-remb-bouton]'));
      await r.pg.waitForFunction(() => { const e = document.querySelector('[data-fiche-ligne-cle] [data-remb-achat]'); return e && e.getAttribute('data-remb-achat') === 'propose'; }, null, { timeout: 5000 }).catch(() => {});
      await r.pg.waitForFunction(() => { const o = JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}')['7101']; return o && !o.buyPriceRemb; }, null, { timeout: 6000 }).catch(() => {});
      const ov2 = await r.pg.evaluate(() => JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}')['7101'] || null);
      const v3 = await lireVente(r.pg, 7101);
      dit(ov2 && ov2.buyPrice === '20,00' && !ov2.buyPriceRemb && v3.remb === 'propose', `${T} L2 « Remettre le prix d’avant » : 20 €, de nouveau proposé`, JSON.stringify([ov2, v3.remb]));
      dit(v3.deb <= 1, `${T} L4 la fiche ne déborde pas`, String(v3.deb));
    });
    await essaie(`${T} 7103`, async () => {
      await ouvrirVente(r.pg, tel, 7103); const v = await lireVente(r.pg, 7103);
      dit(v.ouverte && v.remb == null && (!tel || /^40,00\s?€$/.test(String(v.tuile).trim())), `${T} L3 aucun remboursement lu : rien ne s’affiche, case « Achat » 40 €`, JSON.stringify(v));
    });
    dit(await r.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${T} L4 aucun débordement horizontal`);
    dit(r.errs.length === 0, `${T} L4 aucune erreur`, r.errs.join(' | '));
  } finally { await r.ctx.close(); }
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const vues = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');
    for (const v of vues) { console.log('── ' + v); await ventes(b, v.startsWith('tel'), v.endsWith('sombre')); }
  } catch (e) {
    dit(false, 'le banc a tourné jusqu’au bout', e.message);
  } finally {
    if (b) await b.close(); srv.close();
  }
  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
