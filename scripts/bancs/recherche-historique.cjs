// ═══════════════════════════════════════════════════════════════════════════
// BANC : LOUPE (ACHETEURS), FRISE D'UN ARTICLE, GESTES EN SÉRIE DU STOCK (11 déc., lot recherche-historique)
//        npm run build && node scripts/bancs/recherche-historique.cjs   (BANC_CAPTURE=dossier : captures à REGARDER ;
//        BANC_DIST=dossier pour un autre build ; BANC_MODES=0,2 pour certaines tailles)
// ═══════════════════════════════════════════════════════════════════════════
// Le VRAI dist/, la base INVENTÉE de parcours-recherche (dépôt public) + des pseudos d'acheteurs inventés et une étagère :
//   L1 la loupe, « acheteuse_inventee » tapé ⇒ le groupe « Acheteurs », UNE ligne, ses 2 ventes ; jamais « acheteuse_inventee2 » ;
//   H1 la frise de N°7 (vendue, versement) ;
//   S1 Stock › Articles › « Choisir » ⇒ 3 cochés, la barre de série (390 : par « ⋯ » › Tout le stock).
// Rouge sur le code d'avant : aucun groupe Acheteurs, aucun « Choisir » dans le Stock.
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4713;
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
const PSEUDO = { '4012345007': 'acheteuse_inventee', '4012345008': 'acheteuse_inventee', '4012345021': 'acheteuse_inventee2' };
const vente = (v) => ({ user_login: PSEUDO[v[1]] || 'autre_personne_' + v[1].slice(-2), transaction_id: Number(v[1]), id: Number(v[1]), item_id: Number(v[2]), title: TITRE, price: { amount: '85', currency_code: 'EUR' }, status: v[3], date: iso(ilYa(v[4])), conversation_id: Number(v[5]), photo: null });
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
  await pg.addInitScript((clair) => { try { if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_fiche_vue_temps', 'temps');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} }, !T.sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return j([{ owner: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: opts.main || {} }, S)]);
    if (eq) return j(filtres(u, rows.filter((r) => r.id === eq[1])).map((r) => projette(r, S)));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(filtres(u, rows.filter((r) => ids.includes(r.id))).map((r) => projette(r, S))); }
    const ou = /[?&]or=\(([^&]*)\)/.exec(u);
    if (ou && /id\.like\./.test(ou[1])) { const res = [...ou[1].matchAll(/id\.like\.([^,)]+)/g)].map((m) => likeRe(m[1])); return j(filtres(u, rows.filter((r) => res.some((re) => re.test(r.id)))).map((r) => projette(r, S))); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) return j(filtres(u, rows.filter((r) => likeRe(lk[1]).test(r.id))).map((r) => projette(r, S)));
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r2.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab, repere, ms = 1500) => {
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  if (repere) await pg.waitForFunction((r) => document.querySelector(r) || /pas pu s'afficher/.test(document.body.innerText), repere, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(ms);
};
// La loupe s'ouvre par son événement ; sur une machine chargée l'écouteur peut ne pas être encore posé : l'événement est redit
// toutes les 3 s tant que le champ n'est pas visible (2 min au plus).
const ouvrirLoupe = async (pg) => {
  for (let i = 0; i < 40; i++) {
    await pg.evaluate(() => { try { window.dispatchEvent(new Event('vrm:recherche-ouvrir')); } catch (_) {} });
    if (await pg.waitForSelector('input[data-recherche-champ]', { state: 'visible', timeout: 3000 }).then(() => true).catch(() => false)) return;
  }
  throw new Error('la loupe ne s’ouvre pas');
};
// MUTATION=colonne | pastille | lettre : remet le défaut d'avant (preuve que H2 / S1d savent rougir), sur le build courant.
const MUTATIONS = { colonne: '@layer vrm-v3{:root:root body .n-v4a-g{grid-template-columns:none!important}}',   // même couche que v4-annonces.css (un !important hors couche y perd)
  pastille: ':root:root[data-serie-ouverte] body .n-v4-pastille{bottom:24px!important}',
  lettre: '@layer vrm-v3{:root:root body .n-v4a-site{display:block!important;white-space:nowrap!important}}' };   // la règle d'Argent non bornée
const sansAnim = (pg) => pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' + (MUTATIONS[process.env.MUTATION] || '') }).catch(() => {});
const MODES = [
  { nom: '1512 clair', vp: { width: 1512, height: 950 }, sombre: false },
  { nom: '1512 sombre', vp: { width: 1512, height: 950 }, sombre: true },
  { nom: '390 clair', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: false },
  { nom: '390 sombre', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre: true },
];
// Une étagère : les N°1 à 12 rangés (sauf 7 et 8, vendues), les autres « à ranger ».
const SLOTS = {}; for (let k = 1; k <= 12; k++) if (k !== 7 && k !== 8) SLOTS[String(k)] = { m: 'mA', i: k - 1 };
const MAIN0 = { vinted_regime: 'micro', vinted_annonce_numeros: FICHES, vinted_used_numeros: Object.values(FICHES).map((f) => f.numero),
  vrm_meubles: [{ id: 'mA', name: 'Étagère A', cols: 6, rows: 2, type: 'etagere' }], vrm_slots: SLOTS, vrm_je_vends: { choix: 'sneakers' } };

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
        // ── L1 : la loupe, un pseudo EXACT ⇒ le groupe « Acheteurs », une ligne pour CE pseudo (2 ventes), jamais le pseudo voisin ──
        await aller(pg, 'journee', null, 2500);
        await ouvrirLoupe(pg);
        await pg.waitForFunction(() => { const p = document.querySelector('[data-recherche-panneau]'); return !p || p.getAttribute('data-recherche-pret') === '1'; }, null, { timeout: 45000 }).catch(() => {});
        await pg.locator('input[data-recherche-champ]').filter({ visible: true }).first().fill('acheteuse_inventee');
        await pg.waitForFunction(() => /Acheteurs/.test((document.querySelector('[data-recherche-panneau]') || document.body).innerText), null, { timeout: 20000 }).catch(() => {});
        await sansAnim(pg); await pg.waitForTimeout(800);
        const l1 = await pg.evaluate(() => { const z = document.querySelector('[data-recherche-panneau]') || document.body; const t = z.innerText.replace(/[  ]/g, ' ');
          const i = t.indexOf('Acheteurs'); return { groupe: i >= 0, bloc: i >= 0 ? t.slice(i, i + 200) : t.slice(0, 300) }; });
        dit(l1.groupe && /acheteuse_inventee/.test(l1.bloc) && /2 ventes/.test(l1.bloc), 'L1 « acheteuse_inventee » ⇒ le groupe Acheteurs, ses 2 ventes', JSON.stringify(l1));
        dit(!/acheteuse_inventee2/.test(l1.bloc), 'L1b le pseudo voisin (acheteuse_inventee2) n’est pas ce client', l1.bloc);
        if (CAP) await pg.screenshot({ path: path.join(CAP, `loupe-acheteur-${nomCap}.png`) }).catch(() => {});
        // ── H1 : la frise de la fiche N°7 (déjà couverte par parcours-recherche ; ici capturée) ──
        await aller(pg, 'journee', null, 1500);
        await ouvrirLoupe(pg);
        await pg.waitForFunction(() => { const p = document.querySelector('[data-recherche-panneau]'); return !p || p.getAttribute('data-recherche-pret') === '1'; }, null, { timeout: 45000 }).catch(() => {});
        await pg.evaluate(() => { const el = [...document.querySelectorAll('input[data-recherche-champ]')].find((x) => x.getClientRects().length); el.focus(); const dt = new DataTransfer(); dt.setData('text/plain', '7');
          el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
        await pg.waitForSelector('[data-fd-tout-voir]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        { const tv = pg.locator('[data-fd-tout-voir][aria-expanded="false"]').first(); if (await tv.count()) await tv.click().catch(() => {}); }
        await pg.waitForSelector('[data-ligne-temps="7"]', { timeout: 30000 }).catch(() => {});
        await sansAnim(pg); await pg.waitForTimeout(1200);
        const h1 = await pg.evaluate(() => { const z = document.querySelector('[data-ligne-temps="7"]'); return z ? [...z.querySelectorAll('[data-lt-quoi]')].map((e) => e.getAttribute('data-lt-quoi')) : null; });
        // ⚠️ Au téléphone, la fiche v4 ne déplie pas la ligne de temps sous « Tout voir » (constat du 11 déc., hors de ce lot) : H1 à 1512 seulement.
        if (!T.isMobile) dit(!!h1 && h1.includes('vendue') && h1.includes('versement'), 'H1 la frise de N°7 : vendue, versement', JSON.stringify(h1));
        // H2 — chaque rangée « site · compte » de la fiche tient DANS sa carte : un nom de compte long se coupe par « … » (rouge
        // avant : à 390, « Vinted · atelier_sneakers_paris_officiel » poussait l'état hors de la carte).
        const h2 = await pg.evaluate(() => [...document.querySelectorAll('[data-fiche-site]')].filter((r) => r.getClientRects().length).map((r) => {
          const g = r.closest('.n-v4a-g') || r.parentElement; const a = r.getBoundingClientRect(), c = g.getBoundingClientRect();
          const t = r.querySelector('.n-v4a-t'), v = r.querySelector('.n-v4a-val'); const vr = v ? v.getBoundingClientRect() : null;
          return { site: r.getAttribute('data-fiche-site'), deborde: Math.round(a.right - c.right), valDehors: vr ? Math.round(vr.right - c.right) : 0, coupe: t ? t.scrollWidth > t.clientWidth : false }; }));
        // H3 — la lettre d'un site sans compte (« L », « e ») est CENTRÉE dans son carré (rouge avant : collée en haut à gauche).
        const h3 = await pg.evaluate(() => [...document.querySelectorAll('[data-fiche-site] .n-v4a-site')].filter((e) => e.getClientRects().length && e.textContent.trim()).map((e) => {
          const b = e.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect(); const cs = getComputedStyle(e);
          return { l: e.textContent.trim(), dx: Math.round(((t.left + t.right) / 2 - (b.left + b.right) / 2) * 10) / 10, dy: Math.round(((t.top + t.bottom) / 2 - (b.top + b.bottom) / 2) * 10) / 10,
            boite: [Math.round(b.width), Math.round(b.height)], display: cs.display, place: cs.placeItems || (cs.alignItems + ' ' + cs.justifyItems), ta: cs.textAlign }; }));
        if (h3.length) dit(h3.every((x) => Math.abs(x.dx) <= 2 && Math.abs(x.dy) <= 2 && x.boite[0] >= 28 && x.boite[1] >= 28), 'H3 les lettres des sites (L, e) sont centrées dans leur carré', JSON.stringify(h3));
        else if (T.isMobile) dit(false, 'H3 les lettres des sites sont rendues', 'aucune .n-v4a-site dans la fiche');   // à 1512 la fiche montre un tableau, sans carré à lettre
        if (h2.length) dit(h2.every((x) => x.deborde <= 1 && x.valDehors <= 1) && (!T.isMobile || h2.some((x) => x.coupe)), 'H2 les rangées « site · compte » tiennent dans leur carte (le nom long finit par « … »)', JSON.stringify(h2));
        else if (T.isMobile) dit(false, 'H2 les rangées « site · compte » de la fiche sont rendues', 'aucune [data-fiche-site]');
        if (CAP) { const f = pg.locator('[data-ligne-temps="7"]').first(); await f.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(CAP, `frise-${nomCap}.png`) }).catch(() => {}); }
        // ── S1 : Stock › Articles › Choisir ⇒ trois articles cochés, la barre de série ; « Déplacer » compte 3/3 ──
        await aller(pg, 'garage', null, 3000);
        if (T.isMobile) {
          await pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'garage' }, cancelable: true })); } catch (_) {} });
          await pg.waitForSelector('[data-v4st-vers-liste]', { timeout: 15000 }).catch(() => {});
          await pg.locator('[data-v4st-vers-liste]').first().click().catch(() => {});
          await pg.waitForTimeout(1500);
        }
        // La machine du banc peut être lente : le segment « Articles » est retouché tant que « Choisir » n'est pas là (3 fois au plus).
        for (let essai = 0; essai < 3 && !(await pg.locator('[data-rh-stock-choisir]').count()); essai++) {
          await pg.waitForSelector('[data-sr-segment] [role="radio"]', { state: 'visible', timeout: 60000 }).catch(() => {});
          const radio = pg.locator('[data-sr-segment] [role="radio"]').filter({ visible: true }).last();
          if (await radio.count()) await radio.click().catch(() => {});
          await pg.waitForSelector('[data-rh-stock-choisir]', { timeout: 30000 }).catch(() => {});
        }
        const nChoisir = await pg.evaluate(() => { const e = document.querySelector('[data-rh-stock-choisir]'); return e ? e.getAttribute('data-rh-stock-choisir') : null; });
        dit(!!nChoisir && Number(nChoisir) >= 3, 'S1 « Choisir » sur les articles du Stock', nChoisir);
        await pg.locator('[data-rh-stock-choisir]').first().click().catch(() => {});
        await pg.waitForTimeout(600);
        const cases = pg.locator('.n-rangee-case input[type="checkbox"]:not([disabled])').filter({ visible: true });
        for (let i = 0; i < 3 && i < await cases.count(); i++) { await cases.nth(i).click().catch(() => {}); await pg.waitForTimeout(150); }
        await sansAnim(pg); await pg.waitForTimeout(700);
        const s1 = await pg.evaluate(() => { const bar = document.querySelector('[data-v2-serie]'); return bar ? { n: bar.getAttribute('data-serie-n'), total: bar.getAttribute('data-serie-total'), principal: (bar.querySelector('[data-serie-principal]') || {}).getAttribute ? bar.querySelector('[data-serie-principal]').getAttribute('data-serie-portee') : null, t: bar.innerText.replace(/\s+/g, ' ') } : null; });
        dit(!!s1 && s1.n === '3', 'S1b trois articles cochés, la barre le dit', JSON.stringify(s1));
        // La barre se VOIT : le point au centre de la barre lui appartient (rouge sur la 1re version : au téléphone, sous la feuille).
        const vue = await pg.evaluate(() => { const bar = document.querySelector('[data-v2-serie]'); if (!bar) return null; const r = bar.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2; const el = document.elementFromPoint(x, y);
          const chemin = (n) => { const out = []; for (let e = n; e && out.length < 6; e = e.parentElement) out.push((e.tagName || '').toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')); return out.join('<'); };
          return { dessus: !!(el && bar.contains(el)), dansEcran: r.bottom <= innerHeight + 1 && r.top >= 0, r: [Math.round(r.top), Math.round(r.bottom)], n: document.querySelectorAll('[data-v2-serie]').length, barre: chemin(bar), dessusEst: chemin(el) }; });
        dit(!!vue && vue.dessus && vue.dansEcran, 'S1c la barre de série est visible, au-dessus de tout', JSON.stringify(vue));
        // S1d — la pastille « N changements en attente » (les écritures du banc restent en file) ne se pose JAMAIS sur la barre de
        // série : elle monte au-dessus d'elle (rouge avant, à 1512). Absente ⇒ rouge : le contrôle ne mesurerait rien.
        // Les écritures du banc restent en file (réponse vide) : la pastille arrive au bout de quelques secondes — on l'attend.
        await pg.waitForSelector('[data-file-envoi]', { timeout: 60000 }).catch(() => {});
        await sansAnim(pg); await pg.waitForTimeout(400);
        const s1d = await pg.evaluate(() => { const p = document.querySelector('[data-file-envoi]'), bar = document.querySelector('[data-v2-serie]'); if (!p || !bar) return { p: !!p, bar: !!bar };
          const a = p.getBoundingClientRect(), b = bar.getBoundingClientRect(); const croise = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          return { p: true, bar: true, croise, pastille: [Math.round(a.top), Math.round(a.bottom)], barre: [Math.round(b.top), Math.round(b.bottom)] }; });
        dit(s1d.p && s1d.bar && !s1d.croise, 'S1d la pastille « changements en attente » ne recouvre pas la barre de série', JSON.stringify(s1d));
        if (CAP) await pg.screenshot({ path: path.join(CAP, `stock-serie-${nomCap}.png`) }).catch(() => {});
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 200));
        await ctx.close();
      } catch (e) { dit(false, T.nom, String(e.message || e).slice(0, 200)); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ recherche-historique : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ recherche-historique : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
