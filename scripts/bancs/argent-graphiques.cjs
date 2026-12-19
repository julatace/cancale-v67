// ═══════════════════════════════════════════════════════════════════════════
// BANC : ARGENT · LES GRAPHIQUES ET LE BÉNÉFICE EN TÊTE (10 déc. 2026 après-midi, lot argent-benefice)
//        npm run build && node scripts/bancs/argent-graphiques.cjs   (BANC_CAPTURE=dossier ; BANC_MODES=0,2 ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « On doit avoir des graphiques dans Argent, hyper simples à comprendre, vraiment hyper minimalistes. Tout doit être
// sobre » ; « fais pas le inférieur ou égal » ; « rien ne bouge au chargement ».
// La MÊME base inventée que argent-par-site (le dépôt est public) ; le VRAI chemin : Ventes publie `vrm_benefice_jours`, Argent lit.
//   G1 un graphique : une barre par jour (Mois) ; le total ÉCRIT = la somme des barres (data-* ET texte rendu), = la somme des sites.
//   G2 aucun « ≥ » ni « au moins » ; G3 le bénéfice en tête, sa marge, « 2 prix manquants » touchable, « prix connu 4/6 » sous Achats.
//   G4 aucun montant écrit deux fois ; G5 Par site : logo, montant, nombre de ventes ; Année : 12 barres + courbe + deux clés écrites.
//   G6 la vente annulée comptée À PART, jamais dans le vendu ; G7 rien ne bouge au chargement ; G8 la valeur au toucher, rien ne bouge.
//   G9 la table équivalente ; G10 le choix du mois (six chiffres) ; G12 ordinateur : une colonne de lecture ≤ 880 px (14 déc.).
//   Cas : 0 vente (état vide utile), un site, 200 ventes à six chiffres (390 sombre, 1512 clair).
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4681;
const CAP = process.env.BANC_CAPTURE || '';
process.env.TZ = 'Europe/Paris';
const maintenant = new Date();
const ceMois = (j, h = 12) => new Date(maintenant.getFullYear(), maintenant.getMonth(), Math.min(j, maintenant.getDate()), h);
const avant = (m, j) => new Date(maintenant.getFullYear(), maintenant.getMonth() - m, j, 12);
// Les ventes « d'avant » restent dans l'année civile (le banc tourne en décembre ; en janvier, elles tombent en Année d'avant).
const dansAnnee = (d) => d.getFullYear() === maintenant.getFullYear();
const iso = (d) => d.toISOString();
const accounts = [
  { id: 1, vinted_user_id: '111', login: 'atelier_sneak', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 2, vinted_user_id: '222', login: 'paris_kicks', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
  { id: 3, vinted_user_id: '333', login: 'compte_exclu', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(avant(8, 1)), owner: null },
];
// [compte, tx, prix, date de vente, état]
const VENTES = [
  ['111', '81001', 120, ceMois(1), 'fin'],     // N°31, achat 45
  ['111', '81002', 85, ceMois(1, 15), 'fin'],  // sans prix d'achat
  ['222', '81003', 64, ceMois(2), 'fin'],      // N°33, achat 70 : vendue à perte
  ['222', '81004', 500, ceMois(2, 14), 'annulee'],
  ['333', '81005', 99999.99, ceMois(1, 16), 'fin'],   // compte EXCLU
  ...(dansAnnee(avant(2, 10)) ? [['111', '81006', 123456, avant(2, 10), 'fin']] : []),   // six chiffres, l'année seulement (N°36, achat 100 000)
];
const vente = (v) => ({ transaction_id: Number(v[1]), id: Number(v[1]), item_id: Number(v[1]) + 500000, title: 'Baskets inventées ' + v[1], price: { amount: String(v[2]), currency_code: 'EUR' },
  status: v[4] === 'annulee' ? 'Commande annulée' : 'Commande finalisée', date: iso(v[3]) });
const rows = [];
for (const a of accounts) {
  const uid = a.vinted_user_id;
  rows.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(maintenant), payload: { my_orders: VENTES.filter((v) => v[0] === uid).map(vente) } } });
  rows.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(maintenant.getTime() - 60000)), payload: { items: [] } } });
  rows.push({ id: `harvest_${uid}_orders_purchased`, data: { capturedAt: iso(maintenant), payload: { my_orders: [] } } });
}
for (const v of VENTES) rows.push({ id: `harvest_${v[0]}_txn_${v[1]}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: Number(v[1]), item_id: Number(v[1]) + 500000,
  status: v[4] === 'annulee' ? 310 : 450, status_title: v[4] === 'annulee' ? 'Commande annulée' : 'Commande finalisée', status_updated_at: iso(v[3]) } } } });
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
const EBAY = [[150, ceMois(3), '34'], [90, ceMois(3, 15), '35']].map(([du, d, n], i) => ({ orderId: `27-5000${i}-6000${i}`, creationDate: iso(d), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
  paymentSummary: { totalDueSeller: money(du) }, totalMarketplaceFee: money(Math.round(du * 13) / 100), pricingSummary: { priceSubtotal: money(du), total: money(du + 7.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire inventée eBay ' + n, sku: 'VRM-' + n, legacyItemId: '77' + n }] }));
rows.push({ id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'ma_boutique_ebay', principal: true, deconnecteLe: null }] } });
rows.push({ id: 'ebay_orders', data: { rev: 1, orders: EBAY, total: EBAY.length, complet: true, capturedAt: iso(new Date(maintenant.getTime() - 60000)) } });
rows.push({ id: 'lbc_ventes', data: { ventes: { L71: { txId: 'L71', itemId: '701', isSeller: true, title: 'Paire inventée Leboncoin', price: 4700, parcelColor: 'finished', dateVente: iso(ceMois(2, 16)) } }, capturedAt: iso(maintenant) } });
const FICHES = {
  '581001': { numero: '31', title: 'Baskets inventées 81001', buyPrice: '45' },
  '581003': { numero: '33', title: 'Baskets inventées 81003', buyPrice: '70' },
  '581006': { numero: '36', title: 'Baskets inventées 81006', buyPrice: '100000' },
  e34: { numero: '34', title: 'Paire inventée eBay 34', buyPrice: '60' },
  // (17 déc., bancs réparés) 31 et non 30 : avec 30, les achats du mois (45 + 70 + 60 + 30 = 205 €) tombaient par hasard sur les ventes
  // d'atelier_sneak (120 + 85 = 205 €) — deux notions, un même nombre inventé : la fiction est corrigée, la règle G4 reste entière.
  e35: { numero: '35', title: 'Paire inventée eBay 35', buyPrice: '31' },
};
function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src]; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) { const reste = src.replace(/^data(->>|->)/, ''); let v = row.data;
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v === 'object' ? JSON.stringify(v) : v); continue; }
    out[alias] = row[src];
  }
  return out;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
async function page(b, T, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, timezoneId: 'Europe/Paris', colorScheme: T.sombre ? 'dark' : 'light', deviceScaleFactor: T.isMobile ? 2 : 1 });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    }
    if (/select=owner/.test(u)) return j([{ owner: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: opts.main || {} }, S)]);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const inn = /id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map((r) => projette(r, S))); }
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab) => { await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); };
const MODES = [
  { nom: '390 sombre', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: true },
  { nom: '390 clair', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: false },
  { nom: '1512 sombre', vp: { width: 1512, height: 950 }, sombre: true },
  { nom: '1512 clair', vp: { width: 1512, height: 950 }, sombre: false },
  // (10 déc., revue du coordinateur) 1024 : l'ordinateur étroit (et l'iPad en paysage).
  { nom: '1024 sombre', vp: { width: 1024, height: 768 }, sombre: true },
  { nom: '1024 clair', vp: { width: 1024, height: 768 }, sombre: false },
];
const CAS = 9;   // BANC_MODES=9 : les cas extrêmes et le mois plein
const MAIN0 = { vinted_regime: 'micro', vinted_accounts_hidden: ['333'], vinted_annonce_numeros: FICHES, vrm_visite_vue: true };
const RACINE = '[data-arg-v4-vue]';
// Ce que la vue montre : le héros, le graphique (ses data-* ET le total écrit), les lignes de couverture, les montants visibles.
const lireVue = (pg) => pg.evaluate((RACINE) => {
  const R = document.querySelector(RACINE); if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const net = (t) => String(t || '').replace(/[  ]/g, ' ');
  const G = R.querySelector('[data-arg-graphe]');
  const H = R.querySelector('[data-arg-heros]');
  const ecrit = G ? net((G.querySelector('[data-arg-graphe-ecrit] b') || {}).textContent) : null;
  const centsDe = (t) => { const m = /(−?)([\d ]+)(?:,(\d{2}))? €/.exec(t || ''); if (!m) return null; return (m[1] ? -1 : 1) * (Number(m[2].replace(/ /g, '')) * 100 + Number(m[3] || 0)); };
  const textes = []; const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const p = n.parentElement; if (!p || !vis(p) || p.closest('details:not([open]) > :not(summary)') || p.closest('[aria-hidden="true"]') || p.closest('.n-v4a-sr') || p.closest('.n-v4-touche-val') || p.closest('[data-arg-panneau="recu"]')) continue; textes.push(n.textContent); }
  const tout = net(textes.join(' | '));
  const montants = (tout.match(/−?\d{1,3}(?: \d{3})*(?:,\d{2})? €/g) || []).map((x) => x.replace(/^−/, ''));
  const barres = G ? [...G.querySelectorAll('.n-v4a-gr-plot .n-v4a-gr-barres > span')] : [];
  return {
    mode: R.getAttribute('data-arg-v4-vue'), periode: R.getAttribute('data-arg-v4-periode'),
    heros: H ? { texte: net(H.innerText).replace(/\n/g, ' | '), raison: net((H.querySelector('[data-arg-raison]') || {}).textContent || ''), cents: H.getAttribute('data-arg-heros-cents'), notion: H.getAttribute('data-benef-notion'), marge: H.getAttribute('data-arg-marge'),
      couv: (H.querySelector('[data-arg-couverture]') || { getAttribute: () => null }).getAttribute('data-arg-couverture'), porte: !!H.querySelector('button[data-v2-porte="prix"]') } : null,
    graphe: G ? { mode: G.getAttribute('data-arg-graphe'), total: G.getAttribute('data-arg-graphe-total'), somme: G.getAttribute('data-arg-graphe-somme'), ecrit, ecritCents: centsDe(ecrit),
      n: barres.length, pleines: barres.filter((b) => b.classList.contains('is-plein') && (b.querySelector('i') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height > 0.5).length,
      courant: barres.findIndex((b) => b.classList.contains('on')), courbe: (G.querySelector('[data-arg-courbe]') || { getAttribute: () => null }).getAttribute('data-arg-courbe'),
      cles: (G.querySelector('.n-v4a-gr-benef-titre') || {}).textContent || '', meilleur: (G.querySelector('[data-arg-benef-meilleur]') || { getAttribute: () => null }).getAttribute('data-arg-benef-meilleur'),
      cs: barres.map((b) => b.getAttribute('data-gr-c')),
      pointsFuturs: G.querySelectorAll('.n-v4a-gr-plot .n-v4a-gr-barres > span.is-futur').length,
      hauteurs: barres.map((b) => Math.round(((b.querySelector('i') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height))), table: G.querySelectorAll('[data-arg-graphe-table] tbody tr').length, vide: (G.querySelector('[data-arg-graphe-vide]') || {}).textContent || '' } : null,
    recu: (() => { const r = R.querySelector('[data-arg-panneau="recu"]'); return r ? { cents: r.getAttribute('data-arg-recu'), partiel: r.getAttribute('data-arg-partiel'), couv: r.getAttribute('data-arg-couverture') } : null; })(),
    sites: [...R.querySelectorAll('[data-arg-site]')].map((e) => ({ site: e.getAttribute('data-arg-site'), ca: e.getAttribute('data-arg-site-ca'), texte: net(e.innerText).replace(/\n/g, ' | '), logo: !!e.querySelector('.n-logo-site') })),
    sorties: [...R.querySelectorAll('[data-arg-sortie]')].map((e) => e.getAttribute('data-arg-sortie') + '=' + net(e.innerText).replace(/\n/g, ' | ')),
    couvertures: [...R.querySelectorAll('[data-arg-couverture]')].filter(vis).map((e) => e.getAttribute('data-arg-couverture') || e.textContent),
    annulees: (() => { const a = R.querySelector('[data-arg-annulees]'); return a ? { n: a.getAttribute('data-arg-annulees'), c: (a.querySelector('[data-arg-annulees-c]') || { getAttribute: () => null }).getAttribute('data-arg-annulees-c'), texte: net(a.innerText).replace(/\n/g, ' | ') } : null; })(),
    ge: /≥/.test(R.innerText), auMoins: /au moins/i.test(R.innerText), encaisse: /encaiss/i.test(R.innerText),
    montants, tout,
  };
}, RACINE);
// « Reçu » (daté au VERSEMENT) est une autre notion que le vendu (daté à la VENTE) : il peut tomber sur le même nombre quand tout est
// versé ; il est écarté de la comparaison (comme dans argent-par-site). « 0 € » ou « 0,00 € » (frais nuls, rien en attente : le même zéro, écrit au centime) n'est pas un nombre redit.
// La capture ENTIÈRE de l'écran : l'app défile dans son conteneur (une capture d'élément s'arrête au bas de l'écran) ⇒ la fenêtre est
// agrandie à la hauteur du contenu le temps de la capture, puis remise.
const captureEntiere = async (pg, T, fichier) => {
  const h = await pg.evaluate(() => { let m = document.documentElement.scrollHeight; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) m = Math.max(m, e.scrollHeight + 200); } return m; });
  await pg.setViewportSize({ width: T.vp.width, height: Math.min(4200, Math.max(T.vp.height, h)) }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: fichier, fullPage: false }).catch(() => {});
  await pg.setViewportSize(T.vp); await pg.waitForTimeout(300);
};
const doublons = (L) => { const vus = new Map(); for (const x of L) if (!/^0(?:,00)?\s?€$/.test(x.replace(/\u202f|\u00a0/g, ' ').trim())) vus.set(x, (vus.get(x) || 0) + 1); return [...vus].filter(([, n]) => n > 1).map(([x]) => x); };
// Le total écrit : au centime, ou à l'euro quand il s'écrit sans centimes (au-delà de 1 000 €, la règle d'affichage d'Argent).
const memeTotal = (G) => !!G && G.total !== '' && G.total === G.somme && G.ecritCents != null && (G.ecritCents === Number(G.total) || (!/,\d{2} €/.test(G.ecrit) && G.ecritCents === Math.round(Number(G.total) / 100) * 100));
// La place des blocs, image par image, pendant le chargement (rien ne bouge : un bloc qui a paru garde sa place).
const suivrePlaces = async (pg, ms) => pg.evaluate(async ([RACINE, ms]) => {
  const out = []; const fin = performance.now() + ms;
  // mesuré DANS la vue d'Argent (sa section) : une bannière de la coque au-dessus d'Argent (« N changements en attente d'envoi ») n'est pas de ce lot.
  const y = (q) => { const e = document.querySelector(q), s = document.querySelector('[data-arg-v4]'); if (!e || !s) return null; const r = e.getBoundingClientRect(); return r.height ? Math.round(r.top - s.getBoundingClientRect().top) : null; };
  while (performance.now() < fin) {
    out.push({ heros: y(RACINE + ' [data-arg-heros]'), zone: y(RACINE + ' .n-v4a-gr-zone'), gros: (document.querySelector(RACINE + ' [data-v4-gros]') || {}).textContent || '', sec: y('[data-arg-v4]'), vue: y(RACINE), choix: y(RACINE + ' .n-v4a-choix'), main: y('.vrm-main'), haut: [...document.querySelectorAll('.vrm-main > *, [data-argent-vue] > *')].slice(0,6).map((e) => (e.className || e.tagName + ' ' + (e.innerText || '').slice(0, 60)).slice(0,90) + ':' + Math.round(e.getBoundingClientRect().height)).join(',') });
    await new Promise((r) => requestAnimationFrame(r));
  }
  return out;
}, [RACINE, ms]);

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seuls = String(process.env.BANC_MODES || '').split(',').filter(Boolean).map(Number);
    const publier = async (pg) => {
      await aller(pg, 'cat_ventes');
      await pg.waitForFunction(() => { try { const p = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); return p && Number(p.v) >= 3 && p.annulees && typeof p.annulees === 'object'; } catch (_) { return false; } }, null, { timeout: 60000 }).catch(() => {});
    };
    for (const [iT, T] of MODES.entries()) {
      if (seuls.length && !seuls.includes(iT)) continue;
      console.log(`\n══ ${T.nom}${T.hasTouch ? ' (tactile)' : ''}`);
      const nomCap = T.nom.replace(' ', '-');
      const tel = T.vp.width < 760;
      try {
        const { ctx, pg, errs } = await page(b, T, { main: { ...MAIN0, vinted_dark: !!T.sombre } });
        await publier(pg);
        await aller(pg, 'compta');
        await pg.waitForSelector(RACINE, { timeout: 30000 }).catch(() => {});
        const places = await suivrePlaces(pg, 6000);
        const vusH = [...new Set(places.map((p) => p.heros).filter((x) => x != null))], vusZ = [...new Set(places.map((p) => p.zone).filter((x) => x != null))];
        if (process.env.BANC_TRACE) { let last = ''; for (const p of places) { const k = JSON.stringify(p); if (k !== last) console.log('   place', k); last = k; } }
        dit(vusH.length === 1 && vusZ.length === 1, 'G7 · rien ne bouge au chargement : le bénéfice et le graphique gardent leur place (le graphique arrive dans sa boîte)', `héros ${vusH.join(',')} · graphique ${vusZ.join(',')} sur ${places.length} images`);
        await pg.waitForSelector(RACINE + ' [data-arg-graphe]', { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(800);
        // ── MOIS ──
        const V = await lireVue(pg);
        console.log('   mois', JSON.stringify({ ...V, tout: undefined }));
        const G = V && V.graphe;
        const nJours = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0).getDate();
        dit(G && G.mode === 'mois' && G.n === nJours && G.courant === maintenant.getDate() - 1, 'G1 · Mois : une barre par jour du mois, le jour en cours marqué', G && `${G.n} barres · courant ${G.courant}`);
        dit(memeTotal(G), 'G1 · le total ÉCRIT à côté du graphique = la somme de ses barres, au centime', G && `écrit ${G.ecrit} (${G.ecritCents}) · total ${G.total} · somme des barres ${G.somme}`);
        const sommeSites = (V ? V.sites : []).reduce((t, x) => t + Number(x.ca || 0), 0);
        dit(G && Number(G.total) === 52480 && sommeSites === 52480, 'G1 · 524,80 € vendus = la somme des sites (le compte exclu et la vente annulée nulle part)', `${G && G.total} · sites ${sommeSites}`);
        dit(G && G.pointsFuturs === nJours - maintenant.getDate() && G.hauteurs.every((h, k) => k >= maintenant.getDate() || !(Number((G.cs || [])[k]) > 0) || h >= 3), 'G1 · les jours à venir en petits points (le mois se lit en entier) ; un jour qui a vendu fait au moins 3 px', G && `${G.pointsFuturs} points · hauteurs ${G.hauteurs.slice(0, maintenant.getDate()).join(',')}`);
        dit(G && G.table === maintenant.getDate(), 'G9 · une table équivalente (lecteur d’écran) : une ligne par jour passé', G && String(G.table));
        dit(V && V.heros && V.heros.notion === 'connu' && V.heros.couv === '2 prix manquants' && V.heros.porte && V.heros.marge !== '', 'G3 · le BÉNÉFICE en tête : sa marge et « 2 prix manquants » (la porte de la saisie)', V && V.heros && V.heros.texte);
        dit(V && !V.ge && !V.auMoins, 'G2 · aucun « ≥ » ni « au moins » sur Argent', V && `≥ ${V.ge} · au moins ${V.auMoins}`);
        dit(V && V.couvertures.includes('prix connu 4/6'), 'G3 · Achats partiels : la ligne de couverture « prix connu 4/6 »', V && V.couvertures.join(' ; '));
        dit(V && V.annulees && V.annulees.n === '1' && V.annulees.c === '50000' && /500 €|500,00 €/.test(V.annulees.texte), 'G6 · la vente annulée est comptée À PART (1 · 500 €), jamais dans le vendu', V && V.annulees && V.annulees.texte);
        dit(V && V.sites.length === 3 && V.sites.every((s) => s.logo) && V.sites.every((s) => /\d+ ventes?/.test(s.texte)), 'G5 · Par site : le logo, le montant et le nombre de ventes de chaque site', V && V.sites.map((s) => s.texte).join(' ; '));
        const dbl = V ? doublons(V.montants) : ['?'];
        dit(V && dbl.length === 0, 'G4 · Mois : aucun montant écrit deux fois', dbl.join(', ') + ' · ' + (V ? V.montants.join(' ; ') : ''));
        dit(V && !V.encaisse, 'jamais « encaissé »');
        // G8 : toucher / survoler une barre écrit sa valeur dans un emplacement de hauteur fixe ; rien ne bouge.
        const zone = pg.locator(RACINE + ' .n-v4a-gr-zone').first();
        await zone.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(200);
        const bz = await zone.boundingBox();
        const avantH = await pg.evaluate((R) => Math.round(document.querySelector(R + ' [data-arg-heros]').getBoundingClientRect().height + document.querySelector(R + ' .n-v4a-gr').getBoundingClientRect().height), RACINE);
        if (bz) { const jx = bz.x + bz.width * ((maintenant.getDate() - 0.5) / nJours); await pg.mouse.move(jx, bz.y + bz.height / 2); if (tel) { await zone.dispatchEvent('pointerdown', { clientX: jx, clientY: bz.y + bz.height / 2, pointerType: 'touch', buttons: 1 }); } }
        await pg.waitForTimeout(200);
        const lu = await pg.evaluate((R) => ({ val: (document.querySelector(R + ' .n-v4a-gr-zone .n-v4-touche-val') || {}).textContent || '', h: Math.round(document.querySelector(R + ' [data-arg-heros]').getBoundingClientRect().height + document.querySelector(R + ' .n-v4a-gr').getBoundingClientRect().height) }), RACINE);
        dit(/€/.test(lu.val) && lu.h === avantH, 'G8 · une barre touchée/survolée écrit sa valeur et sa date ; rien ne bouge', `${lu.val.replace(/[  ]/g, ' ')} · ${avantH}→${lu.h}`);
        if (tel) await zone.dispatchEvent('pointercancel').catch(() => {}); else await pg.mouse.move(2, 2);
        // G8 bis : au clavier (flèches), la valeur s'écrit ; l'écran reste Argent (aucune flèche ne change d'onglet).
        await pg.focus(RACINE + ' .n-v4a-gr-zone').catch(() => {}); await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(200);
        const clav = await pg.evaluate((R) => { const z = document.querySelector(R + ' .n-v4a-gr-zone'); return { z: !!z, i: z ? z.getAttribute('data-v4-touche') : null, val: z ? (z.querySelector('.n-v4-touche-val') || {}).textContent || '' : '', actif: document.activeElement ? document.activeElement.className : '', url: location.search, titre: (document.querySelector('h1') || {}).textContent || '' }; }, RACINE);
        dit(clav.z && clav.i !== '' && clav.i != null && clav.val.length > 0 && clav.url === '', 'G8 · au clavier : les flèches choisissent une barre et écrivent sa valeur (un jour à venir : « — »), l’écran reste Argent', JSON.stringify(clav));
        await pg.keyboard.press('Escape');
        await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });   // la capture sans l'anneau de focus
        if (CAP) {
          await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(CAP, `${nomCap}-mois-haut.png`), fullPage: false }).catch(() => {});
          await captureEntiere(pg, T, path.join(CAP, `${nomCap}-mois-entier.png`));
        }
        // G10 : le choix du mois (une pilule à menu native) : le mois d'avant, la même règle, le même total des barres.
        const avantYm = (() => { const d = new Date(maintenant.getFullYear(), maintenant.getMonth() - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
        await pg.locator(RACINE + ' [data-arg-choix] select').selectOption(avantYm).catch(() => {});
        await pg.waitForTimeout(800);
        const VP = await lireVue(pg);
        console.log('   mois choisi', JSON.stringify({ periode: VP && VP.periode, graphe: VP && VP.graphe, heros: VP && VP.heros, recu: VP && VP.recu }));
        const six = dansAnnee(avant(2, 10));
        dit(VP && VP.periode === avantYm && VP.graphe && VP.graphe.total === VP.graphe.somme && (!six || VP.graphe.total === '12345600') && VP.graphe.courant === -1,
          'G10 · choisir un autre mois : sa période, son graphique (123 456 € à six chiffres, aucun jour « en cours »), total = barres', VP && VP.graphe && `${VP.periode} · ${VP.graphe.ecrit} · ${VP.graphe.total}/${VP.graphe.somme}`);
        const coupe = await pg.evaluate((R) => [...document.querySelectorAll(R + ' [data-v4-gros], ' + R + ' .n-v4a-gr-total, ' + R + ' .n-v4-r b')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), RACINE);
        dit(coupe.length === 0, 'les montants à six chiffres ne sont pas coupés', coupe.join(' | '));
        if (CAP && six) await captureEntiere(pg, T, path.join(CAP, `${nomCap}-mois-six-chiffres.png`));
        await pg.locator(RACINE + ' [data-arg-choix] select').selectOption(`${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}`).catch(() => {});
        await pg.waitForTimeout(400);
        // ── ANNÉE ──
        await pg.locator('[data-arg-pilules] [data-section="annee"]').first().click().catch(() => {});
        await pg.waitForFunction((R) => { const e = document.querySelector(R); return e && e.getAttribute('data-arg-v4-vue') === 'annee' && e.querySelector('[data-arg-graphe]'); }, RACINE, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(600);
        const A = await lireVue(pg);
        console.log('   année', JSON.stringify({ ...A, tout: undefined }));
        const GA = A && A.graphe;
        dit(GA && GA.mode === 'annee' && GA.n === 12 && GA.courant === maintenant.getMonth(), 'G5 · Année : douze barres, le mois en cours marqué', GA && `${GA.n} · ${GA.courant}`);
        dit(memeTotal(GA), 'G1 · Année : total écrit = somme des barres', GA && `${GA.ecrit} · ${GA.total}/${GA.somme}`);
        dit(GA && GA.courbe && GA.courbe.split(',').length === 12 && /Bénéfice par mois/.test(GA.cles) && GA.meilleur === '814746', 'G5 · Année : le bénéfice de chaque mois dans SA bande (sa propre échelle), titrée, le meilleur mois écrit (8 147,46 €)', GA && `${GA.courbe} · ${GA.cles} · meilleur ${GA.meilleur}`);
        dit(A && !A.ge && !A.auMoins, 'G2 · Année : aucun « ≥ » ni « au moins »', A && `${A.ge} ${A.auMoins}`);
        dit(A && A.heros && A.heros.couv && /prix manquants?/.test(A.heros.couv) && A.heros.porte, 'G3 · Année : le manque nommé sous le bénéfice, touchable', A && A.heros && A.heros.texte);
        const dblA = A ? doublons(A.montants) : ['?'];
        dit(A && dblA.length === 0, 'G4 · Année : aucun montant écrit deux fois', dblA.join(', ') + ' · ' + (A ? A.montants.join(' ; ') : ''));
        // (14 déc., ordi-sobre — Julien : « pareil que l'iPhone ») G12 : à l'ordinateur, la vue du téléphone dans UNE colonne de lecture
        // de 880 px au plus : le graphique, « Par site », ce qui sort, l'un SOUS l'autre, alignés à gauche (plus de colonne à moitié vide).
        if (!tel) {
          const lay = await pg.evaluate((R) => { const v = document.querySelector(R); const bl = ['.n-v4a-tete2', '.n-v4a-b-graphe', '.n-v4a-b-site', '.n-v4a-b-sorties'].map((q) => document.querySelector(R + ' ' + q)).filter((e) => e && e.getBoundingClientRect().height > 0);
            if (!v || bl.length < 3) return null; const r = bl.map((e) => e.getBoundingClientRect()); return { vue: Math.round(v.getBoundingClientRect().width), gauches: r.map((x) => Math.round(x.left)), hauts: r.map((x) => Math.round(x.top)), bas: r.map((x) => Math.round(x.bottom)) }; }, RACINE);
          const ord = lay ? lay.hauts.map((h, i) => [h, lay.bas[i]]).sort((x, y) => x[0] - y[0]) : [];
          const empiles = lay && ord.every((x, i) => i === 0 || x[0] >= ord[i - 1][1] - 1) && Math.max(...lay.gauches) - Math.min(...lay.gauches) <= 2;
          dit(lay && lay.vue <= 882 && empiles, `G12 · ${T.vp.width} : une colonne de lecture ≤ 880 px, les blocs l'un sous l'autre, alignés`, JSON.stringify(lay));
        }
        if (CAP) {
          await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(CAP, `${nomCap}-annee-haut.png`), fullPage: false }).catch(() => {});
          await captureEntiere(pg, T, path.join(CAP, `${nomCap}-annee-entier.png`));
        }
        // Les cibles au doigt : la ligne « N prix manquants » (un bouton dans la ligne grise) a une zone de 44 px.
        const cible = await pg.evaluate((R) => { const b = document.querySelector(R + ' .n-v4a-manque'); if (!b) return null; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2;
          const e1 = document.elementFromPoint(x, r.top + 2), e2 = document.elementFromPoint(x, r.bottom - 2); return { h: Math.round(r.height), haut: (e1 === b || b.contains(e1)) && r.height >= 44, bas: e2 === b || b.contains(e2) }; }, RACINE);
        dit(cible && cible.haut && cible.bas, 'la ligne « N prix manquants » se touche sur 44 px (zone agrandie)', JSON.stringify(cible));
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, T.nom, String(e.message || e).slice(0, 200)); }
    }
    // ── LES CAS EXTRÊMES (390 sombre ; 1512 clair pour 200 ventes) ──
    const casExtreme = async (nom, main, regler, juger, iMode = 0, sansVentes = false) => {
      if (seuls.length && !seuls.includes(CAS)) return;
      console.log(`\n══ cas : ${nom}`);
      const garde = rows.map((r) => ({ ...r, data: r.data })); regler();
      const T = MODES[iMode];
      try {
        const o = { main: { ...main, vinted_dark: !!T.sombre } };
        const { ctx, pg, errs } = await page(b, T, o);
        await publier(pg);
        // « jamais publié » : l'appareil a pris le design (Ventes ouvert une fois), puis la publication est EFFACÉE (appareil et nuage).
        if (sansVentes) { await pg.evaluate(() => { try { localStorage.removeItem('vrm_benefice_jours'); } catch (_) {} }); if (o.main) delete o.main.vrm_benefice_jours; await pg.route('**/rest/v1/**', (r) => (r.request().method() !== 'GET' && /vrm_benefice_jours/.test(r.request().postData() || '') ? r.fulfill({ status: 201, body: '[]' }) : r.fallback())); }
        await aller(pg, 'compta');
        await pg.waitForSelector(RACINE + ' [data-arg-graphe]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const V = await lireVue(pg);
        console.log('   vue', JSON.stringify({ ...V, tout: undefined, montants: undefined }));
        await juger(V, pg);
        dit(V && !V.ge && !V.auMoins, 'aucun « ≥ » ni « au moins »');
        const dbl = V ? doublons(V.montants) : ['?'];
        dit(V && dbl.length === 0, 'aucun montant écrit deux fois', dbl.join(', '));
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
        if (CAP) await captureEntiere(pg, T, path.join(CAP, `${T.nom.replace(' ', '-')}-cas-${nom.replace(/ /g, '-')}.png`));
        await ctx.close();
      } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); }
      rows.splice(0, rows.length, ...garde);
    };
    const vider = () => { for (const r of rows) { if (/_orders_sold$/.test(r.id)) r.data = { ...r.data, payload: { my_orders: [] } }; if (r.id === 'ebay_orders') r.data = { ...r.data, orders: [], total: 0 }; if (r.id === 'lbc_ventes') r.data = { ventes: {} }; } };
    // 0 vente ce mois : l'état vide dit quoi (et non un graphique vide muet) ; le bénéfice « — » avec sa raison ; « 0 € » vendu est VRAI.
    await casExtreme('zero vente', MAIN0, vider, async (V) => {
      dit(V && V.graphe && V.graphe.vide && /Aucune vente finalisée/.test(V.graphe.vide) && V.graphe.pleines === 0, '0 vente : le graphique dit « Aucune vente finalisée en … »', V && V.graphe && V.graphe.vide);
      dit(V && V.heros && V.heros.cents === '' && /aucune vente/i.test(V.heros.texte + ' ' + V.heros.raison), '0 vente : le bénéfice « — » avec sa raison (sous « Pourquoi ? » depuis le 14 déc.), jamais 0 inventé', V && V.heros && V.heros.texte);
    });
    // Une seule plateforme : pas de « Par site » (il redirait le total).
    await casExtreme('un site', MAIN0, () => { for (const r of rows) { if (r.id === 'ebay_orders') r.data = { ...r.data, orders: [], total: 0 }; if (r.id === 'lbc_ventes') r.data = { ventes: {} }; } }, async (V) => {
      dit(V && V.sites.length === 0, 'un site : pas de « Par site »', V && String(V.sites.length));
      dit(V && V.graphe && V.graphe.total === '26900' && V.graphe.total === V.graphe.somme, 'un site : le graphique et son total (269 €)', V && V.graphe && V.graphe.total);
    });
    // 200 ventes ce mois, à six chiffres au total (1 200 € chacune ⇒ 240 000 €) : rien de coupé ni ne déborde.
    const deuxCents = () => {
      vider();
      const L = []; for (let k = 0; k < 200; k++) { const j = 1 + (k % maintenant.getDate()); L.push({ transaction_id: 90000 + k, id: 90000 + k, item_id: 590000 + k, title: 'Paire inventée ' + k, price: { amount: '1200', currency_code: 'EUR' }, status: 'Commande finalisée', date: iso(ceMois(j, 10 + (k % 8))) }); }
      for (const r of rows) if (r.id === 'harvest_111_orders_sold') r.data = { ...r.data, payload: { my_orders: L } };
      for (const v of L) rows.push({ id: `harvest_111_txn_${v.transaction_id}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: v.transaction_id, item_id: v.item_id, status: 450, status_title: 'Commande finalisée', status_updated_at: v.date } } } });
    };
    const juger200 = async (V) => {
      dit(V && V.graphe && V.graphe.total === '24000000' && memeTotal(V.graphe), '200 ventes : 240 000 € écrits = la somme des barres', V && V.graphe && `${V.graphe.ecrit} · ${V.graphe.total}/${V.graphe.somme}`);
      dit(V && /200 ventes/.test(V.tout), '200 ventes : le nombre est écrit à côté du total', '');
    };
    // Jamais publié (Ventes jamais ouvert sur cet appareil) : « — » et le geste qui le calcule, jamais un squelette sans fin.
    await casExtreme('jamais publie', MAIN0, () => {}, async (V) => {
      dit(V && V.graphe && V.graphe.total === '' && /Ouvre Ventes une fois/.test(V.graphe.vide) && V.graphe.pleines === 0 && V.graphe.ecrit === '—', 'jamais publié : le graphique dit « — » et « Ouvre Ventes une fois », aucune barre inventée', V && V.graphe && JSON.stringify(V.graphe));
      dit(V && V.heros && V.heros.cents === '', 'jamais publié : le bénéfice « — »', V && V.heros && V.heros.texte);
      // (14 déc., décision du coordinateur) UNE seule phrase « Ouvre Ventes une fois » à l'écran (celle du graphique ; la raison du
      // bénéfice est sous « Pourquoi ? », repliée)
      const nOuvre = V ? (V.tout.match(/ouvre ventes une fois/gi) || []).length : -1;
      dit(nOuvre === 1, 'jamais publié : « Ouvre Ventes une fois » écrit UNE fois à l’écran', String(nOuvre));
    }, 0, true);
    // LE MOIS PLEIN : des ventes sur la plupart des jours de ce mois et sur ~20 jours du mois d'avant, des prix d'achat connus pour
    // la plupart (un bénéfice réaliste) — les captures que Julien regarde ; le cas clairsemé ci-dessus reste à part.
    const plein = () => {
      const L = []; const fiches = {}; let k = 0;
      const prix = [45, 60, 72, 85, 95, 110, 120, 135, 150, 180];
      const vendre = (d) => { const tx = 70000 + k; const p = prix[k % prix.length]; L.push({ transaction_id: tx, id: tx, item_id: 570000 + k, title: 'Paire inventée ' + k, price: { amount: String(p), currency_code: 'EUR' }, status: 'Commande finalisée', date: iso(d) });
        if (k % 5) fiches[String(570000 + k)] = { numero: String(400 + k), title: 'Paire inventée ' + k, buyPrice: String(Math.round(p * 0.55)) }; k++; };
      for (let j = 1; j <= maintenant.getDate(); j++) if (j % 4 !== 3) for (let n = 0; n < 1 + (j % 3); n++) vendre(ceMois(j, 10 + n));
      for (let j = 1; j <= 28; j++) if (j % 3) for (let n = 0; n < 1 + (j % 2); n++) vendre(avant(1, j));
      for (const r of rows) if (r.id === 'harvest_111_orders_sold') r.data = { ...r.data, payload: { my_orders: L } };
      for (const v of L) rows.push({ id: `harvest_111_txn_${v.transaction_id}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: v.transaction_id, item_id: v.item_id, status: 450, status_title: 'Commande finalisée', status_updated_at: v.date } } } });
      plein.fiches = fiches;
    };
    for (const iM of (process.env.BANC_PLEIN ? process.env.BANC_PLEIN.split(',').map(Number) : [0, 1, 2, 3, 4, 5])) {
      if (seuls.length && !seuls.includes(CAS)) break;
      const T = MODES[iM], nomT = T.nom.replace(' ', '-');
      console.log(`\n══ mois plein : ${T.nom}`);
      const garde = rows.map((r) => ({ ...r, data: r.data })); plein();
      try {
        const { ctx, pg, errs } = await page(b, T, { main: { ...MAIN0, vinted_annonce_numeros: plein.fiches, vinted_dark: !!T.sombre } });
        await publier(pg);
        await aller(pg, 'compta');
        await pg.waitForSelector(RACINE + ' [data-arg-graphe]', { timeout: 30000 }).catch(() => {});
        await pg.waitForFunction((R) => { const e = document.querySelector(R + ' [data-arg-site], ' + R + ' [data-arg-heros]'); return e && getComputedStyle(e).visibility === 'visible'; }, RACINE, { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        if (process.env.BANC_SONDE) console.log('   sonde règles', JSON.stringify(await pg.evaluate(() => { const c = document.querySelector('.n-arg-seuils'); const rc = c && c.querySelector('.n-rangee-corps'); if (!c) return null; const out = []; const voir = (rs, couche) => { for (const r of rs) { if (r.cssRules && !r.selectorText) { voir(r.cssRules, couche + (r.name ? '/' + r.name : r.conditionText ? '@' + r.conditionText : '')); continue; } if (!r.selectorText) continue; try { if ((c.matches(r.selectorText) && /margin/.test(r.style.cssText)) || (rc && rc.matches(r.selectorText) && /background/.test(r.style.cssText))) out.push(couche + ' :: ' + r.selectorText.slice(0, 160) + ' { ' + r.style.cssText.slice(0, 160) + ' }'); } catch (_) {} } }; for (const sh of document.styleSheets) { try { voir(sh.cssRules, ''); } catch (_) {} } return out; })));
        if (process.env.BANC_SONDE) console.log('   sonde seuils', JSON.stringify(await pg.evaluate(() => { const c = document.querySelector('.n-arg-seuils'); if (!c) return null; const out = []; for (let e = c; e && out.length < 14; e = e.querySelector(':scope > *:not(.n-carte-tete)') || e.firstElementChild) { const st = getComputedStyle(e); const r = e.getBoundingClientRect(); out.push([e.className, Math.round(r.left), Math.round(r.width), st.marginLeft, st.paddingLeft, st.backgroundColor].join(' | ')); } const p = c.parentElement; out.push('parent ' + p.className + ' ' + getComputedStyle(p).paddingLeft + ' ' + Math.round(p.getBoundingClientRect().left)); return out; })));
        const V = await lireVue(pg);
        dit(V && memeTotal(V.graphe) && V.graphe.pleines >= 6 && !V.ge && !V.auMoins, `mois plein · ${T.nom} : barres sur la plupart des jours, total écrit = barres, aucun « ≥ »`, V && V.graphe && `${V.graphe.pleines} jours · ${V.graphe.ecrit}`);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, `mois plein · ${T.nom} : aucun débordement horizontal`, `${deb}px`);
        if (CAP) {
          await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(CAP, `${nomT}-plein-mois-haut.png`), fullPage: false }).catch(() => {});
          await captureEntiere(pg, T, path.join(CAP, `${nomT}-plein-mois-entier.png`));
          await pg.locator('[data-arg-pilules] [data-section="annee"]').first().click().catch(() => {});
          await pg.waitForFunction((R) => { const e = document.querySelector(R); return e && e.getAttribute('data-arg-v4-vue') === 'annee' && e.querySelector('[data-arg-graphe]'); }, RACINE, { timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(800);
          await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }); await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(CAP, `${nomT}-plein-annee-haut.png`), fullPage: false }).catch(() => {});
          await captureEntiere(pg, T, path.join(CAP, `${nomT}-plein-annee-entier.png`));
        }
        dit(errs.length === 0, `mois plein · ${T.nom} : aucune erreur d’app`, errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'mois plein ' + T.nom, String(e.message || e).slice(0, 200)); }
      rows.splice(0, rows.length, ...garde);
    }
    await casExtreme('200 ventes', MAIN0, deuxCents, juger200);
    await casExtreme('200 ventes', MAIN0, deuxCents, juger200, 3);
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ argent-graphiques : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ argent-graphiques : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
