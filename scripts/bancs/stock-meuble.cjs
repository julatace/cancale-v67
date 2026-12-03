// Banc : « LE MEUBLE TIENT À L'ÉCRAN » + « AUCUNE PAIRE VENDUE PROPOSÉE » (3 déc. 2026, lot stock-juste)
//
// Julien, 3 déc. : « améliore le meuble parce que le meuble en fait est trop zoomé […] c'est mal agencé et ça bug trop,
// surtout sur téléphone » ; « j'ai encore des numéros et des paires que tu me proposes qui ont été vendus depuis plus de
// 2 semaines ». Données INVENTÉES (dépôt public) : quatre meubles de tailles réelles (4×3, 6×5, 8×6 rayonnage, 5×2),
// des photos d'exemple, 80 paires rangées, 16 à ranger — dont trois PROUVÉES vendues (e-mail relié, « Vendue » de son
// clic, vente lue) que le dressing montre encore.
// Pour 390 tactile (iPhone, clair et sombre) et 1512 (clair et sombre), vue par défaut (l'étagère en photos) :
//   E1  chaque meuble tient ENTIER dans la largeur : aucune place hors de sa carte, aucun défilement de côté dans le meuble
//       (le « trop zoomé » : un meuble de 6 ou 8 places débordait et se faisait glisser de côté) ;
//   E2  chaque place se touche au doigt (≥ 44 px) ; la plaque N° est entière (jamais coupée) ;
//   E3  toucher une place prise ouvre SA paire (une feuille, sur ce N°) ;
//   E4  rien ne saute : décalage de mise en page cumulé ≤ 0,02 après l'arrivée des meubles ; aucune erreur de page ;
//   Z1  « Meubles » : le meuble zoomé de 7 places ou moins tient sans défiler de côté, ses cases ≥ 44 px ;
//   Z2  zoomé (7 places, rayonnage de 8) : chaque colonne ENTIÈRE dans le bord intérieur du cadre, cases ≥ 44 px ;
//   H1  le haut du Stock : statuts en filtre fin (aucun zéro, chaque nombre une fois), « à ranger » compté une fois, titres
//       sur une ligne sans « Ranger » répété, « Voir les N autres » en rangée du groupe ;
//   V1  « À ranger » ne propose AUCUNE paire prouvée vendue (N° 91, 92, 93), et propose toutes les autres ;
//   Q   la page ne défile pas de côté.
// `BANC_DIST=<dist>` : l'arbre jugé ; `SHOT=prefixe` : les captures (jamais commitées). Lancer :
//   node scripts/bancs/stock-meuble.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();

const PHOTOS = fs.readdirSync(path.join(__dirname, '..', '..', 'public', 'exemple')).filter((x) => /-400\.webp$/.test(x)).sort();
// Chaque paire SON fichier (la photo est une identité, §5 : deux fiches au même fichier = la même paire) : le dossier
// `/exemple/p{k}/` est servi par le fichier d'exemple, sans rien copier.
const ph = (k) => '/exemple/p' + k + '/' + PHOTOS[k % PHOTOS.length];
const MODELES = ['Nike Air Max 90 noire', 'Adidas Samba OG blanche', 'Salomon XT-6 grise', 'New Balance 550 crème', 'Asics Gel-Kayano 14 argent', 'Nike Dunk Low panda',
  'Adidas Campus 00s marron', 'Nike Air Force 1 blanche', 'New Balance 2002R grise', 'Adidas Gazelle bleue', 'Puma Speedcat rouge', 'Nike Vomero 5 beige'];
const VENDUES = { email: '91', main: '92', lue: '93' };
function base() {
  const NUMS = []; for (let n = 1; n <= 96; n++) NUMS.push(String(n));
  const NUMEROS = {};
  NUMS.forEach((n, k) => { NUMEROS[String(7000 + k)] = { numero: n, title: MODELES[k % MODELES.length] + ' ' + (38 + (k % 8)), photo: ph(k), accountId: '111' }; });
  const idDe = (n) => String(7000 + Number(n) - 1);
  const meubles = [{ id: 'mA', name: 'Étagère entrée', cols: 4, rows: 3 }, { id: 'mB', name: 'Armoire chambre', cols: 6, rows: 5, couleur: 'sable' },
    { id: 'mC', name: 'Rayonnage garage', cols: 8, rows: 6, couleur: 'ardoise', reglages: { affichage: 'rayonnage' } }, { id: 'mD', name: 'Bacs du couloir', cols: 7, rows: 2, couleur: 'sauge' }];
  const slots = {}; let k = 0; const caps = meubles.map((m) => m.cols * m.rows);
  for (let n = 1; n <= 80; n++) { let mi = 0, i = k; while (i >= caps[mi]) { i -= caps[mi]; mi++; } slots[String(n)] = { m: meubles[mi].id, i }; k++; }
  const enLigne = NUMS.map((n) => ({ id: Number(idDe(n)), title: NUMEROS[idDe(n)].title, photo: NUMEROS[idDe(n)].photo, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' } }));
  return {
    idDe,
    main: { vinted_annonce_numeros: NUMEROS, vrm_meubles: meubles, vrm_slots: slots, vinted_nums_physiques: { nums: NUMS, at: AUJ },
      // Les preuves de vente : la vente lue (publiée par Annonces), l'e-mail relié par identité, « Vendue » de SON clic.
      vrm_stock_vendus: { nums: [], ids: [idDe(VENDUES.lue)], at: AUJ },
      vinted_annonces_email_sold: [idDe(VENDUES.email)], vinted_annonces_vendues: [idDe(VENDUES.main)],
      vrm_je_vends: { choix: 'sneakers' }, vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' } },
    listings: [{ id: 'harvest_111_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), nItems: enLigne.length, payload: { items: enLigne } } }],
  };
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  let p = path.join(dist, f);
  if (!fs.existsSync(p) && f.startsWith('/exemple/')) p = path.join(__dirname, '..', '..', 'public', f.replace(/^\/exemple\/p\d+\//, '/exemple/'));
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const PORT = Number(process.env.BANC_PORT) || 0;
const ecouter = (srv) => new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));

async function rendre(b, port, { tel, sombre, vue = 'etagere' }) {
  const B = base();
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { deviceScaleFactor: 2 }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (/id=eq\.main/.test(u)) return j([{ id: 'main', data: B.main }]);
    if (/id=like\.harvest_\*_listings/.test(u) || /id=eq\.harvest_111_listings/.test(u)) {
      // La vraie FORME (racine §6.3) : les projections que l'app demande, jamais `data` en entier.
      if (/n:data->>nItems/.test(u)) return j(B.listings.map((l) => ({ id: l.id, n: String(l.data.nItems) })));
      if (/payload:data->payload/.test(u)) return j(B.listings.map((l) => ({ id: l.id, updated_at: l.data.capturedAt, cap: l.data.capturedAt, supprime: null, payload: l.data.payload })));
      return j(B.listings);
    }
    // La lecture groupée des dressings (`lireMoissonGroupee`) : `id=in.(…)`, PROJETÉE (SEL_MOISSON / SEL_VERSION).
    // La copie des lignes (src/copieLignes.js) demande d'abord les VERSIONS de toutes les moissons, puis les lignes changées.
    if (/id=like\.harvest_\*&data->>supprime=is\.null/.test(u)) return j(B.listings.map((l) => ({ id: l.id, updated_at: l.data.capturedAt, cap: l.data.capturedAt, rev: null, sup: null, pg: null })));
    if (/id=in\.\([^)]*harvest_111_listings/.test(u)) return j(B.listings.map((l) => ({ id: l.id, updated_at: l.data.capturedAt, cap: l.data.capturedAt, rev: null, sup: null, pg: null, supprime: null, payload: l.data.payload })));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(() => {
    window.__cls = 0; window.__depuis = 0; window.__src = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput && window.__depuis && e.startTime >= window.__depuis) { window.__cls += e.value; try { window.__src.push(Math.round(e.value * 1000) + ':' + (e.sources || []).map((x) => { const n = x.node; return n && n.getAttribute ? (n.tagName + '.' + String(n.className || '').split(' ')[0] + (n.getAttribute('data-et-meuble') || n.getAttribute('data-sr-groupe') || '')) : '?'; }).slice(0, 3).join('+')); } catch (_) {} } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  });
  await pg.addInitScript(({ m, sombre, vue }) => { try { localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_stock_v2_vue', vue); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} }, { m: B.main, sombre, vue });
  // Mutation (règle de preuve §6.1) : BANC_MUTATION=cote remet l'ancienne règle (places de 64 px au moins, le meuble glisse
  // de côté) ; BANC_MUTATION=zoom remet l'ancien plancher du meuble zoomé (52 px par case). Le banc doit alors rougir.
  const MUT = { cote: '.et-defile{overflow-x:auto!important}.et-planches{min-width:min-content!important}.et-etage{grid-template-columns:repeat(var(--et-cols,1),minmax(64px,1fr))!important}',
    zoom: '.sm-meuble[data-sm-mode="pres"] .sm-corps{min-width:calc(var(--sm-cols) * 52px)!important}' }[process.env.BANC_MUTATION || ''];
  if (MUT) await pg.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, MUT);
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, B };
}
const DOSSIER = process.env.SHOT || '';
const shot = async (pg, nom, plein = false) => { if (DOSSIER) await pg.screenshot({ path: `${DOSSIER}-${nom}.png`, fullPage: plein }).catch(() => {}); };

const mesurerEtagere = (pg) => pg.evaluate(() => {
  const meubles = [...document.querySelectorAll('[data-et-meuble]')].filter((e) => e.getClientRects().length);
  const deborde = [], defile = [], petits = [], coupees = [];
  for (const m of meubles) {
    const r = m.getBoundingClientRect();
    for (const d of m.querySelectorAll('.et-defile')) if (d.scrollWidth > d.clientWidth + 1) defile.push(m.getAttribute('data-et-meuble') + ' ' + d.scrollWidth + '/' + d.clientWidth);
    for (const p of m.querySelectorAll('.et-place')) {
      const q = p.getBoundingClientRect();
      if (q.right > r.right + 1 || q.left < r.left - 1) { deborde.push(m.getAttribute('data-et-meuble')); break; }
      if (q.width < 43.5 || q.height < 43.5) petits.push(m.getAttribute('data-et-meuble') + ' ' + Math.round(q.width) + '×' + Math.round(q.height));
    }
    for (const n of m.querySelectorAll('.et-plaque .n-plaque')) if (n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().right > n.closest('.et-place').getBoundingClientRect().right + 1) coupees.push(n.textContent);
  }
  return { n: meubles.length, deborde: [...new Set(deborde)], defile, petits: [...new Set(petits)].slice(0, 6), coupees: coupees.slice(0, 6), sw: document.documentElement.scrollWidth, iw: innerWidth };
});

async function etagere(b, port, { tel, sombre, nom }) {
  const r = await rendre(b, port, { tel, sombre });
  const { pg } = r;
  await pg.waitForSelector('[data-et-meuble]', { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(400);
  await pg.evaluate(() => { window.__depuis = performance.now(); });
  await pg.waitForSelector('[data-sr-groupe="aranger"] [data-sm-ranger], [data-sm-ranger]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  await shot(pg, nom + '-ecran');
  await pg.evaluate(() => { const e = document.querySelector('[data-et-meuble="mB"]'); if (e) e.scrollIntoView({ block: 'start' }); });
  await pg.waitForTimeout(400);
  await shot(pg, nom + '-etagere');
  const g = await mesurerEtagere(pg);
  dit(g.n === 4 && !g.deborde.length && !g.defile.length, `${nom} : E1 — chaque meuble tient entier dans la largeur (rien hors de sa carte, aucun glissement de côté)`, JSON.stringify({ n: g.n, deborde: g.deborde, defile: g.defile }));
  dit(!g.petits.length, `${nom} : E2 — chaque place se touche au doigt (≥ 44 px)`, g.petits.join(', '));
  dit(!g.coupees.length, `${nom} : E2 — chaque plaque N° est entière`, g.coupees.join(', '));
  dit(g.sw <= g.iw, `${nom} : Q — la page ne défile pas de côté`, `${g.sw}/${g.iw}`);
  const cls = await pg.evaluate(() => window.__cls); const clsSrc = await pg.evaluate(() => (window.__src || []).slice(0, 4).join(' | '));
  dit(cls <= 0.02, `${nom} : E4 — rien ne saute (décalage cumulé ≤ 0,02)`, String(Math.round(cls * 1000) / 1000) + (clsSrc ? ' ' + clsSrc : ''));
  // H1 (3 déc., Julien : « Moche ») LE HAUT DU STOCK : les statuts en filtre fin (≤ 48 px de haut, aucun zéro montré, un seul « 93 »),
  // le nombre « à ranger » écrit UNE fois, chaque titre « À ranger » sur UNE ligne, aucun mot répété au bout des rangées,
  // « Voir les N autres » est une rangée du groupe (≥ 44 px).
  const h = await pg.evaluate(() => {
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const st = [...document.querySelectorAll('[data-et-statut-filtre]')].filter(vis);
    const barre = document.querySelector('[data-et-statuts]');
    const nums = st.map((e) => (e.querySelector('.et-statut-n') || {}).textContent || '');
    const zeros = st.filter((e) => e.getAttribute('data-et-n') === '0').length;
    const nRanger = String((document.querySelector('[data-sm-a-ranger]') || { getAttribute: () => '' }).getAttribute('data-sm-a-ranger'));
    const lancer = document.querySelector('[data-sr-lancer]');
    const titres = [...document.querySelectorAll('[data-sr-groupe="aranger"] [data-sm-ranger] .n-rangee-titre')].filter(vis).map((t) => Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight || '22')));
    const fins = [...document.querySelectorAll('[data-sr-groupe="aranger"] [data-sm-ranger]')].map((e) => [...e.querySelectorAll('span')].filter((x) => !x.children.length && /^Ranger$/.test(x.textContent.trim())).length).reduce((a, b) => a + b, 0);
    const tous = document.querySelector('[data-sm-a-ranger-tous]');
    return { hBarre: barre ? Math.round(barre.getBoundingClientRect().height) : null, nums, zeros, nRanger, lancerTexte: lancer ? lancer.textContent.trim() : null,
      titres, fins, tous: tous ? { dansGroupe: !!tous.closest('[data-sr-groupe="aranger"]'), h: Math.round(tous.getBoundingClientRect().height) } : null };
  });
  const doubles = h.nums.filter((x, i) => x && h.nums.indexOf(x) !== i);
  dit(h.hBarre != null && h.hBarre <= 48 && !h.zeros && !doubles.length, `${nom} : H1 — statuts en filtre fin, aucun zéro, chaque nombre une fois`, JSON.stringify({ h: h.hBarre, nums: h.nums, zeros: h.zeros }));
  dit(!!h.lancerTexte && !h.lancerTexte.includes(h.nRanger), `${nom} : H1 — le nombre « à ranger » écrit une fois (le geste du titre dit « Ranger »)`, JSON.stringify({ lancer: h.lancerTexte, n: h.nRanger }));
  dit(h.titres.length >= 5 && h.titres.every((x) => x <= 1) && h.fins === 0, `${nom} : H1 — « À ranger » : titres sur une ligne, aucun « Ranger » répété`, JSON.stringify({ titres: h.titres, fins: h.fins }));
  dit(!!h.tous && h.tous.dansGroupe && h.tous.h >= 44, `${nom} : H1 — « Voir les N autres » est une rangée du groupe (≥ 44 px)`, JSON.stringify(h.tous));
  // V1 — « À ranger » : jamais une paire prouvée vendue.
  const aRanger = await pg.evaluate(() => [...document.querySelectorAll('[data-sm-ranger]')].map((e) => e.getAttribute('data-sm-ranger')));
  const vendues = Object.values(VENDUES_PAGE);
  dit(aRanger.length > 0 && !aRanger.some((k) => vendues.includes(k)), `${nom} : V1 — « À ranger » ne propose aucune paire prouvée vendue (N° ${vendues.join(', ')})`, aRanger.join(','));
  const attendues = []; for (let n = 81; n <= 96; n++) if (!vendues.includes(String(n))) attendues.push(String(n));
  const tous = await pg.evaluate(() => { const b = document.querySelector('[data-sm-a-ranger-tous]'); const bb = b && (b.matches('button') ? b : b.querySelector('button')); if (bb) bb.click(); return new Promise((ok) => setTimeout(() => ok([...document.querySelectorAll('[data-sm-ranger]')].map((e) => e.getAttribute('data-sm-ranger'))), 400)); });
  dit(attendues.every((k) => tous.includes(k)), `${nom} : V1 — aucune présente ne manque (les 13 autres à ranger)`, attendues.filter((k) => !tous.includes(k)).join(','));
  // E3 — toucher une place prise ouvre SA paire.
  await pg.evaluate(() => window.scrollTo(0, 0));
  const cible = pg.locator('[data-et-meuble="mB"] .et-place.is-prise').nth(7);
  const num = await cible.getAttribute('data-case-num').catch(() => null);
  await cible.scrollIntoViewIfNeeded().catch(() => {});
  if (tel) await cible.tap().catch(() => {}); else await cible.click().catch(() => {});
  await pg.waitForTimeout(900);
  const ouvert = await pg.evaluate((n) => { const f = [...document.querySelectorAll('[role="dialog"], [data-n-feuille-couche][data-n-etat], .vrm-fp, [data-fiche-paire]')].filter((e) => e.getClientRects().length); return { n: f.length, num: f.some((e) => (e.textContent || '').includes(n)) }; }, num || '');
  await shot(pg, nom + '-fiche');
  dit(ouvert.n > 0 && ouvert.num, `${nom} : E3 — toucher la place N°${num} ouvre sa paire`, JSON.stringify(ouvert));
  dit(!r.errs.length, `${nom} : E4 — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
  await r.ctx.close();
}
const VENDUES_PAGE = VENDUES;

async function meubles(b, port, { tel, sombre, nom }) {
  const r = await rendre(b, port, { tel, sombre, vue: 'meubles' });
  const { pg } = r;
  await pg.waitForSelector('[data-sm-tous]', { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(800);
  await shot(pg, nom + '-meubles');
  const t = pg.locator('[data-sm-tuile="mD"]');
  if (tel) await t.tap().catch(() => {}); else await t.click().catch(() => {});
  await pg.waitForSelector('[data-sm-zoom="mD"]', { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(500);
  await shot(pg, nom + '-zoom');
  const z = await pg.evaluate(() => { const d = document.querySelector('[data-sm-zoom] .sm-defile'); const c = [...document.querySelectorAll('[data-sm-zoom] button.sm-case')].map((e) => ({ width: e.offsetWidth, height: e.offsetHeight })); /* sans le zoom d'arrivée (transform) */
    return { n: c.length, min: c.length ? Math.round(Math.min(...c.map((x) => Math.min(x.width, x.height)))) : 0, defile: d ? d.scrollWidth - d.clientWidth : -1, mw: (() => { const k = document.querySelector('[data-sm-zoom] .sm-corps'); return k ? getComputedStyle(k).minWidth : ''; })(), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
  dit(z.n === 14 && z.min >= 44 && z.defile <= 1 && z.sw <= z.iw, `${nom} : Z1 — le meuble zoomé (7 places) tient sans glisser de côté, cases ≥ 44 px`, JSON.stringify(z));
  // Z2 (3 déc., coordinateur : « la colonne de droite passe sous le cadre vert ») CHAQUE colonne du meuble zoomé se voit
  // ENTIÈRE dans son cadre : le bord droit de la dernière case (et le gauche de la première) dans le bord INTÉRIEUR du bâti.
  // Mesuré après la fin de l'animation d'arrivée (aucun `transform` en cours). Le 7 places (mD) et le rayonnage de 8 (mC).
  const cadre = () => pg.evaluate(async () => {
    try { await Promise.all(document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming(); return t && t.iterations !== Infinity; }).map((a) => a.finished.catch(() => {}))); } catch (_) {}
    const bati = document.querySelector('[data-sm-zoom] .sm-bati'); if (!bati) return null;
    const cs = getComputedStyle(bati), rb = bati.getBoundingClientRect();
    const g = rb.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), dr = rb.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
    const dehors = [];
    for (const et of bati.querySelectorAll('.sm-etage')) { const c = [...et.querySelectorAll('.sm-case')]; if (!c.length) continue;
      const a = c[0].getBoundingClientRect(), z = c[c.length - 1].getBoundingClientRect();
      if (a.left < g - 0.5 || z.right > dr + 0.5) dehors.push(Math.round(a.left - g) + '/' + Math.round(dr - z.right)); }
    const cases = [...bati.querySelectorAll('button.sm-case')].map((e) => e.getBoundingClientRect());
    return { etages: bati.querySelectorAll('.sm-etage').length, dehors, min: cases.length ? Math.round(Math.min(...cases.map((x) => Math.min(x.width, x.height)))) : 0, sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  const k1 = await cadre();
  dit(!!k1 && k1.etages > 0 && !k1.dehors.length && k1.min >= 44 && k1.sw <= k1.iw, `${nom} : Z2 — 7 places zoomées : chaque colonne entière DANS le cadre, cases ≥ 44 px`, JSON.stringify(k1));
  await pg.evaluate(() => { const e = document.querySelector('[data-sm-dezoom]'); if (e) e.click(); }); await pg.waitForTimeout(500);
  const t2 = pg.locator('[data-sm-tuile="mC"]'); if (tel) await t2.tap().catch(() => {}); else await t2.click().catch(() => {});
  await pg.waitForSelector('[data-sm-zoom="mC"]', { timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(500);
  await shot(pg, nom + '-zoom8');
  const k2 = await cadre();
  dit(!!k2 && k2.etages > 0 && !k2.dehors.length && k2.min >= 44 && k2.sw <= k2.iw, `${nom} : Z2 — rayonnage de 8 zoomé : chaque colonne entière DANS le cadre, cases ≥ 44 px, la page ne glisse pas`, JSON.stringify(k2));
  dit(!r.errs.length, `${nom} : Z1 — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
  await r.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist : ' + DIST); process.exit(1); }
  const srv = serveur(DIST); const port = await ecouter(srv);
  const b = await chromium.launch({ executablePath: fs.existsSync(CHROMIUM) ? CHROMIUM : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const seul = process.env.SEUL || '';
  try {
    for (const [tel, sombre, nom] of [[true, false, '390-clair'], [true, true, '390-sombre'], [false, false, '1512-clair'], [false, true, '1512-sombre']]) {
      if (seul && !nom.includes(seul)) continue;
      await etagere(b, port, { tel, sombre, nom });
      await meubles(b, port, { tel, sombre, nom });
    }
  } catch (e) { ko++; console.log('KO  ' + (e && e.stack || e)); }
  finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} KO` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
