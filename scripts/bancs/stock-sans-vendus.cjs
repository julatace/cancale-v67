// Banc : « LE STOCK NE PROPOSE PLUS LES VENDUS » (19 déc. 2026, lot stock-sans-vendus) — données INVENTÉES (dépôt public).
//
// Julien : « Le stock me propose de ranger des articles qui sont vendus, c'est débile. […] Les articles vendus et expédiés doivent
// être enlevés automatiquement de l'onglet stock. » LA CAUSE : le Stock ne savait « vendu » que par `vrm_stock_vendus`, une clé de
// l'APPAREIL publiée par Annonces. Ce banc ne la pose JAMAIS : le Stock doit lire la preuve lui-même (transactions de la base,
// ventes de la coque).
// Base (un compte Vinted 111, un meuble « Étagère B » : cases B1…B8) :
//   N°1 en ligne, rangé B1 · N°2 en ligne, sans case (le témoin : À RANGER) · N°3 masqué par Vinted · N°4 préparé au Studio, pas posté ;
//   N°5 VENDU, à poster, rangé B2 · N°6 VENDU, à poster, sans case · N°7 VENDU ET EXPÉDIÉ, rangé B3 ;
//   N°8 vente ANNULÉE (annonce de nouveau en ligne) · N°9 RETOUR (annonce en ligne) ;
//   N°10 vendu il y a 10 j, puis une AUTRE annonce sous le N°10 mise en ligne il y a 2 j : pas sûr ⇒ « à vérifier » ;
//   N°20…69 : 50 articles au MÊME titre, en ligne ; seul le N°33 (SON annonce) est vendu, à poster — vendu il y a 30 min, le dressing
//   lu il y a 1 h le dit ENCORE en ligne (LE cas de Julien : sans `vrm_stock_vendus` à jour sur l'appareil, il repartait « à ranger »).
// Pour chaque rendu (390 sombre, 390 clair, 1512 sombre) :
//   A  « À ranger » ne propose AUCUN vendu (5, 6, 7, 33) ; le témoin N°2 y est ; les annulés/retours (8, 9) y sont ;
//   B  « À expédier » = { 5, 6, 33 } : le 5 porte SA case « B2 » (`data-stx-case`), le 6 « — » (sans case) ; aucun des 49 autres N° du même titre ;
//   C  le N°7 vendu ET expédié : plus au Stock, SA case B3 libérée (`vrm_slots`), le journal `vrm_stock_sortis` le dit ; les autres cases intactes ;
//   D  « À vérifier » = { 10 } (raison « remise-en-ligne ») : il RESTE (jamais retiré en silence) ;
//   E  aucun N° changé (`vinted_annonce_numeros`, `vinted_used_numeros` identiques) ; aucune erreur de page ;
//   F  (1512 seulement, puis 390) PENDANT l'écran : le N°5 part (expédié) ⇒ sa ligne glisse et se replie (`is-sort`), un toast
//      « … retiré du stock », sa case B2 libérée ; le N°6 voit sa vente ANNULÉE ⇒ « revenu » (toast) ; images de l'animation prises ;
//   G  « Depuis ta dernière visite » : la visite suivante (même appareil) dit UNE ligne (`data-stx-depuis`), jamais une carte.
// Preuve : `BANC_DIST=<build d'origin/main>` ⇒ rouge (A : le N°33 vendu proposé « à ranger », B, C, D, F) ; mutation dans Stock.jsx
// (`etatsVenteStock({ preuves: null, …})` : le Stock ne lit plus la preuve) ⇒ 9 rouges. `BANC_RENDUS=1512s` : un seul rendu.
// Lancer : construire dist/, puis BANC_PORT=8974 SHOTS=<dossier> node scripts/bancs/stock-sans-vendus.cjs
require('./_porte-banc.cjs');
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const SHOTS = process.env.SHOTS || '';
const DUMP = !!process.env.DUMP;
const AUJ = Date.now(), J = 86400000, H = 3600e3;
const iso = (t) => new Date(t).toISOString();

const MOD = { 1: 'Nike Air Max 90 noire 42', 2: 'Asics Gel-Kayano 14 argent 44', 3: 'New Balance 550 verte 43', 5: 'Salomon XT-6 grise 43',
  6: 'Nike Dunk Low panda 42', 7: 'Puma Speedcat rouge 39', 8: 'Adidas Gazelle bleue 41', 9: 'Converse Chuck 70 crème 40', 10: 'Nike Air Force 1 Shadow 38' };
const MEME = 'Nike Air Force 1 blanche 42';
for (let n = 20; n < 70; n++) MOD[n] = MEME;
const idDe = (n) => 7000 + Number(n);
const NUMEROS = Object.fromEntries(Object.entries(MOD).map(([n, t]) => [String(idDe(n)), { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 30 * J) }]));
NUMEROS['7110'] = { numero: '10', title: MOD[10], accountId: '111', numberedAt: iso(AUJ - 2 * J) };   // la NOUVELLE annonce sous le N°10
const MAIN = {
  vinted_annonce_numeros: NUMEROS,
  vinted_used_numeros: Object.keys(MOD).concat('4'),
  vrm_meubles: [{ id: 'mB', name: 'Étagère B', cols: 4, rows: 2 }],
  vrm_slots: { '1': { m: 'mB', i: 0 }, '5': { m: 'mB', i: 1 }, '7': { m: 'mB', i: 2 }, '20': { m: 'mB', i: 3 } },
  vrm_fiches_neuves: { f4: { id: 'f4', numero: '4', origine: 'en-attente', titre: 'Adidas Samba noire 41', creeAt: iso(AUJ - 3 * J) } },
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const VENDUS = ['5', '6', '7', '10', '33'];
const annonce = (n, extra = {}) => ({ id: idDe(n), title: MOD[n], is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' }, photo: null, description: '', created_at_ts: Math.round((AUJ - 30 * J) / 1000), ...extra });
const items = () => [
  ...Object.keys(MOD).map((n) => (VENDUS.includes(n) && n !== '33' ? annonce(n, { is_closed: true, item_closing_action: 'sold' }) : n === '3' ? annonce(n, { is_hidden: true }) : annonce(n))),
  { ...annonce(10), id: 7110, created_at_ts: Math.round((AUJ - 2 * J) / 1000) },
];
// Les ventes (la liste de Vinted) et leurs transactions (la preuve) — un n° de transaction = 9000 + N°.
const VENTE = {
  5: { status: 'Bordereau envoyé au vendeur', tus: 'needs_action', ti: 'Bordereau envoyé au vendeur', j: 1 },
  6: { status: 'Bordereau envoyé au vendeur', tus: 'needs_action', ti: 'Bordereau envoyé au vendeur', j: 1 },
  7: { status: 'Le colis est en route', tus: 'waiting', ti: 'Colis en route', j: 3 },
  8: { status: 'Commande annulée', tus: 'failed', ti: 'Commande annulée', j: 4 },
  9: { status: 'Retour initié', tus: 'waiting', ti: 'Retour initié', j: 6 },
  10: { status: 'Commande finalisée', tus: 'completed', ti: 'Commande finalisée', j: 10 },
  33: { status: 'Bordereau envoyé au vendeur', tus: 'needs_action', ti: 'Bordereau envoyé au vendeur', j: 0.02 },   // vendu il y a 30 min : le dressing (lu il y a 1 h) le dit ENCORE en ligne
};
let ETAT = JSON.parse(JSON.stringify(VENTE));
const ordres = () => Object.entries(ETAT).map(([n, v]) => ({ transaction_id: 9000 + Number(n), id: 9000 + Number(n), title: MOD[n], status: v.status, transaction_user_status: v.tus, date: iso(AUJ - v.j * J), conversation_id: 8000 + Number(n), price: { amount: '80.0', currency_code: 'EUR' } }));
let CAP = AUJ - H;
const rows = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - H), nItems: items().length, payload: { items: items() } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(CAP), payload: { my_orders: ordres() } } },
  ...Object.entries(ETAT).map(([n, v]) => ({ id: `harvest_111_txn_${9000 + Number(n)}`, data: { capturedAt: iso(CAP), payload: { transaction: { id: 9000 + Number(n), item_id: idDe(n), status: 100, status_title: v.ti, status_updated_at: iso(AUJ - v.j * J) } } } })),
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
const PORT = Number(process.env.BANC_PORT) || 0;
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'updated_at') { out[alias] = (row.data && row.data.capturedAt) || iso(AUJ); continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};

async function rendre(b, port, { W, sombre, poser = true, ctx0 = null }) {
  const tel = W < 800;
  const ctx = ctx0 || await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: tel ? 2 : 1, locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*', 'content-range': '0-0/*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (req.method() === 'HEAD') return route.fulfill({ status: 200, headers: { ...h, 'content-range': '*/0' }, body: '' });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const R = rows();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: (r.data && r.data.capturedAt) || iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(R.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(R.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(R.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_dom_ancien', ''); } catch (_) {} });   // le design de Julien, pas le DOM d'avant
  if (poser) await pg.addInitScript(({ m, sombre }) => { try {
    if (localStorage.getItem('banc_pose')) return; localStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
    localStorage.removeItem('vrm_stock_vendus'); localStorage.removeItem('vrm_stock_statut');
  } catch (_) {} }, { m: MAIN, sombre });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-stx="aexpedier"]', { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs };
}

const lire = (pg) => pg.evaluate(() => {
  const att = (sel, a) => [...document.querySelectorAll(sel)].map((e) => e.getAttribute(a));
  return {
    aRanger: [...new Set([...att('[data-sr-groupe="aranger"] [data-sr-ligne]', 'data-sr-ligne'), ...att('[data-v4st-ranger]', 'data-v4st-ranger'), ...att('[data-sm-ranger]', 'data-sm-ranger')].filter((x) => x && x !== 'fin'))],
    nARanger: att('[data-v4st-a-ranger]', 'data-v4st-a-ranger').concat(att('[data-sr-lancer]', 'data-sr-lancer')),
    aExp: [...document.querySelectorAll('[data-stx="aexpedier"] [data-stx-article]')].map((e) => ({ k: e.getAttribute('data-stx-article'), etat: e.getAttribute('data-stx-etat'), adr: e.getAttribute('data-stx-adr'), cas: (e.querySelector('[data-stx-case]') || { textContent: '' }).textContent.trim() })),
    aVer: [...document.querySelectorAll('[data-stx="averifier"] [data-stx-article]')].map((e) => ({ k: e.getAttribute('data-stx-article'), r: e.getAttribute('data-stx-raison') })),
    articles: [...new Set(att('[data-v4st-article]', 'data-v4st-article').concat(att('[data-sr-ligne]', 'data-sr-ligne')))],
    depuis: (() => { const e = document.querySelector('[data-stx-depuis]'); return e ? { r: e.getAttribute('data-stx-depuis-retires'), v: e.getAttribute('data-stx-depuis-revenus'), t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height) } : null; })(),
    slots: JSON.parse(localStorage.getItem('vrm_slots') || 'null'), sortis: JSON.parse(localStorage.getItem('vrm_stock_sortis') || 'null'),
    nums: localStorage.getItem('vinted_annonce_numeros'), pool: localStorage.getItem('vinted_used_numeros'),
    toasts: [...document.querySelectorAll('[role="status"], [aria-live]')].map((e) => e.textContent.trim()).filter(Boolean).join(' | ').slice(0, 400),
  };
});

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    let nARangerOrdi = null;
    const RENDUS = (process.env.BANC_RENDUS || '1512s,390s,390c').split(',');   // ex. BANC_RENDUS=1512s (un seul rendu)
    for (const [W, sombre] of [[1512, true], [390, true], [390, false]].filter(([w, sb]) => RENDUS.includes(w + (sb ? 's' : 'c')))) {
      ETAT = JSON.parse(JSON.stringify(VENTE)); CAP = AUJ - H;
      const nom = `${W} ${sombre ? 'sombre' : 'clair'}`;
      const r = await rendre(b, port, { W, sombre });
      if (W > 800) for (let i = 0; i < 6; i++) { const plus = r.pg.locator('[data-sm-a-ranger-tous]').first(); if (!(await plus.count())) break; await plus.click(); await r.pg.waitForTimeout(400); }
      const g = await lire(r.pg);
      if (W > 800) nARangerOrdi = g.aRanger.length;
      if (DUMP) { console.log(nom, JSON.stringify(g, null, 0).slice(0, 3000)); }
      const vendusPas = ['5', '6', '7', '33'];
      if (W > 800) {
        // Attendu : 2, 4 (préparé), 8, 9, 10, 21…69 sauf 33 — 53 articles, aucun vendu (5, 6, 7, 33), ni le rangé (1, 20).
        dit(g.aRanger.includes('2') && g.aRanger.includes('4') && !g.aRanger.some((k) => vendusPas.includes(k)) && g.aRanger.length === 53, `${nom} : A — « À ranger » (53) : le témoin N°2, le préparé N°4, aucun vendu (5, 6, 7, 33)`, g.aRanger.length + ' ' + JSON.stringify(g.aRanger.filter((k) => vendusPas.includes(k))));
        dit(['8', '9'].every((k) => g.aRanger.includes(k)), `${nom} : A — la vente annulée (8) et le retour (9) restent à ranger`, '');
      } else {
        const n = Number(g.nARanger[0]);
        dit(nARangerOrdi != null && n === nARangerOrdi, `${nom} : A — « À ranger » : le même nombre qu'à l'ordinateur (aucun vendu)`, JSON.stringify({ tel: g.nARanger, ordi: nARangerOrdi }));
      }
      const ks = g.aExp.map((x) => x.k).sort();
      dit(ks.join() === ['33', '5', '6'].join(), `${nom} : B — « À expédier » = { 5, 6, 33 }`, JSON.stringify(g.aExp));
      const l5 = g.aExp.find((x) => x.k === '5'), l6 = g.aExp.find((x) => x.k === '6');
      dit(!!l5 && l5.adr === 'B2' && l5.cas === 'B2' && !!l6 && l6.adr === 'aucune', `${nom} : B — le N°5 porte SA case « B2 », le N°6 « sans case »`, JSON.stringify({ l5, l6 }));
      dit(!g.aExp.some((x) => /^(2\d|[3-6]\d)$/.test(x.k) && x.k !== '33'), `${nom} : B — 50 articles au même titre : seul le N°33 (SON annonce vendue)`, '');
      dit(!!g.slots && !g.slots['7'] && g.slots['1'] && g.slots['5'] && g.slots['20'] && g.sortis && g.sortis['7'], `${nom} : C — le N°7 vendu et expédié : case B3 libérée, journal « sorti » ; B1, B2 intactes`, JSON.stringify({ slots: g.slots, sortis: g.sortis && Object.keys(g.sortis) }));
      dit(!g.aRanger.includes('7') && !g.articles.includes('7') && !g.aExp.some((x) => x.k === '7'), `${nom} : C — le N°7 n'est plus nulle part dans le Stock`, '');
      dit(g.aVer.length === 1 && g.aVer[0].k === '10' && g.aVer[0].r === 'remise-en-ligne', `${nom} : D — « À vérifier » = { 10 } (remis en ligne après la vente) : il reste`, JSON.stringify(g.aVer));
      dit(g.nums === JSON.stringify(MAIN.vinted_annonce_numeros) && g.pool === JSON.stringify(MAIN.vinted_used_numeros), `${nom} : E — aucun N° changé`, '');
      if (SHOTS) await r.pg.screenshot({ path: path.join(SHOTS, `stock-${W}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false });
      if (SHOTS) { const sec = r.pg.locator('[data-stx="aexpedier"]').first(); if (await sec.count()) { await sec.scrollIntoViewIfNeeded(); await r.pg.waitForTimeout(300); await r.pg.screenshot({ path: path.join(SHOTS, `stock-${W}-${sombre ? 'sombre' : 'clair'}-aexpedier.png`) }); } }

      // F — PENDANT l'écran (une fois par largeur, en sombre) : le N°5 part (expédié), la vente du N°6 est annulée.
      if (sombre) {
        ETAT['5'] = { ...ETAT['5'], status: 'Le colis est en route', tus: 'waiting', ti: 'Colis en route' };
        ETAT['6'] = { ...ETAT['6'], status: 'Commande annulée', tus: 'failed', ti: 'Commande annulée' };
        CAP = Date.now();
        await r.pg.evaluate(() => { const s = document.querySelector('[data-stx="aexpedier"]'); if (s) s.scrollIntoView({ block: 'center' });
          window.__stx = []; new MutationObserver(() => { for (const e of document.querySelectorAll('.stx-ligne.is-sort, .stx-revenu')) window.__stx.push(e.getAttribute('data-stx-article') || e.getAttribute('data-sr-ligne') || e.getAttribute('data-v4st-article')); }).observe(document.body, { subtree: true, attributes: true, childList: true, attributeFilter: ['class'] });
          window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'ventes', uid: '111' } })); });
        // Les images de l'animation : dès que la ligne qui part est là, puis à 120, 240, 420 ms.
        const vu = await r.pg.waitForSelector('.stx-ligne.is-sort', { timeout: 15000 }).then(() => true).catch(() => false);
        const t0 = Date.now();
        // Les images de l'animation : ses animations ARRÊTÉES puis posées à 0, 120, 240, 330, 420 ms (Web Animations) — chaque étape vue.
        if (SHOTS && vu) for (const t of [0, 120, 240, 330, 420]) {
          await r.pg.evaluate((t) => { for (const a of document.getAnimations()) { if (!/^stx-/.test(a.animationName || '')) continue; a.pause(); a.currentTime = t; } }, t);
          await r.pg.screenshot({ path: path.join(SHOTS, `anim-${W}-${String(t).padStart(3, '0')}ms.png`) });
        }
        await r.pg.evaluate(() => { for (const a of document.getAnimations()) if (/^stx-/.test(a.animationName || '')) a.play(); });
        const toastTxt = await r.pg.evaluate(() => document.body.innerText);
        await r.pg.waitForTimeout(1800);
        const g2 = await lire(r.pg); const vus = await r.pg.evaluate(() => [...new Set(window.__stx || [])]);
        dit(vu && vus.includes('5'), `${nom} : F — le N°5 expédié pendant l'écran : sa ligne part en glissant (is-sort)`, JSON.stringify(vus));
        dit(!g2.aExp.some((x) => x.k === '5') && !!g2.slots && !g2.slots['5'], `${nom} : F — puis plus dans « À expédier », sa case B2 libérée`, JSON.stringify({ aExp: g2.aExp.map((x) => x.k), slots: g2.slots }));
        dit(!g2.aExp.some((x) => x.k === '6') && /1 revenu/i.test(toastTxt) && /1 retiré/i.test(toastTxt), `${nom} : F — la vente du N°6 annulée : plus « à expédier » ; UN toast « Stock à jour · 1 retiré, 1 revenu »`, (toastTxt.match(/Stock à jour[^\n]*/) || [''])[0]);
        dit(!r.errs.length, `${nom} : Q — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
        // G — la visite suivante, même appareil : rien n'a changé depuis ⇒ aucune ligne ; puis la base change (le N°33 part) ⇒ UNE ligne.
        const p2 = r.pg; await p2.close();
        ETAT['33'] = { ...ETAT['33'], status: 'Le colis est en route', tus: 'waiting', ti: 'Colis en route' }; CAP = Date.now();
        const r2 = await rendre(b, port, { W, sombre, poser: false, ctx0: r.ctx });
        await r2.pg.waitForSelector('[data-stx-depuis]', { timeout: 15000 }).catch(() => {});
        const g3 = await lire(r2.pg);
        dit(!!g3.depuis && g3.depuis.r === '1' && g3.depuis.h <= 48, `${nom} : G — « Depuis ta dernière visite » : 1 retiré, UNE ligne`, JSON.stringify(g3.depuis));
        if (SHOTS) await r2.pg.screenshot({ path: path.join(SHOTS, `depuis-${W}.png`) });
        dit(!r2.errs.length, `${nom} : Q — aucune erreur de page (visite suivante)`, r2.errs.slice(0, 2).join(' | '));
      } else dit(!r.errs.length, `${nom} : Q — aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-sans-vendus : tout est vert');
  process.exit(ko ? 1 : 0);
})();
