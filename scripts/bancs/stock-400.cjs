// Banc : LE STOCK À 400, 656 ET 2 000 PAIRES (8 déc. 2026, lot stock-400) — données INVENTÉES (dépôt public).
//
// Julien (8 déc.) : « Dans stock tu peux faire mieux, plus visuel », « ça bug juste », et sur la maquette (stock-400.png) :
// « imagine une personne qui a 400 articles ». La page validée : la LISTE DES RANGEMENTS (gauche de la maquette) — chaque
// rangement sur une rangée : nom · pièce, occupé/places, la plaque de ses N° (du plus petit au plus grand), une bande de
// 7 photos et « +N », une barre de remplissage fine, un chevron ; trois tuiles (Paires, Places libres, Dorment) ; la
// recherche qui saute à la paire ; « N° à réécrire » en UNE ligne d'alerte.
//
// Base : N paires (PAIRES=400,2000 par défaut ; 656 = sa base), rangées dans des portants de 72 places (3 barres de 24) et
// des étagères de 60, ~4 % de places libres, ~4 % d'articles à ranger, une paire sur 9 sans photo ; les photos arrivent
// EN RETARD (200 à 900 ms) à leur vraie taille (600 × 800). 3 N° à réécrire. Téléphone 390 × 844 tactile (iPhone 13 :
// WebKit si `NAVIGATEUR=webkit`, sinon Chromium freiné 4× — le processeur d'un téléphone), sombre et clair ; 1512 souris.
//   R  la liste des rangements : une rangée par meuble, son « occupé/places », sa plaque de N° (min–max), puis SON DÉBUT DESSINÉ
//      selon son TYPE (portant : tringle et crochets ; étagère : paires posées sur la planche ; carton : une boîte) — les 7
//      premières places de sa première barre DANS LEUR ORDRE (une case : ses paires par N° croissant), les libres en pointillés à
//      leur place, un petit N° sous chaque paire, « +N » = les autres places ; photos à TAILLE FIXE, tuile neutre sans photo ;
//   C17 le rangement ouvert d'une étagère et d'un carton : places dans leur ordre, planche sous chaque paire, carton en boîte ;
//   T  les trois tuiles : Paires, Places libres (somme des places libres des meubles), Dorment (la publication, sinon « — ») ;
//   C1 aucun décalage de mise en page (CLS < 0,01 où le navigateur le mesure ; et image par image, les rangées visibles ne
//      bougent pas de plus d'1 px pendant que les photos arrivent) ;
//   C2 aucune tâche longue de plus de 200 ms PENDANT le défilement (observateur `longtask` où il existe ; et le plus long
//      écart entre deux images) ; les images par seconde sont rapportées ;
//   C3 aucun défilement de côté ;
//   C4 chaque cible au doigt de l'écran fait 44 px au moins (rangées, pilules, recherche, scan, ronds du titre) ;
//   C5 le rangement ouvert : une place LIBRE ne porte aucun N° ;
//   C6 la recherche d'un N° saute à SA paire : son rangement ouvert, SA dizaine dépliée, SA case visée à l'écran ;
//   C19 la pastille du « + » seulement sur Rangements (Liste écrit déjà « N à ranger ») ;
//   C18 « ‹ Menu » : absent ouvert par un lien ; venu du Menu, au-dessus du titre, visible, il ramène au Menu ;
//   C11 la page descendue, la tête reste collée en haut, opaque (« Stock » en entier, trois ronds), aucune autre barre ;
//   C12 une seule tête (« Stock » + trois ronds au trait) ; C13 la pilule choisie à l'encre ; C14 les pilules des sites entières ;
//   C15 l'ordre de la maquette ; C16 le rangement ouvert (sa tête, la paire sans photo distincte d'une libre) ;
//   C10 le filtre des sites (« Leboncoin ») vaut pour les rangements, le rangement ouvert et la Grille ; pilule = ce qui est montré ;
//   C9 le chargement : la base tenue, puis lâchée — aucun bloc ne bouge, somme des décalages = 0 ;
//   C8 les dizaines : quelques-unes ouvertes au départ, chacune se replie / se déplie (tête 44 px), « Tout déplier / replier » ;
//   C7 « N° à réécrire » : UNE ligne (≤ 64 px de haut) ;
//   Q  aucune erreur de page ; l'affichage ne change ni une case ni un N°.
// Rouge sur le build d'avant (aucune liste des rangements ; à 2 000 paires l'étagère en photos dessine tout).
// Lancer : npm run build && node scripts/bancs/stock-400.cjs   ·   PAIRES=656 · LARGEURS=390 · SHOT=<dossier> · REPRO=1
// (REPRO=1 : seulement la mesure de vitesse sur l'écran par défaut, pour reproduire « ça bug » sur n'importe quel build).
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const NAVIGATEUR = String(process.env.NAVIGATEUR || 'chromium').toLowerCase();
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PAIRES = String(process.env.PAIRES || '400,2000').split(',').map(Number).filter((n) => n > 0);
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const REPRO = process.env.REPRO === '1';
const SHOT = process.env.SHOT ? path.resolve(process.env.SHOT) : '';
// VIDEO=<dossier> : une courte vidéo (390 sombre, ×2) — la liste, un portant ouvert, le retour. Ne juge rien.
const VIDEO = process.env.VIDEO ? path.resolve(process.env.VIDEO) : '';
const FREIN = Number(process.env.FREIN || 4);
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

// ── Une photo 600 × 800 (PNG uni, fabriqué ici), six teintes ──
function png(w, h, rgb) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ligne = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { ligne[1 + x * 3] = rgb[0]; ligne[2 + x * 3] = rgb[1]; ligne[3 + x * 3] = rgb[2]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => ligne)))), bloc('IEND', Buffer.alloc(0))]);
}
const TEINTES = [[120, 128, 140], [170, 60, 50], [60, 120, 80], [200, 190, 160], [40, 40, 46], [90, 110, 170]].map((c) => png(600, 800, c));
// PHOTOS=<dossier> (captures de comparaison seulement) : 6 vraies photos (png) à la place des aplats. Jamais un fichier du dépôt.
if (process.env.PHOTOS) { const fs0 = require('fs'), p0 = require('path'); const L = fs0.readdirSync(process.env.PHOTOS).filter((f) => /\.png$/i.test(f)).sort().slice(0, 6); L.forEach((f, k) => { TEINTES[k] = fs0.readFileSync(p0.join(process.env.PHOTOS, f)); }); }

// ── La base : N paires, des portants de 72 et des étagères de 60 ──
const MODELES = ['Adidas Spezial', 'Salomon XT-6', 'Nike Sacai', 'Veste Ralph Lauren', 'Adidas Handball', 'Nike SB Dunk', 'New Balance 550', 'Asics Gel-1130'];
const placesDe = (m) => (m.type === 'carton' ? 20 : m.cols * m.rows);
function fabriquer(N) {
  const meubles = []; const slots = {}; const numeros = {}; const items = [];
  const portants = Math.ceil(N * 0.55 / 72);
  let k = 0;
  const lieux = ['entrée', 'fenêtre', 'bureau', 'garage', 'placard', 'cave'];
  const aRanger = new Set(); for (let n = 1; n <= N; n++) if (n % 25 === 7) aRanger.add(n);
  const aPlacer = []; for (let n = 1; n <= N; n++) if (!aRanger.has(n)) aPlacer.push(n);
  // (8 déc., « étagères et portants ») un CARTON (type 'carton' : une case qui tient 20 places) avec les 17 derniers N°.
  const enCarton = aPlacer.splice(aPlacer.length - 17, 17);
  while (aPlacer.length) {
    const portant = meubles.length < portants;
    const m = portant ? { id: 'm' + meubles.length, name: 'Portant ' + String.fromCharCode(65 + meubles.length), cols: 24, rows: 3, type: 'portant' }
      : { id: 'm' + meubles.length, name: 'Étagère ' + (meubles.length - portants + 1), cols: 10, rows: 6, type: 'etagere' };
    m.piece = lieux[meubles.length % lieux.length];
    meubles.push(m);
    const T = m.cols * m.rows;
    for (let i = 0; i < T && aPlacer.length; i++) {
      if ((i * 7 + meubles.length) % 26 === 5) continue;   // ~4 % de places libres, au milieu
      if ((meubles.length === 1 && i === 3) || (meubles.length === portants + 1 && i === 2)) continue;   // une libre DANS le début dessiné (portant, étagère)
      const n = aPlacer.shift(); slots[String(n)] = { m: m.id, i };
    }
    k++;
  }
  const carton = { id: 'm' + meubles.length, name: 'Carton ' + (meubles.length + 1), cols: 1, rows: 1, type: 'carton', places: { '1:1': 20 }, piece: 'cave' };
  meubles.push(carton);
  // rangés dans le désordre : la carte et le rangement ouvert les montrent dans l'ordre de leurs N°
  for (const n of enCarton.slice().reverse()) slots[String(n)] = { m: carton.id, i: 0 };
  for (let n = 1; n <= N; n++) {
    const id = 900000 + n; const t = MODELES[n % MODELES.length] + ' ' + (38 + (n % 9));
    // Un FICHIER par paire (deux fiches au même fichier = la même paire, `jumellesParPhoto` §5) ; 6 images servies.
    const photo = n % 9 === 4 ? null : `http://localhost:PORT/ph/${n % 6}/p${n}.png?n=${n}`;
    numeros[String(id)] = { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 20 * J), photo };
    items.push({ id, title: t, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: photo ? { url: photo } : null, description: '' });
  }
  const main = {
    vinted_annonce_numeros: numeros, vinted_used_numeros: Object.keys(slots).concat([...aRanger].map(String)),
    vrm_meubles: meubles, vrm_slots: slots, vrm_je_vends: { choix: 'sneakers' },
    vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
    vrm_paires_dorment: { n: Math.round(N * 0.09), total: N, datesKnown: N, at: AUJ },
    vrm_numeros_a_ecrire: { v: 1, items: [{ numero: '3', id: 900003 }, { numero: '12', id: 900012 }, { numero: '40', id: 900040 }] },
  };
  // Leboncoin : trois paires AUSSI en vente là-bas, reliées par leur référence (une identité, §5) — les autres sont sur Vinted SEULEMENT.
  const lbc = [12, 13, 14];
  const lbcItems = {}; for (const n of lbc) lbcItems[String(70000 + n)] = { id: 70000 + n, subject: MODELES[n % MODELES.length] + ' ' + (38 + (n % 9)), ref: String(n), status: 'active', account: 'lbc_a' };
  return { main, items, meubles, slots, N, lbc, lbcItems };
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const serveur = (dist) => http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const ph = /^\/ph\/(\d)\/p\d+\.png$/.exec(u);
  if (ph) { const n = Number((/[?&]n=(\d+)/.exec(q.url) || [])[1] || 0); return setTimeout(() => { r.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' }); r.end(TEINTES[Number(ph[1])]); }, 200 + (n * 37) % 700); }
  let f = u; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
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
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS', 'access-control-expose-headers': '*' };

// ── Dans la page, avant tout script : décalages, tâches longues, images ──
function sonde() {
  const S = window.__s4 = { shifts: [], longues: [], defile: false, ecarts: [], images: 0, t0: 0 };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.shifts.push({ v: e.value, t: Math.round(e.startTime), src: (e.sources || []).slice(0, 2).map((s) => { const n = s.node; const el = n && (n.nodeType === 1 ? n : n.parentElement); const R = (r) => [r.x, r.y, r.width, r.height].map(Math.round).join(','); return el ? el.localName + '.' + String(el.className || '').split(' ').slice(0, 2).join('.') + [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => '[' + a.name + '=' + a.value.slice(0, 10) + ']').join('') + ' ' + R(s.previousRect) + '→' + R(s.currentRect) : '?'; }) }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.longues.push({ d: Math.round(e.duration), t: Math.round(e.startTime), defile: S.defile }); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  // L'adresse `?tab=garage` passe d'abord par l'écran d'accueil (la coque applique le lien après la session) : les décalages comptent
  // à partir de la PREMIÈRE image où l'écran Stock est là (`S.t0Stock`) — ceux de l'accueil ne sont pas ceux du Stock.
  S.t0Stock = null;
  const t00 = performance.now(); const boucle = () => { if (S.t0Stock == null && document.querySelector('[data-sr-ecran], .sr-ecran')) S.t0Stock = performance.now(); if (S.t0Stock == null && performance.now() - t00 < 40000) requestAnimationFrame(boucle); }; requestAnimationFrame(boucle);
  let prec = 0;
  const tour = (t) => { if (S.defile) { if (prec) S.ecarts.push(t - prec); S.images++; } prec = t; requestAnimationFrame(tour); };
  requestAnimationFrame(tour);
}

async function ouvrir(b, port, base, { W, clair, tenir = null }) {
  const tel = W < 700;
  const ctx = await b.newContext({ viewport: tel ? { width: W, height: 844 } : { width: W, height: 945 }, ...(tel ? { isMobile: NAVIGATEUR !== 'webkit' || true, hasTouch: true } : {}), deviceScaleFactor: VIDEO ? 2 : tel ? 3 : 1, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const etat = { crash: false }; pg.on('crash', () => { etat.crash = true; });
  const ROWS = [
    { id: 'main', data: base.main },
    { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: base.items.length, payload: { items: base.items.map((it) => (it.photo ? { ...it, photo: { url: it.photo.url.replace('PORT', port) } } : it)) } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
    { id: 'lbc_listings', data: { items: base.lbcItems, lectures: {} } },
    { id: 'lbc_ventes', data: { ventes: {} } },
    // (8 déc.) Vestiaire LU (vide) : chaque site est lu, « Paires » est exact (un site pas lu ⇒ « — », jamais « 400+ »).
    { id: 'vc_listings', data: { items: {}, liens: {}, capturedAt: iso(AUJ - 3600e3), complet: true } },
  ];
  ROWS[0].data = JSON.parse(JSON.stringify(base.main).replace(/localhost:PORT/g, 'localhost:' + port));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (tenir) { tenir.n++; await tenir.porte; }   // C9 : la lecture de la base TENUE jusqu'à ce que le banc la lâche
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: CORS, body: '{"m":1}' });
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(sonde);
  await pg.addInitScript(({ m, clair }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); else { localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: ROWS[0].data, clair });
  if (tel && NAVIGATEUR === 'chromium' && FREIN > 1) { try { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: FREIN }); } catch (_) {} }
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tel, etat };
}

// Les rangées visibles (rangements, sinon tout bloc de l'écran Stock) : leur place, image par image.
const releve = (pg) => pg.evaluate(() => {
  const els = [...document.querySelectorAll('[data-s4-rangement], .et-meuble, .sm-tuile, [data-sr-ligne]')].slice(0, 60);
  return els.map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-s4-rangement') || e.getAttribute('data-et-meuble') || e.getAttribute('data-sm-tuile') || e.getAttribute('data-sr-ligne') || '?', Math.round(r.top + scrollY), Math.round(r.height), Math.round(r.width)]; });
});

// (8 déc.) LES PHOTOS ARRIVÉES : chaque paire À L'ÉCRAN qui a une photo (dans la base : une sur 9 n'en a pas) doit la montrer —
// on attend (10 s au plus) que l'image soit chargée (`complete` et `naturalWidth > 0`), puis on rend celles qui restent vides.
// Rouge si une paire avec photo reste une tuile vide (une capture « tout gris » ne passe plus).
async function photosArrivees(pg, portee) {
  const lire = () => pg.evaluate((portee) => {
    const vu = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 60 && r.top < innerHeight - 90; };
    return [...document.querySelectorAll(portee)].filter(vu).map((e) => {
      const num = e.getAttribute('data-case-num') || e.getAttribute('data-s4-spot-num') || ''; const im = e.querySelector('img');
      return { num, sans: !!e.querySelector('[data-s4-sans-photo]') && !im, ok: !!(im && im.complete && im.naturalWidth > 0) };
    }).filter((x) => x.num && Number(x.num) % 9 !== 4);
  }, portee);
  let v = await lire();
  for (let k = 0; k < 40 && v.some((x) => !x.ok); k++) { await pg.waitForTimeout(250); v = await lire(); }
  return { vues: v.length, vides: v.filter((x) => !x.ok).map((x) => x.num) };
}

// C9 · LE CHARGEMENT : la base est TENUE ; l'écran se dessine avec ce que l'appareil sait ; on relève chaque bloc ; on lâche la
// base ; on relève encore. Rien ne doit avoir bougé, et la somme des décalages (PerformanceObserver) doit être 0.
const BLOCS = '[data-fsc-haut], .n-barre-titre, [data-s4-ecran] h1, [data-sr-cherche], [data-s4-tuile], .s4-vues, [data-s4-a-reecrire], [data-s4-rangement], .n-fsc, [data-stock-fsc-attente], .et-meuble, [data-et-place], .sm-meuble';
const rects = (pg) => pg.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length).slice(0, 80).map((e) => { const r = e.getBoundingClientRect(); return [(e.matches('.n-fsc-colle') ? 'barre-sites' : '') || e.getAttribute('data-s4-rangement') || e.getAttribute('data-s4-tuile') || e.getAttribute('data-et-place') || e.className.split(' ')[0] || e.localName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }), BLOCS);
async function chargeTenue(b, port, base, { W, clair }) {
  let lacher; const tenir = { n: 0, porte: new Promise((ok) => { lacher = ok; }) };
  const r = await ouvrir(b, port, base, { W, clair, tenir }); const pg = r.pg;
  try {
    await pg.waitForSelector('[data-s4-ecran], .sm-ecran, .sr-ecran', { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const barreD = () => pg.evaluate(() => [...document.querySelectorAll('.n-barre-droite *')].filter((e) => e.children.length === 0 || e.getAttribute('aria-label')).slice(0, 14).map((e) => (e.getAttribute('aria-label') || e.className || e.localName).toString().slice(0, 24) + ':' + Math.round(e.getBoundingClientRect().width)).join(' | '));
    const avant = await rects(pg); const n0 = tenir.n; const bd0 = await barreD();
    const fscAvant = await pg.evaluate(() => { const c = document.querySelector('[data-s4-ecran] .n-fsc-colle'); return c ? [...c.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().height > 40).slice(0, 6).map((e) => e.className.toString().slice(0, 50) + ':' + Math.round(e.getBoundingClientRect().height)) : null; });
    lacher();
    await pg.waitForSelector('[data-stock-fsc-sites], [data-stock-passu]', { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const apres = await rects(pg); const bd1 = await barreD();
    if (SHOT) await pg.screenshot({ path: path.join(SHOT, `c9-${W}-${clair ? 'clair' : 'sombre'}.png`) }).catch(() => {});
    const audessus = await pg.evaluate(() => { const a = document.querySelector('.vrm-main .vrm-attente'); if (!a) return null; const out = []; let x = a; while (x && x.previousElementSibling == null && x.parentElement) x = x.parentElement; const sib = []; for (let y = a.previousElementSibling; y; y = y.previousElementSibling) sib.push((y.className || y.localName).toString().slice(0, 60) + ':' + Math.round(y.getBoundingClientRect().height)); return sib.slice(0, 6); });
    const etatL = await pg.evaluate(() => ({ sites: !!document.querySelector('[data-stock-fsc-sites]'), passu: !!document.querySelector('[data-stock-passu]'), attente: !!document.querySelector('[data-stock-fsc-attente]'), act: [...document.querySelectorAll('[data-stock-actuelles]')].map((e) => e.getAttribute('data-stock-actuelles')).join(','), paires: (document.querySelector('[data-s4-tuile="paires"]') || { getAttribute: () => null }).getAttribute('data-s4-n') }));
    const bouges = avant.filter((a) => { const x = apres.find((y) => y[0] === a[0]); return !x || x.slice(1).some((v, k) => Math.abs(v - a[k + 1]) > 1); });
    const cls = await pg.evaluate(() => ({ v: window.__s4.shifts.filter((x) => window.__s4.t0Stock != null && x.t >= window.__s4.t0Stock).reduce((s, x) => s + x.v, 0), src: window.__s4.shifts.filter((x) => window.__s4.t0Stock != null && x.t >= window.__s4.t0Stock).slice(0, 4), t0Stock: Math.round(window.__s4.t0Stock || 0) }));
    return { avant: avant.length, apres: apres.length, tenues: n0, bouges: bouges.slice(0, 4).map((a) => [a, apres.find((y) => y[0] === a[0]) || null]), cls, errs: r.errs, etatL, fscAvant, audessus, barre: bd0 === bd1 ? undefined : [bd0, bd1] };
  } finally { await r.ctx.close().catch(() => {}); }
}

// Chaque passage ne compte que SES tâches longues (x.t >= S.t0) : sinon une tâche du 1er passage revient dans les suivants.
async function defiler(pg, tel) {
  await pg.evaluate(() => { window.__s4.defile = true; window.__s4.ecarts = []; window.__s4.images = 0; window.__s4.t0 = performance.now(); });
  const H = await pg.evaluate(() => document.documentElement.scrollHeight);
  const pas = 12; const t0 = Date.now();
  for (let k = 0; k < pas; k++) {
    if (tel) { try { await pg.mouse.wheel(0, 700); } catch (_) {} } else await pg.mouse.wheel(0, 700);
    await pg.waitForTimeout(110);
  }
  for (let k = 0; k < pas; k++) { await pg.mouse.wheel(0, -700); await pg.waitForTimeout(90); }
  await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => { const S = window.__s4; S.defile = false; const d = performance.now() - S.t0; return { images: S.images, duree: Math.round(d), fps: Math.round(S.images / (d / 1000)), ecartMax: Math.round(Math.max(0, ...S.ecarts)), longues: S.longues.filter((x) => x.defile && x.t >= S.t0).map((x) => x.d) }; });
  return { ...r, H, ms: Date.now() - t0 };
}

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = NAVIGATEUR === 'webkit' ? await pw.webkit.launch({}) : await pw.chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  console.log(`moteur : ${NAVIGATEUR}${NAVIGATEUR === 'chromium' ? ` (390 px freiné ${FREIN}×)` : ''} · dist : ${DIST}`);
  try {
    if (VIDEO) {
      fs.mkdirSync(VIDEO, { recursive: true });
      const base = fabriquer(PAIRES[0]); const r = await ouvrir(b, port, base, { W: 390, clair: false }); const pg = r.pg;
      await pg.waitForSelector('[data-s4-rangement]', { timeout: 60000 }); await pg.waitForTimeout(2500);
      // Les images de l'écran à sa VRAIE définition (×2) : le « screencast » de Chromium, chaque image datée (concat de ffmpeg).
      const cdp = await r.ctx.newCDPSession(pg); const images = []; let k0 = 0;
      cdp.on('Page.screencastFrame', async (f) => { const n = String(k0++).padStart(5, '0'); fs.writeFileSync(path.join(VIDEO, n + '.jpg'), Buffer.from(f.data, 'base64')); images.push({ n, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
      const et = base.meubles.find((m) => m.type === 'etagere');
      for (let k = 0; k < 14; k++) { await pg.mouse.wheel(0, 90); await pg.waitForTimeout(90); }
      await pg.evaluate((id) => { const e = document.querySelector(`[data-s4-rangement="${id}"]`); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, et.id);
      await pg.waitForTimeout(1800);
      await pg.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await pg.waitForTimeout(1000);
      await pg.locator(`[data-s4-rangement="${base.meubles[0].id}"]`).first().tap();
      await pg.waitForTimeout(2600);
      await pg.locator('[data-s4-tete] [data-sm-dezoom]').first().tap({ timeout: 5000 }).catch((e) => console.log('retour', String(e).slice(0, 120)));
      await pg.waitForTimeout(1500);
      await pg.mouse.wheel(0, 120); await pg.waitForTimeout(700); await pg.mouse.wheel(0, -120); await pg.waitForTimeout(900);   // des images après le retour (le screencast n'en envoie qu'au changement)
      await cdp.send('Page.stopScreencast').catch(() => {}); await pg.waitForTimeout(300);
      const lignes = images.map((x, j) => `file '${x.n}.jpg'\nduration ${Math.max(0.01, ((images[j + 1] || { t: x.t + 0.1 }).t - x.t)).toFixed(3)}`);
      fs.writeFileSync(path.join(VIDEO, 'images.txt'), lignes.join('\n') + (images.length ? `\nfile '${images[images.length - 1].n}.jpg'\n` : ''));
      await r.ctx.close(); console.log('video', images.length, 'images', VIDEO);
      return;
    }
    for (const N of PAIRES) {
      const base = fabriquer(N);
      const essais = [];
      for (const W of LARGEURS) { essais.push({ W, clair: false }); if (W < 700 && !REPRO) essais.push({ W, clair: true }); }
      for (const { W, clair } of essais) {
        const T = `${N} paires · ${W} ${clair ? 'clair' : 'sombre'}`;
        if (!REPRO || process.env.C9) {
          const c9 = await chargeTenue(b, port, base, { W, clair }).catch((e) => ({ err: String(e && e.message || e).split('\n')[0] }));
          dit(!c9.err && c9.tenues > 0 && c9.avant > 3 && c9.bouges.length === 0 && c9.cls.v === 0, `${T} : C9 — au chargement (base tenue puis lâchée) : aucun bloc ne bouge, somme des décalages = 0`, JSON.stringify(c9.err ? c9 : { tenues: c9.tenues, blocs: c9.avant + '→' + c9.apres, bouges: c9.bouges, cls: +c9.cls.v.toFixed(5), src: c9.cls.v ? c9.cls.src : undefined, t0Stock: c9.cls.t0Stock, etatL: c9.etatL, fscAvant: c9.fscAvant, audessus: c9.audessus }));
        }
        const r = await ouvrir(b, port, base, { W, clair }); const pg = r.pg;
        try {
        const ls = (k) => pg.evaluate((k) => localStorage.getItem(k), k);
        const slots0 = await ls('vrm_slots'), num0 = await ls('vinted_annonce_numeros');
        const t0 = Date.now();
        await pg.waitForSelector('[data-s4-rangement], .et-meuble, .sm-tuile', { timeout: 60000 }).catch(() => {});
        const pret = Date.now() - t0;
        // C1 · image par image pendant que les photos arrivent (sans défiler)
        const premiers = await releve(pg);
        await pg.waitForTimeout(2500);
        const apres = await releve(pg);
        const bouges = premiers.filter(([id, y, h, w]) => { const a = apres.find((x) => x[0] === id); return a && (Math.abs(a[1] - y) > 1 || Math.abs(a[2] - h) > 1 || Math.abs(a[3] - w) > 1); });
        const cls0 = await pg.evaluate(() => window.__s4.shifts.filter((x) => window.__s4.t0Stock != null && x.t >= window.__s4.t0Stock).reduce((s, x) => s + x.v, 0));
        if (process.env.SONDE_RANG) { // diagnostic : la hauteur de chaque morceau d'une rangée (ne juge rien)
          const d = await pg.evaluate((id) => { const e = document.querySelector(`[data-s4-rangement="${id}"]`); if (!e) return null; e.scrollIntoView({ block: 'center' });
            return [...e.querySelectorAll('*')].slice(0, 40).map((x) => (x.className && x.className.baseVal === undefined ? String(x.className).slice(0, 30) : x.tagName) + ':' + Math.round(x.getBoundingClientRect().height)).join(' ') + ' | rangee ' + Math.round(e.getBoundingClientRect().height) + ' ' + getComputedStyle(e).paddingTop + ' ' + getComputedStyle(e).display; }, process.env.SONDE_RANG);
          console.log('  sonde', process.env.SONDE_RANG, d);
        }
        // C2 · le défilement
        // Le conteneur est PARTAGÉ (d'autres sessions y tournent) : un passage lent peut venir d'ailleurs. Jusqu'à 3 passages ; le
        // meilleur compte (le bruit d'à côté ne fait qu'ajouter du temps, jamais en retirer). Tous sont imprimés.
        let prof = null; if (process.env.PROFIL) { prof = await pg.context().newCDPSession(pg); await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 200 }); await prof.send('Profiler.start'); }
        let d = null; const passages = [];
        for (let k = 0; k < 3; k++) { const x = await defiler(pg, r.tel); passages.push({ fps: x.fps, max: Math.max(0, ...x.longues), ecart: x.ecartMax });
          if (!d || Math.max(x.ecartMax, ...x.longues) < Math.max(d.ecartMax, ...d.longues)) d = x; if (d.longues.every((v) => v <= 200) && d.ecartMax <= 200) break; }
        if (prof) { const { profile } = await prof.send('Profiler.stop'); fs.writeFileSync(`${process.env.PROFIL}-${N}-${W}-${clair ? 'clair' : 'sombre'}.cpuprofile`, JSON.stringify(profile)); }
        if (passages.length > 1) console.log(`   ${T} : passages de défilement ${JSON.stringify(passages)}`);
        const cls = await pg.evaluate(() => ({ v: window.__s4.shifts.filter((x) => window.__s4.t0Stock != null && x.t >= window.__s4.t0Stock).reduce((s, x) => s + x.v, 0), src: window.__s4.shifts.filter((x) => window.__s4.t0Stock != null && x.t >= window.__s4.t0Stock).slice(-4) }));
        const longuesTout = await pg.evaluate(() => window.__s4.longues.map((x) => x.d));
        console.log(`   ${T} : prêt ${pret} ms · ${d.fps} img/s au défilement · écart max ${d.ecartMax} ms · tâches longues au défilement ${JSON.stringify(d.longues)} · toutes : max ${Math.max(0, ...longuesTout)} ms (${longuesTout.length}) · CLS ${cls.v.toFixed(4)} · page ${d.H} px · nœuds ${await pg.evaluate(() => document.getElementsByTagName('*').length)}`);
        const mem = await pg.evaluate(() => { const im = [...document.images]; return { img: im.length, chargees: im.filter((i) => i.complete && i.naturalWidth).length, pixels: Math.round(im.filter((i) => i.complete).reduce((a, i) => a + i.naturalWidth * i.naturalHeight, 0) / 1e6), tas: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null }; }).catch(() => null);
        console.log(`   ${T} : mémoire — ${JSON.stringify(mem)} (images dans la page, chargées, mégapixels décodables, tas JS Mo)`);
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-haut.png`) }).catch(() => {});
        dit(cls.v === 0 && bouges.length === 0, `${T} : C1 — aucun décalage (CLS, et rangées image par image)`, JSON.stringify({ cls: +cls.v.toFixed(4), cls0: +cls0.toFixed(4), bouges: bouges.slice(0, 3).map((b) => [b, apres.find((x) => x[0] === b[0])]), src: cls.v > 0 ? cls.src : undefined }));
        dit(d.longues.every((x) => x <= 200) && d.ecartMax <= 200, `${T} : C2 — aucune tâche de plus de 200 ms pendant le défilement`, JSON.stringify({ longues: d.longues, ecartMax: d.ecartMax, fps: d.fps }));
        const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
        dit(q.sw <= q.iw, `${T} : C3 — aucun défilement de côté`, JSON.stringify(q));
        dit(!r.etat.crash, `${T} : la page tient (aucun plantage)`, '');
        if (REPRO) { await r.ctx.close(); continue; }

        // R · la liste des rangements
        await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(200);
        const R = await pg.evaluate(() => [...document.querySelectorAll('[data-s4-rangement]')].map((e) => {
          const vig = [...e.querySelectorAll('[data-s4-vignette]')];
          const ap = e.querySelector('[data-s4-forme]'); const forme = ap ? ap.getAttribute('data-s4-forme') : '';
          const bx = (x) => x && x.getBoundingClientRect();
          const spots = [...e.querySelectorAll('[data-s4-spot]')].map((p) => {
            const v = p.querySelector('.s4-vig'), c = p.querySelector('.s4-croc'), pl = p.querySelector('.s4-planche-seg'), n = p.querySelector('.s4-mini-n .n-plaque');
            const rv = bx(v), rc = bx(c), rp = bx(pl), rn = bx(n);
            return { i: Number(p.getAttribute('data-s4-spot')), etat: p.getAttribute('data-s4-spot-etat'), num: p.getAttribute('data-s4-spot-num') || '',
              plaque: n ? (n.querySelector('.n-plaque-numero') || n).textContent.trim() : '', plaqueEntiere: !n || n.scrollWidth <= n.clientWidth + 1,
              pointilles: v ? getComputedStyle(v).borderStyle === 'dashed' : false,
              // portant : un crochet AU-DESSUS de la photo, centré ; étagère : la planche SOUS la photo et le N° sous la planche ; carton : ni l'un ni l'autre
              croc: !!c, pendue: !!(rc && rv && rc.bottom <= rv.top + 1 && Math.abs((rc.left + rc.right) / 2 - (rv.left + rv.right) / 2) < 1.5),
              planche: !!pl, posee: !!(rp && rv && rp.top >= rv.bottom - 0.5 && rp.top - rv.bottom <= 3 && (!rn || rn.top >= rp.bottom - 0.5)),
              nSous: !n || (rn && rv && rn.top >= rv.bottom) };
          });
          return { id: e.getAttribute('data-s4-rangement'), occ: e.getAttribute('data-s4-occ'), plaque: (e.querySelector('[data-s4-plaque]') || {}).textContent || '', nums: e.getAttribute('data-s4-nums'),
            vig: vig.length, sans: vig.filter((v) => v.hasAttribute('data-s4-sans-photo')).length, fixes: vig.every((v) => { const r = v.getBoundingClientRect(); return Math.round(r.width) === Math.round(r.height) && r.width >= 24; }),
            imgsTaille: [...e.querySelectorAll('[data-s4-vignette] img')].every((i) => i.getAttribute('width') && i.getAttribute('height') && (i.getAttribute('loading') === 'lazy' || i.hasAttribute('data-vu-deja')))  /* src/fonduPhotos.js : une photo DÉJÀ vue (en cache) se pose sans attendre */,
            reste: ap ? ap.getAttribute('data-s4-reste') : null, plusTxt: ((e.querySelector('[data-s4-plus-txt]') || {}).textContent || '').trim(), barre: !!e.querySelector('[data-s4-barre]'), chevron: !!e.querySelector('[data-s4-chevron]'),
            forme, tringle: !!e.querySelector('.s4-rail-barre'), boite: ap && forme === 'carton' ? getComputedStyle(ap.querySelector('.s4-apercu-ligne')).boxShadow !== 'none' : false, spots,
            h: Math.round(e.getBoundingClientRect().height), dedans: [...e.querySelectorAll('[data-s4-spot], [data-s4-plus-txt]')].every((v) => { const r = v.getBoundingClientRect(), q = e.getBoundingClientRect(); return r.right <= q.right - 20 && r.width > 0; }) };
        }));
        // L'attendu, recalculé ici depuis la base : les places de la PREMIÈRE barre (planche) dans leur ordre — une case, ses paires
        // par N° croissant puis ses places libres —, 7 au plus ; « +N » = les autres places du meuble.
        const att = base.meubles.map((m) => {
          const ns = Object.entries(base.slots).filter(([, s]) => s.m === m.id).map(([n]) => Number(n)).sort((a, b) => a - b);
          const T0 = placesDe(m); const debut = [];
          for (let c = 0; c < m.cols && debut.length < 7; c++) {
            const ici = Object.entries(base.slots).filter(([, s]) => s.m === m.id && s.i === c).map(([n]) => Number(n)).sort((a, b) => a - b);
            for (const n of ici) debut.push(String(n));
            for (let k = ici.length; k < (m.type === 'carton' ? 20 : 1); k++) debut.push('');
          }
          const montre = debut.slice(0, 7);
          return { id: m.id, forme: m.type === 'portant' ? 'portant' : m.type === 'carton' ? 'carton' : 'etagere', occ: ns.length + '/' + T0, plaque: ns.length ? (ns[0] === ns[ns.length - 1] ? String(ns[0]) : ns[0] + '–' + ns[ns.length - 1]) : '', n: ns.length,
            suite: montre, reste: T0 - montre.length, sans: montre.filter((n) => n && Number(n) % 9 === 4).length };
        });
        const pbR = (a, x) => {
          if (!x) return 'absente';
          if (x.occ !== a.occ || !x.plaque.includes(a.plaque)) return 'occ/plaque';
          if (x.forme !== a.forme) return 'forme ' + x.forme;
          const suite = x.spots.map((p) => p.num);
          if (suite.join(',') !== a.suite.join(',')) return 'ordre ' + suite.join(',');
          const pleins = suite.filter(Boolean).map(Number); if (pleins.some((n, k) => k && n <= pleins[k - 1])) return 'pas croissant';
          if (x.spots.some((p, k) => k && p.i < x.spots[k - 1].i)) return 'places pas dans leur ordre';
          if (x.spots.some((p) => (p.num ? p.plaque !== p.num || !p.plaqueEntiere || !p.nSous : p.plaque !== '' || !p.pointilles))) return 'N° sous la paire / libre en pointillés';
          if (x.vig !== a.suite.filter(Boolean).length || x.sans !== a.sans) return 'vignettes';
          if (Number(x.reste) !== a.reste || (a.reste > 0 && x.plusTxt !== '+' + a.reste)) return '+N';
          if (a.forme === 'portant' && (!x.tringle || x.spots.some((p) => !p.croc || !p.pendue || p.planche))) return 'portant';
          if (a.forme === 'etagere' && (x.tringle || x.spots.some((p) => p.croc || !p.planche || !p.posee))) return 'étagère';
          if (a.forme === 'carton' && (x.tringle || !x.boite || x.spots.some((p) => p.croc || p.planche))) return 'carton';
          if (x.barre || x.h > 127 || !x.dedans || !x.chevron || !x.fixes || !x.imgsTaille) return 'rangée';
          return '';
        };
        const ecarts = att.map((a) => ({ a, pb: pbR(a, R.find((y) => y.id === a.id)) })).filter((z) => z.pb);
        dit(R.length === base.meubles.length && ecarts.length === 0, `${T} : R — une rangée par rangement : occupé/places, plaque min–max, SON DÉBUT DESSINÉ dans l'ordre de ses places (portant : tringle, crochets ; étagère : paires posées sur la planche ; carton : une boîte), un petit N° sous chaque paire, les libres en pointillés à LEUR place, « +N » places, ≤ 127 px`,
          JSON.stringify({ n: R.length, attendu: base.meubles.length, ecarts: ecarts.slice(0, 2).map((z) => ({ pb: z.pb, a: z.a, vu: R.find((y) => y.id === z.a.id) })) }));
        { // la liste avec un portant, les étagères et le carton à l'écran : leurs photos arrivées (capture si SHOT)
          const dp = base.meubles.find((m) => m.type === 'etagere');
          if (dp) { await pg.evaluate((id) => { const e = document.querySelector(`[data-s4-rangement="${id}"]`); if (e) e.scrollIntoView({ block: 'center' }); }, dp.id); await pg.waitForTimeout(2000);
            const ph = await photosArrivees(pg, '[data-s4-spot]'); dit(ph.vues > 0 && ph.vides.length === 0, `${T} : R — la liste : chaque paire à l'écran qui a une photo la montre`, JSON.stringify(ph));
            if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-formes.png`) }).catch(() => {}); await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(200); }
        }
        // T · les tuiles
        const libresAtt = base.meubles.reduce((s, m) => s + placesDe(m), 0) - Object.keys(base.slots).length;
        const Tu = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-s4-tuile]')].map((e) => [e.getAttribute('data-s4-tuile'), e.getAttribute('data-s4-n')])));
        const TuTxt = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-s4-tuile]')].map((e) => [e.getAttribute('data-s4-tuile'), ((e.querySelector('.n-tuile-valeur') || e).textContent || '').trim()])));
        const manque = await pg.evaluate(() => (document.querySelector('[data-s4-tuile="paires"]') || { getAttribute: () => null }).getAttribute('data-s4-manque'));
        // (8 déc.) « Paires » est EXACT (le nombre de la base) ou « — » : jamais « 400+ ».
        dit(Tu.libres === String(libresAtt) && Tu.dorment === String(base.main.vrm_paires_dorment.n) && Tu.paires === String(N) && !/\+/.test(Object.values(TuTxt).join(' ')), `${T} : T — Paires exact (${N}, jamais « ${N}+ »), Places libres (${libresAtt}), Dorment (la publication)`, JSON.stringify({ Tu, TuTxt, manque }));
        // C4 · les cibles
        const petites = await pg.evaluate(() => {
          const el = document.querySelector('[data-s4-ecran]'); if (!el) return ['écran absent'];
          return [...el.querySelectorAll('button, input, [role="button"], a[href]')].filter((x) => { const r = x.getBoundingClientRect(); const s = getComputedStyle(x); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && r.top < innerHeight * 3 && !x.closest('[data-s4-hors-cible]'); })
            // (8 déc., v3) La zone TOUCHÉE : le dessin (pilule de 32) peut déborder par un ::after absolu à encart négatif (44 × 44).
            .map((x) => { const r = x.getBoundingClientRect(); let w = r.width, h = r.height; const a = getComputedStyle(x, '::after');
              if (a.content && a.content !== 'none' && a.position === 'absolute') { const px = (v) => (/px$/.test(v) ? parseFloat(v) : 0); w = Math.max(w, r.width - px(a.left) - px(a.right)); h = Math.max(h, r.height - px(a.top) - px(a.bottom)); }
              return [x.getAttribute('aria-label') || x.textContent.trim().slice(0, 20) || x.className, Math.round(w), Math.round(h)]; }).filter(([, w, h]) => w < 44 || h < 44);
        });
        dit(petites.length === 0, `${T} : C4 — chaque cible fait 44 px au moins`, JSON.stringify(petites.slice(0, 5)));
        // C7 · « N° à réécrire » en une ligne
        const ne = await pg.evaluate(() => { const e = document.querySelector('[data-s4-a-reecrire]'); if (!e) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), n: e.getAttribute('data-s4-a-reecrire') }; });
        dit(ne && ne.h <= 64 && ne.n === '3', `${T} : C7 — « N° à réécrire » : une ligne d'alerte`, JSON.stringify(ne));
        // ── (8 déc., retour du coordinateur : « le réel diffère encore de la maquette ») ──
        // Lecture d'une couleur calculée : [r, g, b] et sa luminance (0 noir … 1 blanc).
        const LUM = `globalThis.lum = (c) => { c = String(c || ''); const n = (c.match(/-?[\\d.]+/g) || []).map(Number); if (n.length < 3) return null; const k = /^color\\(/.test(c) ? 255 : 1; const [r, g, b] = n.slice(0, 3).map((x) => Math.round(x * k)); if (n.length > 3 && n[3] === 0) return null; return { r, g, b, l: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, brut: c }; }; globalThis.fondEff = (e) => { const plein = (c) => { const n = (String(c).match(/-?[\\d.]+/g) || []).map(Number); return n.length >= 3 && !(n.length >= 4 && n[3] === 0); }; for (let x = e; x; x = x.parentElement) { for (const c of [getComputedStyle(x).backgroundColor, getComputedStyle(x, '::before').backgroundColor]) if (plein(c)) return lum(c); if (x.matches('button, [role="button"]')) break; } return null; };`;
        await pg.evaluate(() => { const e = document.querySelector('.vrm-main'); if (e) e.scrollTop = 0; scrollTo(0, 0); }); await pg.waitForTimeout(300);
        // C12 · UNE tête : le grand titre « Stock » et trois ronds au trait (inventaire, +, Messages) ; la barre de la coque n'y montre
        // ni « ‹ Menu » ni icônes ; un seul grand titre visible ; rien ne se chevauche ni n'est coupé.
        const tete = await pg.evaluate(() => {
          const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight; };
          const barre = document.querySelector('.n-barre-titre');
          const dansBarre = barre ? [...barre.querySelectorAll('button, a[href], [role="button"]')].filter(vis).map((b) => b.getAttribute('aria-label') || b.textContent.trim().slice(0, 12)) : [];
          const h1 = [...document.querySelectorAll('h1')].filter(vis).map((h) => h.textContent.trim());
          const t = document.querySelector('[data-s4-tete]'); const ronds = t ? [...t.querySelectorAll('[data-s4-rond]')] : [];
          const titre = t && t.querySelector('[data-s4-titre]'); const rt = titre && titre.getBoundingClientRect();
          const rr = ronds.map((b) => { const r = b.getBoundingClientRect(); const av = getComputedStyle(b, '::before'); return { k: b.getAttribute('data-s4-rond'), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), rd: Math.round(r.right), rond: /50%|9999|999/.test(av.borderRadius) || /50%/.test(getComputedStyle(b).borderRadius), trait: av.boxShadow !== 'none' }; });
          const chevauche = rt ? rr.some((x) => x.l < rt.right - 1 && x.rd > rt.left + 1 && rt.width > 0) : true;
          const coupe = titre ? titre.scrollWidth > titre.clientWidth + 1 : true;
          return { dansBarre, h1, ronds: rr, chevauche, coupe, horsEcran: rr.some((x) => x.rd > innerWidth + 1) };
        });
        dit(tete.dansBarre.length === 0 && tete.h1.length === 1 && tete.h1[0] === 'Stock' && tete.ronds.map((x) => x.k).join(',') === 'scan,plus,messages' && tete.ronds.every((x) => x.w >= 44 && x.h >= 44 && x.rond && x.trait) && !tete.chevauche && !tete.coupe && !tete.horsEcran,
          `${T} : C12 — une seule tête : « Stock » et trois ronds au trait (inventaire, +, Messages), ni « ‹ Menu » ni icônes dans la barre, rien de coupé`, JSON.stringify(tete));
        // C13 · la pilule choisie est à l'encre (sombre : fond clair, texte foncé ; clair : l'inverse), jamais la teinte pâle bleutée.
        const encre = await pg.evaluate((L) => { eval(L); const out = {};
          for (const [k, q] of [['vue', '[data-s4-vue][aria-pressed="true"] .n-i29-pilule'], ['site', '.sm-fsc .n-ad-puce[aria-pressed="true"] .n-ad-puce-pilule']]) {
            const e = document.querySelector(q); if (!e) { out[k] = null; continue; } const s = getComputedStyle(e); const f = fondEff(e), t = lum(s.color); out[k] = { fond: f, texte: t }; }
          return out; }, LUM);
        const okEncre = (x) => x && x.fond && x.texte && (clair ? x.fond.l < 0.2 && x.texte.l > 0.85 : x.fond.l > 0.85 && x.texte.l < 0.2) && Math.abs(x.fond.r - x.fond.b) < 14;
        dit(okEncre(encre.vue) && okEncre(encre.site), `${T} : C13 — la pilule choisie est à l'encre (${clair ? 'clair : fond foncé, texte clair' : 'sombre : fond clair, texte foncé'})`, JSON.stringify(encre));
        // C14 · la rangée des sites : chaque pilule ENTIÈRE à l'écran au repos (aucun « Le… »), rien ne déborde de la page.
        const sites = await pg.evaluate(() => { const d = document.querySelector('.sm-fsc .n-fsc-defile'); if (!d) return null; const rd = d.getBoundingClientRect(); const cs = getComputedStyle(d);
          const fondu = /gradient/.test(cs.maskImage || cs.webkitMaskImage || '') ? 20 : 0;
          const ps = [...d.querySelectorAll('.n-ad-puce')].map((p) => { const r = p.getBoundingClientRect(); return { k: p.getAttribute('data-fsc-site') || p.getAttribute('data-fsc-choix'), l: Math.round(r.left), r: Math.round(r.right) }; });
          return { gauche: Math.round(rd.left), droite: Math.round(rd.right - fondu), coupees: ps.filter((x) => x.l < rd.left - 1 || x.r > rd.right - fondu + 1).map((x) => x.k), n: ps.length, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
        dit(sites && sites.n >= 3 && sites.coupees.length === 0 && sites.sw <= sites.iw, `${T} : C14 — la rangée des sites : chaque pilule entière au repos (aucune coupée), rien ne déborde`, JSON.stringify(sites));
        // C15 · l'ordre de la maquette : la tête, (l'alerte), la recherche, les tuiles, puis les vues.
        const ordre = await pg.evaluate(() => { const y = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top) : null; };
          const b = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().bottom) : null; };
          return { titre: b('[data-s4-tete]'), alerte: y('[data-s4-a-reecrire]'), cherche: y('[data-sr-recherche]'), chercheBas: b('.sr-cherche-ligne'), tuiles: y('[data-s4-tuiles]'), tuilesBas: b('[data-s4-tuiles]'), vues: y('[data-sr-segment]'),
            place: (document.querySelector('[data-sr-cherche]') || {}).placeholder || '' }; });
        const okOrdre = ordre.titre != null && ordre.cherche != null && ordre.tuiles != null && ordre.vues != null && ordre.cherche >= ordre.titre && (ordre.alerte == null || (ordre.alerte >= ordre.titre && ordre.alerte < ordre.cherche)) && ordre.tuiles >= ordre.chercheBas && ordre.vues >= ordre.tuilesBas && ordre.tuiles - ordre.chercheBas < 24 && ordre.vues - ordre.tuilesBas < 24;
        dit(okOrdre, `${T} : C15 — l'ordre de la maquette : la tête, l'alerte, la recherche, les tuiles, les vues`, JSON.stringify(ordre));
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-stock.png`) }).catch(() => {});
        // C11 · la page descendue, la barre dit « Stock » (pas seulement « ‹ Menu »)
        if (r.tel) {
          await pg.mouse.move(195, 500); await pg.mouse.wheel(0, 700); await pg.waitForTimeout(600);
          // (8 déc., fusion v3 — « la tête ne change jamais de forme au défilement ») La tête du Stock RESTE collée en haut, opaque :
          // « Stock » en entier, ses trois ronds ; aucune autre barre (ni petit titre centré, ni « ‹ Menu ») ne paraît.
          const tb = await pg.evaluate(() => { const t = document.querySelector('[data-s4-tete]'); if (!t) return { tete: false }; const h = t.querySelector('[data-s4-titre]'); const r = t.getBoundingClientRect();
            const vis = (e) => { const q = e.getBoundingClientRect(); const s = getComputedStyle(e); return q.width > 0 && q.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
            const autres = [...document.querySelectorAll('.n-barre-titre')].filter(vis).length;
            const fond = getComputedStyle(t).backgroundColor; const n = (fond.match(/-?[\d.]+/g) || []).map(Number);
            return { tete: true, haut: Math.round(r.top), texte: h ? h.textContent.trim() : null, entier: h ? h.scrollWidth <= h.clientWidth + 1 : false, op: h ? getComputedStyle(h).opacity : null,
              ronds: [...t.querySelectorAll('[data-s4-rond]')].filter(vis).length, autres, opaque: n.length >= 3 && !(n.length >= 4 && n[3] < 1), defile: Math.round((document.querySelector('.vrm-main') || {}).scrollTop || scrollY) }; });
          dit(tb.tete && Math.abs(tb.haut) <= 1 && tb.texte === 'Stock' && tb.entier && tb.op === '1' && tb.ronds === 3 && tb.autres === 0 && tb.opaque && tb.defile > 100, `${T} : C11 — la page descendue, la tête reste en haut, opaque : « Stock » en entier et ses trois ronds, aucune autre barre`, JSON.stringify(tb));
          if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-descendu.png`) }).catch(() => {});
          await pg.mouse.wheel(0, -2000); await pg.waitForTimeout(400);
          // C18 · (8 déc., coordinateur) Ouvert DIRECTEMENT (lien), aucun retour ; venu du MENU, « ‹ Menu » au-dessus du titre, dans la
          // tête collée, visible, et son toucher RAMÈNE au Menu.
          const direct = await pg.evaluate(() => !!document.querySelector('[data-s4-retour-menu]'));
          await pg.goto(`http://localhost:${port}/?tab=menu`, { waitUntil: 'domcontentloaded' });
          const entree = pg.locator('[data-n-menu] [data-nav-entree="garage"]').first();
          let viaMenu = false; try { await entree.waitFor({ timeout: 30000 }); await entree.tap({ timeout: 5000 }); viaMenu = true; } catch (_) {}
          await pg.waitForSelector('[data-s4-retour-menu]', { timeout: 10000 }).catch(() => {});
          await pg.waitForTimeout(600);
          const rm = await pg.evaluate(() => { const b = document.querySelector('[data-s4-retour-menu]'); const t = document.querySelector('[data-s4-tete]'); const h = t && t.querySelector('[data-s4-titre]');
            if (!b) return { present: false, ecran: (document.querySelector('.vrm-main') || { getAttribute: () => null }).getAttribute('data-ecran') };
            const r = b.getBoundingClientRect(), rh = h && h.getBoundingClientRect(); const s = getComputedStyle(b); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { present: true, texte: b.textContent.replace(/\s+/g, ' ').trim(), dansTete: !!(t && t.contains(b)), auDessus: !!(rh && r.bottom <= rh.top + 1), h: Math.round(r.height), w: Math.round(r.width),
              visible: r.width > 0 && r.height > 0 && r.top >= 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.5, touche: !!(hit && b.contains(hit)), titre: h ? h.textContent.trim() : null }; });
          if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-menu.png`) }).catch(() => {});
          let apres = null;
          if (rm.present) { try { await pg.locator('[data-s4-retour-menu]').first().tap({ timeout: 5000 }); } catch (_) {}
            await pg.waitForFunction(() => (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') === 'menu', null, { timeout: 6000 }).catch(() => {});
            apres = await pg.evaluate(() => ({ ecran: (document.querySelector('.vrm-main') || { getAttribute: () => null }).getAttribute('data-ecran'), menu: !!document.querySelector('[data-n-menu]') })); }
          dit(!direct && viaMenu && rm.present && /Menu/.test(rm.texte || '') && rm.dansTete && rm.auDessus && rm.visible && rm.touche && rm.h >= 44 && rm.w >= 44 && rm.titre === 'Stock' && apres && apres.ecran === 'menu' && apres.menu,
            `${T} : C18 — ouvert par un lien : aucun retour ; venu du Menu : « ‹ Menu » au-dessus de « Stock », visible, et il ramène au Menu`, JSON.stringify({ direct, viaMenu, rm, apres }));
          // C19 · (§7) La pastille du « + » (les paires À RANGER) : sur Rangements, elle seule dit ce nombre ; sur Liste, qui l'écrit
          // déjà (« N à ranger »), elle se tait.
          const pastille = () => pg.evaluate(() => { const b = document.querySelector('[data-s4-a-ranger]'); const g = document.querySelector('[data-sm-a-ranger]'); const l = document.querySelector('[data-sr-lancer]');
            return { pastille: b ? b.getAttribute('data-s4-a-ranger') : null, groupe: g ? g.getAttribute('data-sm-a-ranger') : null, lancer: l ? l.getAttribute('data-sr-lancer') : null }; });
          await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('[data-s4-rangement]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
          const pR = await pastille();
          await pg.evaluate(() => { try { localStorage.setItem('vrm_stock_vue', 'articles'); } catch (_) {} });
          await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('[data-sm-a-ranger]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
          const pL = await pastille();
          dit(pR.pastille && pR.pastille === pR.lancer && !pR.groupe && pL.groupe && pL.pastille == null, `${T} : C19 — la pastille du « + » (à ranger) : sur Rangements seule à dire ce nombre ; sur Liste (« N à ranger » écrit) elle se tait`, JSON.stringify({ pR, pL }));
          await pg.evaluate(() => { try { localStorage.setItem('vrm_stock_vue', 'rangements'); } catch (_) {} });
          await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('[data-s4-rangement]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
        }
        // C5 · le rangement ouvert : une place libre sans N°
        const m0 = base.meubles[0];
        const ligne = pg.locator(`[data-s4-rangement="${m0.id}"]`).first();
        try { if (r.tel) await ligne.tap({ timeout: 5000 }); else await ligne.click({ timeout: 5000 }); } catch (_) {}
        await pg.waitForSelector(`[data-sm-zoom="${m0.id}"]`, { timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(600);
        if (process.env.SONDE_CSS) { // quelle règle peint une boîte ? (diagnostic, ne juge rien)
          const cdp = await pg.context().newCDPSession(pg); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
          const doc = await cdp.send('DOM.getDocument');
          for (const q of process.env.SONDE_CSS.split('|')) {
            const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: q }); if (!nodeId) { console.log('  sonde', q, 'absent'); continue; }
            const m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId });
            for (const r of m.matchedCSSRules || []) { const pr = r.rule.style.cssProperties.filter((x) => /^(background|background-color|box-shadow|border|padding|min-height)$/.test(x.name) && x.value); if (pr.length) console.log('  sonde', q, '←', r.rule.selectorList.text.slice(0, 160), (r.rule.layers || []).map((l) => l.text).join('>'), pr.map((x) => x.name + ':' + x.value).join('; ')); }
          }
        }
        // C8 · les dizaines se replient et se déplient (une tête de 44 px, « Tout déplier / Tout replier »)
        const etatP = () => pg.evaluate(() => { const ps = [...document.querySelectorAll('[data-s4-paquet]')]; return { n: ps.length, ouverts: ps.filter((p) => p.getAttribute('data-s4-paquet-ouvert') === '1').length,
          places: document.querySelectorAll('[data-s4-place]').length, tetes: ps.map((p) => Math.round(p.querySelector('[data-s4-paquet-bouton]').getBoundingClientRect().height)).filter((h) => h < 44).length,
          tout: (document.querySelector('[data-s4-tout]') || {}).getAttribute ? document.querySelector('[data-s4-tout]').getAttribute('data-s4-tout') : null }; });
        const p0 = await etatP();
        const fermeCle = await pg.evaluate(() => { const p = document.querySelector('[data-s4-paquet][data-s4-paquet-ouvert="0"]'); return p && p.getAttribute('data-s4-paquet'); });
        let bascule = null;
        if (fermeCle) {
          const bt = pg.locator(`[data-s4-paquet-bouton="${fermeCle}"]`);
          await bt.scrollIntoViewIfNeeded().catch(() => {}); if (r.tel) await bt.tap().catch(() => {}); else await bt.click().catch(() => {});
          await pg.waitForTimeout(250);
          const a = await pg.evaluate((k) => document.querySelector(`[data-s4-paquet="${k}"]`).getAttribute('data-s4-paquet-ouvert'), fermeCle);
          if (r.tel) await bt.tap().catch(() => {}); else await bt.click().catch(() => {});
          await pg.waitForTimeout(250);
          const b2 = await pg.evaluate((k) => document.querySelector(`[data-s4-paquet="${k}"]`).getAttribute('data-s4-paquet-ouvert'), fermeCle);
          bascule = a + b2;
        }
        const tout = pg.locator('[data-s4-tout]'); await tout.scrollIntoViewIfNeeded().catch(() => {});
        if (r.tel) await tout.tap().catch(() => {}); else await tout.click().catch(() => {});
        await pg.waitForTimeout(400); const p1 = await etatP();
        if (r.tel) await tout.tap().catch(() => {}); else await tout.click().catch(() => {});
        await pg.waitForTimeout(400); const p2 = await etatP();
        const okP = p0.n > 3 && p0.ouverts >= 1 && p0.ouverts < p0.n && p0.tetes === 0 && bascule === '10' && p1.ouverts === p1.n && p1.tout === 'replier' && p2.ouverts === 0 && p2.places === 0 && p2.tout === 'deplier';
        dit(okP, `${T} : C8 — les dizaines : quelques-unes ouvertes, chacune se replie et se déplie, « Tout déplier / Tout replier »`, JSON.stringify({ p0, bascule, p1, p2 }));
        if (r.tel) await tout.tap().catch(() => {}); else await tout.click().catch(() => {});
        await pg.waitForTimeout(400);
        const lib = await pg.evaluate((id) => {
          const z = document.querySelector(`[data-sm-zoom="${id}"]`); if (!z) return null;
          const libres = [...z.querySelectorAll('[data-s4-libre], [data-sm-cintre-libre], .sm-case:not([data-case-num]), [data-et-reste], .et-place.is-libre')];
          return { n: libres.length, avecN: libres.filter((e) => /\d/.test(e.textContent || '') || e.querySelector('.n-plaque, .sm-n')).length };
        }, m0.id);
        dit(lib && lib.n > 0 && lib.avecN === 0, `${T} : C5 — le rangement ouvert : ses places libres ne portent aucun N°`, JSON.stringify(lib));
        // C16 · le rangement ouvert : UNE tête (son nom en grand titre, « ‹ Stock » au-dessus, les trois ronds), la pilule choisie à
        // l'encre ; une paire SANS photo : tuile neutre (une basket) AVEC sa plaque de N°, distincte d'une place libre (pointillés, sans N°).
        const rk = await pg.evaluate(({ id, L }) => { eval(L);
          const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
          const t = document.querySelector('[data-s4-tete="rangement"]'); const z = document.querySelector(`[data-sm-zoom="${id}"]`);
          const barre = document.querySelector('.n-barre-titre');
          const sans = z ? [...z.querySelectorAll('[data-s4-place][data-case-num]')].filter((p) => p.querySelector('[data-s4-sans-photo]')) : [];
          const libres = z ? [...z.querySelectorAll('[data-s4-libre]')] : [];
          const ph = (p) => { const e = p.querySelector('[data-s4-sans-photo]') || p.querySelector('.s4-cintre-ph'); const s = getComputedStyle(e); return { bord: s.borderStyle, ombre: s.boxShadow !== 'none' }; };
          const s0 = sans[0], l0 = libres[0];
          const pil = document.querySelector('[data-s4-filtre][aria-pressed="true"] .n-i29-pilule'); const ps = pil && getComputedStyle(pil);
          return { titre: t ? (t.querySelector('[data-s4-titre]') || {}).textContent : null, retour: t ? !!t.querySelector('[data-sm-dezoom]') && /Stock/.test(t.querySelector('[data-sm-dezoom]').textContent) : false,
            ronds: t ? t.querySelectorAll('[data-s4-rond]').length : 0, h1: [...document.querySelectorAll('h1, h2')].filter(vis).map((h) => h.textContent.trim()),
            dansBarre: barre ? [...barre.querySelectorAll('button, a[href]')].filter(vis).length : 0,
            sans: sans.length, sansIcone: sans.filter((p) => p.querySelector('[data-s4-sans-photo] svg')).length, sansPlaque: sans.filter((p) => /\d/.test((p.querySelector('.s4-cintre-n') || {}).textContent || '')).length,
            sansAspect: s0 ? ph(s0) : null, libreAspect: l0 ? ph(l0) : null, librePlaque: libres.filter((p) => p.querySelector('.s4-cintre-n')).length,
            pilule: ps ? { fond: fondEff(pil), texte: lum(ps.color) } : null };
        }, { id: m0.id, L: LUM });
        const okRk = rk.titre === m0.name && rk.retour && rk.ronds === 3 && rk.dansBarre === 0 && rk.h1.filter((x) => x === 'Stock' || x === m0.name).length === 1
          && rk.sans > 0 && rk.sansIcone === rk.sans && rk.sansPlaque === rk.sans && rk.sansAspect && rk.libreAspect && rk.sansAspect.bord !== 'dashed' && rk.sansAspect.ombre && rk.libreAspect.bord === 'dashed' && rk.librePlaque === 0 && okEncre(rk.pilule);
        dit(okRk, `${T} : C16 — le rangement ouvert : une tête (« ${m0.name} », « ‹ Stock », trois ronds), pilule à l'encre, une paire sans photo = basket + SA plaque, distincte d'une libre`, JSON.stringify(rk));
        { await pg.evaluate(() => scrollTo(0, 0)); const ph = await photosArrivees(pg, `[data-sm-zoom="${m0.id}"] [data-s4-place][data-case-num]`);
          dit(ph.vues > 0 && ph.vides.length === 0, `${T} : C16 — ${m0.name} ouvert : chaque paire à l'écran qui a une photo la montre`, JSON.stringify(ph)); }
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-ouvert.png`) }).catch(() => {});
        // C17 · une ÉTAGÈRE et un CARTON ouverts : leurs places dans leur ordre (N° croissant), la planche sous chaque paire de
        // l'étagère (le N° dessous), le carton en boîte. Rouge si l'ordre est mélangé.
        for (const typ of ['etagere', 'carton']) {
          const mt = base.meubles.find((m) => m.type === typ); if (!mt) continue;
          await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector(`[data-s4-rangement="${mt.id}"]`, { timeout: 30000 }).catch(() => {});
          const lt = pg.locator(`[data-s4-rangement="${mt.id}"]`).first(); await lt.scrollIntoViewIfNeeded().catch(() => {});
          try { if (r.tel) await lt.tap({ timeout: 5000 }); else await lt.click({ timeout: 5000 }); } catch (_) {}
          await pg.waitForSelector(`[data-sm-zoom="${mt.id}"]`, { timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(600);
          const ph = await photosArrivees(pg, `[data-sm-zoom="${mt.id}"] [data-s4-place][data-case-num]`);
          dit(ph.vues > 0 && ph.vides.length === 0, `${T} : C17 — ${mt.name} ouvert : chaque paire à l'écran qui a une photo la montre`, JSON.stringify(ph));
          const o = await pg.evaluate((id) => {
            const z = document.querySelector(`[data-sm-zoom="${id}"]`); if (!z) return null;
            const ps = [...z.querySelectorAll('[data-s4-paquet-ouvert="1"] [data-s4-place]')];
            const gr = z.querySelector('.s4-cintres');
            return { forme: gr ? gr.getAttribute('data-s4-forme') : null, boite: gr ? getComputedStyle(gr).boxShadow !== 'none' : false,
              places: ps.map((p) => { const ph = p.querySelector('.s4-cintre-ph'), pl = p.querySelector('.s4-planche-seg'), n = p.querySelector('.s4-cintre-n, .s4-cintre-lib');
                const a = ph && ph.getBoundingClientRect(), b = pl && pl.getBoundingClientRect(), c = n && n.getBoundingClientRect();
                return { i: Number((p.getAttribute('data-sm-case') || ':').split(':')[1]), num: p.getAttribute('data-case-num') || '', planche: !!pl, posee: !!(a && b && b.top >= a.bottom - 0.5 && b.top - a.bottom <= 4 && (!c || c.top >= b.bottom - 0.5)) }; }) };
          }, mt.id);
          const pb = !o ? 'pas ouvert' : o.forme !== typ ? 'forme ' + o.forme : !o.places.length ? 'vide'
            : o.places.some((p, k) => k && p.i < o.places[k - 1].i) ? 'places' : (() => { const n = o.places.map((p) => p.num).filter(Boolean).map(Number); return n.some((x, k) => k && x <= n[k - 1]) ? 'N° pas croissants' : ''; })()
            || (typ === 'etagere' && o.places.some((p) => !p.planche || !p.posee) ? 'planche' : '') || (typ === 'carton' && (!o.boite || o.places.some((p) => p.planche)) ? 'boîte' : '');
          dit(!pb, `${T} : C17 — ${mt.name} ouvert : ses places dans leur ordre, N° croissants, ${typ === 'etagere' ? 'chaque paire posée sur la planche, son N° dessous' : 'une boîte'}`, JSON.stringify({ pb, forme: o && o.forme, places: o ? o.places.slice(0, 12) : null }));
          if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-ouvert-${typ}.png`) }).catch(() => {});
        }
        // C6 · la recherche saute à la paire : un N° du dernier meuble
        const mz = base.meubles.filter((m) => m.type !== 'carton').slice(-1)[0];
        const cible = Object.entries(base.slots).filter(([, s]) => s.m === mz.id).sort((a, b) => b[1].i - a[1].i).map(([n]) => n)[0]; // la DERNIÈRE place : sa dizaine est repliée par défaut
        await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-sr-cherche]', { timeout: 30000 }).catch(() => {});
        await pg.waitForSelector('[data-s4-rangement], .et-meuble', { timeout: 30000 }).catch(() => {});
        await pg.fill('[data-sr-cherche]', cible).catch(() => {});
        await pg.press('[data-sr-cherche]', 'Enter').catch(() => {});
        // (8 déc.) Le centrage est défilé en douceur, sous une machine chargée : on attend la case À L'ÉCRAN (5 s au plus), puis on juge.
        await pg.waitForFunction(({ id, i }) => { const c = document.querySelector(`[data-sm-case="${id}:${i}"]`); const r = c && c.getBoundingClientRect(); return !!(r && r.bottom > 0 && r.top < innerHeight); }, { id: mz.id, i: base.slots[cible].i }, { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(300);
        const saut = await pg.evaluate(({ id, i }) => {
          const z = document.querySelector(`[data-sm-zoom="${id}"]`);
          const c = document.querySelector(`[data-sm-case="${id}:${i}"]`);
          const r = c && c.getBoundingClientRect();
          const p = c && c.closest('[data-s4-paquet]'); return { ouvert: !!z, dizaine: p ? p.getAttribute('data-s4-paquet-ouvert') : null, vise: !!(c && (c.getAttribute('data-vise') != null || c.matches('[data-sm-vise], .is-vise') || c.querySelector('[data-sm-vise]'))), visible: !!(r && r.bottom > 0 && r.top < innerHeight) };
        }, { id: mz.id, i: base.slots[cible].i });
        dit(saut.ouvert && saut.visible && saut.dizaine === '1', `${T} : C6 — chercher N°${cible} ouvre ${mz.name}, SA dizaine dépliée, SA case à l'écran`, JSON.stringify(saut));
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-cherche.png`) }).catch(() => {});
        // C10 · le filtre des sites vaut pour les rangements : sous « Leboncoin », aucune paire de Vinted SEULEMENT ; la pilule = ce qui est montré.
        await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-fsc-site="leboncoin"]', { timeout: 30000 }).catch(() => {});
        const pil = pg.locator('[data-fsc-site="leboncoin"]').first();
        try { if (r.tel) await pil.tap({ timeout: 5000 }); else await pil.click({ timeout: 5000 }); } catch (_) {}
        await pg.waitForTimeout(800);
        const lbcSet = base.lbc.map(String);
        const f1 = await pg.evaluate(() => {
          const p = document.querySelector('[data-fsc-site="leboncoin"]'); const d = p && p.closest('.n-fsc-defile'); const rp = p && p.getBoundingClientRect(), rd = d && d.getBoundingClientRect();
          return { n: p ? p.getAttribute('data-fsc-n') : null, presse: p ? p.getAttribute('aria-pressed') : null, entiere: !!(rp && rd && rp.left >= rd.left - 1 && rp.right <= rd.right - 19),
            vus: [...document.querySelectorAll('[data-s4-rangement]')].reduce((a, e) => a + Number(e.getAttribute('data-s4-vus') || 0), 0), rangs: document.querySelectorAll('[data-s4-rangement]').length,
            vig: [...document.querySelectorAll('[data-s4-vignette]')].map((e) => e.getAttribute('data-s4-vignette')), sw: document.documentElement.scrollWidth, iw: innerWidth };
        });
        dit(f1.presse === 'true' && f1.n === String(lbcSet.length) && f1.vus === lbcSet.length && f1.vig.every((k) => lbcSet.includes(k)) && f1.vig.length === lbcSet.length && f1.entiere && f1.sw <= f1.iw,
          `${T} : C10 — sous « Leboncoin » : seulement ses ${lbcSet.length} paires (pilule = rangées montrées), aucune de Vinted seul, la pilule entière, rien ne déborde`, JSON.stringify(f1));
        const m0b = base.meubles[0]; const lg = pg.locator(`[data-s4-rangement="${m0b.id}"]`).first();
        try { if (r.tel) await lg.tap({ timeout: 5000 }); else await lg.click({ timeout: 5000 }); } catch (_) {}
        await pg.waitForSelector(`[data-sm-zoom="${m0b.id}"]`, { timeout: 8000 }).catch(() => {});
        const tt = pg.locator('[data-s4-tout="deplier"]'); if (await tt.count()) { try { if (r.tel) await tt.tap(); else await tt.click(); } catch (_) {} }
        await pg.waitForTimeout(500);
        const f2 = await pg.evaluate(() => ({ nums: [...document.querySelectorAll('[data-s4-place][data-case-num]')].map((e) => e.getAttribute('data-case-num')),
          hors: document.querySelectorAll('[data-s4-hors]').length, horsAvecN: [...document.querySelectorAll('[data-s4-hors]')].filter((e) => /\d/.test(e.textContent) || e.querySelector('img, .n-plaque')).length,
          libres: document.querySelectorAll('[data-s4-libre]').length, sw: document.documentElement.scrollWidth, iw: innerWidth }));
        dit(f2.nums.length === lbcSet.length && f2.nums.every((k) => lbcSet.includes(k)) && f2.hors > 0 && f2.horsAvecN === 0 && f2.libres > 0 && f2.sw <= f2.iw,
          `${T} : C10 — le rangement ouvert sous « Leboncoin » : ses paires, les autres places PRISES et muettes (ni N° ni photo), les libres restent libres`, JSON.stringify({ ...f2, nums: f2.nums.slice(0, 8) }));
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-leboncoin.png`) }).catch(() => {});
        // La Grille sous « Leboncoin » : aucune plaque d'une paire de Vinted seul, rien ne déborde
        await pg.evaluate(() => { try { localStorage.setItem('vrm_stock_vue', 'etagere'); } catch (_) {} });
        await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('.et-meuble', { timeout: 30000 }).catch(() => {});
        // (8 déc.) Le choix « Leboncoin » relu après le rechargement : on attend qu'il soit APPLIQUÉ (une place hors filtre), 8 s au plus.
        await pg.waitForSelector('[data-et-hors-filtre]', { timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(800);
        const f3 = await pg.evaluate(() => ({ nums: [...document.querySelectorAll('.et-place[data-case-num]')].map((e) => e.getAttribute('data-case-num')), hors: document.querySelectorAll('[data-et-hors-filtre]').length,
          sw: document.documentElement.scrollWidth, iw: innerWidth, deborde: [...document.querySelectorAll('.et-meuble')].filter((m) => { const r = m.getBoundingClientRect(); return [...m.querySelectorAll('.et-place')].some((p) => { const q = p.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }); }).length }));
        dit(f3.nums.every((k) => lbcSet.includes(k)) && f3.nums.length > 0 && f3.hors > 0 && f3.deborde === 0 && f3.sw <= f3.iw, `${T} : C10 — la Grille sous « Leboncoin » : aucune paire de Vinted seul, aucune place coupée`, JSON.stringify({ ...f3, nums: f3.nums.slice(0, 8) }));
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${N}-${W}-${clair ? 'clair' : 'sombre'}-grille-leboncoin.png`) }).catch(() => {});
        await pg.evaluate(() => { try { localStorage.setItem('vrm_stock_vue', 'rangements'); } catch (_) {} });
        dit(!r.errs.length, `${T} : Q — aucune erreur de page`, JSON.stringify(r.errs.slice(0, 2)));
        dit(await ls('vrm_slots') === slots0 && await ls('vinted_annonce_numeros') === num0, `${T} : Q — l'affichage ne change ni une case ni un N°`, '');
        } catch (e) {
          dit(false, `${T} : la page tient (aucun plantage)`, (r.etat.crash ? 'PLANTAGE de la page' : '') + ' ' + String(e && e.message || e).split('\n')[0]);
        }
        await r.ctx.close().catch(() => {});
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-400 : tout est vert');
  process.exit(ko ? 1 : 0);
})();
