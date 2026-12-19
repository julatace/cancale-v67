// ═══════════════════════════════════════════════════════════════════════════
// BANC : « MES CHIFFRES » — les statistiques du vendeur (19 déc. 2026, lot stats-vendeur)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/stats-vendeur.cjs
// ═══════════════════════════════════════════════════════════════════════════
// La page s'ouvre depuis Statistiques (téléphone : « Aller plus loin » ; ordinateur : la rangée du haut). Jugé sur des data-*
// et des nombres, jamais sur un libellé (§6.4), sur un jeu INVENTÉ (dépôt public) — le jeu riche de stats-comme-journee.cjs
// (3 comptes, ~170 ventes sur un an, horloge fixe au 18 déc. 2026) :
//   M. le vendu du mois = la somme des ventes FINALISÉES de décembre, calculée ICI depuis le jeu ; le nombre de ventes ;
//      la feuille d'une case = autant d'articles ; un filtre compte = ses ventes ; « Relier » sur chaque article sans achat ;
//      la période Année ; rien ne déborde, aucun texte sous 11 px, au plus un bouton plein, cibles ≥ 44 px, jamais « paire » ;
//   C. ventes illisibles ⇒ « — », aucun montant.
// `BANC_CAPTURE=<dossier>` : captures 390 (sombre, clair) et 1512 (sombre), et la feuille d'une case.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4531;
const CAPT = process.env.BANC_CAPTURE || '';
const iso = (d) => d.toISOString();
const sec = (d) => Math.floor(d.getTime() / 1000);
const FIN = 'Commande finalisée';
const D = (y, m, j, h = 12) => new Date(y, m - 1, j, h, 0, 0);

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
// ── Le banc ─────────────────────────────────────────────────────────────────
const lireSvd = (pg) => pg.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const p = q('[data-svd]'); if (!p) return null;
  const h = q('[data-svd-heros]');
  const cas = {}; for (const e of document.querySelectorAll('[data-svd-case]')) cas[e.getAttribute('data-svd-case')] = { v: e.getAttribute('data-svd-v'), etat: e.getAttribute('data-svd-etat'), k: e.getAttribute('data-svd-k'), btn: e.tagName === 'BUTTON' };
  return { periode: p.getAttribute('data-svd-periode'), n: p.getAttribute('data-svd-n'), v: h && h.getAttribute('data-svd-v'), partiel: h && h.getAttribute('data-svd-partiel'), cas,
    articles: document.querySelectorAll('[data-svd-bloc="articles"] [data-svd-article]').length, relier: document.querySelectorAll('[data-svd-bloc="articles"] [data-svd-relier]').length,
    plus: (q('[data-svd-plus]') || {}).textContent || '', heros: (h || {}).innerText || '' };
});
const ouvrir = async (pg) => {
  const e = pg.locator('[data-svd-entree]').first();
  await e.scrollIntoViewIfNeeded().catch(() => {});
  await e.click();
  await pg.waitForSelector('[data-svd]', { timeout: 15000 });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-svd-case="panier"]'); return e && e.getAttribute('data-svd-etat') !== 'lecture'; }, null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(900);
};
const captureSvd = async (pg, nom) => {
  if (!CAPT) return;
  fs.mkdirSync(CAPT, { recursive: true });
  const H = await pg.evaluate(() => { const e = document.querySelector('[data-svd]'); return e ? e.scrollHeight : 900; });
  const vp = pg.viewportSize(); const h = Math.min(7000, Math.max(vp.height, H));
  await pg.setViewportSize({ width: vp.width, height: h }); await pg.waitForTimeout(600);
  await pg.screenshot({ path: path.join(CAPT, nom + '.png'), clip: { x: 0, y: 0, width: vp.width, height: h } });
  await pg.setViewportSize(vp); await pg.waitForTimeout(300);
};
// Le vendu de décembre, calculé ICI depuis le jeu : les ventes FINALISÉES du 1er au 18 déc. (le relevé ne garde qu'elles).
const R_DEC = R_VENTES.filter((v) => v[3] === FIN && v[4] >= new Date(2026, 11, 1) && v[4] < new Date(2026, 11, 19));
const R_DEC_CTS = R_DEC.reduce((s, v) => s + v[2] * 100, 0);
const R_DEC_SANS_ACHAT = R_DEC.filter((v) => !R_OV[v[1]]).length;

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const REP390 = '[data-arg-v4-stats]', REP1512 = '[data-sv-tuile="vendu"]';

    if (CAPT) {
      console.log('── Captures');
      for (const [T, sombre, dpr] of [[T390, true, 2], [T390, false, 2], [T1512, true, 1], [T1512, false, 1]]) {
        await essaie('capture ' + T.nom + (sombre ? ' sombre' : ' clair'), async () => {
          const { ctx, pg } = await page(b, T, 'R', { sombre, dpr });
          await publier(pg);
          await aller(pg, 'dashboard', T.nom === '390' ? REP390 : REP1512, 3000);
          await ouvrir(pg);
          await captureSvd(pg, `svd-${T.nom}-${sombre ? 'sombre' : 'clair'}`);
          if (sombre) {
            await pg.screenshot({ path: path.join(CAPT, `svd-${T.nom}-sombre-haut.png`) });
            await pg.locator('[data-svd-case="panier"]').first().click();
            await pg.waitForSelector('[data-svd-liste="panier"]', { timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(800);
            await pg.screenshot({ path: path.join(CAPT, `svd-${T.nom}-sombre-feuille.png`) });
            await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
            await pg.locator('[data-svd-filtre="compte"]').first().click();
            await pg.waitForSelector('[data-svd-feuille-filtre="compte"]', { timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(700);
            await pg.screenshot({ path: path.join(CAPT, `svd-${T.nom}-sombre-filtre.png`) });
          }
          await ctx.close();
        });
      }
    }

    console.log('\n── M. Le jeu riche (18 déc. 2026) — 390 tactile, sombre');
    await essaie('M', async () => {
      const { ctx, pg, errs } = await page(b, T390, 'R', { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REP390, 2500);
      await ouvrir(pg);
      const r = await lireSvd(pg);
      dit(r && r.periode === 'mois', 'la page s’ouvre sur le mois', r && r.periode);
      dit(r && r.v === String(R_DEC_CTS) && r.n === String(R_DEC.length) && !r.partiel, `vendu de décembre = ${R_DEC_CTS / 100} € en ${R_DEC.length} ventes finalisées (calculé depuis le jeu)`, JSON.stringify(r && { v: r.v, n: r.n, p: r.partiel }));
      const bk = r && r.cas.benefice ? Number(r.cas.benefice.k) : -1;
      dit(bk === R_DEC.length - R_DEC_SANS_ACHAT, `bénéfice : couverture ${R_DEC.length - R_DEC_SANS_ACHAT} ventes reliées sur ${R_DEC.length}`, r && JSON.stringify(r.cas.benefice));
      dit(r && Number(r.cas.arelier.v) === R_DEC_SANS_ACHAT, `achats à relier : ${R_DEC_SANS_ACHAT}`, r && JSON.stringify(r.cas.arelier));
      dit(r && r.articles === Math.min(30, R_DEC.length) && r.relier === Math.min(30, R_DEC.length) - (await pg.evaluate(() => document.querySelectorAll('[data-svd-bloc="articles"] [data-svd-article-relie="1"]').length)),
        '« Relier » sur chaque article sans achat relié (et seulement eux)', r && `${r.articles}/${r.relier}`);
      // Une case touchée ⇒ SA liste : autant d'articles que de ventes.
      await pg.locator('[data-svd-case="panier"]').first().click();
      await pg.waitForSelector('[data-svd-liste="panier"]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const nl = await pg.evaluate(() => { const e = document.querySelector('[data-svd-liste-n]'); return e ? Number(e.getAttribute('data-svd-liste-n')) : null; });
      dit(nl === R_DEC.length, 'la case « panier » ouvre la liste de ses ventes (toutes)', nl);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
      dit(await pg.evaluate(() => !!document.querySelector('[data-svd]')), 'Échap ferme la feuille, pas la page');
      // Un filtre compte : ses ventes seulement.
      await pg.locator('[data-svd-filtre="compte"]').first().click();
      await pg.waitForSelector('[data-svd-feuille-filtre="compte"] [data-svd-choix="Vinted|311"], [data-svd-feuille-filtre="compte"] [data-svd-choix]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(500);
      const choix = await pg.evaluate(() => [...document.querySelectorAll('[data-svd-feuille-filtre="compte"] [data-svd-choix]')].map((e) => e.getAttribute('data-svd-choix')).filter(Boolean));
      const cible = choix[0] || '';
      if (cible) await pg.locator(`[data-svd-feuille-filtre="compte"] [data-svd-choix="${cible}"]`).first().click();
      await pg.waitForTimeout(900);
      const rf = await lireSvd(pg);
      const login = cible.split('|')[1] || '';
      const uid = (R_COMPTES.find((a) => a.login === login) || {}).vinted_user_id;
      const att = R_DEC.filter((v) => v[0] === uid);
      dit(cible && rf.n === String(att.length) && rf.v === String(att.reduce((s, v) => s + v[2] * 100, 0)), `filtre compte « ${login} » : ses ${att.length} ventes, son vendu`, JSON.stringify({ cible, n: rf.n, v: rf.v, choix }));
      await pg.locator('[data-svd-effacer]').first().click(); await pg.waitForTimeout(600);
      dit((await lireSvd(pg)).n === String(R_DEC.length), '« Effacer » rend toutes les ventes');
      // L'année : les ventes finalisées de 2026.
      await pg.locator('[data-svd-p="annee"]').first().click(); await pg.waitForTimeout(900);
      const ra = await lireSvd(pg);
      const an = R_VENTES.filter((v) => v[3] === FIN && v[4] >= new Date(2026, 0, 1) && v[4] < new Date(2027, 0, 1));
      dit(ra.periode === 'annee' && ra.n === String(an.length) && ra.v === String(an.reduce((s, v) => s + v[2] * 100, 0)), `année 2026 : ${an.length} ventes finalisées`, JSON.stringify({ n: ra.n, v: ra.v }));
      // La grammaire, mesurée.
      const g = await pg.evaluate(() => {
        const racine = document.querySelector('[data-svd]');
        const deb = [...racine.querySelectorAll('.svd-carte, .svd-case')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('data-svd-case') || c.parentElement.getAttribute('data-svd-bloc'));
        const petits = [...racine.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 20));
        const pleins = [...document.querySelectorAll('.n-v4-plein, .sb-btn-plein, .n-bouton-plein')].filter((e) => e.getClientRects().length).length;
        const cibles = [...racine.querySelectorAll('button')].filter((e) => e.getClientRects().length && !e.closest('[data-svd-batons]')).map((e) => { const a = getComputedStyle(e, '::after'); const ext = a.content && a.content !== 'none' && a.position === 'absolute' ? Math.max(0, -parseFloat(a.top) || 0) + Math.max(0, -parseFloat(a.bottom) || 0) : 0; return { h: e.getBoundingClientRect().height + ext, t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 18) }; }).filter((x) => x.h < 44);
        const sansNom = [...racine.querySelectorAll('button')].filter((e) => !(e.getAttribute('aria-label') || e.textContent || '').trim()).length;
        const page = racine.scrollWidth - racine.clientWidth;
        const paire = /\bpaires?\b/i.test(racine.innerText);
        return { deb, petits, pleins, cibles, sansNom, page, paire };
      });
      dit(g.deb.length === 0 && g.page <= 0, 'rien ne déborde d’une carte ni de la page', JSON.stringify(g.deb) + ' · ' + g.page);
      dit(g.petits.length === 0, 'aucun texte sous 11 px', JSON.stringify(g.petits.slice(0, 5)));
      dit(g.pleins === 0, 'aucun bouton plein sur la page (on regarde)', g.pleins);
      dit(g.cibles.length === 0, 'chaque bouton se touche sur 44 px au moins (le rail : sa cible ::after, comme Ma journée)', JSON.stringify(g.cibles.slice(0, 6)));
      dit(g.sansNom === 0, 'chaque bouton a un nom accessible', g.sansNom);
      dit(!g.paire, 'on dit « article », jamais « paire »');
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });

    console.log('\n── O. Ordinateur 1512 : l’entrée en tête de Statistiques, deux colonnes');
    await essaie('O', async () => {
      const { ctx, pg, errs } = await page(b, T1512, 'R', { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REP1512, 2500);
      await ouvrir(pg);
      const r = await lireSvd(pg);
      dit(r && r.v === String(R_DEC_CTS), 'le même vendu de décembre à l’ordinateur', r && r.v);
      const col = await pg.evaluate(() => { const g = document.querySelector('.svd-grille'); return g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0; });
      dit(col === 2, 'les blocs sur deux colonnes', col);
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });

    console.log('\n── C. Ventes illisibles — 390');
    await essaie('C', async () => {
      const { ctx, pg, errs } = await page(b, T390, 'R', { sombre: true, ventesKO: true });
      await aller(pg, 'dashboard', '[data-svd-entree]', 5000);
      await ouvrir(pg);
      const r = await lireSvd(pg);
      dit(r && !r.v && !/\d\s?€/.test(r.heros) && /—/.test(r.heros), 'vendu pas su ⇒ « — », aucun montant', r && r.heros.replace(/\s+/g, ' ').slice(0, 100));
      dit(r && ['panier', 'benefice', 'marge', 'cout'].every((k) => r.cas[k] && !r.cas[k].v), 'panier, bénéfice, marge, coût : aucune valeur inventée', r && JSON.stringify(r.cas));
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });
  } finally {
    if (b) await b.close();
    srv.close();
    console.log(`\n${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  }
})();
