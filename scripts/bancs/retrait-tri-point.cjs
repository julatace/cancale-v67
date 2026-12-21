// ═══════════════════════════════════════════════════════════
//  Banc : LES CODES DE RETRAIT RANGÉS PAR POINT RELAIS, PUIS PAR TRANSPORTEUR (7 déc., Julien : « Pour les codes de retrait, tri
//  quand même, par point de relais s'il te plaît et par transporteur »).
//  Données SYNTHÉTIQUES (dépôt public : aucun n°, code ni adresse réels). L'écran SERVI (dist), 390 tactile et 1512, clair et sombre,
//  sur les DEUX listes de codes d'Achats : la vitrine (défaut) et « Tableau détaillé » (rangées longues, `RetraitsPoints`).
//  `VUES=vitrine,tableau`. (La colonne « À retirer » de l'écran Colis n'existe plus qu'au DOM d'échafaudage des bancs.) Exige :
//   T0 la règle pure (src/retraitsVue.js) : points par nom (sans accents ni casse), point inconnu en dernier ; transporteurs par nom,
//      pas dit en dernier ; plus récent d'abord ; aucun colis écarté ni fusionné ; `trierCodesParPoint` (mode relais) idem ;
//   T1 l'ordre des CODES à l'écran : Boulangerie · Super U (Chronopost puis Mondial Relay) · Tabac · point inconnu — jugé sur les
//      codes rendus (data-*), pas sur un libellé ; « le plus pressé d'abord » (l'ordre d'avant) le met à l'envers ;
//   T2 chaque code une fois, aucun caché (5 colis, 5 codes) ;
//   T3 un en-tête par point (le point inconnu en dernier, « Point relais inconnu », jamais caché) et, dedans, un en-tête par
//      transporteur (Super U en a deux) ;
//      « Colis {transporteur} » (titre de repli) dit le transporteur du colis, jamais celui du point ;
//   T4 rien ne déborde ; aucune erreur.
//  `BANC_DIST=<dist d'avant>` : rouge (T1, T3).
// ═══════════════════════════════════════════════════════════
const path = require('path');
let chromium, PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
({ chromium } = PW);
// (6 nov., filet 6) `NAVIGATEUR=webkit` : le moteur de Safari (_navigateur.cjs).
const { lancer, estWebkit } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4471);
const maintenant = new Date(2026, 10, 3, 10, 19, 0);
const MS = maintenant.getTime(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j) => iso(MS - j * J), dans = (j) => iso(MS + j * J);
// Une date limite rangée a la forme d'un JOUR (« 2026-11-07 », la forme réelle des lignes).
const jourDans = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) },
  { id: 2, vinted_user_id: '222', login: 'compte_b', domain: 'www.vinted.fr', updated_at: iso(MS) },
];
const cap = iso(MS);
const url = (k) => `https://images1.vinted.net/t/b${k}/f800/x${k}.jpeg?s=x`;
const achat = (id, titre, statut, k, extra = {}) => ({ transaction_id: id, conversation_id: 7000 + id % 1000, title: titre, price: { amount: '40', currency_code: 'EUR' }, status: statut, date: ilYa(5), photo: { url: url(k) }, ...extra });
const SHOTS = process.env.SHOTS || '';
// Trois points nommés + un colis dont le point n'est pas lu. Les échéances sont posées pour que « le plus pressé d'abord » (l'ordre
// d'avant) donne Tabac, Super U, Boulangerie : l'ordre alphabétique attendu est l'INVERSE.
const TABAC = 'TABAC DU PORT, 3 Quai Gambetta, 35260 Cancale';
const SUPERU = 'SUPER U ACCUEIL, 2 Avenue de la Mer, 35260 Cancale';
const BOUL = 'BOULANGERIE ARTHUR, 8 Rue Georges Clemenceau, 35400 Saint-Malo';
const AU_RELAIS = 'Colis déposé en point relais';
// Un achat Vinted au point (code lu par l'extension) : Achats s'ouvre alors sur ses listes (vitrine, tableau détaillé).
const ACHATS_A = [achat(9601, 'Chemise lin bleue taille M', AU_RELAIS, 9, { transaction_user_status: 'needs_action' }),
  achat(9602, 'Pull marin écru taille L', 'Commande finalisée', 10, { transaction_user_status: 'completed' }),
  achat(9603, 'Baskets cuir blanches 42', 'Commande finalisée', 11, { transaction_user_status: 'completed' })];
const RELAIS = { 9601: { code: '466006', lieu: BOUL, transporteur: 'vinted', at: ilYa(0) } };
const track = (carrier, suivi, code, lieu, extra = {}) => ({ id: `email_track_${carrier}_${suivi}`, data: Object.assign({ type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${suivi} est disponible`, receivedAt: ilYa(1), emailAt: ilYa(1), arriveLe: ilYa(1), code, lieu, limite: jourDans(5), consigne: false, account: 'compte_a' }, extra) });
const TRACKS = [
  track('mondialrelay', '81110001', '411001', TABAC, { limite: jourDans(1), arriveLe: ilYa(0.2), receivedAt: ilYa(0.2), emailAt: ilYa(0.2) }),
  track('mondialrelay', '81110002', '422002', SUPERU, { limite: jourDans(3), arriveLe: ilYa(0.3), receivedAt: ilYa(0.3), emailAt: ilYa(0.3) }),
  track('chronopost', '09440000003', '433003', SUPERU, { limite: jourDans(4), arriveLe: ilYa(2), receivedAt: ilYa(2), emailAt: ilYa(2) }),
  track('chronopost', '09440000004', '444004', BOUL, { limite: jourDans(6), arriveLe: ilYa(3), receivedAt: ilYa(3), emailAt: ilYa(3) }),
  track('mondialrelay', '81110005', '455005', '', { limite: jourDans(2), arriveLe: ilYa(1), receivedAt: ilYa(1), emailAt: ilYa(1) }),
];
// L'ordre attendu : Boulangerie (Chronopost, puis Vinted Go) · Super U (Chronopost, puis Mondial Relay) · Tabac (Mondial Relay) · point inconnu.
const ATTENDU = ['444004', '466006', '433003', '422002', '411001', '455005'];
const LIGNES = [
  { id: 'main', data: { vrm_ville: 'Cancale' } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: cap, payload: { my_orders: ACHATS_A } } },
  { id: 'harvest_222_orders_purchased', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'panel_colis_relais', data: RELAIS },
  ...TRACKS,
];
// Une image de QR inventée (un damier 21×21, PNG fabriqué ici) pour l'adresse qui répond ; l'autre ne répond jamais.
const zlibQ = require('zlib');
const pngQr = (() => { const n = 21, px = 4, W = n * px; const raw = Buffer.alloc((W + 1) * W); for (let y = 0; y < W; y++) { raw[y * (W + 1)] = 0; for (let x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = ((Math.floor(x / px) * 7 + Math.floor(y / px) * 3) % 5 < 2) ? 0 : 255; }
  const crc = (b) => { let c, t = []; for (let k = 0; k < 256; k++) { c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[k] = c >>> 0; } let r = 0xffffffff; for (const v of b) r = t[(r ^ v) & 0xff] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const ch = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(W, 4); ih[8] = 8; ih[9] = 0; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlibQ.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); })();
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const TEINTES = ['#dfe3e8', '#e8e1d8', '#dfe5dd', '#e6dcdc', '#e2dfe8', '#e8e4d6'];
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${TEINTES[k % 6]}"/><path d="M60 250 C80 190 150 175 190 200 C230 222 285 205 330 232 C352 246 346 282 306 284 L84 284 C62 284 52 268 60 250 Z" fill="rgba(30,34,40,.62)"/><path d="M60 284 L330 284 L326 300 L66 300 Z" fill="rgba(255,255,255,.85)"/><text x="200" y="120" font-size="90" text-anchor="middle" fill="rgba(0,0,0,.35)" font-family="sans-serif">${k}</text></svg>`;
const sacSvg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#efe9df"/><rect x="110" y="150" width="180" height="170" rx="18" fill="${c}"/><path d="M150 150 C150 80 250 80 250 150" stroke="${c}" stroke-width="16" fill="none"/></svg>`;

const ouvrir = async (b, vp, sombre, vue) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s.s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
    // Achats s'ouvre sur sa VITRINE (défaut) ; « tableau » : la liste des points en rangées longues (`RetraitsPoints`).
    if (s.vue) localStorage.setItem('vrm_achats_vue', s.vue); } catch (_) {} }, { s: !!sombre, vue });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    const m = /images1\.vinted\.net\/t\/b(\d+)\//.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(Number(m[1])) });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    // (12 nov.) le géocodage de l'app retombe sur Nominatim quand l'API Adresse ne trouve rien : servi vide aussi (garde réseau).
    if (/nominatim\.openstreetmap\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/\/favicon\.ico$/i.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="4" y="4" width="24" height="24" rx="5" fill="#8e8e93"/></svg>' });
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  // (Playwright prend la DERNIÈRE route posée en premier : celle des QR vient après la garde réseau.)
  await pg.route(/qr\.exemple\.test/, (r) => (r.request().url().includes('09447440008085') ? r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: pngQr }) : r.abort('timedout')));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
};


process.env.BANC_DESIGN_V2 = 'defaut';   // (comme achats-retraits-longue) le design servi par défaut
let pur = null;
(async () => {
  console.log('— T0 la règle pure');
  pur = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'retraitsVue.js')).href);
  const pts = [
    { cle: 'z', nom: 'Super U', ville: 'Cancale', arrives: [{ id: 'a', transporteur: 'mondialrelay', code: '1', arrivee: 3 }, { id: 'b', transporteur: 'chronopost', code: '2', arrivee: 1 }, { id: 'c', transporteur: 'chronopost', code: '3', arrivee: 2 }, { id: 'd', code: '4' }] },
    { cle: '~inconnu', inconnu: true, nom: '', arrives: [{ id: 'e', transporteur: 'vinted', code: '5' }] },
    { cle: 'e', nom: 'Épicerie', ville: 'Dol', arrives: [{ id: 'f', transporteur: 'vinted', code: '6', aVerifier: true, raisonCode: 'delai_depasse' }] },
    { cle: 'r', nom: 'Rien', arrives: [{ id: 'g', redirige: true, code: '7' }] },
  ];
  const nomT = (k) => ({ chronopost: 'Chronopost', mondialrelay: 'Mondial Relay', vinted: 'Vinted Go' })[k] || '';
  const g = pur.grouperParPointTransporteur(pts, { nomTransporteur: nomT });
  const forme = g.map((x) => [x.p.cle, x.inconnu, x.transporteurs.map((t) => [t.transp, t.colis.map((c) => c.id).join('')])]);
  dit(JSON.stringify(forme) === JSON.stringify([['e', false, [['vinted', 'f']]], ['z', false, [['chronopost', 'cb'], ['mondialrelay', 'a'], ['', 'd']]], ['~inconnu', true, [['vinted', 'e']]]]),
    'T0 points par nom (É = E), inconnu en dernier ; transporteurs par nom, pas dit en dernier ; plus récent d\'abord ; « à vérifier » gardé, réacheminé hors liste', JSON.stringify(forme));
  const plat = pur.trierCodesParPoint([{ k: 1, lieu: 'Tabac', transporteur: 'mondialrelay' }, { k: 2, lieu: '' }, { k: 3, lieu: 'super u', transporteur: 'mondialrelay' }, { k: 4, lieu: 'Super U', transporteur: 'chronopost' }, { k: 5, lieu: 'Boulangerie' }]);
  dit(plat.map((x) => x.k).join('') === '54312', 'T0 mode relais : par lieu, puis transporteur, lieu pas lu en dernier', plat.map((x) => x.k).join(''));
  const b = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch((e) => { if (estWebkit) throw e; return chromium.launch(); });
  try {
    for (const vue of (process.env.VUES || 'vitrine,tableau').split(',')) for (const [vp, sombre, nom0] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre']]) {
      const nom = vue + '-' + nom0;
      console.log(`\n— ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre, vue === 'tableau' ? 'tableau' : '');
      await essaie(nom, async () => {
        await pg.waitForTimeout(5000);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })));
        const SEL = { vitrine: '[data-av-rangee]', tableau: '[data-rp-longue-ligne]' };
        const sel = SEL[vue];
        // (8 déc. soir, la maquette v3) Au téléphone, les codes de la vitrine sont sur la page « À retirer » : un toucher sur SA tuile.
        if (vue === 'vitrine' && vp.width < 700) {
          // (10 déc., trois états) les colis à retirer sont en tête de la case « En cours »
          await pg.waitForSelector('[data-av-pastille="retirer"]', { timeout: 30000 }).catch(() => {});
          await pg.locator('[data-av-pastille="retirer"]').first().click({ timeout: 10000 }).catch(() => {});
          await pg.waitForSelector('[data-av][data-av3-page="retirer"]', { timeout: 10000 }).catch(() => {});
        }
        // Tous les colis lus (l'achat Vinted arrive après les e-mails), puis deux relevés identiques de suite (rendu stable).
        await pg.waitForFunction(({ s, n }) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).length >= n, { s: sel, n: ATTENDU.length }, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2000);
        const r = await pg.evaluate(({ v, sel }) => {
          const vis = (e) => !!e && e.getClientRects().length > 0;
          const lignes = [...document.querySelectorAll(sel)].filter(vis);
          const codeDe = (l) => (v === 'vitrine' ? l.getAttribute('data-av-rangee-code') : l.getAttribute('data-rp-code'));
          const codes = lignes.map((l) => String(codeDe(l) || '').replace(/\s+/g, ''));
          const A = { vitrine: ['[data-av-point]', 'data-av-point-nom', 'data-av-point-inconnu', '[data-av-transp]', 'data-av-transp'], tableau: ['[data-rp-tri-point]', 'data-rp-tri-point-nom', 'data-rp-tri-inconnu', '[data-rp-tri-transp]', 'data-rp-tri-transp'] }[v];
          const groupes = [...document.querySelectorAll(A[0])].filter(vis).map((s) => ({
            nom: s.getAttribute(A[1]), inconnu: s.getAttribute(A[2]) === '1',
            transp: [...s.querySelectorAll(A[3])].map((t) => t.getAttribute(A[4])),
            titre: ((s.querySelector('h3') || {}).textContent || '').trim(), sousTitres: [...s.querySelectorAll('h4')].map((h) => h.textContent.trim()) }));
          // Le titre de repli « Colis {transporteur} » d'une rangée dit SON transporteur (celui de son sous-groupe), jamais celui du point.
          const NOMS = { chronopost: 'Chronopost', mondialrelay: 'Mondial Relay', vinted: 'Vinted Go' };
          const titresFaux = !A ? [] : lignes.map((l) => { const g = l.closest(A[3]); const t = g ? g.getAttribute(A[4]) : ''; const titre = ((l.querySelector(v === 'vitrine' ? '[data-av-titre]' : '[data-rp-titre]') || {}).textContent || '').trim();
            const m = /^Colis (Chronopost|Mondial Relay|Vinted Go)/.exec(titre); return m && NOMS[t] && m[1] !== NOMS[t] ? { titre, t } : null; }).filter(Boolean);
          return { codes, groupes, titresFaux, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
        }, { v: vue, sel });
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const L0 = await pg.$({ vitrine: '[data-av-rangees]', tableau: '[data-rp-longue]' }[vue]); if (L0) await L0.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `tri-${nom}.png`) }); }
        dit(r.codes.join(',') === ATTENDU.join(','), `${nom} : T1 les codes rangés par point (alphabétique), puis transporteur, point inconnu en dernier`, r.codes.join(','));
        dit(r.codes.length === ATTENDU.length && new Set(r.codes).size === r.codes.length && ATTENDU.every((c) => r.codes.includes(c)), `${nom} : T2 chaque code une fois, aucun caché`, r.codes.join(','));
        {
          const noms = r.groupes.map((x) => x.nom);
          const boul = r.groupes.find((x) => /boulangerie/i.test(x.nom || ''));
          const su = r.groupes.find((x) => /super u/i.test(x.nom || ''));
          const dernier = r.groupes[r.groupes.length - 1];
          dit(r.groupes.length === 4 && /boulangerie/i.test(noms[0] || '') && !!su && su.transp.join(',') === 'chronopost,mondialrelay' && su.sousTitres.length === 2 && su.sousTitres.every((t) => t.length > 2)
            && !!boul && boul.transp.length === 2 && boul.transp[0] === 'chronopost'
            && dernier && dernier.inconnu && /inconnu/i.test(dernier.titre) && r.groupes.slice(0, 3).every((x) => !x.inconnu),
            `${nom} : T3 un en-tête par point, un par transporteur dedans ; « Point relais inconnu » en dernier`, JSON.stringify(r.groupes).slice(0, 500));
          dit(!r.titresFaux.length, `${nom} : T3 « Colis {transporteur} » dit le transporteur du colis, pas celui du point`, JSON.stringify(r.titresFaux));
        }
        dit(!r.deborde, `${nom} : T4 rien ne déborde`);
      });
      dit(!errs.length, `${nom} : T4 aucune erreur`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} retrait-tri-point : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
