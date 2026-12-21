// ═══════════════════════════════════════════════════════════════════════════
// BANC : STATISTIQUES « COMME MA JOURNÉE » (18 déc. 2026)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/stats-comme-journee.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « je veux que les statistiques soient beaucoup mieux, beaucoup plus claires, beaucoup plus Apple ;
// inspire-toi de Ma journée ». L'onglet Statistiques du téléphone (Argent → Statistiques, `StatsV4`) devient une
// page de QUESTIONS : « Combien j'ai vendu ? » (le grand chiffre et ses bâtons), « Combien j'ai gagné ? »,
// « En combien de temps je vends ? », « Qu'est-ce qui part vite ? », « Où je vends ? », « Quel compte vend le
// mieux ? » ; Semaine · Mois · Année en rail ; une carte touchée ouvre SA feuille (la liste entière).
// AUCUN chiffre ne change de règle : chaque valeur est celle du propriétaire (src/ecrans/Stats.jsx, la vitrine).
// Jugé sur des data-* et des nombres, jamais sur un libellé (§6.4) :
//   A. le jeu de stats-vitrine.cjs (horloge FIXE au jeudi 29 oct. 2026, 15 h), chiffres CALCULÉS À LA MAIN là-bas :
//      Vendu, ventes, écart, bâtons (le dernier = le Vendu ; l'année = la somme des mois), Délai médian et couverture,
//      Par compte (la somme = le Vendu), « pas assez » pour ce qui part vite ; le Bénéfice = la tuile de l'ordinateur
//      (la page d'avant, même période) — chiffre ET couverture ;
//   R. un jeu RICHE inventé (3 comptes, ~170 ventes sur un an) : structure (≤ 5 rangées + « Autres », tri, somme),
//      rien ne déborde d'une carte, aucun texte sous 11 px, au plus un bouton plein, la feuille d'une carte ;
//   C. ventes illisibles ⇒ « — », aucun montant, les bâtons « pas su ».
// ⚠️ 21 déc. : A, R et C RETIRÉS avec la page de questions (voir le début du banc) ; R0 à leur place.
// `BANC_CAPTURE=<dossier>` : captures 390 (clair et sombre) et 1512 (sombre).
// `BANC_AVANT=1` : seulement les captures (pour l'arbre d'avant).
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4517;
const CAPT = process.env.BANC_CAPTURE || '';
const AVANT = !!process.env.BANC_AVANT;
const iso = (d) => d.toISOString();
const sec = (d) => Math.floor(d.getTime() / 1000);
const FIN = 'Commande finalisée';

// ── JEU A : celui de stats-vitrine.cjs, tel quel (chiffres calculés à la main là-bas, recopiés ici) ──────────
const A_MAINTENANT = new Date(2026, 9, 29, 15, 0, 0);
const D = (y, m, j, h = 12) => new Date(y, m - 1, j, h, 0, 0);
const A_COMPTES = [
  { id: 1, vinted_user_id: '111', login: 'atelier_sneak', domain: 'www.vinted.fr', updated_at: iso(A_MAINTENANT), created_at: iso(D(2025, 1, 1)), owner: null },
  { id: 2, vinted_user_id: '222', login: 'paris_kicks', domain: 'www.vinted.fr', updated_at: iso(A_MAINTENANT), created_at: iso(D(2025, 1, 1)), owner: null },
];
const A_VENTES = [
  ['111', '93001', 60, FIN, D(2026, 10, 27, 10), 'Nike Air Max 90 taille 42', D(2026, 10, 24, 10)],
  ['222', '93002', 50, FIN, D(2026, 10, 26, 11), 'Nike Air Max 90 taille 43', D(2026, 10, 16, 11)],
  ['111', '93003', 70, FIN, D(2026, 10, 21, 14), 'Adidas Samba taille 42', D(2026, 10, 20, 14)],
  ['222', '93004', 40, FIN, D(2026, 10, 5, 10), 'Adidas Samba taille 41', null],
  ['111', '93005', 30, 'Le paiement a été validé', D(2026, 10, 29, 9), 'Nike Dunk taille 40', null],
  ['222', '93006', 25, 'Commande annulée', D(2026, 10, 12, 9), 'Nike Dunk taille 39', null],
  ['111', '93007', 80, FIN, D(2026, 9, 15, 12), 'Adidas Samba taille 42', D(2026, 9, 1, 12)],
  ['111', '93008', 45, FIN, D(2026, 9, 30, 18), 'Puma Suede taille 41', D(2026, 9, 28, 18)],
  ['222', '93009', 100, FIN, D(2026, 3, 10, 12), 'Nike Cortez taille 44', D(2026, 3, 1, 12)],
  ['111', '93010', 55, FIN, D(2025, 11, 20, 12), 'Nike Cortez taille 44', null],
  ['111', '93011', 35, FIN, D(2025, 2, 2, 12), 'Puma Suede taille 40', null],
];
const A_OV = { '93001': { buyPrice: '20' }, '93003': { buyPrice: '30' }, '93004': { buyPrice: '10' }, '93007': { buyPrice: '50' }, '93009': { buyPrice: '40' } };
const A_ilya = (j) => new Date(A_MAINTENANT.getTime() - j * 86400000);
const A_EN_LIGNE = { '111': [{ id: 700001, title: 'Nike Cortez taille 41', price: { amount: '80', currency_code: 'EUR' }, created_at_ts: sec(A_ilya(95)) },
  { id: 700002, title: 'Puma Suede taille 42', price: { amount: '50', currency_code: 'EUR' }, created_at_ts: sec(A_ilya(40)) },
  { id: 700003, title: 'Asics Gel taille 43', price: { amount: '60', currency_code: 'EUR' }, created_at_ts: sec(A_ilya(5)) }],
'222': [{ id: 700004, title: 'Vans Old Skool taille 40', price: { amount: '40', currency_code: 'EUR' }, created_at_ts: sec(A_ilya(2)) }] };
// Recopié de stats-vitrine.cjs (ATT), calculé à la main : vendu (centimes), ventes, écart ; délai médian et couverture ;
// ventes par compte ; « ce qui part vite » : aucun groupe classé (moins de 5 ventes datées).
const A_ATT = {
  mois: { eur: 25000, n: 5, ecart: 213, delai: '3', couv: '3/4', comptes: { atelier_sneak: 3, paris_kicks: 2 } },
  semaine: { eur: 14000, n: 3, ecart: 100, delai: '6.5', couv: '2/2', comptes: { atelier_sneak: 2, paris_kicks: 1 } },
  annee: { eur: 47500, n: 8, ecart: 1257, delai: '6', couv: '6/7', comptes: { atelier_sneak: 5, paris_kicks: 3 } },
};

// ── JEU R : riche, inventé (dépôt public), déterministe ─────────────────────────────────────────────────────
const R_MAINTENANT = new Date(2026, 11, 18, 15, 0, 0);
const R_COMPTES = [
  { id: 1, vinted_user_id: '311', login: 'atelier_sneakers_paris', domain: 'www.vinted.fr', updated_at: iso(R_MAINTENANT), created_at: iso(D(2025, 1, 1)), owner: null },
  { id: 2, vinted_user_id: '322', login: 'kicks_du_sud', domain: 'www.vinted.fr', updated_at: iso(R_MAINTENANT), created_at: iso(D(2025, 1, 1)), owner: null },
  { id: 3, vinted_user_id: '333', login: 'vintage_runner', domain: 'www.vinted.fr', updated_at: iso(R_MAINTENANT), created_at: iso(D(2025, 1, 1)), owner: null },
];
const MODELES = ['Nike Air Max 90', 'Adidas Samba OG', 'New Balance 550', 'Nike Dunk Low', 'Asics Gel-Lyte III', 'Puma Suede', 'Salomon XT-6', 'Vans Old Skool'];
let graine = 7; const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
const R_VENTES = [], R_OV = {};
for (let j = 1; j <= 360; j++) {
  const k = hasard();
  if (k > (j < 60 ? 0.62 : 0.55)) continue;
  const nb = k < 0.08 ? 2 : 1;
  for (let x = 0; x < nb; x++) {
    const tx = String(95000 + R_VENTES.length);
    const m = Math.floor(hasard() * MODELES.length);
    const compte = ['311', '311', '322', '333'][Math.floor(hasard() * 4)];
    const prix = 35 + Math.round(hasard() * 21) * 5;
    const quand = new Date(R_MAINTENANT.getTime() - j * 86400000 + Math.round(hasard() * 6) * 3600000);
    const delai = 1 + Math.floor(hasard() * (m < 3 ? 8 : 28));
    const statut = j <= 3 ? 'Le paiement a été validé' : hasard() < 0.04 ? 'Commande annulée' : FIN;
    R_VENTES.push([compte, tx, prix, statut, quand, `${MODELES[m]} taille ${38 + Math.floor(hasard() * 8)}`, hasard() < 0.85 ? new Date(quand.getTime() - delai * 86400000) : null]);
    if (hasard() < 0.82) R_OV[tx] = { buyPrice: String(Math.round(prix * (0.35 + hasard() * 0.3))) };
  }
}
const R_EN_LIGNE = Object.fromEntries(R_COMPTES.map((a, i) => [a.vinted_user_id, Array.from({ length: 6 + i * 3 }, (_, k) => ({ id: 800000 + i * 100 + k,
  title: `${MODELES[(k + i) % MODELES.length]} taille ${39 + (k % 6)}`, price: { amount: String(45 + k * 5), currency_code: 'EUR' }, created_at_ts: sec(new Date(R_MAINTENANT.getTime() - (2 + k * 9) * 86400000)) }))]));

function fabriqueRows(comptes, ventes, enLigne, maintenant) {
  const rows = [];
  const vendues = (uid) => ventes.filter((v) => v[0] === uid && v[6]).map((v) => ({ id: Number(v[1]) + 500000, title: v[5], price: { amount: String(v[2]), currency_code: 'EUR' }, created_at_ts: sec(v[6]), is_closed: true, promoted: false }));
  const vente = (v) => ({ transaction_id: Number(v[1]), id: Number(v[1]), title: v[5], price: { amount: String(v[2]), currency_code: 'EUR' }, status: v[3], date: iso(v[4]) });
  for (const a of comptes) {
    const uid = a.vinted_user_id;
    rows.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(maintenant), payload: { my_orders: ventes.filter((v) => v[0] === uid).map(vente) } } });
    rows.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(maintenant.getTime() - 60000)), payload: { items: [...(enLigne[uid] || []).map((x) => ({ ...x, promoted: false })), ...vendues(uid)] } } });
  }
  for (const v of ventes) if (v[3] === FIN) rows.push({ id: `harvest_${v[0]}_txn_${v[1]}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: Number(v[1]), item_id: Number(v[1]) + 500000, status: 450, status_title: FIN, status_updated_at: iso(v[4]), buyer: { country_code: 'FR' } } } } });
  rows.push({ id: 'vinted_listing_dates', data: {} });
  rows.push({ id: 'lbc_ventes', data: { ventes: {} } });
  rows.push({ id: 'ebay_orders', data: { orders: [] } });
  return rows;
}
const JEUX = {
  A: { maintenant: A_MAINTENANT, comptes: A_COMPTES, rows: fabriqueRows(A_COMPTES, A_VENTES, A_EN_LIGNE, A_MAINTENANT), main: { vinted_sale_overrides: A_OV } },
  R: { maintenant: R_MAINTENANT, comptes: R_COMPTES, rows: fabriqueRows(R_COMPTES, R_VENTES, R_EN_LIGNE, R_MAINTENANT), main: { vinted_sale_overrides: R_OV } },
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
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v !== 'object' ? String(v) : v); continue; }
    out[alias] = row[src];
  }
  return out;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const SEUL = process.env.BANC_SEUL || ''; // « C » : ne joue que ce morceau (diagnostic)
const essaie = async (nom, f) => { if (SEUL && !nom.startsWith(SEUL)) return; try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };
const T390 = { nom: '390', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const T1512 = { nom: '1512', vp: { width: 1512, height: 950 } };

async function page(b, T, jeu, opts = {}) {
  const J = JEUX[jeu];
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, deviceScaleFactor: opts.dpr || 1, colorScheme: opts.sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(J.maintenant);
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre, ancien }) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', ancien ? '0' : '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); } catch (_) {} }, { sombre: !!opts.sombre, ancien: !!opts.ancien });
  let main = { ...J.main };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') main = x.data; } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: route.request().postData() || '[]' });
    }
    if (opts.ventesKO && /orders_sold|orders_\*|_orders_/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    if (/select=owner/.test(u)) return j([{ owner: process.env.BANC_SESSION_UID || '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(J.comptes);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: main }, S)]);
    if (eq) return j(J.rows.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
      return j(J.rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab, repere, ms = 1500) => {
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  if (repere) await pg.waitForFunction((r) => document.querySelector(r) || /pas pu s'afficher/.test(document.body.innerText), repere, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(ms);
};
// Les publications des écrans propriétaires (Ventes : `vrm_stats_ventes`, `vrm_benefice_jours` ; Annonces : `vrm_stats_stock`).
const publier = async (pg) => {
  await aller(pg, 'cat_ventes', null, 500);
  await pg.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('vrm_stats_ventes') || 'null') && !!JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
  await aller(pg, 'vinted_annonces', null, 500);
  await pg.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('vrm_stats_stock') || 'null'); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(600);
};
const REPERE = '[data-arg-v4-stats]';
const capture = async (pg, nom, sel = REPERE) => {
  if (!CAPT) return;
  fs.mkdirSync(CAPT, { recursive: true });
  const h = await pg.evaluate((s) => { const v = document.querySelector(s); if (!v) return 0; const r = v.getBoundingClientRect(); return Math.ceil(r.bottom + (document.scrollingElement || document.documentElement).scrollTop); }, sel);
  // La pastille d'envoi de la synchronisation (le faux serveur du banc ne rend pas la ligne écrite) : un artefact du banc, avant comme après.
  await pg.evaluate(() => { for (const e of document.querySelectorAll('body *')) { if (e.children.length < 6 && /nouvel essai/.test(e.textContent || '') && getComputedStyle(e).position === 'fixed') e.style.visibility = 'hidden'; } });
  const vp = pg.viewportSize(); const H = Math.max(vp.height, Math.min(4200, h + 110));
  await pg.setViewportSize({ width: vp.width, height: H }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(CAPT, `${nom}.png`), clip: { x: 0, y: 0, width: vp.width, height: H } });
  await pg.setViewportSize(vp); await pg.waitForTimeout(200);
};
// Tout ce que la page dit, en data-* et en nombres.
const lire = (pg) => pg.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const carte = (k) => { const e = q(`[data-stq="${k}"]`); if (!e) return null; const o = {}; for (const a of e.getAttributeNames()) if (a.startsWith('data-stq-')) o[a.slice(9)] = e.getAttribute(a); return o; };
  const rangs = (k) => [...document.querySelectorAll(`[data-stq="${k}"] [data-stq-rang]`)].map((e) => ({ k: e.getAttribute('data-stq-rang'), v: e.getAttribute('data-stq-rang-v'), n: e.getAttribute('data-stq-rang-n'), on: e.hasAttribute('data-stq-rang-on') }));
  const bat = q('[data-stq-batons]');
  return {
    periode: (q('[data-arg-v4-stats]') || { getAttribute: () => null }).getAttribute('data-sv-v4-fenetre'),
    vendu: carte('vendu'), benefice: carte('benefice'), delai: carte('delai'), rapides: carte('rapides'), sites: carte('sites'), comptes: carte('comptes'),
    rComptes: rangs('comptes'), rRapides: rangs('rapides'), rSites: rangs('sites'),
    batons: bat ? bat.getAttribute('data-stq-batons') : null, batonsDe: bat ? bat.getAttribute('data-stq-batons-de') : null,
  };
});
const choisir = async (pg, p) => {
  await pg.locator(`[data-stq-p="${p}"]`).first().click();
  await pg.waitForFunction((p) => { const e = document.querySelector('[data-arg-v4-stats]'); return e && e.getAttribute('data-sv-v4-fenetre') === p; }, p, { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(500);
};
const attendreLu = (pg) => pg.waitForFunction(() => { const e = document.querySelector('[data-stq="vendu"]'); const c = document.querySelector('[data-stq="comptes"]'); return e && e.getAttribute('data-stq-etat') !== 'lecture' && c && c.getAttribute('data-stq-etat') !== 'lecture'; }, null, { timeout: 25000 }).catch(() => {});

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });

    // ⚠️ RETIRÉ LE 21 DÉC. 2026 (décision 3 du coordinateur, PR #2348 : « au téléphone, Statistiques s'ouvre directement sur Ventes |
    // Achats, sans étape “Toutes les statistiques” ») : la page de QUESTIONS (`StatsQuestions`, `data-arg-v4-stats`) n'est plus rendue.
    // Ses familles A, R et C jugeaient cette page : retirées avec elle. Leurs chiffres ne sont pas perdus de vue — la page entière
    // (Aperçu puis la vitrine) les porte au téléphone comme à l'ordinateur : stats-vitrine.cjs (le même jeu A, chiffres calculés à la
    // main), argent-stats-comparees.cjs (S0 la page s'ouvre sur Ventes | Achats ; S10 une période, un compte), chiffres-croises.cjs.
    // À leur place ici, R0 : sur le jeu A, à 390, la page s'ouvre sur Ventes | Achats, sans page de questions devant. `BANC_ANCIEN=1`
    // rejoue l'ancien banc (sur un arbre d'avant le 21 déc.).
    if (!process.env.BANC_ANCIEN) {
      console.log('── retiré le 21 déc. : la page de questions (A, R, C) ; R0 à sa place');
      await essaie('R0', async () => {
        const { ctx, pg, errs } = await page(b, T390, 'A', {});
        await publier(pg);
        await aller(pg, 'dashboard', '[data-st2-duo], [data-arg-v4-stats]', 4000);
        const r = await pg.evaluate(() => ({ duo: !!document.querySelector('[data-st2-duo]'), questions: !!document.querySelector('[data-arg-v4-stats]'),
          feuille: !!document.querySelector('[data-stats-v4-detail]') }));
        dit(r.duo && !r.questions && !r.feuille, 'R0 (21 déc.) 390 : Statistiques s’ouvre sur Ventes | Achats, sans page de questions ni feuille devant', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
      return;
    }

    if (CAPT) {
      console.log('── Captures (jeu riche)');
      for (const [T, sombre, dpr] of [[T390, true, 2], [T390, false, 2], [T1512, true, 1]]) {
        await essaie('capture ' + T.nom + (sombre ? ' sombre' : ' clair'), async () => {
          const { ctx, pg } = await page(b, T, 'R', { sombre, dpr });
          await publier(pg);
          await aller(pg, 'dashboard', T.nom === '390' ? REPERE : '[data-sv-tuile="vendu"]', 4000);
          if (!AVANT && T.nom === '390') await attendreLu(pg);
          await pg.waitForTimeout(1500);
          await capture(pg, `stats-${T.nom}-${sombre ? 'sombre' : 'clair'}`, T.nom === '390' ? REPERE : '.vrm-finance-page');
          if (!AVANT && T.nom === '390' && sombre) {
            await choisir(pg, 'annee'); await capture(pg, 'stats-390-sombre-annee');
            await choisir(pg, 'mois');
            await pg.locator('[data-stq="comptes"]').first().click();
            await pg.waitForSelector('[data-stq-feuille="comptes"]', { timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(900);
            await pg.screenshot({ path: path.join(CAPT, 'stats-390-sombre-feuille-comptes.png') });
          }
          await ctx.close();
        });
      }
    }
    if (AVANT) return;

    console.log('\n── A. Le jeu calculé à la main (29 oct. 2026) — 390 tactile');
    await essaie('A', async () => {
      const { ctx, pg, errs } = await page(b, T390, 'A', { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REPERE, 2500);
      await attendreLu(pg);
      const ph = {};
      for (const p of ['mois', 'semaine', 'annee']) {
        if (p !== 'mois') await choisir(pg, p); else dit((await lire(pg)).periode === 'mois', 'Mois est la période par défaut', (await lire(pg)).periode);
        const r = await lire(pg), a = A_ATT[p];
        const v = r.vendu || {};
        dit(v.etat === 'lu' && v.v === String(a.eur) && v.n === String(a.n), `${p} : Vendu ${a.eur / 100} € en ${a.n} ventes (calculé à la main)`, JSON.stringify(v));
        dit(v.ecart === String(a.ecart), `${p} : écart ${a.ecart} % avec la période d'avant au même point`, v.ecart);
        const bat = (r.batons || '').split(',').map((x) => (x === '' ? null : Number(x)));
        if (p === 'annee') dit(bat.reduce((s, x) => s + (x || 0), 0) === a.eur && bat.length === 10, `${p} : les bâtons sont les 10 mois de l'année, leur somme = le Vendu`, r.batons);
        else dit(bat.length >= 6 && bat[bat.length - 1] === a.eur, `${p} : le dernier bâton = le Vendu de la ${p === 'mois' ? 'période' : 'semaine'} (${a.eur})`, r.batons);
        const dl = r.delai || {};
        dit(dl.v === a.delai && dl.couv === a.couv, `${p} : délai médian ${a.delai} j, couverture ${a.couv}`, JSON.stringify(dl));
        const rc = Object.fromEntries(r.rComptes.map((x) => [x.k.split('|').pop(), Number(x.n)]));
        dit(Object.entries(a.comptes).every(([k, n]) => rc[k] === n) && r.rComptes.reduce((s, x) => s + Number(x.n || 0), 0) === a.n,
          `${p} : par compte ${JSON.stringify(a.comptes)}, la somme = les ${a.n} ventes`, JSON.stringify(rc));
        const somEur = r.rComptes.reduce((s, x) => s + Number(x.v || 0), 0);
        dit(somEur === a.eur, `${p} : par compte, la somme des montants = le Vendu`, somEur);
        dit((r.rapides || {}).etat === 'vide' && r.rRapides.length === 0, `${p} : ce qui part vite — aucun modèle classé sous 5 ventes datées (« pas assez », aucune rangée)`, JSON.stringify(r.rapides));
        ph[p] = { bn: r.benefice || {}, txt: await pg.evaluate(() => { const e = document.querySelector('[data-stq="benefice"] [data-stq-chiffre]'); return e ? e.textContent : null; }) };
      }
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
      // LA SOURCE du Bénéfice : la tuile de la page de l'ordinateur (le DOM des bancs de chiffres, stats-vitrine.cjs), la MÊME
      // période, la même base — chiffre et couverture.
      const o = await page(b, T1512, 'A', { sombre: true, ancien: true });
      await publier(o.pg);
      await aller(o.pg, 'dashboard', '[data-sv-tuile="benefice"]', 3000);
      const num = (t) => { const m = /-?[\d.,]+/.exec(String(t || '').replace(/[\s\u00a0\u202f]/g, '').replace(/[−–]/, '-')); return m ? Number(m[0].replace(/\./g, '').replace(',', '.')) : null; };
      for (const p of ['mois', 'semaine', 'annee']) {
        if (p !== 'mois') { await o.pg.locator(`[data-sv-choix="${p}"]`).first().click(); await o.pg.waitForFunction((p) => { const e = document.querySelector('[data-sv-periode]'); return e && e.getAttribute('data-sv-periode') === p; }, p, { timeout: 6000 }).catch(() => {}); await o.pg.waitForTimeout(900); }
        const T = await o.pg.evaluate(() => { const e = document.querySelector('[data-sv-tuile="benefice"]'); if (!e) return null; const v = e.querySelector('.vrm-sv-tuile-val'); return { periode: (document.querySelector('[data-sv-periode]') || { getAttribute: () => '' }).getAttribute('data-sv-periode'), n: e.getAttribute('data-sv-n'), ncout: e.getAttribute('data-sv-ncout'), texte: v ? v.textContent : '' }; });
        const bn = ph[p].bn;
        dit(T && T.periode === p, `${p} : la tuile de l'ordinateur est sur la même période`, T && T.periode);
        dit(T && bn.k === T.ncout && bn.n === T.n, `${p} : Bénéfice — couverture ${T && T.ncout}/${T && T.n} = celle de la tuile`, JSON.stringify(bn));
        // Le montant LU des deux écritures (« 1 050,00 € » sur l'ordinateur, « 1 050 € » ici : à l'euro près dès 100 €, comme Ma journée).
        const tVal = T ? num(T.texte) : undefined, bVal = num(ph[p].txt);
        const egal = tVal == null ? bVal == null && bn.v === '' : bVal != null && (Math.abs(tVal) >= 100 ? Math.round(tVal) === bVal : tVal === bVal) && Math.round(tVal * 100) === Number(bn.v);
        dit(T && egal, `${p} : Bénéfice affiché = la tuile (« ${tVal == null ? '—' : tVal} »)`, `${ph[p].txt} · ${JSON.stringify(bn)}`);
      }
      await o.ctx.close();
    });

    console.log('\n── R. Le jeu riche — 390 tactile, sombre');
    await essaie('R', async () => {
      const { ctx, pg, errs } = await page(b, T390, 'R', { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REPERE, 2500);
      await attendreLu(pg);
      for (const p of ['mois', 'annee', 'semaine']) {
        if (p !== 'mois') await choisir(pg, p);
        const r = await lire(pg);
        const v = r.vendu || {};
        const somN = r.rComptes.reduce((s, x) => s + Number(x.n || 0), 0);
        dit(v.etat === 'lu' && somN === Number(v.n), `${p} : par compte, la somme = les ${v.n} ventes`, somN);
        dit(r.rComptes.length <= 6 && r.rComptes.filter((x) => x.k === 'autres').length <= 1, `${p} : par compte, 5 rangées au plus + « Autres »`, r.rComptes.length);
        const ns = r.rComptes.filter((x) => x.k !== 'autres').map((x) => Number(x.n));
        dit(ns.every((x, i) => i === 0 || ns[i - 1] >= x), `${p} : par compte, triés du plus au moins vendu`, ns.join(','));
        const meds = r.rRapides.map((x) => Number(x.v));
        dit(r.rRapides.length <= 5 && meds.every((x, i) => i === 0 || meds[i - 1] <= x), `${p} : ce qui part vite — 5 modèles au plus, du plus rapide au plus lent`, meds.join(','));
        dit(r.rRapides.filter((x) => x.on).length <= 1 && r.rComptes.filter((x) => x.on).length <= 1, `${p} : une seule rangée à l'encre par carte`);
        const bat = (r.batons || '').split(',').map((x) => (x === '' ? null : Number(x)));
        if (p !== 'annee') dit(bat[bat.length - 1] === Number(v.v), `${p} : le dernier bâton = le Vendu`, `${bat[bat.length - 1]} / ${v.v}`);
        else dit(bat.reduce((s, x) => s + (x || 0), 0) === Number(v.v), `${p} : la somme des mois = le Vendu de l'année`, r.batons);
      }
      // La grammaire de Ma journée, mesurée.
      const g = await pg.evaluate(() => {
        const racine = document.querySelector('[data-arg-v4-stats]');
        const deb = [...racine.querySelectorAll('[data-stq]')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('data-stq'));
        const petits = [...racine.querySelectorAll('*')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 20));
        const pleins = [...document.querySelectorAll('.n-v4-plein, .sb-btn-plein, .n-bouton-plein')].filter((e) => e.getClientRects().length).length;
        const cartes = [...racine.querySelectorAll('button[data-stq]')].map((c) => c.getBoundingClientRect().height);
        const page = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const paire = /\bpaires?\b/i.test(racine.innerText);
        const seg = racine.querySelectorAll('[role="radiogroup"] [role="radio"]').length;
        const gros = racine.querySelector('[data-stq="vendu"] .n-v4-gros'); const fs = gros ? parseFloat(getComputedStyle(gros).fontSize) : 0;
        return { deb, petits, pleins, cartes, page, paire, seg, fs };
      });
      dit(g.deb.length === 0 && g.page <= 0, 'rien ne déborde d\'une carte ni de la page', JSON.stringify(g.deb) + ' · ' + g.page);
      dit(g.petits.length === 0, 'aucun texte sous 11 px', JSON.stringify(g.petits.slice(0, 5)));
      dit(g.pleins <= 1, 'au plus un bouton plein', g.pleins);
      dit(g.cartes.length >= 2 && g.cartes.every((h) => h >= 44), 'chaque carte qui s\'ouvre se touche entière (≥ 44 px)', g.cartes.join(','));
      dit(!g.paire, 'on dit « article », jamais « paire »');
      dit(g.seg === 3, 'Semaine · Mois · Année en un rail de trois', g.seg);
      dit(g.fs >= 56, 'le grand chiffre de la page (≥ 56 px, comme Ma journée)', g.fs);
      // Une carte touchée ⇒ SA feuille, la liste entière, les mêmes nombres.
      const r0 = await lire(pg);
      await pg.locator('[data-stq="comptes"]').first().click();
      await pg.waitForSelector('[data-stq-feuille="comptes"]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const f = await pg.evaluate(() => [...document.querySelectorAll('[data-stq-feuille="comptes"] [data-stq-ligne]')].map((e) => Number(e.getAttribute('data-stq-ligne-n'))));
      dit(f.length >= r0.rComptes.filter((x) => x.k !== 'autres').length && f.reduce((s, x) => s + x, 0) === Number((r0.vendu || {}).n), 'la feuille « par compte » : tous les comptes, la somme = les ventes', JSON.stringify(f));
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });

    console.log('\n── C. Ventes illisibles — 390');
    await essaie('C', async () => {
      const { ctx, pg, errs } = await page(b, T390, 'A', { sombre: true, ventesKO: true });
      await aller(pg, 'dashboard', REPERE, 6000);
      await pg.waitForFunction(() => { const e = document.querySelector('[data-stq="vendu"]'); return e && e.getAttribute('data-stq-etat') !== 'lecture'; }, null, { timeout: 25000 }).catch(() => {});
      const r = await lire(pg);
      const txt = await pg.evaluate(() => (document.querySelector('[data-stq="vendu"]') || {}).innerText || '');
      if (!r.vendu && process.env.BANC_CAPTURE) { await pg.screenshot({ path: require('path').join(process.env.BANC_CAPTURE, 'C-ventes-ko.png') }).catch(() => {}); console.log('  (C) écran :', (await pg.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 400)); }
      // Aucune vente lisible et rien en cache = « premier jour » pour la coque (`premierJour`, App.jsx) : le téléphone garde alors la
      // page d'avant, dont la tuile Vendu dit déjà « — » et la raison. La règle jugée est la même sur l'une ou l'autre page.
      const vieille = r.vendu ? null : await pg.evaluate(() => { const e = document.querySelector('[data-sv-tuile="vendu"]'); return e ? { etat: e.getAttribute('data-sv-etat'), txt: e.innerText } : null; });
      const etat = r.vendu ? r.vendu.etat : vieille && vieille.etat;
      const texte = r.vendu ? txt : (vieille ? vieille.txt : '');
      dit(etat === 'passu' && !(r.vendu || {}).v, 'Vendu pas su ⇒ état « pas su », aucune valeur' + (r.vendu ? '' : ' (page du premier jour)'), JSON.stringify(r.vendu || vieille));
      dit(!/\d\s?€/.test(texte) && /—/.test(texte) && (r.vendu || /pas pu/.test(texte)), 'Vendu pas su ⇒ « — » et la raison, aucun montant écrit', texte.replace(/\s+/g, ' ').slice(0, 120));
      dit(r.batons === 'passu' || r.batons === null, 'les bâtons ne s\'inventent pas', r.batons);
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });
  } finally {
    if (b) await b.close();
    srv.close();
    if (!AVANT) console.log(`\n${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  }
})();
