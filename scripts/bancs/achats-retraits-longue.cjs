// ═══════════════════════════════════════════════════════════
//  Banc : ACHATS → « À RETIRER » EN RANGÉES LONGUES (4 déc., Julien : « enlève les grosses cases avec les colis à retirer en haut,
//  laisse comme dans Toutes : […] à retirer en longueur, tu as le QR code et tout ça sur la longueur »).
//  Données SYNTHÉTIQUES de retirer-scene-julien.cjs (dépôt public : aucun n°, code ni adresse réels). L'écran SERVI (design de
//  production : `vrm_banc_dom_ancien` jamais posé). 390 tactile clair/sombre, 1512 clair/sombre. Exige :
//   L1 aucune grande carte par point (`.n-rp-carte`) : une rangée longue par colis (`.n-rp-longue-ligne`), 7 colis ;
//   L2 chaque rangée : un titre lisible (jamais « n°… » seul), le point (nom · ville ; depuis le 7 déc. en tête de son groupe), le code en bouton ≥ 44 px, « Retiré » ≥ 44 px ;
//   L3 le QR FOURNI est sur la rangée (pixels lus) ; un QR qui ne répond pas ne laisse aucune image cassée ;
//   L4 toucher le code ouvre le comptoir (une feuille) ;
//   L5 rien ne déborde (pas de défilement horizontal) ; aucune erreur.
//  `BANC_DIST=<dist d'avant>` : rouge (les cartes par point).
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
const PORT = Number(process.env.BANC_PORT || 4437);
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
const SUPERU = 'SUPER U ACCUEIL, 2 Avenue de la Mer, 35260 Cancale';
const INTER = 'INTERMARCHE, 10 Rue du Moulin, 35400 Saint-Malo';
const PRESSE = 'MAISON DE LA PRESSE, 4 Place de l’Église, 35260 Cancale';
const AU_RELAIS = 'Colis déposé en point relais';
const track = (carrier, suivi, code, lieu, extra = {}) => ({ id: `email_track_${carrier}_${suivi}`, data: Object.assign({ type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${suivi} est disponible`, receivedAt: ilYa(1), emailAt: ilYa(1), arriveLe: ilYa(1), code, lieu, limite: jourDans(5), consigne: false, account: 'compte_a' }, extra) });
const ACHATS_A = [
  achat(9301, 'Chemise lin bleue taille M', AU_RELAIS, 9, { transaction_user_status: 'needs_action' }),
  achat(9302, 'Pull marin écru taille L', AU_RELAIS, 10, { transaction_user_status: 'needs_action' }),
  achat(9303, 'Baskets cuir blanches 42', AU_RELAIS, 11, { transaction_user_status: 'needs_action' }),
];
const RELAIS = {
  9301: { code: '166386', lieu: SUPERU, transporteur: 'chronopost', at: ilYa(0) },
  9302: { code: null, lieu: SUPERU, transporteur: 'chronopost', at: ilYa(0) },
  9303: { code: null, lieu: SUPERU, transporteur: 'chronopost', at: ilYa(0) },
};
const QR_OK = 'https://qr.exemple.test/pickup/09447440008085.png', QR_KO = 'https://qr.exemple.test/pickup/07294012928553.png';
const TRACKS = [
  track('chronopost', '09447440008085', '620738', SUPERU, { qrUrl: QR_OK, limite: jourDans(3) }),
  track('chronopost', '07294012928553', '723461', SUPERU, { qrUrl: QR_KO, limite: jourDans(3) }),
  ...['84810905', '80459659', '80380675'].map((n, k) => track('mondialrelay', n, String(510000 + k), INTER, { aVerifierTransporteur: 'Retiré puis « changé de plan » : VRM le vérifie chez le transporteur' })),
  track('mondialrelay', '81112222', null, INTER, { status: 'transit', statusLabel: 'En cours de livraison', subject: 'Où vous livrer en cas de point indisponible ?', arriveLe: null }),
  track('mondialrelay', '88943000', '088943', PRESSE),
  track('mondialrelay', '87776666', '777666', PRESSE, { status: 'delivered', statusLabel: 'Colis retiré', retireLe: ilYa(0.5) }),
];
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

const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
    // (4 déc. soir, A2) Achats s'ouvre sur sa VITRINE (une seule version des rangées « à retirer », banc achats-vitrine) ; la liste
    // des points en rangées longues (`RetraitsPoints`, variante « liste », jugée ici) vit dans « Tableau détaillé ».
    localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_tel_v3', '1'); localStorage.setItem('vrm_achats_vue_tel_v4', '1'); } catch (_) {} }, !!sombre);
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

const egalTous = (L, k) => new Set(L.map((l) => l[k])).size === 1 && L[0][k] != null;
process.env.BANC_DESIGN_V2 = 'defaut';
(async () => {
  const b = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch((e) => { if (estWebkit) throw e; return chromium.launch(); });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre']]) {
      console.log(`\n— La scène de Julien · ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie(nom, async () => {
        await pg.waitForTimeout(5000);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })));
        await pg.waitForFunction(() => document.querySelectorAll('.n-rp-longue-ligne, .n-rp-carte').length >= 7, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const r = await pg.evaluate(() => {
          const lignes = [...document.querySelectorAll('.n-rp-longue-ligne')].filter((l) => l.getBoundingClientRect().height > 0);
          const h = (e) => (e ? Math.round(e.getBoundingClientRect().height) : 0);
          return { cartes: document.querySelectorAll('.n-rp-carte').length, n: lignes.length, deborde: document.documentElement.scrollWidth > innerWidth + 1,
            l: lignes.map((l) => ({ titre: (l.querySelector('.n-rp-longue-titre') || {}).textContent || '', lieu: (l.querySelector('[data-rp-longue-lieu]') || {}).textContent || (l.closest('[data-rp-tri-point]') || { getAttribute: () => '' }).getAttribute('data-rp-tri-point-nom') || '',   // (7 déc.) le point est dit en tête de SON groupe
              code: l.getAttribute('data-rp-code'), hc: h(l.querySelector('[data-rp-longue-code]')), hr: h(l.querySelector('[data-rp-longue-retire]')),
              qr: (() => { const i = l.querySelector('[data-rp-qr] img'); return i ? (i.complete ? i.naturalWidth : -1) : null; })(), qrAbsent: (l.querySelector('[data-rp-qr-absent]') || { getAttribute: () => null }).getAttribute('data-rp-qr-absent') })) };
        });
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const L0 = await pg.$('.n-rp-longue, .n-rp-cartes'); if (L0) await L0.scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(SHOTS, `longue-${nom}.png`) }); }
        dit(r.cartes === 0 && r.n === 7, `${nom} : L1 plus de grandes cartes par point, une rangée longue par colis (7)`, JSON.stringify({ cartes: r.cartes, n: r.n }));
        const malTitre = r.l.filter((x) => !x.titre.trim() || /^n°/.test(x.titre.trim()) || !x.lieu.trim());
        const petits = r.l.filter((x) => (x.code && x.hc < 44) || x.hr < 44);
        dit(r.n > 0 && !malTitre.length && !petits.length, `${nom} : L2 titre lisible, point, code et « Retiré » ≥ 44 px sur chaque rangée`, JSON.stringify({ malTitre, petits }).slice(0, 300));
        const ok620 = r.l.find((x) => x.code === '620738'), ko723 = r.l.find((x) => x.code === '723461');
        dit(!!ok620 && ok620.qr > 16 && !!ko723 && ko723.qr == null && ko723.qrAbsent === 'ko', `${nom} : L3 le QR fourni est sur la rangée ; celui qui ne répond pas ne laisse aucune image cassée`, JSON.stringify({ ok620, ko723 }));
        await pg.locator('.n-rp-longue-ligne[data-rp-code="620738"] [data-rp-longue-code]').first().click().catch(() => {});
        await pg.waitForTimeout(900);
        const feuille = await pg.evaluate(() => [...document.querySelectorAll('[role=dialog],.n-feuille,[aria-modal=true]')].some((e) => e.getBoundingClientRect().height > 100));
        dit(feuille, `${nom} : L4 toucher le code ouvre le comptoir`);
        dit(!r.deborde, `${nom} : L5 rien ne déborde`);
      });
      dit(!errs.length, `${nom} : aucune erreur`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} achats-retraits-longue : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
