// Banc : UN POINT = UNE CARTE, MÊME QUAND SES E-MAILS L'ÉCRIVENT AUTREMENT (19 déc. : le même casier en deux cartes, sous
// deux noms, avec le même code ; et deux colis du même casier en deux cartes). Achats → À retirer (la carte par point).
// Base INVENTÉE (dépôt public : aucun nom, code, n° ni adresse réels), à la FORME des lignes rangées (`email_track_*`,
// `transp_*`), le squelette de scripts/bancs/retraits-suivi.cjs :
//   A — UN colis Vinted Go, DEUX e-mails, chacun sous SON n° : la consigne (VGS…, « Consigne Vinted Go, <Enseigne>,
//       <lieu-dit> », code, sans titre) et Vinted (16 chiffres, « <lieu-dit>, <Ville>, <CP> », le même code, le titre de
//       l'article) ; le suivi Vinted Go de CHACUN des deux n° au MÊME identifiant de point. Avant : deux cartes
//       (« Épicerie Test » et « Le Hameau »), le même code deux fois.
//   B — DEUX colis Chronopost du même casier : l'un nommé par sa seule rue, l'autre par « Consigne Pickup <Enseigne> » ; le
//       suivi Chronopost de CHACUN nomme le même casier, même code postal. Avant : deux cartes.
//   Témoin : un colis d'un AUTRE point, rien en commun ⇒ sa carte à lui.
// Jugé sur les data-* RENDUS (`data-relais-point` de chaque ligne, `data-code-retrait`). 390 tactile sombre + clair, 1512.
// BANC_PORT, SHOTS=<dossier>, DIST=<build>, JR_VUES=390-sombre,…
require('./_porte-banc.cjs');
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { lancer, estWebkit } = require('./_navigateur.cjs');
const PW_NAV = { chromium, webkit: (() => { try { return require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')).webkit; } catch (_) { return require('playwright').webkit; } })() };
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 12171);
const SHOTS = process.env.SHOTS || '';
const VUES = process.env.JR_VUES ? process.env.JR_VUES.split(',') : null;
const maintenant = new Date('2026-12-18T15:00:00Z');
const MS = maintenant.getTime();
const iso = (t) => new Date(t).toISOString();
const Z = (s) => `2026-${s}:00.000Z`;
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const cap = iso(MS - 3600e3);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };

const VGS = 'VGS0000000000071', NV = '1790000000000071', CH1 = 'XW000000071TS', CH2 = 'XW000000072TS', TEMOIN = '1790000000000072';
const ligne = (carrier, suivi, o) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Au point relais', subject: `Colis ${suivi} (banc)`, code2: null, qrB64: null, qrUrl: null, qrType: null, consigne: false, account: 'compte_a', artTitle: null, limite: '2026-12-23', ...o } });
const transp = (carrier, suivi, o) => ({ id: `transp_${carrier}_${suivi}`, data: { v: 1, rev: 1, carrier, suivi, etat: 'disponible', fini: false, detail: null, etatAt: Z('12-18T11:00'), libelle: 'Disponible (banc)', lieuNom: '', lieuVille: '', lieuCp: '', lieuRue: '', pointId: '', limite: '2026-12-23', limiteSure: false, lu: Z('12-18T14:00'), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, ...o } });
const LIGNES = [
  { id: 'main', data: { vrm_ville: 'Villetest' } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: cap, payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: cap, payload: { my_orders: [] } } },
  // A — la consigne Vinted Go (VGS…) et l'e-mail de Vinted (n° Vinted) du MÊME colis.
  ligne('vinted', VGS, { code: 'K71001', lieu: 'Consigne Vinted Go, Épicerie Test, Le Hameau', consigne: true, qrUrl: 'http://p.vintedgo.example/public/v1/qr_codes/banc?email_code=X', emailAt: Z('12-18T11:53'), receivedAt: Z('12-18T11:53'), arriveLe: Z('12-18T11:00') }),
  ligne('vinted', NV, { code: 'K71001', lieu: 'Le Hameau, Villetest-sur-Mer, 99001', artTitle: 'Baskets Banc 42', emailAt: Z('12-18T11:38'), receivedAt: Z('12-18T11:38'), arriveLe: Z('12-18T11:00') }),
  transp('vinted', VGS, { lieuVille: 'Villetest-sur-Mer', pointId: '900071' }),
  transp('vinted', NV, { lieuVille: 'Villetest-sur-Mer', pointId: '900071' }),
  // B — deux colis Chronopost du même casier, l'un nommé par sa seule rue.
  ligne('chronopost', CH1, { code: '771001', lieu: 'RUE DES ESSAIS, VILLETEST, 99002', consigne: true, artTitle: 'Pull Banc', emailAt: Z('12-18T12:09'), receivedAt: Z('12-18T12:09'), arriveLe: Z('12-18T12:00') }),
  ligne('chronopost', CH2, { code: '771002', lieu: 'Consigne Pickup Marché Test, RUE DES ESSAIS, 99002 VILLETEST', consigne: true, emailAt: Z('12-18T10:47'), receivedAt: Z('12-18T10:47'), arriveLe: Z('12-18T10:40') }),
  transp('chronopost', CH1, { lieuNom: 'CONSIGNE PICKUP MARCHE TEST', lieuCp: '99002', lieuVille: 'VILLETEST' }),
  transp('chronopost', CH2, { lieuNom: 'CONSIGNE PICKUP MARCHE TEST', lieuCp: '99002', lieuVille: 'VILLETEST' }),
  // Témoin : un autre point, rien en commun.
  ligne('vinted', TEMOIN, { code: 'K72002', lieu: 'Tabac Témoin, 5 Rue Autre, 99003 Autreville', artTitle: 'Sweat Banc', emailAt: Z('12-18T13:00'), receivedAt: Z('12-18T13:00'), arriveLe: Z('12-18T12:50') }),
];

// ── Le serveur et la base (PostgREST minimal : projection, id eq/like/in, is.null) ──
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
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
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
const ouvrir = async (b, vp, sombre, tab) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
    // (4 déc., A2) Achats s'ouvre sur sa vitrine ; la section « À retirer » jugée ici vit dans « Tableau détaillé ».
    localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_tel_v3', '1'); localStorage.setItem('vrm_achats_vue_tel_v4', '1'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    // (12 nov.) le géocodage de l'app retombe sur Nominatim quand l'API Adresse ne trouve rien : servi vide aussi (garde réseau).
    if (/nominatim\.openstreetmap\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data && r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => ((r.data || {})[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lks = [...u.matchAll(/[?&]id=like\.([^&]*)/g)];
    if (lks.length) { const res = lks.map((lk) => new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$')); return j(LIGNES.filter((r) => res.every((re) => re.test(r.id)) && passe(r)).map(forme)); }
    const ors = /[?&]or=\(([^&]*)\)/.exec(u);
    if (ors) { const pats = [...ors[1].matchAll(/id\.like\.([^,)]*)/g)].map((m) => new RegExp('^' + m[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$')); if (pats.length) return j(LIGNES.filter((r) => pats.some((re) => re.test(r.id)) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
};


// ── Ce que l'écran montre : chaque ligne « à retirer », son point, son code ─────────────────────────────────────────────
const lireEcran = (pg) => pg.evaluate(() => {
  for (const d of document.querySelectorAll('details[data-rp-section]')) d.open = true;
  const pub = JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null');
  const lignes = [...document.querySelectorAll('.vrm-rpf [data-cc-carte]')].map((l) => {
    const pt = l.closest('[data-relais-point],[data-relais-point-suite]');
    return { cle: l.getAttribute('data-cc-carte'), point: pt ? (pt.getAttribute('data-relais-point') || pt.getAttribute('data-relais-point-suite')) : '',
      code: String(((l.querySelector('[data-code-retrait]') || { getAttribute: () => '' }).getAttribute('data-code-retrait')) || '').replace(/\s+/g, ''), texte: l.innerText.replace(/\s+/g, ' ').slice(0, 200) };
  });
  const noms = Object.fromEntries([...document.querySelectorAll('[data-relais-point]')].map((p) => [p.getAttribute('data-relais-point'), ((p.querySelector('.vrm-rpf-nom') || {}).textContent || '').trim()]));
  return { pub, lignes, noms };
});

(async () => {
  srv.listen(PORT);
  const b = await lancer(PW_NAV, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch((e) => { if (estWebkit) throw e; return chromium.launch(); });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 390, height: 844 }, false, '390-clair'], [{ width: 1512, height: 982 }, false, '1512-clair']]) {
      if (VUES && !VUES.includes(nom)) continue;
      console.log(`\n— Achats → À retirer, un point = une carte · ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre, 'cat_bord');
      await essaie('retirer', async () => {
        await pg.locator('[data-colis-section]').first().waitFor({ timeout: 40000 });
        await pg.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null'); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=retraits' }))); await pg.locator('[data-colis-section="achats"]').first().waitFor({ timeout: 30000 });
        await pg.waitForTimeout(2500);
        const m = await lireEcran(pg);
        const J = (o) => JSON.stringify(o);
        const vue = J(m.lignes.map((l) => [m.noms[l.point] || l.point, l.code]));
        const a = m.lignes.filter((l) => l.code === 'K71001');
        dit(a.length === 1, 'A le colis Vinted Go vu par deux e-mails (deux n°, le même code) = UNE ligne', vue);
        const ptA = a[0] ? a[0].point : '';
        dit(!!ptA && /Épicerie Test/.test(m.noms[ptA] || ''), 'A sa carte porte le nom de l’enseigne', J(m.noms));
        dit(!Object.values(m.noms).some((n) => /^Le Hameau/i.test(n)), 'A plus de carte « Le Hameau » à part', J(m.noms));
        dit(!!a[0] && /Baskets Banc 42/.test(a[0].texte), 'A la ligne porte le nom de l’article (de l’e-mail de Vinted)', a[0] && a[0].texte);
        const bL = m.lignes.filter((l) => l.code === '771001' || l.code === '771002');
        dit(bL.length === 2 && new Set(bL.map((l) => l.point)).size === 1, 'B les deux colis du même casier = UNE carte, deux lignes', vue);
        dit(!Object.values(m.noms).some((n) => /^Rue des Essais/i.test(n)), 'B plus de carte nommée par sa rue', J(m.noms));
        const t = m.lignes.filter((l) => l.code === 'K72002');
        dit(t.length === 1 && t[0].point && t[0].point !== ptA && !bL.some((l) => l.point === t[0].point), 'le témoin (autre point, rien en commun) garde sa carte', vue);
        dit(Object.keys(m.noms).length === 3, 'trois points, trois cartes', J(m.noms));
        const pub = m.pub ? J([...(m.pub.colis || []), ...(m.pub.verif || [])]) : '';
        dit(!!m.pub && m.pub.total === 4 && !(pub.includes(VGS) && pub.includes(NV)), 'le compte publié (Ma journée, widget) : 4 colis, jamais celui-là deux fois', J(m.pub && { total: m.pub.total }));
        if (SHOTS) {
          await pg.evaluate((p) => { const e = document.querySelector(`[data-relais-point="${p}"]`); if (e) { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -140); for (const s of document.querySelectorAll('*')) { if (s.scrollHeight > s.clientHeight + 4 && s.contains(e) && getComputedStyle(s).overflowY !== 'visible') s.scrollTop -= 140; } } }, ptA); await pg.waitForTimeout(300);
          await pg.screenshot({ path: path.join(SHOTS, `retrait-meme-point-${nom}.png`) });
        }
      });
      dit(!errs.length, 'aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
