// ═══════════════════════════════════════════════════════════════════════════
// BANC : PARCOURS D'UNE PAIRE · RECHERCHE PAR CODE · RETOURS ET LITIGES PAR COMPTE (29 nov., lot parcours-recherche)
//        npm run build && node scripts/bancs/parcours-recherche.cjs   (BANC_CAPTURE=dossier pour les captures — à REGARDER ;
//        BANC_DIST=dossier pour un autre build — l'arbre d'avant : il doit rougir ; BANC_MODES=0,2 pour certaines tailles)
// ═══════════════════════════════════════════════════════════════════════════
// Le VRAI dist/, une base INVENTÉE (le dépôt est public) : 3 comptes aux noms longs, 50 paires au MÊME titre (N°1 à 50),
// la N°7 vendue (transaction 4012345007), son bordereau (XW300000007FR), le transporteur (dépôt, point relais, retirée),
// le journal de l'extension (une baisse automatique sur N°7, une autre sur N°8), des retours et un litige, 1512 et 390 px,
// clair ET sombre :
//   C1 COLLER une transaction ⇒ CETTE vente s'ouvre (Ventes), sans rien toucher d'autre ;
//   C2 COLLER un code de retrait ⇒ SON colis s'ouvre ; C3 un code inconnu ⇒ « rien ne porte exactement » (dit) ;
//   C4 COLLER « 7 » ⇒ la fiche N°7 ; P1 sa ligne de temps : « Colis déposé » DATÉ par le transporteur, « Prix baissé ·
//      automatique » (90 → 85), vendue, versement — et RIEN de la N°8 (même titre) ;
//   S1 Statistiques › Pilotage : « Retours et litiges par compte » : chaque compte, ses nombres, « au moins » dit, ses cas
//      ouverts au toucher avec la raison LUE ; aucun rouge, aucun débordement.
// Sur le code d'avant : aucune ouverture au collage, aucun dépôt daté par le transporteur, aucune carte (rouge).
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4707;
const CAP = process.env.BANC_CAPTURE || '';
const maintenant = new Date();
const ilYa = (j, h = 12) => new Date(maintenant.getTime() - j * 864e5 + (h - 12) * 36e5);
const iso = (d) => d.toISOString();
const accounts = [
  { id: 1, vinted_user_id: '111', login: 'atelier_sneakers_paris_officiel', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(ilYa(200)), owner: null },
  { id: 2, vinted_user_id: '222', login: 'paris_kicks', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(ilYa(200)), owner: null },
  { id: 3, vinted_user_id: '333', login: 'boutique_du_dimanche_au_nom_tres_long', domain: 'www.vinted.fr', updated_at: iso(maintenant), created_at: iso(ilYa(200)), owner: null },
];
const TITRE = 'Nike Dunk Low Panda 42';
const item = (k) => String(500000 + k);
const FICHES = {};
for (let k = 1; k <= 50; k++) FICHES[item(k)] = { numero: String(k), title: TITRE, price: '90', buyPrice: '40', accountId: '111', numberedAt: iso(ilYa(60 - k)) };
// [compte, tx, item, statut, date de vente (j), conversation]
const VENTES = [
  ['111', '4012345007', item(7), 'Commande finalisée', 20, '7007'],
  ['111', '4012345008', item(8), 'Commande finalisée', 18, '7008'],
  ['111', '4012345021', item(21), 'Retour initié', 10, '7021'],
  ['111', '4012345022', item(22), 'Retour initié', 6, '7022'],
  ['222', '4012345031', item(31), 'Retour initié', 12, '7031'],
  ['222', '4012345032', item(32), 'Commande en cours', 3, '7032'],
  ['333', '4012345041', item(41), 'Transaction suspendue (litige)', 8, '7041'],
];
const vente = (v) => ({ transaction_id: Number(v[1]), id: Number(v[1]), item_id: Number(v[2]), title: TITRE, price: { amount: '85', currency_code: 'EUR' }, status: v[3], date: iso(ilYa(v[4])), conversation_id: Number(v[5]), photo: null });
const rows = [];
for (const a of accounts) {
  const uid = a.vinted_user_id;
  rows.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(maintenant), payload: { my_orders: VENTES.filter((v) => v[0] === uid).map(vente) } } });
  rows.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(maintenant.getTime() - 60000)), complet: true, payload: { items: uid === '111' ? Object.keys(FICHES).filter((id) => !VENTES.some((v) => v[2] === id)).map((id) => ({ id: Number(id), title: TITRE, price: { amount: '90', currency_code: 'EUR' }, user_id: 111 })) : [] } } });
  rows.push({ id: `harvest_${uid}_orders_purchased`, data: { capturedAt: iso(maintenant), payload: { my_orders: [] } } });
}
for (const v of VENTES) rows.push({ id: `harvest_${v[0]}_txn_${v[1]}`, data: { capturedAt: iso(maintenant), payload: { transaction: { id: Number(v[1]), item_id: Number(v[2]),
  status: /finalis/.test(v[3]) ? 450 : /Retour/.test(v[3]) ? 440 : 400, status_title: v[3], status_updated_at: /finalis/.test(v[3]) ? iso(ilYa(v[4] - 6)) : iso(ilYa(v[4] - 1)), user_side: 'seller' } } } });
// Le bordereau de LA vente N°7, et le transporteur pour CE n° : l'étiquette (pas un dépôt), le dépôt, le point relais, retirée.
rows.push({ id: 'email_bord_4012345007', data: { transaction: '4012345007', suivi: 'XW300000007FR', receivedAt: iso(ilYa(19, 9)), subject: 'Ton bordereau d’envoi', account: 'atelier_sneakers_paris_officiel' } });
const track = (n, status, j, subject, extra = {}) => rows.push({ id: 'email_track_' + n, data: { suivi: 'XW300000007FR', status, receivedAt: iso(ilYa(j, 10)), emailAt: iso(ilYa(j, 10)), subject, sens: 'sortant', carrier: 'colissimo', ...extra } });
track('a1', 'transit', 19, 'Ton bordereau d’envoi est prêt');
track('a2', 'transit', 18, 'Ton colis est entre de bonnes mains');
track('a3', 'available', 16, 'Le colis est arrivé au point relais');
track('a4', 'delivered', 15, 'Le colis a été retiré', { retireLe: iso(ilYa(15, 17)) });
// Un colis À RETIRER (un achat), son code : l'identité qu'on colle au comptoir.
rows.push({ id: 'email_track_b1', data: { suivi: 'JJ555555555FR', status: 'available', receivedAt: iso(ilYa(1, 9)), emailAt: iso(ilYa(1, 9)), subject: 'Ton colis t’attend', sens: 'entrant', carrier: 'mondial_relay', code: 'K7Q2X9', lieu: 'Tabac de la gare, 75010 Paris', art: 'Colis inventé' } });
// Le journal de l'extension : une baisse AUTOMATIQUE sur N°7 (90 → 85), une autre sur N°8 (même titre) — jamais mélangées.
rows.push({ id: 'journal_vrm_111_navbanc', data: { uid: '111', nav: 'navbanc', e: [
  { t: ilYa(25).getTime(), s: 'baisse_prix', a: item(7), de: 90, vers: 85, auto: true },
  { t: ilYa(24).getTime(), s: 'baisse_prix', a: item(8), de: 90, vers: 80 },
] } });
// Un litige avec SA raison, lu dans l'e-mail (la conversation de la vente 4012345032 du compte paris_kicks).
rows.push({ id: 'email_inconnu_banc1', data: { subject: 'L’acheteur souhaite annuler son achat', receivedAt: iso(ilYa(2, 11)),
  // La forme gardée par la réception : le JSON reçu, son champ `text` (api/_lib/achat-arrive-relais.js `texteDuBrut`).
  brut: JSON.stringify({ text: 'acheteur_invente souhaiterait annuler l’achat de l’article Nike Dunk Low Panda 42 pour la raison suivante : « Mauvaise pointure » https://www.vinted.fr/inbox/7032' }) } });
rows.push({ id: 'lbc_ventes', data: { ventes: {} } });
rows.push({ id: 'ebay_orders', data: { orders: [] } });

function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src]; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) { const reste = src.replace(/^data(->>|->)/, ''); let v = row.data;
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg.replace(/^"|"$/g, '')]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v === 'object' ? JSON.stringify(v) : v); continue; }
    out[alias] = row[src];
  }
  return out;
}
const likeRe = (p) => new RegExp('^' + p.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
// Les filtres que l'app pose (`data->>k=in.(…)`, `=eq.`) : servis comme PostgREST (un banc qui ignore un filtre mesure une fiction).
function filtres(u, liste) {
  let l = liste;
  const re = /[?&](data(?:->[A-Za-z_]+)*->>([A-Za-z_]+))=(in\.\(([^)]*)\)|eq\.([^&]*))/g; let m;
  while ((m = re.exec(u))) {
    const chemin = m[1].replace(/^data/, '').split(/->>|->/).filter(Boolean);
    const vals = m[4] != null ? m[4].split(',') : [m[5]];
    l = l.filter((r) => { let v = r.data; for (const s of chemin) v = v == null ? null : v[s]; return v != null && vals.includes(String(v)); });
  }
  return l;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
async function page(b, T, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, deviceScaleFactor: T.isMobile ? 2 : 1, colorScheme: T.sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_stats_seg', 'pilotage'); localStorage.setItem('vrm_stats_fenetre', '30'); localStorage.setItem('vrm_fiche_vue_temps', 'temps'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); }
    if (/select=owner/.test(u)) return j([{ owner: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: opts.main || {} }, S)]);
    if (eq) return j(filtres(u, rows.filter((r) => r.id === eq[1])).map((r) => projette(r, S)));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(filtres(u, rows.filter((r) => ids.includes(r.id))).map((r) => projette(r, S))); }
    const ou = /[?&]or=\(([^&]*)\)/.exec(u);
    if (ou && /id\.like\./.test(ou[1])) { const res = [...ou[1].matchAll(/id\.like\.([^,)]+)/g)].map((m) => likeRe(m[1])); return j(filtres(u, rows.filter((r) => res.some((re) => re.test(r.id)))).map((r) => projette(r, S))); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) return j(filtres(u, rows.filter((r) => likeRe(lk[1]).test(r.id))).map((r) => projette(r, S)));
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab, repere, ms = 1500) => {
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  if (repere) await pg.waitForFunction((r) => document.querySelector(r) || /pas pu s'afficher/.test(document.body.innerText), repere, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(ms);
};
// COLLER dans la loupe (un vrai événement « paste », le texte dans le presse-papiers de l'événement).
const coller = async (pg, texte) => {
  await pg.evaluate(() => { try { window.dispatchEvent(new Event('vrm:recherche-ouvrir')); } catch (_) {} });
  await pg.waitForSelector('input[data-recherche-champ]', { state: 'visible', timeout: 60000 });
  await pg.waitForFunction(() => { const p = document.querySelector('[data-recherche-panneau]'); return !p || p.getAttribute('data-recherche-pret') === '1'; }, null, { timeout: 45000 }).catch(() => {});
  await pg.evaluate((t) => { const el = [...document.querySelectorAll('input[data-recherche-champ]')].find((x) => x.getClientRects().length); el.focus(); const dt = new DataTransfer(); dt.setData('text/plain', t);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, texte);
};
const MODES = [
  { nom: '1512 clair', vp: { width: 1512, height: 950 }, sombre: false },
  { nom: '1512 sombre', vp: { width: 1512, height: 950 }, sombre: true },
  { nom: '390 clair', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: false },
  { nom: '390 sombre', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: true },
];
const MAIN0 = { vinted_regime: 'micro', vinted_annonce_numeros: FICHES, vinted_used_numeros: Object.values(FICHES).map((f) => f.numero) };
const rougePresent = (pg, sel) => pg.evaluate((sel) => { const z = document.querySelector(sel); if (!z) return []; const out = [];
  for (const e of z.querySelectorAll('*')) { const cs = getComputedStyle(e); for (const v of [cs.color, cs.backgroundColor]) { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(v); if (m && +m[1] > 150 && +m[2] < 80 && +m[3] < 80) out.push(e.className || e.tagName); } } return out.slice(0, 3); }, sel);

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seuls = String(process.env.BANC_MODES || '').split(',').filter(Boolean).map(Number);
    for (const [iT, T] of MODES.entries()) {
      if (seuls.length && !seuls.includes(iT)) continue;
      console.log(`\n══ ${T.nom}${T.hasTouch ? ' (tactile)' : ''}`);
      const nomCap = T.nom.replace(' ', '-');
      try {
        const { ctx, pg, errs } = await page(b, T, { main: { ...MAIN0, vinted_dark: !!T.sombre } });
        // ── C1 : la transaction collée ouvre CETTE vente ──
        await aller(pg, 'journee', null, 2500);
        await coller(pg, '4012345007');
        await pg.waitForFunction(() => !document.querySelector('[data-recherche-panneau]'), null, { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const c1 = await pg.evaluate(() => ({ panneau: !!document.querySelector('[data-recherche-panneau]'), url: location.search, cible: !!document.querySelector('[data-vente-tx="4012345007"], [data-tx="4012345007"], [data-sv-tx="4012345007"], [data-colis-tx="4012345007"]'), ventes: !!document.querySelector('[data-colis-section="ventes"], [data-vn], .n-vn, [data-ventes-natif]') }));
        dit(!c1.panneau && (c1.cible || c1.ventes), 'C1 transaction collée ⇒ la loupe se ferme et Ventes s’ouvre sur CETTE vente', JSON.stringify(c1));
        // ── C2 : le code de retrait collé ouvre SON colis ──
        await aller(pg, 'journee', null, 1500);
        await coller(pg, 'K7Q2X9');
        await pg.waitForFunction(() => !document.querySelector('[data-recherche-panneau]'), null, { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const c2 = await pg.evaluate(() => ({ panneau: !!document.querySelector('[data-recherche-panneau]'), code: /K7Q2X9/.test(document.body.innerText) }));
        dit(!c2.panneau && c2.code, 'C2 code de retrait collé ⇒ SON colis (le code à l’écran)', JSON.stringify(c2));
        // ── C3 : un code que rien ne porte ⇒ c'est dit ──
        await aller(pg, 'journee', null, 1500);
        await coller(pg, 'ZZ999999999FR');
        await pg.waitForSelector('[data-recherche-aucune-identite]', { timeout: 15000 }).catch(() => {});
        const c3 = await pg.evaluate(() => { const e = document.querySelector('[data-recherche-aucune-identite]'); return e ? e.innerText : ''; });
        dit(/Rien de lu ne porte exactement « ZZ999999999FR »/.test(c3), 'C3 code inconnu ⇒ « rien ne porte exactement ce code », dit', c3);
        if (CAP) await pg.screenshot({ path: path.join(CAP, `loupe-aucun-${nomCap}.png`) }).catch(() => {});
        // ── C4 + P1 : « 7 » collé ⇒ la fiche N°7 ; sa ligne de temps ──
        await aller(pg, 'journee', null, 1500);
        await coller(pg, '7');
        // La fiche native montre l'histoire repliée (3 dernières étapes) ; « Tout voir » déplie la ligne de temps complète.
        await pg.waitForSelector('[data-fd-tout-voir]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        { const tv = pg.locator('[data-fd-tout-voir][aria-expanded="false"]').first(); if (await tv.count()) await tv.click().catch(() => {}); }
        await pg.waitForSelector('[data-ligne-temps="7"]', { timeout: 30000 }).catch(() => {});
        await pg.waitForFunction(() => document.querySelector('[data-ligne-temps="7"] [data-lt-quoi="partie"][data-lt-date]:not([data-lt-date=""])'), null, { timeout: 45000 }).catch(() => {});
        const p1 = await pg.evaluate(() => {
          const z = document.querySelector('[data-ligne-temps="7"]'); if (!z) return null;
          const evs = [...z.querySelectorAll('[data-lt-quoi]')].map((e) => ({ q: e.getAttribute('data-lt-quoi'), d: e.getAttribute('data-lt-date'), id: e.getAttribute('data-lt-id') || '', auto: e.getAttribute('data-lt-auto') || '', tr: e.getAttribute('data-lt-transporteur') || '', t: e.innerText.replace(/[\u00a0\u202f]/g, ' ') }));
          return { evs, texte: z.innerText.replace(/[\u00a0\u202f]/g, ' ') };
        });
        dit(!!p1, 'C4 « 7 » collé ⇒ la fiche N°7 et sa ligne de temps', await pg.evaluate(() => document.body.innerText.slice(0, 600).replace(/\n/g, ' | ')));
        if (!p1 && CAP) await pg.screenshot({ path: path.join(CAP, `debug-c4-${nomCap}.png`) }).catch(() => {});
        const dep = p1 ? p1.evs.filter((e) => e.q === 'partie') : [];
        dit(dep.length === 1 && dep[0].tr === '1' && !!dep[0].d && /transporteur/.test(dep[0].t), 'P1 « Colis déposé » : UNE ligne, datée par le transporteur (pas par l’étiquette)', JSON.stringify(dep));
        const bas = p1 ? p1.evs.filter((e) => e.q === 'baisse') : [];
        dit(bas.length === 1 && bas[0].id === '500007' && bas[0].auto === '1' && /90(,00)? €.*85(,00)? €/.test(bas[0].t), 'P1b « Prix baissé · automatique » 90 → 85, celle de SON annonce', JSON.stringify(bas));
        dit(!!p1 && !p1.evs.some((e) => e.id === '500008'), 'P1c rien de la N°8 (même titre, autre annonce)');
        dit(!!p1 && ['vendue', 'relais', 'livree', 'versement'].every((q) => p1.evs.some((e) => e.q === q)), 'P1d vendue · point relais · livrée · versement, chacun à sa place', p1 && p1.evs.map((e) => e.q).join(','));
        if (CAP) { const f = pg.locator('[data-ligne-temps="7"]').first(); await f.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(CAP, `fiche-parcours-${nomCap}.png`) }).catch(() => {}); }
        // ── S1 : Statistiques › Pilotage, les retours et litiges par compte (publiés par Ventes) ──
        await aller(pg, 'cat_ventes', null, 500);
        await pg.waitForFunction(() => { try { const v = JSON.parse(localStorage.getItem('vrm_pub_retours_litiges') || 'null'); return v && v.etat === 'lu' && Array.isArray(v.L) && v.L.length >= 4; } catch (_) { return false; } }, null, { timeout: 40000 }).catch(() => {});
        await aller(pg, 'dashboard', '[data-ps-bloc="retours"]', 1500);
        const s1 = await pg.evaluate(() => { const z = document.querySelector('[data-ps-bloc="retours"]'); if (!z) return null;
          const c = {}; for (const e of z.querySelectorAll('[data-ps-rl-compte]')) c[e.getAttribute('data-ps-rl-compte')] = { r: e.getAttribute('data-ps-rl-retours'), l: e.getAttribute('data-ps-rl-litiges') };
          return { c, total: z.getAttribute('data-ps-rl-total'), couv: (z.querySelector('[data-ps-rl-couv]') || { innerText: '' }).innerText, texte: z.innerText.replace(/[\u00a0\u202f]/g, ' ') }; });
        dit(!!s1 && s1.c['vinted:111'] && s1.c['vinted:111'].r === '2' && s1.c['vinted:111'].l === '0', 'S1 atelier_sneakers… : 2 retours, 0 litige', s1 && JSON.stringify(s1.c));
        dit(!!s1 && s1.c['vinted:222'] && s1.c['vinted:222'].r === '1' && s1.c['vinted:222'].l === '1' && s1.c['vinted:333'] && s1.c['vinted:333'].l === '1', 'S1b paris_kicks : 1 retour, 1 litige ; boutique_du_dimanche… : 1 litige', s1 && JSON.stringify(s1.c));
        dit(!!s1 && /Au moins/.test(s1.couv), 'S1c « au moins » dit, une ligne', s1 && s1.couv);
        const bouton = pg.locator('[data-ps-rl-compte="vinted:222"] button').first();
        if (await bouton.count()) { await bouton.click().catch(() => {}); await pg.waitForTimeout(400); }
        const cas = await pg.evaluate(() => [...document.querySelectorAll('[data-ps-rl-cas]')].map((e) => ({ k: e.getAttribute('data-ps-rl-cas'), g: e.getAttribute('data-ps-rl-genre'), lien: e.getAttribute('data-ps-rl-lien') || '', t: e.innerText })));
        dit(cas.length === 2 && cas.some((x) => x.g === 'litige' && /Mauvaise pointure/.test(x.t)) && cas.every((x) => /^https:\/\/www\.vinted\.fr\//.test(x.lien)), 'S1d ses cas, la raison LUE (« Mauvaise pointure »), chacun SON lien', JSON.stringify(cas));
        dit((await rougePresent(pg, '[data-ps-bloc="retours"]')).length === 0, 'S1e aucun rouge dans la carte');
        if (CAP) { const z = pg.locator('[data-ps-bloc="retours"]').first(); await z.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(CAP, `stats-retours-${nomCap}.png`) }).catch(() => {}); }
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 200));
        await ctx.close();
      } catch (e) { dit(false, T.nom, String(e.message || e).slice(0, 200)); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ parcours-recherche : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ parcours-recherche : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
