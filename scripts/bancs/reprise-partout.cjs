// ════════════════════════════════════════════════════════════════════════════
//  BANC — RECHARGÉE, L'APP REVIENT LÀ OÙ ELLE ÉTAIT, PARTOUT (15 déc. 2026, reprise-partout)
//  Julien : « Si l'application se recharge, ça doit plutôt la rouvrir là où elle a quitté… si on est en train de
//  republier, ça doit remettre ici. Un peu comme pour tous les cas. »
//  La vraie app construite (dist/), données INVENTÉES (dépôt public), AUCUNE extension. 390 tactile sombre et 1512 clair.
//  Pour CHAQUE parcours : on l'ouvre par SON chemin (le toucher ou l'évènement que l'app émet), on RECHARGE à chaque étape,
//  on vérifie qu'on revient au même endroit (même écran, même feuille, même étape) ; fermé ⇒ rechargé ⇒ rien ne revient.
//    S1 le parcours s'ouvre ; S2 RECHARGEMENT ⇒ la même feuille / étape revient ; S3 fermée ⇒ rechargement ⇒ elle ne revient pas ;
//    S4 aucune commande déposée, aucune erreur de page, rien ne déborde.
//  §6.1 : sur origin/main (git archive), S2 est rouge pour chaque parcours (hors fiche, déjà reprise le 14 déc.).
//  PARCOURS=calculette,reglages  pour n'en jouer que certains ; VUES=390-sombre.
// ════════════════════════════════════════════════════════════════════════════
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), zlib = require('zlib');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || (9300 + Math.floor(Math.random() * 500));
const SHOTS = process.env.SHOTS || os.tmpdir();
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const auj = new Date(); const s = Math.floor(auj / 1000);
// Des photos INVENTÉES de taille réelle (600 × 750, texture et forme) : une marque se pose et se relit dessus.
function pngInvente(k) {
  const W = 600, H = 750;
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let q = 0; q < 8; q++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc((W * 3 + 1) * H); let g = 1234 + k * 977;
  const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
  const cx = W * (0.4 + 0.05 * (k % 3)), cy = H * 0.55, r = 180 + 10 * (k % 4), teinte = [[40, 60, 160], [170, 40, 40], [30, 120, 70], [60, 60, 60]][k % 4];
  for (let y = 0; y < H; y++) { brut[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) {
    const o = y * (W * 3 + 1) + 1 + x * 3, dans = ((x - cx) ** 2) / (r * r * 2.2) + ((y - cy) ** 2) / (r * r * 0.45) < 1, semelle = dans && y > cy + r * 0.35;
    const fond = 224 + 14 * Math.sin(x / 41 + k) * Math.cos(y / 33) + (rnd() - 0.5) * 10;
    const c = semelle ? [240, 240, 236] : dans ? teinte.map((v) => v + 30 * Math.sin((x + y) / 7) + (rnd() - 0.5) * 24) : [fond, fond - 2, fond - 6];
    for (let i = 0; i < 3; i++) brut[o + i] = Math.max(0, Math.min(255, Math.round(c[i])));
  } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const IMAGES = Array.from({ length: 6 }, (_, k) => pngInvente(k));
const ann = (id, o) => Object.assign({ id, price: { amount: '79.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 10, favourite_count: 1, nPhotos: 6, descLen: 60, color1: 'Blanc', catalog_id: 1242, created_at_ts: s - 40 * 86400 }, o);
const SIX = Array.from({ length: 6 }, (_, i) => `https://images1.vinted.net/t/r/f800/${i}.jpeg`);
// (1er déc., Julien : « il peut y avoir plus de 6 photos ») 1, 6, 14 et 20 photos (le maximum de Vinted).
const NOMBRES = [1, 6, 14, 20];
const PHOTOS_N = (n, k) => Array.from({ length: n }, (_, i) => `https://images1.vinted.net/t/r/f800/${k * 100 + i}.jpeg`);
const ANN_N = NOMBRES.map((n, k) => ann(9301 + k, { title: `Asics Gel ${n} photos taille 4${k}`, brand_title: 'Asics', photo: PHOTOS_N(n, k + 1)[0], photoCount: n, nPhotos: n }));
const VIEILLE = ann(9210, { title: 'Nike Air Max 90 blanc taille 42', photo: SIX[0], photoCount: 6 });
// La nouvelle annonce : de NOUVEAUX fichiers photo (Vinted renomme chaque envoi) — la même image, une autre adresse.
const NOUVELLE = ann(9290, { title: 'Nike Air Max 90 blanc taille 42', photo: 'https://images1.vinted.net/t/n/f800/0.jpeg', photoCount: 6, created_at_ts: s - 60 });
const JUMELLE = ann(9291, { title: 'Nike Air Max 90 blanc taille 42', photo: 'https://images1.vinted.net/t/j/f800/0.jpeg', photoCount: 6, created_at_ts: s - 50 });
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_principal', domain: 'www.vinted.fr', updated_at: auj.toISOString() }, { id: 2, vinted_user_id: '222', login: 'compte_deux', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const CLE = 'ab'.repeat(32);
const CMD = 'cmd_dist_banc0reprise14';
const etat = { ecrites: new Map(), posts: [], cmd: null, cmdAt: 0, partie: false, lecturesCmd: 0 };
const MAIN = () => ({ vinted_annonce_numeros: { 9210: { numero: '127' }, 9301: { numero: '131' }, 9302: { numero: '132' }, 9303: { numero: '133' }, 9304: { numero: '134' } }, vinted_used_numeros: [127, 131, 132, 133, 134], vrm_num_vinted: { place: 'desc_fin', forme: 'numero' }, vrm_cle_marque: { v: 1, cle: CLE, at: auj.toISOString() } });
const lignes = () => {
  const l = [
    { id: 'main', data: MAIN() },
    { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), payload: { items: etat.partie ? [] : [VIEILLE], pagination: { total_entries: etat.partie ? 0 : 1 } } } },
    { id: 'harvest_222_listings', data: { capturedAt: new Date().toISOString(), payload: { items: [], pagination: { total_entries: 0 } } } },
    { id: 'vinted_item_details', data: { 9210: { description: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', photos: SIX } } },
    { id: 'coffre_111_9210', data: { title: 'Nike Air Max 90 blanc taille 42', desc: 'Air Max 90 portées trois fois, très propres, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: 79, photos: SIX } },
  ];
  // La commande de la file, telle que l'extension l'écrit (son état relu par l'app) : servie seulement quand le banc la pose.
  if (etat.cmd) l.push({ id: CMD, data: { etat: etat.cmd, geste: 'republier', site: 'vinted', compte: '111', num: '127', demandeLe: String(etat.cmdAt), prisLe: String(etat.cmdAt + 2000), ...(etat.cmd === 'fait' ? { finiLe: String(Date.now()) } : {}) } });
  for (const [id, data] of etat.ecrites) l.push({ id, data });
  return l;
};
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
async function contexte(b, vp, sombre, video) {
  const ctx = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block', locale: 'fr-FR', viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), ...(video ? { recordVideo: { dir: video, size: { width: 390, height: 844 } } } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  if (process.env.DEBUG_RM) pg.on('console', (m) => { if (m.type() === 'error') console.log('    console : ' + m.text().slice(0, 300)); });
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.addInitScript((tel) => {
    window.__partages = [];
    if (tel) {
      navigator.canShare = (o) => !!(o && Array.isArray(o.files) && o.files.length);
      navigator.share = async (o) => { window.__partages.push({ noms: (o.files || []).map((f) => f.name), types: (o.files || []).map((f) => f.type), tailles: (o.files || []).map((f) => f.size) }); };
    } else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (_) {} }
  }, vp.width < 600);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const t = r.request().resourceType(), u = r.request().url();
    const m = /images1\.vinted\.net\/t\/r\/f800\/(\d+)\.jpeg/.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: IMAGES[Number(m[1]) % 6] });
    if (t === 'document') return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>vinted (banc)</title>' });
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: IMAGES[0] });
    if (['image', 'media', 'font'].includes(t)) return r.abort();
    return r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(); const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') {
      let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) {}
      for (const l of Array.isArray(corps) ? corps : corps ? [corps] : []) if (l && /^cmd_dist_/.test(String(l.id || ''))) { etat.ecrites.set(l.id, l.data); etat.posts.push(l.data); }
      return j([]);
    }
    if (u.includes(CMD)) etat.lecturesCmd++;
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const rows = lignes();
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date().toISOString(), cap: r.data.capturedAt });
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // SANS extension, la page lit les photos Vinted par la route du serveur (`/api/compte?mode=photo`, api/compte.js) : servie ici.
  await pg.route('**/api/**', (r) => {
    if (/mode=photo/.test(r.request().url())) { let u = ''; try { u = JSON.parse(r.request().postData() || '{}').url || ''; } catch (_) {} const m = /\/f800\/(\d+)\.jpeg/.exec(u); etat.photosServeur = (etat.photosServeur || 0) + 1; return r.fulfill({ status: 200, contentType: 'image/png', body: IMAGES[m ? Number(m[1]) % 6 : 0] }); }
    // Organisation (api/compte?mode=operations) : un espace VIDE, inventé.
    if (/mode=operations/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, donnees: { version: 1, revision: 1, missions: [], reservations: [], lots: [], consommables: [], veilles: [], receptions: [], dossiers: [], journal: [], commandes: [] }, equipe: [], serveur: new Date().toISOString() }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  return { ctx, pg, errs };
}
const attendre = async (pg, f, ms = 8000, arg) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await pg.waitForTimeout(200); } return v; };
const clic = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }).catch(async () => { await pg.$eval(sel, (x) => x.click()).catch(() => {}); }); };
const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const pleinsVus = (pg, F) => pg.$$eval(`${F} [data-n-variante="plein"], ${F} .vrm-b-primaire`, (l) => l.filter((x) => !x.closest('[hidden]') && !x.closest('details:not([open])') && x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim().slice(0, 40)));
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
// ── LES OUTILS ────────────────────────────────────────────────────────────────
const pret = async (pg) => {
  await pg.waitForSelector('.vrm-main, [data-tab], .vrm-app-shell', { timeout: 30000 }).catch(() => {});
  await attendre(pg, () => (/Dernière copie de cet écran/.test(document.body.innerText) ? null : 1), 15000);
  await pg.waitForTimeout(900);
};
// Les feuilles visibles : leur nom (aria-label, ou le titre qu'elles désignent, ou leur premier titre).
const dialogues = (pg) => pg.evaluate(() => [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].filter((d) => { const r = d.getBoundingClientRect(); return r.width > 40 && r.height > 40 && !d.closest('[hidden]'); }).map((d) => {
  const lb = d.getAttribute('aria-labelledby'); const t = (lb && document.getElementById(lb)) ? document.getElementById(lb).textContent : (d.getAttribute('aria-label') || ((d.querySelector('h1,h2,h3') || {}).textContent) || '');
  return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60); }).filter(Boolean)).catch(() => []);
const noteDe = (pg) => pg.evaluate(() => { const o = {}; for (const s of [sessionStorage, localStorage]) for (let i = 0; i < s.length; i++) { const k = s.key(i); if (/^vrm_parcours:.*:feuilles$/.test(k)) o[k] = s.getItem(k); } return JSON.stringify(o); }).catch(() => '');
const fermerFeuille = async (pg, titre) => {
  for (let k = 0; k < 3; k++) {
    const l = await dialogues(pg); if (!l.includes(titre)) return true;
    await pg.evaluate((t) => { const d = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].find((x) => { const lb = x.getAttribute('aria-labelledby'); const tt = (lb && document.getElementById(lb)) ? document.getElementById(lb).textContent : (x.getAttribute('aria-label') || ((x.querySelector('h1,h2,h3') || {}).textContent) || ''); return String(tt).replace(/\s+/g, ' ').trim().slice(0, 60) === t; });
      const b = d && [...d.querySelectorAll('button')].find((y) => /^(Fermer|Close|Terminé|OK|Annuler|Retour)$/i.test((y.getAttribute('aria-label') || y.textContent || '').trim()));
      if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }, titre);
    await pg.waitForTimeout(700);
  }
  return !(await dialogues(pg)).includes(titre);
};
const evenement = (nom, detail) => async (pg) => pg.evaluate(([n, d]) => window.dispatchEvent(d === undefined ? new Event(n) : new CustomEvent(n, { detail: d })), [nom, detail]);

// ── LES PARCOURS ──────────────────────────────────────────────────────────────
// sorte 'feuille' : une feuille s'ouvre par-dessus l'écran (signature : SON titre). sorte 'ecran' : un état de l'écran (sous-page,
// section, vue) lu par `sig`. `etapes` : chaque étape est jouée puis RECHARGÉE.
const PARCOURS = [
  { nom: 'fiche', tab: 'journee', sorte: 'feuille', ouvrir: evenement('vrm:fiche-paire', '127'), temoin: true },
  { nom: 'calculette', tab: 'achats', sorte: 'feuille', ouvrir: evenement('vrm:calculette') },
  { nom: 'prix-partout', tab: 'annonces', sorte: 'feuille', ouvrir: evenement('vrm:prix-partout', '127') },
  { nom: 'stats-achats', tab: 'achats', sorte: 'feuille', ouvrir: evenement('vrm:stats-achats-ouvrir') },
  { nom: 'publier-partout', tab: 'annonces', sorte: 'feuille', ouvrir: evenement('vrm:publier-partout', { nums: ['127'] }) },
  { nom: 'completer', tab: 'annonces', sorte: 'feuille', ouvrir: async (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:completer', { detail: { sujet: 'mini', num: '', lot: false, at: Date.now() } }))) },
  { nom: 'en-attente', tab: 'journee', sorte: 'feuille', ouvrir: evenement('vrm:en-attente-ouvrir') },
  { nom: 'atelier-vente', tab: 'journee', sorte: 'feuille', ouvrir: evenement('vrm:atelier-vente', { publier: true }) },
  { nom: 'seance', tab: 'garage', sorte: 'feuille', ouvrir: evenement('vrm:atelier', { quoi: 'seance' }) },
  { nom: 'stock-inventaire', tab: 'garage', sorte: 'feuille', ouvrir: evenement('vrm:inventaire-ouvrir') },
  { nom: 'scanner', tab: 'achats', sorte: 'feuille', ouvrir: async (pg) => { await pg.waitForSelector('[data-colis-scanner]', { timeout: 20000 }).catch(() => {}); await clic(pg, '[data-colis-scanner]'); } },
  { nom: 'reglages', tab: 'settings', sorte: 'ecran',
    sig: (pg) => pg.evaluate(() => { const r = document.querySelector('[data-parametres]'); let c = r && r.getAttribute('data-categorie-ouverte'); if (!c && r) { const a = r.querySelector('[data-categorie-ouvrir][aria-current="true"]'); c = a && a.getAttribute('data-categorie-ouvrir'); } const h = [...document.querySelectorAll('.vrm-main h1, .vrm-main h2')].find((x) => x.getBoundingClientRect().height > 0 && !/^(Paramètres|Settings)$/.test(x.textContent.trim())); const pgR = window.__vrmPageReglages || (c ? '' : ((h && h.textContent.trim()) || '')); return (c || pgR) ? (c || '') + '|' + pgR : null; }),   // ordinateur : la catégorie active du sommaire (aria-current)
    etapes: [
      async (pg) => { await pg.evaluate(() => { const r = document.querySelector('[data-parametres]'); const l = r ? [...r.querySelectorAll('[data-categorie-ouvrir]')].filter((x) => x.getBoundingClientRect().height > 0) : []; const b = l.find((x) => x.getAttribute('data-categorie-ouvrir') === 'plateformes') || l.find((x) => x.getAttribute('data-categorie-ouvrir') !== 'compte') || l[0]; if (b) b.click(); }); },
      async (pg) => { const s = await pg.evaluate(() => { const r = document.querySelector('[data-parametres]'); const a = r && r.querySelector('[data-categorie-ouvrir][aria-current="true"]'); const sec = a && document.getElementById('parametres-' + a.getAttribute('data-categorie-ouvrir')); const vis = (q) => q ? [...q.querySelectorAll('[data-sous-ouvrir]')].find((x) => x.getBoundingClientRect().height > 0) : null; const b = vis(sec) || vis(r); /* à l'ordinateur : une sous-page de la catégorie active */ if (b) { b.click(); return b.getAttribute('data-sous-ouvrir'); } return null; }); return s; },
    ] },
  { nom: 'organisation', tab: 'organisation', sorte: 'ecran',
    sig: (pg) => pg.evaluate(() => { const b = [...document.querySelectorAll('[aria-current="page"], [aria-pressed="true"], [aria-selected="true"]')].map((x) => x.textContent.trim()).find((t) => /^(Lots|Missions|Réservations|Consommables|Réceptions|Retours & litiges|Veille eBay)$/.test(t)); return b || null; }),
    etapes: [async (pg) => { await pg.evaluate(() => { const b = [...document.querySelectorAll('button, [role="tab"]')].find((x) => x.textContent.trim() === 'Lots' && x.getBoundingClientRect().height > 0); if (b) b.click(); }); }] },
];

(async () => {
  const lancer = () => chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  let b = await lancer();
  const choisis = process.env.PARCOURS ? process.env.PARCOURS.split(',') : null;
  const bilan = {};
  try {
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]]) {
      const T = `${vp.width}`;
      if (process.env.VUES && !process.env.VUES.split(',').includes(`${vp.width}-${sombre ? 'sombre' : 'clair'}`)) continue;
      console.log('── ' + T + (sombre ? ' sombre' : ' clair'));
      for (const P of PARCOURS) {
        if (choisis && !choisis.includes(P.nom)) continue;
        const cap = (x) => path.join(SHOTS, `reprise-partout-${vp.width}-${P.nom}-${x}.png`);
        etat.ecrites = new Map(); etat.posts = [];
        if (!b.isConnected()) b = await lancer();   // un onglet tombé (mémoire) ne fait pas tomber les parcours suivants
        const { ctx, pg, errs } = await contexte(b, vp, sombre, null);
        const ici = `${T} ${P.nom}`;
        try {
          await pg.goto(`http://localhost:${PORT}/?tab=${P.tab}`, { waitUntil: 'domcontentloaded' });
          await pret(pg);
          if (P.sorte === 'feuille') {
            const avant = await dialogues(pg);
            await P.ouvrir(pg);
            let t = await attendre(pg, (a) => { const l = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].filter((d) => { const r = d.getBoundingClientRect(); return r.width > 40 && r.height > 40 && !d.closest('[hidden]'); }).map((d) => { const lb = d.getAttribute('aria-labelledby'); const x = (lb && document.getElementById(lb)) ? document.getElementById(lb).textContent : (d.getAttribute('aria-label') || ((d.querySelector('h1,h2,h3') || {}).textContent) || ''); return String(x || '').replace(/\s+/g, ' ').trim().slice(0, 60); }).filter(Boolean); return l.find((x) => !a.includes(x)) || null; }, 12000, avant);
            if (!t) { dit(false, `S1 ${ici} : la feuille s’ouvre`, await dialogues(pg)); throw new Error('pas ouverte'); }
            // Son titre définitif (une fiche dit « Sans titre » le temps de lire l'article).
            await pg.waitForTimeout(2500);
            { const l2 = await dialogues(pg); const t2 = l2.find((x) => !avant.includes(x)); if (t2) t = t2; }
            dit(true, `S1 ${ici} : la feuille s’ouvre`, t);
            const note = await noteDe(pg);
            await pg.screenshot({ path: cap('1-ouverte') });
            await pg.reload({ waitUntil: 'domcontentloaded' });
            await pret(pg);
            const ok = await attendre(pg, (x) => { const l = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].filter((d) => { const r = d.getBoundingClientRect(); return r.width > 40 && r.height > 40 && !d.closest('[hidden]'); }).map((d) => { const lb = d.getAttribute('aria-labelledby'); const y = (lb && document.getElementById(lb)) ? document.getElementById(lb).textContent : (d.getAttribute('aria-label') || ((d.querySelector('h1,h2,h3') || {}).textContent) || ''); return String(y || '').replace(/\s+/g, ' ').trim().slice(0, 60); }); return l.includes(x) ? 1 : null; }, 25000, t);
            dit(!!ok, `S2 ${ici} : RECHARGÉE ⇒ la même feuille revient (« ${t} »)`, { apres: await dialogues(pg), note: note.slice(0, 160) });
            await pg.waitForTimeout(600);
            await pg.screenshot({ path: cap('2-rechargee') });
            bilan[ici] = !!ok;
            if (ok) {
              const ferme = await fermerFeuille(pg, t);
              if (ferme) {
                await pg.waitForTimeout(400);
                await pg.reload({ waitUntil: 'domcontentloaded' }); await pret(pg); await pg.waitForTimeout(2500);
                dit(!(await dialogues(pg)).includes(t), `S3 ${ici} : fermée ⇒ rechargée ⇒ elle ne revient pas`, await dialogues(pg));
              } else console.log(`    (S3 ${ici} : pas de geste de fermeture générique trouvé — non joué)`);
            }
          } else {
            let n = 0;
            for (const etape of P.etapes) {
              n++;
              await etape(pg);
              await pg.waitForTimeout(1200);
              const sig = await P.sig(pg);
              dit(!!sig, `S1 ${ici} étape ${n} : ouverte`, sig);
              if (!sig) throw new Error('étape pas ouverte');
              await pg.screenshot({ path: cap(`${n}-ouverte`) });
              await pg.reload({ waitUntil: 'domcontentloaded' }); await pret(pg);
              const t0 = Date.now(); let sig2 = null; while (Date.now() - t0 < 20000) { sig2 = await P.sig(pg).catch(() => null); if (sig2 === sig) break; await pg.waitForTimeout(300); }
              dit(sig2 === sig, `S2 ${ici} étape ${n} : RECHARGÉE ⇒ la même étape revient (${sig})`, sig2);
              await pg.screenshot({ path: cap(`${n}-rechargee`) });
              bilan[`${ici} étape ${n}`] = sig2 === sig;
              if (sig2 !== sig) break;
            }
          }
          dit(!etat.posts.length, `S4 ${ici} : aucune commande déposée (rien n’est rejoué)`, etat.posts.length);
          dit(!(await deborde(pg)), `S4 ${ici} : rien ne déborde`);
          dit(!errs.length, `S4 ${ici} : aucune erreur de page`, errs.slice(0, 3));
        } catch (e) { dit(false, `${ici} : le parcours se joue`, e.message); await pg.screenshot({ path: cap('erreur') }).catch(() => {}); }
        finally { await ctx.close().catch(() => {}); }
      }
    }
  } finally { await b.close().catch(() => {}); srv.close(); }
  console.log('\nBilan S2 (revient après rechargement) : ' + JSON.stringify(bilan));
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ reprise partout : vert');
  process.exit(ko ? 1 : 0);
})();
