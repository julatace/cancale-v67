// ═══════════════════════════════════════════════════════════════════════════
// BANC : « MON MOIS AVEC VRM » ET « TOUT EN PAUSE » (22 déc. 2026, lot bilan-vacances)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/bilan-partage.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Le jeu riche INVENTÉ de stats-vendeur.cjs (3 comptes, ~170 ventes, horloge fixe au 18 déc. 2026), recopié ici.
//   P. Mes chiffres → « Partager mon mois » : la feuille dit le nombre de ventes du mois (calculé ICI depuis le jeu), le
//      temps gagné (jamais « 0 » ni vide), un « Pourquoi ? » par chiffre ; « Montrer les montants » décoché ⇒ plus de ligne
//      « Vendu » ; aucun pseudo de compte dans la feuille ; un seul bouton plein ; cibles ≥ 44 px ; 390 tactile et 1512.
//   M. (22 déc., « une fois par mois, dans l'app ») le 3 janvier : Aujourd'hui montre « Ton bilan de décembre » (44 px) ;
//      un toucher ⇒ Statistiques → Mes chiffres → la feuille du MOIS DERNIER (ventes de décembre, calculées ICI) ; revenu sur
//      Aujourd'hui, la rangée n'est plus là (une fois par mois).
//   V. Mode vacances posé (réglage synchronisé `vinted_discretion`) ⇒ UNE ligne sur un écran ordinaire ; « Reprendre »
//      (un toucher) écrit `tout.on = false` et la ligne s'en va.
// `BANC_CAPTURE=<dossier>` : captures 390 sombre/clair et 1512 sombre de la feuille, et la ligne de pause.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4587;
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
  await pg.clock.setFixedTime(opts.maintenant || J.maintenant);
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre, ancien }) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', ancien ? '0' : '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); } catch (_) {} }, { sombre: !!opts.sombre, ancien: !!opts.ancien });
  let main = { ...J.main, ...(opts.main || {}) };
  const ecrits = []; pg.__ecrits = ecrits;
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') { main = x.data; ecrits.push(x.data); } } catch (_) {}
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
const ouvrir = async (pg) => {
  const e = pg.locator('[data-svd-entree]').first();
  await e.scrollIntoViewIfNeeded().catch(() => {});
  await e.click();
  await pg.waitForSelector('[data-svd]', { timeout: 15000 });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-svd-case="panier"]'); return e && e.getAttribute('data-svd-etat') !== 'lecture'; }, null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(900);
};
// Le vendu de décembre, calculé ICI depuis le jeu : les ventes FINALISÉES du 1er au 18 déc. (le relevé ne garde qu'elles).
const R_DEC = R_VENTES.filter((v) => v[3] === FIN && v[4] >= new Date(2026, 11, 1) && v[4] < new Date(2026, 11, 19));
const R_DEC_CTS = R_DEC.reduce((s, v) => s + v[2] * 100, 0);
const R_DEC_SANS_ACHAT = R_DEC.filter((v) => !R_OV[v[1]]).length;


const lireFeuille = (pg) => pg.evaluate(() => {
  const f = [...document.querySelectorAll('[data-bilan-partage]')].find((e) => e.getClientRects().length); if (!f) return null;
  const L = {}; for (const e of f.querySelectorAll('[data-bilan-ligne]')) L[e.getAttribute('data-bilan-ligne')] = e.getAttribute('data-bilan-v');
  const vis = (e) => e.getClientRects().length;
  const pleins = [...f.querySelectorAll('[data-n-variante="plein"], .n-bouton-plein')].filter(vis).length;
  const petits = [...f.querySelectorAll('button, [role="switch"], summary')].filter(vis).map((e) => ({ h: e.getBoundingClientRect().height, t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 18) })).filter((x) => x.h < 44);
  return { L, montants: f.getAttribute('data-bilan-montants'), pourquoi: f.querySelectorAll('[data-bilan-pourquoi]').length, texte: f.innerText, pleins, petits,
    deborde: f.scrollWidth - f.clientWidth, phrase: (f.querySelector('[data-bilan-phrase]') || {}).textContent || '' };
});
const capt = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const REP = { '390': '[data-arg-v4-stats]', '1512': '[data-sv-tuile="vendu"]' };
    for (const [T, sombre] of [[T390, true], [T390, false], [T1512, true]]) {
      console.log(`\n── P. Mon mois avec VRM — ${T.nom} ${sombre ? 'sombre' : 'clair'}`);
      await essaie('P' + T.nom + (sombre ? 's' : 'c'), async () => {
        const { ctx, pg, errs } = await page(b, T, 'R', { sombre, dpr: T.nom === '390' ? 2 : 1 });
        await publier(pg);
        await aller(pg, 'dashboard', REP[T.nom], 2500);
        await ouvrir(pg);
        const bt = pg.locator('[data-svd-partager]').first();
        dit(await bt.count() > 0, 'Mes chiffres (mois) porte « Partager mon mois »');
        const hb = await bt.evaluate((e) => [e.getBoundingClientRect().height, (e.getAttribute('aria-label') || '').length]);
        dit(hb[0] >= 44 && hb[1] > 0, 'le bouton : 44 px, un nom accessible', JSON.stringify(hb));
        await bt.click();
        await pg.waitForFunction(() => { const f = [...document.querySelectorAll('[data-bilan-partage]')].find((e) => e.getClientRects().length); const v = f && f.querySelector('[data-bilan-ligne="ventes"]'); return v && v.getAttribute('data-bilan-v'); }, null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        let r = await lireFeuille(pg);
        dit(r && r.L.ventes === String(R_DEC.length), `ventes du mois = ${R_DEC.length} (calculé depuis le jeu)`, r && JSON.stringify(r.L));
        dit(r && r.L.temps && r.L.temps !== '—' && !/^0/.test(r.L.temps), 'temps gagné : une durée, jamais « 0 » ni vide', r && r.L.temps);
        dit(r && r.L.favoris != null && r.L.favoris !== '', 'favoris : un nombre ou « — »', r && r.L.favoris);
        dit(r && r.pourquoi === Object.keys(r.L).length && r.pourquoi >= 3, 'chaque chiffre a son « Pourquoi ? »', r && r.pourquoi);
        dit(r && r.montants === '1' && 'vendu' in r.L && /€/.test(r.L.vendu || ''), 'montants montrés par défaut : la ligne « Vendu »', r && r.L.vendu);
        dit(r && !/atelier_sneakers_paris|kicks_du_sud|vintage_runner/.test(r.texte), 'aucun pseudo de compte dans la feuille');
        dit(r && r.pleins === 1, 'un seul bouton plein (Partager l’image)', r && r.pleins);
        dit(r && r.petits.length === 0, 'cibles ≥ 44 px', r && JSON.stringify(r.petits.slice(0, 5)));
        if (process.env.BANC_DIAG && r && r.petits.length) console.log('   [diag]', await pg.evaluate(() => {
          const f = [...document.querySelectorAll('[data-bilan-partage]')].find((e) => e.getClientRects().length);
          const el = [...f.querySelectorAll('button')].find((e) => e.getClientRects().length && e.getBoundingClientRect().height < 44); if (!el) return '';
          const out = []; const cs = getComputedStyle(el); out.push(`cs min-height=${cs.minHeight} height=${cs.height} max-height=${cs.maxHeight} box=${cs.boxSizing} pad=${cs.paddingTop}/${cs.paddingBottom} disp=${cs.display}`);
          const voir = (rules, layer) => { for (const r of rules || []) { try {
            if (r.cssRules && !r.selectorText) { if (r.media && !matchMedia(r.media.mediaText).matches) continue; voir(r.cssRules, r.name || layer); continue; }
            if (r.selectorText && el.matches(r.selectorText)) { const st = r.style; for (const k of ['min-height', 'height', 'max-height', 'block-size', 'min-block-size']) if (st.getPropertyValue(k)) out.push(`[${layer || '-'}] ${k}:${st.getPropertyValue(k)}${st.getPropertyPriority(k) ? '!' : ''} ← ${r.selectorText.slice(0, 160)}`); }
          } catch (_) {} } };
          for (const sh of document.styleSheets) { try { voir(sh.cssRules, ''); } catch (_) {} }
          return out.join('\n   ');
        }));
        dit(r && r.deborde <= 0, 'rien ne déborde', r && r.deborde);
        dit(r && /ventes/.test(r.phrase), 'la phrase à partager est là', r && r.phrase);
        await capt(pg, `bilan-${T.nom}-${sombre ? 'sombre' : 'clair'}`);
        await pg.locator('[data-bilan-partage] [data-bilan-montants-inter]').first().click();
        await pg.waitForTimeout(600);
        r = await lireFeuille(pg);
        dit(r && r.montants === '0' && !('vendu' in r.L) && !/€/.test(Object.values(r.L).join(' ')), 'montants décochés : plus aucune somme', r && JSON.stringify(r.L));
        if (T.nom === '390' && sombre) await capt(pg, 'bilan-390-sombre-sans-montants');
        dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
    }

    for (const T of [T390, T1512]) {
      console.log(`\n── M. Une fois par mois, dans l'app — ${T.nom}`);
      await essaie('M' + T.nom, async () => {
        const { ctx, pg, errs } = await page(b, T, 'R', { sombre: true, dpr: T.nom === '390' ? 2 : 1, maintenant: new Date(2027, 0, 3, 15, 0, 0) });
        await publier(pg);
        await aller(pg, 'journee', '[data-bilan-rappel-ouvrir]', 2500);
        const rg = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-bilan-rappel-ouvrir]')].filter((x) => x.getClientRects().length); const g = e[0] && e[0].closest('[data-bilan-rappel]');
          return { n: e.length, k: g ? g.getAttribute('data-bilan-rappel') : null, h: e[0] ? e[0].getBoundingClientRect().height : 0, texte: e[0] ? e[0].innerText : '' }; });
        dit(rg.n === 1 && rg.k === '2026-12', 'le 3 janvier : UNE rangée « mois de décembre » sur Aujourd’hui', JSON.stringify(rg));
        dit(rg.h >= 44, 'la rangée : 44 px', rg.h);
        if (rg.n) { await pg.locator('[data-bilan-rappel-ouvrir]').first().scrollIntoViewIfNeeded().catch(() => {}); await capt(pg, `rappel-mois-${T.nom}`); }
        await pg.locator('[data-bilan-rappel-ouvrir]').first().click();
        await pg.waitForFunction(() => { const f = [...document.querySelectorAll('[data-bilan-partage="precedent"]')].find((e) => e.getClientRects().length); const v = f && f.querySelector('[data-bilan-ligne="ventes"]'); return v && v.getAttribute('data-bilan-v'); }, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const r = await lireFeuille(pg);
        const quel = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-bilan-partage]')].find((e) => e.getClientRects().length); return f ? f.getAttribute('data-bilan-partage') : null; });
        dit(quel === 'precedent' && r && r.L.ventes === String(R_DEC.length), `un toucher ⇒ la feuille du mois dernier : ${R_DEC.length} ventes de décembre (calculé depuis le jeu)`, JSON.stringify({ quel, L: r && r.L }));
        dit(r && r.L.temps && r.L.temps !== '—', 'le temps gagné : une durée (estimation dite)', r && r.L.temps);
        await capt(pg, `rappel-mois-feuille-${T.nom}`);
        await aller(pg, 'journee', null, 2500);
        const apres = await pg.evaluate(() => { const v = [...document.querySelectorAll('[data-bilan-rappel-ouvrir]')].filter((x) => x.getClientRects().length);
          return { n: v.length, vu: localStorage.getItem('vrm_bilan_mois_vu'), k: v[0] && v[0].closest('[data-bilan-rappel]') ? v[0].closest('[data-bilan-rappel]').getAttribute('data-bilan-rappel') : null, url: location.search, copie: !!(v[0] && v[0].closest('[data-copie-ecran]')) }; });
        const reste = apres.n;
        dit(reste === 0, 'revenu sur Aujourd’hui : la rangée n’est plus là (une fois par mois)', JSON.stringify(apres));
        dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
    }

    for (const T of [T390, T1512]) {
      console.log(`\n── V. Tout en pause — ${T.nom}`);
      await essaie('V' + T.nom, async () => {
        const at = R_MAINTENANT.getTime() - 3600000;
        const { ctx, pg, errs } = await page(b, T, 'R', { sombre: true, main: { vinted_discretion: { tout: { on: true, at }, vacances: { on: true, at } } } });
        await aller(pg, 'cat_ventes', '[data-pvac-ligne]', 2500);
        const l = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-pvac-ligne]')].filter((x) => x.getClientRects().length); const b = e[0] && e[0].querySelector('[data-pvac-reprendre]'); const lignesTexte = (() => { if (!b) return 0; const r = document.createRange(); r.selectNodeContents(b); const ys = new Set([...r.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))); return ys.size; })(); return { n: e.length, motif: e[0] && e[0].getAttribute('data-pvac-ligne'), h: b ? b.getBoundingClientRect().height : 0, lignesTexte, texte: e[0] ? e[0].innerText : '' }; });
        dit(l.n === 1 && l.motif === 'vacances', 'UNE ligne « Mode vacances » sur Ventes', JSON.stringify(l));
        dit(l.h >= 44, '« Reprendre » : 44 px', l.h);
        dit(l.lignesTexte === 1, '« Reprendre » tient sur une ligne', l.lignesTexte);
        await capt(pg, `pause-${T.nom}`);
        await pg.locator('[data-pvac-reprendre]').first().click();
        await pg.waitForTimeout(1500);
        const apres = await pg.evaluate(() => [...document.querySelectorAll('[data-pvac-ligne]')].filter((x) => x.getClientRects().length).length);
        const local = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_discretion') || 'null'); } catch (_) { return null; } });
        const ecrit = (pg.__ecrits || []).map((d) => d.vinted_discretion).filter(Boolean).pop() || local;
        dit(apres === 0, 'un toucher sur « Reprendre » : la ligne s’en va', apres);
        dit(ecrit && ecrit.tout && ecrit.tout.on === false && ecrit.vacances && ecrit.vacances.on === false, 'le réglage écrit : tout repris', JSON.stringify(ecrit));
        dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
    }
  } finally {
    if (b) await b.close();
    srv.close();
    console.log(`\n${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  }
})();
