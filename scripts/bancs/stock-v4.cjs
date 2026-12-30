// Banc : LE STOCK VISUEL v4 AU TÉLÉPHONE, ET AUCUN N° NE CHANGE EN RANGEANT (9 déc. 2026, maquettes 17a, 17b, 17c, 18 validées
// par Julien) — données INVENTÉES (dépôt public), vrai `dist/`, 390 tactile, sombre puis clair.
//
// Base : Étagère A (6 × 2), Étagère B (6 × 2), Portant P (7 crochets) ; 30 paires dont 27 dans une case (A4, A11, B8, P3 libres)
// et 3 « à ranger » (N° 31, 32, 33) ; 50 titres IDENTIQUES (« Nike Dunk Low 42 ») : seule l'identité du N° désigne une paire (§5).
//   V1  vue d'ensemble (26 déc. : l'étagère en photos, un meuble à la fois) : 30 articles, 3 à ranger ; places libres : A 2, B 1, P 1
//       (data-v4st-libres) ; chaque case porte SON adresse (A1…A12, B1…B12, P1…P7), la libre en pointillé (aucune silhouette) ;
//   V2  la tête sur une ligne : « Stock », la loupe et « ⋯ » à droite ; pas de retour, Stock est une place de la barre (13 et 23 déc.) ;
//   V3  Étagère A ouverte (17b) : pilules des 3 meubles, cases ≥ 44 px au doigt ; A8 touchée ⇒ allumée, la carte dessous dit
//       la paire de CE N° (data-v4st-article = 7, A4 étant libre) et la plaque « A8 » ; le titre devient « Étagère A » ;
//   V4  Portant P ouvert (17c) : 7 crochets P1…P7, P3 libre ;
//   V5  Ranger (18) : « À ranger » touché ⇒ « 1 sur 3 » au centre de la tête, la case proposée allumée (A4, la première libre),
//       « Posée en A4 » ; touché ⇒ `vrm_slots["31"]` = { m: mA, i: 3 } et RIEN D'AUTRE ne change : aucune autre case, aucun N°
//       (`vinted_annonce_numeros`, `vinted_used_numeros`, `vrm_num_doublons`, `vrm_fiches_neuves`) ; « 2 sur 3 » ; « Autre case »
//       propose une autre case libre ;
//   V6  la recherche : la loupe, « 7 » puis Entrée ⇒ l'Étagère A ouverte, A8 (sa case) allumée, la carte de N°7 (jamais N°17, N°27, ni
//       une des 49 autres « Nike Dunk Low 42 ») ; « 33 » (sans case) ⇒ « À ranger » et le bouton Ranger ;
//   Q   aucune erreur, aucun défilement de côté ; aucun N° changé par tout le parcours ; chaque écriture de `main` envoyée au nuage
//       porte les MÊMES N° qu'au départ.
// Rouge sur le build d'avant (aucun Stock visuel). `SHOT=dossier` : captures (jamais commitées).
// Lancer : npm run build && node scripts/bancs/stock-v4.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

const N = 33;
const NUMS = Array.from({ length: N }, (_, k) => String(k + 1));
const BASE_NUMEROS = Object.fromEntries(NUMS.map((n) => [String(9000 + Number(n)), { numero: n, title: 'Nike Dunk Low 42', accountId: '111', numberedAt: iso(AUJ - 20 * J) }]));
// 27 places (A : 10, B : 11, P : 6) pour les N° 1 à 27 ; 31, 32, 33 en ligne sans case ; 28 à 30 sont des N° passés (plus en ligne).
const SLOTS = {}; let k = 1;
const poser = (m, libres, total) => { for (let i = 0; i < total; i++) if (!libres.includes(i)) SLOTS[String(k++)] = { m, i }; };
poser('mA', [3, 10], 12); poser('mB', [7], 12); poser('mP', [2], 7);
// (9 déc.) Le N° 26 (pendu en P6) est un ancien N° d'ARCHIVE « B7 » : la case B7 (Étagère B) porte le N° 17. Taper « B7 » désigne le N°
// (cleNum), jamais la case du même nom.
const ARCH = 'B7'; SLOTS[ARCH] = SLOTS['26']; delete SLOTS['26']; NUMS[25] = ARCH; BASE_NUMEROS['9026'].numero = ARCH;
const idDe = (n) => (n === ARCH ? 9026 : 9000 + Number(n));
const RANGES = Object.keys(SLOTS); // 1..27 (26 = B7)
const EN_LIGNE = [...RANGES, '31', '32', '33'];
const MAIN = {
  vinted_annonce_numeros: Object.fromEntries(Object.entries(BASE_NUMEROS).filter(([, v]) => EN_LIGNE.includes(v.numero))),
  vinted_used_numeros: NUMS,
  vrm_meubles: [
    { id: 'mA', name: 'Étagère A', cols: 6, rows: 2, type: 'etagere' },
    { id: 'mB', name: 'Étagère B', cols: 6, rows: 2, type: 'etagere' },
    { id: 'mP', name: 'Portant P', cols: 7, rows: 1, type: 'portant' }],
  vrm_slots: SLOTS,
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const enLigne = EN_LIGNE.map((n) => ({ id: idDe(n), title: 'Nike Dunk Low 42', is_closed: false, is_hidden: false, is_draft: false, price: { amount: '60.0', currency_code: 'EUR' }, photo: null, description: '' }));
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: enLigne.length, payload: { items: enLigne } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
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

async function rendre(b, port, { clair }) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const ecrits = [];   // chaque écriture de app_data envoyée au nuage (corps lu)
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { try { ecrits.push({ url: u, corps: req.postData() || '' }); } catch (_) {} return j([]); }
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, clair }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); else { localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: MAIN, clair });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger="3"]', { timeout: 45000 }).catch(() => {});
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {});
  await pg.waitForTimeout(1000);
  return { ctx, pg, errs, ecrits };
}

const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const CLES_NUM = ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_num_doublons', 'vrm_fiches_neuves'];

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const SHOT = process.env.SHOT || '';
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  try {
    for (const clair of (process.env.CLAIR === '0' ? [false] : [false, true])) {
      const T = `390 ${clair ? 'clair' : 'sombre'}`;
      const r = await rendre(b, port, { clair }); const pg = r.pg;
      const sh = async (n) => { if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${clair ? 'clair' : 'sombre'}-${n}.png`) }).catch(() => {}); };
      const nums0 = {}; for (const c of CLES_NUM) nums0[c] = JSON.stringify(await ls(pg, c));
      const slots0 = await ls(pg, 'vrm_slots');
      // V1
      const V1C = []; for (const m of ['mA', 'mB', 'mP']) { await pg.locator(`[data-ro-ep-meuble="${m}"]`).first().tap({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(250);
        V1C.push(...await pg.$$eval('.ro-ep [data-v4st-case]', (cs) => cs.map((c) => ({ c: c.getAttribute('data-v4st-case') + ':' + c.getAttribute('data-v4st-etat') + ':' + c.querySelectorAll('svg, img, .ro-ep-num').length, dit: c.querySelector('.ro-ep-case').textContent.trim() })))); }
      await pg.locator('[data-ro-ep-meuble="mA"]').first().tap({ timeout: 5000 }).catch(() => {});
      const v1 = await pg.evaluate((V1C) => {
        const e = document.querySelector('[data-v4st-vue="ensemble"]'); if (!e) return null;
        const lib = (id) => { const t = e.querySelector(`[data-v4st-titre="${id}"]`); return t ? t.getAttribute('data-v4st-libres') : null; };
        const cases = V1C.map((x) => x.c);
        const planche = V1C.map((x) => x.dit);
        return { paires: (e.querySelector('[data-v4st-paires]') || {}).getAttribute && e.querySelector('[data-v4st-paires]').getAttribute('data-v4st-paires'),
          aRanger: e.querySelector('[data-v4st-a-ranger]') && e.querySelector('[data-v4st-a-ranger]').getAttribute('data-v4st-a-ranger'),
          A: lib('mA'), B: lib('mB'), P: lib('mP'), cases, planche };
      }, V1C);
      const attendusLib = [...Array.from({ length: 12 }, (_, i) => 'A' + (i + 1)), ...Array.from({ length: 12 }, (_, i) => 'B' + (i + 1)), ...Array.from({ length: 7 }, (_, i) => 'P' + (i + 1))];
      const libres = v1 ? v1.cases.filter((c) => /:libre:/.test(c)).map((c) => c.split(':')[0]) : [];
      const vides = v1 ? v1.cases.filter((c) => /:libre:0$/.test(c)).length : 0;
      dit(v1 && v1.paires === '30' && v1.aRanger === '3' && v1.A === '2' && v1.B === '1' && v1.P === '1' && JSON.stringify(v1.planche) === JSON.stringify(attendusLib)
        && JSON.stringify(libres) === '["A4","A11","B8","P3"]' && vides === 4,
        `${T} : V1 — vue d'ensemble : 30 · 3, cases libres par meuble, chaque case SON adresse, les libres vides`, JSON.stringify(v1 && { p: v1.paires, a: v1.aRanger, A: v1.A, B: v1.B, P: v1.P, libres, vides, planche: v1.planche.slice(0, 4) }));
      const tete = await pg.evaluate(() => { const h = document.querySelector('[data-tete-native="v3"]'); const t = document.querySelector('.n-v3-titre-dessous');
        return { retour: !!(h && h.querySelector('[data-v4st-retour]')), loupe: !!(h && h.querySelector('[data-v4st-loupe]')), plus: !!(h && h.querySelector('[data-v4-rond="menu"]')), titre: t ? t.textContent.trim() : null, onglet: (document.querySelector('[data-n-onglet][aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-onglet') }; });
      dit(!tete.retour && tete.loupe && tete.plus && tete.titre === 'Stock' && tete.onglet !== 'paires', `${T} : V2 — la tête : « Stock », loupe, « ⋯ », aucun retour (une place de la barre, 13 et 23 déc.) ; la barre n'allume PAS « Annonces » (14 déc.)`, JSON.stringify(tete));
      await sh('17a');
      // V3
      await pg.locator('[data-v4st-ouvrir="mA"]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-ouvert="mA"]', { timeout: 8000 }).catch(() => {});
      await pg.locator('[data-v4st-ouvert="mA"] button[data-v4st-case="A8"]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const v3 = await pg.evaluate(() => {
        const e = document.querySelector('[data-v4st-ouvert="mA"]'); if (!e) return null;
        // la cible au doigt : la case et sa zone de toucher (::after, qui déborde sur la planche et les espaces), lue telle que rendue
        const t = [...e.querySelectorAll('button[data-v4st-case]')].map((c) => { const q = c.getBoundingClientRect(); const a = getComputedStyle(c, '::after'); const px = (v) => (a.content && a.content !== 'none' ? -(parseFloat(v) || 0) : 0); return Math.min(q.width + px(a.left) + px(a.right), q.height + px(a.top) + px(a.bottom)); });
        const a8 = e.querySelector('button[data-v4st-case="A8"]');
        return { pilules: e.querySelectorAll('[data-v4st-pilule]').length, min: Math.round(Math.min(...t)), etat: a8 && a8.getAttribute('data-v4st-etat'),
          article: (e.querySelector('[data-v4st-article]') || { getAttribute: () => null }).getAttribute('data-v4st-article'), plaque: (e.querySelector('[data-v4st-plaque]') || { textContent: '' }).textContent.trim(),
          titre: (document.querySelector('.n-v3-titre-dessous') || { textContent: '' }).textContent.trim(), hauteur: a8 ? Math.round(a8.getBoundingClientRect().height) : 0 };
      });
      dit(v3 && v3.pilules === 3 && v3.etat === 'choisie' && v3.article === '7' && v3.plaque === 'A8' && v3.titre === 'Étagère A' && v3.min >= 44,
        `${T} : V3 — Étagère A ouverte, A8 touchée : la carte de N°7 (A4 est libre), plaque « A8 », cases ≥ 44 px`, JSON.stringify(v3));
      await sh('17b');
      // V4
      await pg.locator('[data-v4st-pilule="mP"]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-ouvert="mP"]', { timeout: 8000 }).catch(() => {});
      await pg.locator('[data-v4st-ouvert="mP"] button[data-v4st-case="P4"]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const v4 = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ouvert="mP"]'); if (!e) return null;
        return { crochets: [...e.querySelectorAll('.v4st-crochet')].map((c) => c.getAttribute('data-v4st-case')), libre: (e.querySelector('[data-v4st-case="P3"]') || { getAttribute: () => null }).getAttribute('data-v4st-etat'), plaque: (e.querySelector('[data-v4st-plaque]') || { textContent: '' }).textContent.trim() }; });
      dit(v4 && JSON.stringify(v4.crochets) === JSON.stringify(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']) && v4.libre === 'libre' && v4.plaque === 'P4', `${T} : V4 — Portant P ouvert : P1…P7, P3 libre, P4 touché`, JSON.stringify(v4));
      await sh('17c');
      // V5 — Ranger
      await pg.locator('[data-v4st-retour]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-vue="ensemble"]', { timeout: 8000 }).catch(() => {});
      await pg.locator('button[data-v4st-a-ranger]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-ranger]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const v5a = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ranger]'); const h = document.querySelector('[data-v4st-centre] .n-v3-titre');
        return e && { cle: e.getAttribute('data-v4st-ranger'), rang: e.getAttribute('data-v4st-rang'), centre: h ? h.textContent.trim() : null, vise: (e.querySelector('[data-v4st-etat="vise"]') || { getAttribute: () => null }).getAttribute('data-v4st-case'), poser: (e.querySelector('[data-v4st-poser]') || { getAttribute: () => null }).getAttribute('data-v4st-poser'), bouton: (e.querySelector('[data-v4st-poser]') || { textContent: '' }).textContent.trim() }; });
      dit(v5a && v5a.cle === '31' && v5a.centre === '1 sur 3' && v5a.vise === 'A4' && v5a.poser === 'A4' && v5a.bouton === 'Poser en A4', `${T} : V5 — Ranger : « 1 sur 3 », A4 proposée en blanc, le bouton dit le GESTE « Poser en A4 » (29 déc., revue Stock n° 12 : plus « Posée », un passé avant le toucher)`, JSON.stringify(v5a));
      await sh('18');
      await pg.locator('[data-v4st-poser]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      const slots1 = await ls(pg, 'vrm_slots');
      const diff = Object.keys({ ...slots0, ...slots1 }).filter((x) => JSON.stringify(slots0[x]) !== JSON.stringify(slots1 && slots1[x]));
      const nums1 = {}; for (const c of CLES_NUM) nums1[c] = JSON.stringify(await ls(pg, c));
      dit(JSON.stringify(diff) === '["31"]' && slots1 && JSON.stringify(slots1['31']) === '{"m":"mA","i":3}' && CLES_NUM.every((c) => nums1[c] === nums0[c]),
        `${T} : V5 — « Posée en A4 » : seule la place de N°31 est notée (mA, case 3) ; aucun N° ne change`, JSON.stringify({ diff, s31: slots1 && slots1['31'], numsEgaux: CLES_NUM.filter((c) => nums1[c] !== nums0[c]) }));
      const v5b = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ranger]'); return e && { cle: e.getAttribute('data-v4st-ranger'), rang: e.getAttribute('data-v4st-rang'), vise: (e.querySelector('[data-v4st-etat="vise"]') || { getAttribute: () => null }).getAttribute('data-v4st-case') }; });
      await pg.locator('[data-v4st-autre]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const v5c = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ranger]'); return e && (e.querySelector('[data-v4st-etat="vise"]') || { getAttribute: () => null }).getAttribute('data-v4st-case'); });
      dit(v5b && v5b.cle === '32' && v5b.rang === '2' && v5b.vise === 'A11' && v5c && v5c !== 'A11' && ['B8', 'P3'].includes(v5c), `${T} : V5 — la suivante (N°32, « 2 sur 3 », A11) ; « Autre case » ⇒ une autre case libre`, JSON.stringify({ v5b, autre: v5c }));
      // V6 — la recherche
      await pg.locator('[data-v4st-retour]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-vue="ensemble"]', { timeout: 8000 }).catch(() => {});
      await pg.locator('[data-v4st-loupe]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-cherche]', { timeout: 8000 }).catch(() => {});
      await pg.fill('[data-v4st-cherche]', '7').catch(() => {}); await pg.press('[data-v4st-cherche]', 'Enter').catch(() => {});
      await pg.waitForSelector('[data-v4st-ouvert]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const v6 = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ouvert]'); return e && { m: e.getAttribute('data-v4st-ouvert'), choisie: [...e.querySelectorAll('[data-v4st-etat="choisie"]')].map((c) => c.getAttribute('data-v4st-case')), article: [...e.querySelectorAll('[data-v4st-article]')].map((c) => c.getAttribute('data-v4st-article')) }; });
      dit(v6 && v6.m === 'mA' && JSON.stringify(v6.choisie) === '["A8"]' && JSON.stringify(v6.article) === '["7"]', `${T} : V6 — « 7 » ⇒ Étagère A, A8 (SA case) allumée, la carte de N°7 seulement`, JSON.stringify(v6));
      await sh('chercher-7');
      await pg.locator('[data-v4st-retour]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.locator('[data-v4st-loupe]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-cherche]', { timeout: 8000 }).catch(() => {});
      await pg.fill('[data-v4st-cherche]', '33').catch(() => {}); await pg.press('[data-v4st-cherche]', 'Enter').catch(() => {});
      await pg.waitForSelector('[data-v4st-vue="sans-case"]', { timeout: 8000 }).catch(() => {});
      const v6b = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-vue="sans-case"]'); const bt = e && e.querySelector('[data-v4st-ranger-paire]'); return e && { k: e.getAttribute('data-v4st-paire'), bouton: bt ? bt.getAttribute('data-v4st-ranger-paire') : null, actif: bt ? !bt.disabled : false }; });
      dit(v6b && v6b.k === '33' && v6b.bouton === '33' && v6b.actif, `${T} : V6 — « 33 » (sans case) ⇒ « À ranger » et Ranger`, JSON.stringify(v6b));
      await sh('chercher-33');
      // V7 — « B7 » tapé : le N° d'archive B7 (pendu en P6), jamais la paire rangée dans la case B7 (N° 17) ; la carte dit le meuble.
      await pg.locator('[data-v4st-retour]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.locator('[data-v4st-loupe]').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-cherche]', { timeout: 8000 }).catch(() => {});
      await pg.fill('[data-v4st-cherche]', 'B7').catch(() => {}); await pg.press('[data-v4st-cherche]', 'Enter').catch(() => {});
      await pg.waitForSelector('[data-v4st-ouvert]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const v7 = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ouvert]'); if (!e) return null; const pl = e.querySelector('.v4st-plaque'); const cs = pl ? getComputedStyle(pl) : null;
        const carte = e.querySelector('[data-v4st-article]');
        return { m: e.getAttribute('data-v4st-ouvert'), choisie: [...e.querySelectorAll('[data-v4st-etat="choisie"]')].map((c) => c.getAttribute('data-v4st-case')), article: [...e.querySelectorAll('[data-v4st-article]')].map((c) => c.getAttribute('data-v4st-article')),
          sous: carte ? carte.textContent.replace(/\s+/g, ' ').trim() : '', mono: cs ? /mono|menlo/i.test(cs.fontFamily) : null, rayon: cs ? parseFloat(cs.borderTopLeftRadius) : 0, h: pl ? pl.getBoundingClientRect().height : 0 }; });
      dit(v7 && v7.m === 'mP' && JSON.stringify(v7.choisie) === '["P6"]' && JSON.stringify(v7.article) === '["B7"]' && /N° B7/.test(v7.sous) && !/crochet 6/.test(v7.sous) && v7.mono === false,
        `${T} : V7 — « B7 » ⇒ le N° B7 (Portant P, P6), jamais la case B7 ; la carte dit « N° B7 » et la place UNE fois, sur la plaque P6 (29 déc., revue Stock n° 41), plaque carrée, pas gravée`, JSON.stringify(v7));
      await sh('chercher-b7');
      // Q
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(!r.errs.length && q.sw <= q.iw, `${T} : Q — aucune erreur, aucun défilement de côté`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q }));
      const numsF = {}; for (const c of CLES_NUM) numsF[c] = JSON.stringify(await ls(pg, c));
      const nuage = r.ecrits.filter((e) => /app_data/.test(e.url)).map((e) => { try { return JSON.parse(e.corps); } catch (_) { return null; } }).filter(Boolean)
        .flatMap((x) => (Array.isArray(x) ? x : [x])).filter((x) => x && x.data && (x.id === 'main' || /main/.test(String(x.id))));
      const nuageNumsOk = nuage.every((x) => ['vinted_annonce_numeros', 'vinted_used_numeros'].every((c) => !(c in x.data) || JSON.stringify(x.data[c]) === JSON.stringify(MAIN[c])));
      dit(CLES_NUM.every((c) => numsF[c] === nums0[c]) && nuageNumsOk, `${T} : Q — tout le parcours : aucun N° changé (appareil et ${nuage.length} écriture(s) de main au nuage)`, '');
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-v4 : tout est vert');
  process.exit(ko ? 1 : 0);
})();
