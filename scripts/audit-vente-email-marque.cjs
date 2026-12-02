// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA VENTE PAR E-MAIL RELIÉE À SON N° PAR LA MARQUE DE SA PHOTO » (2 déc. 2026, lot vente-email-marque)
//  Récit : docs/passation/2026-12-02-vente-email-marque.md.
//  Il EXÉCUTE la vraie route (api/email-inbound.js) sur des e-mails de vente INVENTÉS, avec une fausse base cloisonnée
//  (owner, id) et un faux serveur de photos de Vinted qui sert des vignettes JPEG 150 × 200 INVENTÉES : marquées avec la
//  clé du vendeur (la VRAIE règle src/enAttente/filigraneCle.js), non marquées, marquées par un AUTRE vendeur.
//    M1  marque juste, UN dossier ouvert marqué ⇒ la vente porte SON N° (`numeroMarque`, `marqueId`, `marqueEtat: relie`) ;
//    M2  photo non marquée ⇒ rien (« rien ») ; M3 marque d'un AUTRE vendeur (clé de A, e-mail reçu par B) ⇒ rien ;
//    M4  deux fiches au même identifiant · fiche retirée · fiche pas marquée · deux fiches au même N° · identifiant inconnu ⇒ rien ;
//    M5  aucune clé ⇒ AUCUNE image téléchargée ; clé pas lue (522) ⇒ « pas su », aucune image ;
//    M6  image 404, trop lourde, pas un JPEG, serveur qui ne répond pas (borné) ⇒ rien, l'e-mail est rangé (200, jamais 503) ;
//    M7  quarantaine (adresse inconnue) ⇒ rien lu, rien téléchargé ;
//    M8  une image par e-mail de vente, au plus ; la règle est IMPORTÉE (jamais recopiée côté serveur) ;
//    M9  l'app : la ligne de vente e-mail porte le N° de la marque seulement « relie » ; une source « marque » qui contredit
//        une autre ⇒ aucun N° ; le serveur ne passe aucun N° aux suites (double vente, retrait eBay) sur une contradiction ;
//    M10 taux de lecture sur 8 vignettes inventées (JPEG 85) et lectures fausses sur les témoins — dits, jamais devinés.
//  `--prouve` : chaque mutation réaffaiblit une règle ⇒ l'audit doit tomber.
//  Aucune donnée réelle : images, clés, adresses et N° inventés.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { pathToFileURL } = require('url');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  prouver(__filename, path.join(__dirname, '..'), {
    'pas de branchement dans la route': [['api/email-inbound.js', 'Object.assign(data, champsMarque(await marqueDeLaPhoto(data.photo)));', '']],
    'deux fiches au même identifiant admises': [['api/_lib/vente-marque-email.js', 'if (memes.length !== 1) return null;', 'if (!memes.length) return null;']],
    'fiche retirée admise': [['api/_lib/vente-marque-email.js', "str(f.id) && str(f.numero) && !f.retireeAt);", 'str(f.id) && str(f.numero));']],
    'fiche pas marquée admise': [['api/_lib/vente-marque-email.js', 'const memes = ouvertes.filter((f) => f.marquees && f.marqueId', 'const memes = ouvertes.filter((f) => f.marqueId']],
    'deux fiches au même N° admises': [['api/_lib/vente-marque-email.js', 'if (!k || ouvertes.filter((x) => cleN(x.numero) === k).length !== 1) return null;', 'if (!k) return null;']],
    'image téléchargée sans clé': [['api/_lib/vente-marque-email.js', "if (!cleValide(cle)) return { etat: 'sans-cle' };", "if (!cleValide(cle)) { await telecharger(url); return { etat: 'sans-cle' }; }"]],
    'taille de l’image non plafonnée': [['api/_lib/vente-marque-email.js', 'if (b.length < 4 || b.length > MARQUE_EMAIL_OCTETS_MAX ||', 'if (b.length < 4 ||'], ['api/email-inbound.js', 'return b.length > MARQUE_EMAIL_OCTETS_MAX ? null : b;', 'return b;'], ['api/email-inbound.js', "if (Number(r.headers.get('content-length')) > MARQUE_EMAIL_OCTETS_MAX) return null;", '']],
    'contradiction ignorée par les suites': [['api/_lib/vente-marque-email.js', "if (a && b) return cleN(a) === cleN(b) ? a : '';", 'if (a && b) return a;']],
    'l’app prend un N° sans « relie »': [['src/venteEmailFraiche.js', "String(m.marqueEtat || '') === 'relie' ?", 'true ?']],
    'l’écran ignore la marque': [['src/ecrans/Comptabilite.jsx', "if (o && o._numeroMarque) src.push({ source: 'marque', numero: o._numeroMarque });", '']],
    // (La garde « quarantaine » de `marqueDeLaPhoto` est une ceinture : la route range la quarantaine AVANT toute analyse —
    //  M7 juge la route entière ; une mutation de la seule garde reste verte, elle n'est donc pas listée ici.)
  });
  return;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${m} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')}`); } };

const A = '11111111-2222-3333-4444-555555555555';   // propriétaire de l'installation (inventé)
const B = '99999999-8888-7777-6666-555555555555';   // second vendeur (inventé)
process.env.VRM_OWNER_UID = A;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.EMAIL_INBOUND_SECRET = 'cle-banc-notifications';
process.env.VRM_DELAI_SORTANT_MAX_MS = '3000';

const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
webpush.setVapidDetails = () => {};
webpush.sendNotification = async () => ({ statusCode: 201 });
const jpeg = require(path.join(RACINE, 'node_modules', 'jpeg-js'));

// ── Fausse base à état, cloisonnée (owner, id) — la forme de PostgREST (select projeté, filtres eq/like) ──────────────
const base = new Map();
let pannes = [];
const HTML522 = '<!DOCTYPE html><title>522</title>';
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const chemin = (data, expr) => {
  const txt = expr.includes('->>');
  const ks = expr.replace(/^data/, '').split(/->>?/).filter(Boolean);
  let v = data;
  for (const k of ks) v = v && typeof v === 'object' ? v[k] : undefined;
  if (txt) return v == null ? null : (typeof v === 'object' ? JSON.stringify(v) : String(v));
  return v === undefined ? null : v;
};
const projeter = (sel, own, id, data) => {
  if (!sel || sel === '*') return { owner: own, id, data };
  const o = {};
  for (const part of sel.split(',')) {
    const [alias, expr] = part.includes(':') ? part.split(':') : [null, part];
    const e = expr.trim();
    const nom = alias || (e.startsWith('data') ? (e.split(/->>?/).pop()) : e);
    o[nom] = e === 'id' ? id : e === 'owner' ? own : e === 'data' ? data : chemin(data, e);
  }
  return o;
};
const lignes = (u) => {
  const f = [];
  for (const [k, v] of u.searchParams) if (!['select', 'on_conflict', 'limit', 'order'].includes(k)) f.push([k, v]);
  return [...base.entries()].filter(([cle, data]) => {
    const [own, id] = cle.split('|');
    return f.every(([k, v]) => {
      const val = k === 'id' ? id : k === 'owner' ? own : k.startsWith('data->>') ? chemin(data, k) : undefined;
      if (v === 'is.null') return val == null;
      if (v.startsWith('eq.')) return val === v.slice(3);
      if (v.startsWith('like.')) { const re = new RegExp('^' + v.slice(5).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$'); return re.test(String(val)); }
      return true;
    });
  });
};
// Le faux serveur de photos de Vinted : chemin → { octets, status, pend, type }.
const photos = new Map();
let appelsPhotos = [], lecturesMarque = [];
global.fetch = async (url, opts = {}) => {
  const brut = String(url);
  const u = new URL(brut);
  const dec = decodeURIComponent(brut);
  const m = (opts.method || 'GET').toUpperCase();
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  if (/^images\d*\.vinted\.net$/.test(u.hostname)) {
    appelsPhotos.push(brut);
    const p = photos.get(u.pathname);
    if (!p) return new Response('', { status: 404 });
    if (p.pend) return new Promise((res, rej) => { if (opts.signal) opts.signal.addEventListener('abort', () => rej(opts.signal.reason || new Error('abort'))); });
    return new Response(p.octets, { status: p.status || 200, headers: { 'content-type': p.type || 'image/jpeg', 'content-length': String(p.octets.length) } });
  }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname === '/rest/v1/vinted_accounts') return rep([]);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST') {
    const rows = JSON.parse(opts.body || '[]');
    const sansEcraser = /ignore-duplicates/.test(prefer);
    const rendus = [];
    for (const r of rows) { const cle = `${r.owner || A}|${r.id}`; if (sansEcraser && base.has(cle)) continue; base.set(cle, r.data); rendus.push(r); }
    return /return=representation/.test(prefer) ? rep(rendus, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const t = lignes(u);
    for (const [cle] of t) base.set(cle, corps.data);
    return /return=representation/.test(prefer) ? rep(t.map(([cle]) => ({ id: cle.split('|')[1], data: base.get(cle) }))) : new Response('', { status: 204 });
  }
  const sel = u.searchParams.get('select') || '';
  if (/vrm_cle_marque|vrm_fiches_neuves/.test(sel)) lecturesMarque.push(dec);
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
  if (/select=data(&|$)/.test(dec) && /id=eq\.main/.test(dec)) return rep({ message: 'select=data sur main interdit au banc (§4.4)' }, 400);
  if (pannes.some((p) => p(dec))) return new Response(HTML522, { status: 522, headers: { 'content-type': 'text/html' } });
  let out = lignes(u).map(([cle, d]) => projeter(sel, cle.split('|')[0], cle.split('|')[1], d));
  const range = /^(\d+)-(\d+)$/.exec(String((opts.headers && opts.headers.Range) || ''));
  if (range) out = out.slice(+range[1], +range[2] + 1);
  return rep(out);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const pose = (own, id, data) => base.set(`${own}|${id}`, data);
const ventesDe = (own) => [...base.entries()].filter(([k]) => k.startsWith(own + '|email_sale_')).map(([, d]) => d);

// ── Les images inventées : une « paire » procédurale en 960 × 1280 — fond (uni, dégradé ou grain), objet ovale texturé
// (bruit de valeur à plusieurs échelles, comme un cuir ou une toile), semelle claire. Aucune photo réelle.
function imageInventee(k) {
  const W = 960, H = 1280, rgba = new Uint8ClampedArray(W * H * 4);
  let s = ((k + 1) * 2654435761) >>> 0;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  // Bruit de valeur : une grille aléatoire de pas `p`, interpolée (doux) — la texture d'une matière, sans période fixe.
  const bruit = (p) => { const gw = Math.ceil(W / p) + 2, gh = Math.ceil(H / p) + 2, g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    return (x, y) => { const gx = x / p, gy = y / p, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1]; return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy; }; };
  const b1 = bruit(3 + Math.floor(r() * 4)), b2 = bruit(14 + Math.floor(r() * 10)), b3 = bruit(60);
  const genreFond = k % 3, fond = [150 + r() * 90, 150 + r() * 90, 150 + r() * 90], obj = [30 + r() * 180, 30 + r() * 180, 30 + r() * 180];
  const cx = W / 2, cy = H * (0.45 + r() * 0.1), ax = W * (0.32 + r() * 0.08), ay = H * (0.15 + r() * 0.05);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, e = ((x - cx) / ax) ** 2 + ((y - cy) / ay) ** 2, dedans = e < 1, semelle = dedans && y > cy + ay * 0.55;
    let c, t;
    if (dedans) { c = semelle ? [235, 232, 228] : obj; t = semelle ? b1(x, y) * 4 : b1(x, y) * 22 + b2(x, y) * 18; }
    else { c = fond; t = genreFond === 0 ? b1(x, y) * 1.5 : genreFond === 1 ? (y / H - 0.5) * 60 + b1(x, y) * 2 : b1(x, y) * 14 + b2(x, y) * 10 + b3(x, y) * 20; }
    const ombre = !dedans && e < 1.25 ? -40 * (1.25 - e) * 4 : 0;
    for (let ch = 0; ch < 3; ch++) rgba[i + ch] = Math.max(0, Math.min(255, c[ch] + t + ombre));
    rgba[i + 3] = 255;
  }
  return { rgba, w: W, h: H };
}
// Réduction par moyenne de surface EXACTE (couverture fractionnaire, séparable — géométrie juste, comme un redimensionnement
// « antialias » de serveur d'images) dans une boîte 150 × 210 (rapport gardé).
function poidsAxe(n, N) {
  const k = N / n, l = [];
  for (let X = 0; X < N; X++) { const a = X / k, b = (X + 1) / k, w = []; for (let x = Math.floor(a); x < Math.min(n, Math.ceil(b)); x++) { const c = Math.min(b, x + 1) - Math.max(a, x); if (c > 0) w.push([x, c * k]); } l.push(w); }
  return l;
}
function vignette({ rgba, w, h }, bw = 150, bh = 210) {
  const k = Math.min(bw / w, bh / h), W = Math.round(w * k), H = Math.round(h * k);
  const px = poidsAxe(w, W), py = poidsAxe(h, H), tmp = new Float32Array(W * h * 3), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < h; y++) for (let X = 0; X < W; X++) { let r = 0, g = 0, bb = 0; for (const [x, c] of px[X]) { const i = (y * w + x) * 4; r += rgba[i] * c; g += rgba[i + 1] * c; bb += rgba[i + 2] * c; } const o = (y * W + X) * 3; tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = bb; }
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { let r = 0, g = 0, bb = 0; for (const [y, c] of py[Y]) { const o = (y * W + X) * 3; r += tmp[o] * c; g += tmp[o + 1] * c; bb += tmp[o + 2] * c; } const i = (Y * W + X) * 4; out[i] = r; out[i + 1] = g; out[i + 2] = bb; out[i + 3] = 255; }
  return { rgba: out, w: W, h: H };
}
const enJpeg = ({ rgba, w, h }, q = 85) => Buffer.from(jpeg.encode({ data: Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), width: w, height: h }, q).data);
// La chaîne d'une photo publiée : marquée en grand (ou non), JPEG 0,84 (export de l'app), vignette 150 × 210, JPEG.
function vignetteDe(k, { cle = null, id = null, q = 90 } = {}, F) {
  const img = imageInventee(k);
  if (cle) F.poserMarqueCle(img.rgba, img.w, img.h, { cle, id });
  const d1 = jpeg.decode(enJpeg(img, 84), { useTArray: true, formatAsRGBA: true });
  return enJpeg(vignette({ rgba: new Uint8ClampedArray(d1.data.buffer, d1.data.byteOffset, d1.data.byteLength), w: d1.width, h: d1.height }), q);
}

// ── Les e-mails (forme d'un e-mail de vente Vinted, inventé) ─────────────────────────────────────────────────────────
let n = 0;
const chemPhoto = (k) => `/t/0${k % 10}_00c8e_InventeeAbCdEfGh${String(k).padStart(4, '0')}/150x210/8317${String(k).padStart(4, '0')}.jpeg`;
const vente = (to, k, article = 'Baskets inventées') => ({ messageId: `<vente-${++n}-${k}@audit>`, from: "\"L'équipe Vinted\" <no-reply@vinted.fr>", to, subject: 'Ton article s\'est vendu',
  text: `Bonne nouvelle !\nacheteur_banc a acheté ${article} 60,00 €\nPrépare ton colis.`,
  html: `<p>Bonne nouvelle !</p><img src="https://images1.vinted.net${chemPhoto(k)}?s=abcdef0123456789"><p>acheteur_banc a acheté ${article} 60,00 €</p>`, attachments: [] });

(async () => {
  // Une minuterie tenue : les délais du serveur sont `unref` — sans elle, un serveur de photos muet viderait la boucle.
  const tenue = setInterval(() => {}, 1000);
  let F = null, L = null, inbound = null, VEF = null, BVE = null;
  await essaie('chargement', async () => {
    F = await import(pathToFileURL(path.join(RACINE, 'src', 'enAttente', 'filigraneCle.js')).href);
    inbound = await import(pathToFileURL(path.join(RACINE, 'api', 'email-inbound.js')).href);
    VEF = await import(pathToFileURL(path.join(RACINE, 'src', 'venteEmailFraiche.js')).href);
    BVE = await import(pathToFileURL(path.join(RACINE, 'src', 'bordereauVenteEmail.js')).href);
  });
  await essaie('module', async () => { L = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'vente-marque-email.js')).href); });
  dit(!!L, 'M0 la règle serveur existe (api/_lib/vente-marque-email.js)');
  if (!F || !inbound) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  let libPreuve = null; try { libPreuve = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'preuve-adresse.js')).href); } catch (_) {}
  const recoit = async (mail) => { const res = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-notifications' }, body: JSON.parse(JSON.stringify(mail)) }, res); return res; };

  const cleDe = (s) => crypto.createHash('sha256').update('vendeur-invente-' + s).digest('hex');
  const CLE_A = cleDe('A'), CLE_B = cleDe('B');
  const ID = 424242, ID2 = 515151;
  const fiche = (id, numero, o = {}) => ({ id, numero, origine: 'en-attente', marquees: true, marqueId: ID, marqueV: 2, ...o });
  const reset = ({ cleA = CLE_A, cleB = CLE_B, fichesA, fichesB } = {}) => {
    base.clear(); pannes = []; appelsPhotos = []; lecturesMarque = [];
    if (typeof inbound.oublierMemoEnAttente === 'function') inbound.oublierMemoEnAttente();
    pose(A, 'vrm_email_owners', { adresses: { 'a@vrm.test': { owner: A } } });
    pose(B, 'vrm_email_owners', { adresses: { 'b@vrm.test': { owner: B } } });
    if (libPreuve) pose(libPreuve.PROPRIETAIRE_NEUTRE, libPreuve.idPreuve(B, 'b@vrm.test'), { owner: B, adresse: 'b@vrm.test', etat: 'prouvee' });
    pose(A, 'main', { vinted_annonce_numeros: {}, ...(cleA ? { vrm_cle_marque: { cle: cleA, at: '2026-12-01T10:00:00Z' } } : {}), vrm_fiches_neuves: fichesA || { f1: fiche('f1', '37') } });
    pose(B, 'main', { vinted_annonce_numeros: {}, ...(cleB ? { vrm_cle_marque: { cle: cleB } } : {}), vrm_fiches_neuves: fichesB || { g1: fiche('g1', '12') } });
  };
  // Les vignettes du banc (une fois) : 0 marquée A/ID · 1 non marquée · 2 marquée A/ID2 · 3 marquée B/ID.
  const V = {};
  await essaie('vignettes', async () => {
    V.a = vignetteDe(3, { cle: CLE_A, id: ID }, F); V.nu = vignetteDe(3, {}, F); V.a2 = vignetteDe(3, { cle: CLE_A, id: ID2 }, F); V.b = vignetteDe(3, { cle: CLE_B, id: ID }, F);
  });
  const sert = (k, octets, o = {}) => photos.set(chemPhoto(k), { octets, ...o });
  const derniere = (own) => { const l = ventesDe(own); return l[l.length - 1] || {}; };
  const lueA = (() => { try { const d = jpeg.decode(V.a, { useTArray: true, formatAsRGBA: true }); return F.lireMarqueCle(d.data, d.width, d.height, CLE_A); } catch (_) { return null; } })();
  dit(lueA && lueA.etat === 'lu' && lueA.id === ID, 'M0 la vignette de référence (150 × 200, JPEG 90) se relit avec la clé de A', JSON.stringify(lueA));

  console.log('\n── M1. Marque juste, UN dossier ⇒ SON N°');
  await essaie('M1', async () => {
    reset(); sert(1, V.a);
    const r = await recoit(vente('a@vrm.test', 1));
    const v = derniere(A);
    dit(r.code === 200 && v.type === 'vente', 'M1 l’e-mail est rangé (200)', JSON.stringify(r.corps));
    dit(v.marqueEtat === 'relie' && v.numeroMarque === '37' && v.marqueId === ID, 'M1 la vente porte le N°37 de SON dossier (marqueEtat relie, marqueId)', JSON.stringify({ e: v.marqueEtat, n: v.numeroMarque, id: v.marqueId }));
    dit(appelsPhotos.length === 1, 'M8 une seule image téléchargée pour cet e-mail', appelsPhotos.length);
    dit(lecturesMarque.length >= 2 && lecturesMarque.every((u) => /owner=eq\./.test(u) && !/select=data(&|$)/.test(u)), 'M1 clé et fiches lues en projection, chez CE vendeur (owner=eq.)', JSON.stringify(lecturesMarque));
  });

  console.log('\n── M2/M3. Pas de marque, marque d’un autre vendeur ⇒ rien');
  await essaie('M2', async () => {
    reset(); sert(2, V.nu);
    const r = await recoit(vente('a@vrm.test', 2)); const v = derniere(A);
    dit(r.code === 200 && v.type === 'vente' && !v.numeroMarque && v.marqueEtat === 'rien', 'M2 photo non marquée ⇒ rangée, aucun N° (« rien »)', JSON.stringify({ c: r.code, e: v.marqueEtat, n: v.numeroMarque }));
  });
  await essaie('M3', async () => {
    reset(); sert(3, V.a);   // marquée par A ; l'e-mail arrive à l'adresse de B, qui a un dossier au MÊME identifiant
    const r = await recoit(vente('b@vrm.test', 3)); const v = derniere(B);
    dit(r.code === 200 && v.type === 'vente' && !v.numeroMarque, 'M3 marque de A reçue par B (même identifiant chez B) ⇒ rien : la clé de B ne la lit pas', JSON.stringify({ c: r.code, e: v.marqueEtat, n: v.numeroMarque }));
    dit(ventesDe(A).length === 0, 'M3 rien chez A : l’adresse de RÉCEPTION décide');
    reset(); sert(3, V.b);
    await recoit(vente('a@vrm.test', 3));
    dit(!derniere(A).numeroMarque, 'M3 marque de B reçue par A ⇒ rien', JSON.stringify(derniere(A)));
  });

  console.log('\n── M4. Le dossier doit être SEUL');
  const casM4 = [
    ['deux fiches au même identifiant', { f1: fiche('f1', '37'), f2: fiche('f2', '38') }],
    ['la fiche est retirée', { f1: fiche('f1', '37', { retireeAt: '2026-12-01T00:00:00Z' }) }],
    ['la fiche n’est pas marquée', { f1: fiche('f1', '37', { marquees: false }) }],
    ['deux fiches ouvertes au même N°', { f1: fiche('f1', '37'), f2: fiche('f2', '037', { marqueId: 999 }) }],
    ['identifiant inconnu (aucune fiche)', { f9: fiche('f9', '40', { marqueId: 777 }) }],
  ];
  for (const [nom, fichesA] of casM4) await essaie('M4 ' + nom, async () => {
    reset({ fichesA }); sert(4, V.a);
    const r = await recoit(vente('a@vrm.test', 4)); const v = derniere(A);
    dit(r.code === 200 && v.type === 'vente' && !v.numeroMarque && !v.marqueId, `M4 ${nom} ⇒ aucun N°, l’e-mail rangé`, JSON.stringify({ c: r.code, e: v.marqueEtat, n: v.numeroMarque }));
  });
  await essaie('M4 autre identifiant', async () => {
    reset(); sert(4, V.a2);
    await recoit(vente('a@vrm.test', 4));
    dit(!derniere(A).numeroMarque && derniere(A).marqueEtat === 'sans-dossier', 'M4 marque juste d’un AUTRE dossier (identifiant sans fiche) ⇒ rien relié (« sans-dossier », gardé pour mesurer)', JSON.stringify(derniere(A)));
  });

  console.log('\n── M5. Sans clé : aucune image');
  await essaie('M5', async () => {
    reset({ cleA: null }); sert(5, V.a);
    const r = await recoit(vente('a@vrm.test', 5)); const v = derniere(A);
    dit(r.code === 200 && v.type === 'vente' && !v.numeroMarque && appelsPhotos.length === 0, 'M5 aucune clé ⇒ rangé, AUCUNE image téléchargée', JSON.stringify({ c: r.code, photos: appelsPhotos.length }));
    reset(); sert(5, V.a); pannes = [(u) => /vrm_cle_marque/.test(u)];
    const r2 = await recoit(vente('a@vrm.test', 5)); const v2 = derniere(A);
    dit(r2.code === 200 && v2.type === 'vente' && !v2.numeroMarque && v2.marqueEtat === 'pas-su' && appelsPhotos.length === 0, 'M5 clé pas lue (522) ⇒ « pas su », aucune image, rangé (200, pas 503)', JSON.stringify({ c: r2.code, e: v2.marqueEtat, photos: appelsPhotos.length }));
    reset(); sert(5, V.a); pannes = [(u) => /vrm_fiches_neuves/.test(u)];
    await recoit(vente('a@vrm.test', 5));
    dit(!derniere(A).numeroMarque && derniere(A).marqueEtat === 'pas-su', 'M5 fiches pas lues ⇒ « pas su », rien relié', JSON.stringify(derniere(A)));
  });

  console.log('\n── M6. Image absente, lourde, pas un JPEG, serveur muet ⇒ rangé');
  await essaie('M6', async () => {
    reset();   // aucune image servie : 404
    const r = await recoit(vente('a@vrm.test', 6));
    dit(r.code === 200 && derniere(A).type === 'vente' && !derniere(A).numeroMarque, 'M6 image 404 ⇒ rangé, rien', JSON.stringify(r.corps));
    // Trop lourde : une vraie image MARQUÉE de 960 × 1280 en JPEG 100 (> 400 Ko) — sans plafond, elle se lirait.
    const g = imageInventee(9); { let z = 7; for (let i = 0; i < g.rgba.length; i++) if ((i & 3) !== 3) { z = (z * 1103515245 + 12345) >>> 0; g.rgba[i] = Math.max(0, Math.min(255, g.rgba[i] + ((z >>> 16) % 41) - 20)); } } F.poserMarqueCle(g.rgba, g.w, g.h, { cle: CLE_A, id: ID });
    const grosse = enJpeg({ rgba: g.rgba.subarray(0, 960 * 1280 * 4), w: 960, h: 1280 }, 100);
    reset(); sert(6, grosse);
    await recoit(vente('a@vrm.test', 6));
    dit(grosse.length > 400 * 1024 && !derniere(A).numeroMarque, `M6 image de ${Math.round(grosse.length / 1024)} Ko (au-delà du plafond) ⇒ rien n’est décodé`, JSON.stringify({ ko: grosse.length, v: derniere(A).numeroMarque }));
    reset(); sert(6, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), { type: 'image/png' });
    await recoit(vente('a@vrm.test', 6));
    dit(!derniere(A).numeroMarque && derniere(A).type === 'vente', 'M6 pas un JPEG ⇒ rien, rangé');
    reset(); sert(6, V.a, { pend: true });
    const t0 = Date.now(); const r4 = await recoit(vente('a@vrm.test', 6)); const dt = Date.now() - t0;
    dit(r4.code === 200 && derniere(A).type === 'vente' && !derniere(A).numeroMarque && dt < 9000, `M6 serveur de photos muet ⇒ rangé en ${dt} ms (borné), rien`, JSON.stringify({ c: r4.code, dt }));
  });

  console.log('\n── M7. Quarantaine');
  await essaie('M7', async () => {
    reset(); sert(7, V.a);
    const r = await recoit(vente('inconnue@ailleurs.test', 7));
    dit(r.code === 200 && appelsPhotos.length === 0 && lecturesMarque.length === 0, 'M7 adresse inconnue (quarantaine) ⇒ aucune clé lue, aucune image', JSON.stringify({ c: r.code, photos: appelsPhotos.length, lect: lecturesMarque.length }));
  });

  console.log('\n── M8. Une règle, importée');
  await essaie('M8', async () => {
    const src = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api', '_lib', 'vente-marque-email.js'), 'utf8'));
    dit(/from '\.\.\/\.\.\/src\/enAttente\/filigraneCle\.js'/.test(src), 'M8 le serveur IMPORTE la règle de la marque (src/enAttente/filigraneCle.js)');
    const autres = fs.readdirSync(path.join(RACINE, 'api', '_lib')).filter((f) => f.endsWith('.js') && /function\s+lireMarqueCle\b|function\s+poserMarqueCle\b/.test(fs.readFileSync(path.join(RACINE, 'api', '_lib', f), 'utf8')));
    dit(autres.length === 0, 'M8 aucune copie de la règle dans api/_lib', autres.join(','));
    reset(); sert(8, V.nu);
    const mail = vente('a@vrm.test', 8); mail.html += `<img src="https://images1.vinted.net${chemPhoto(18)}?s=1"><img src="https://images1.vinted.net${chemPhoto(28)}?s=2">`;
    sert(18, V.a); sert(28, V.a);
    await recoit(mail);
    dit(appelsPhotos.length === 1 && !derniere(A).numeroMarque, 'M8 trois photos dans l’e-mail ⇒ UNE seule téléchargée (la photo de l’article), les autres jamais', JSON.stringify(appelsPhotos.length));
  });

  console.log('\n── M9. L’app et les suites');
  await essaie('M9', async () => {
    const q = VEF.requeteVentesEmail(Date.parse('2026-12-02T10:00:00Z'));
    dit(/numeroMarque:meta->>numeroMarque/.test(q) && /marqueEtat:meta->>marqueEtat/.test(q) && !/select=data/.test(q), 'M9 la lecture de l’app projette marqueEtat et numeroMarque (meta), jamais data', q);
    const acc = { vinted_user_id: '9001', login: 'boutique_a' };
    const ligne = (o) => (VEF.ventesEmailFraiches({ comptes: [acc], ventes: [], lectures: { 9001: Date.parse('2026-12-02T08:00:00Z') }, ko: [], ecarte: () => false,
      mails: [{ id: 'email_sale_tx70000001', type: 'vente', tx: '70000001', uid: '9001', at: '2026-12-02T09:00:00Z', titre: 'Paire', prix: '50', ...o }] }) || [])[0] || {};
    dit(ligne({ marqueEtat: 'relie', numeroMarque: '37' })._numeroMarque === '37', 'M9 « relie » ⇒ la ligne porte _numeroMarque', JSON.stringify(ligne({ marqueEtat: 'relie', numeroMarque: '37' })));
    dit(!ligne({ marqueEtat: 'rien', numeroMarque: '37' })._numeroMarque && !ligne({ marqueEtat: 'pas-su', numeroMarque: '37' })._numeroMarque && !ligne({ numeroMarque: '37' })._numeroMarque, 'M9 « rien », « pas su » ou sans état ⇒ aucun N° de marque');
    const d1 = BVE.decisionNumeroVenteEmail([{ source: 'marque', numero: '37' }]);
    const d2 = BVE.decisionNumeroVenteEmail([{ source: 'marque', numero: '37' }, { source: 'annonce', numero: '038' }]);
    const d3 = BVE.decisionNumeroVenteEmail([{ source: 'marque', numero: '37' }, { source: 'annonce', numero: '037' }]);
    dit(d1.etat === 'sur' && d1.numero === '37' && d2.etat === 'contredit' && !d2.numero && d3.etat === 'sur', 'M9 la marque seule ⇒ N°37 ; contredite par une autre source ⇒ aucun ; « 037 » = « 37 »', JSON.stringify([d1, d2, d3]));
    const ecran = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8'));
    const bloc = (/const numeroVenteEmail = \(o, b0\) => \{[\s\S]*?return decisionNumeroVenteEmail\(src\);/.exec(ecran) || [''])[0];
    dit(/o\._numeroMarque\)\s*src\.push\(\{ source: 'marque', numero: o\._numeroMarque \}\)/.test(bloc), 'M9 l’écran Ventes compte la marque comme UNE source de la décision du N° (contredite ⇒ aucun)');
    if (L) {
      dit(L.numeroDesSuites('231', '37') === '' && L.numeroDesSuites('', '37') === '37' && L.numeroDesSuites('37', '') === '37' && L.numeroDesSuites('037', '37') === '037', 'M9 suites du serveur : deux N° différents ⇒ aucun ; un seul ⇒ lui', '');
      dit(JSON.stringify(L.champsMarque({ etat: 'sans-cle' })) === '{}' && JSON.stringify(L.champsMarque({ etat: 'sans-photo' })) === '{}', 'M9 « sans clé » / « sans photo » ne posent rien sur la vente');
    }
  });

  console.log('\n── M10. Taux de lecture (8 vignettes inventées 150 × 200, JPEG 90 / 85 / 80) et témoins');
  await essaie('M10', async () => {
    const st = { 90: 0, 85: 0, 80: 0 }; let fausses = 0, temoinsFaux = 0, ms = 0, lectures = 0;
    for (let k = 10; k < 18; k++) {
      const id = 1000 + k * 37;
      for (const q of [90, 85, 80]) for (const [cas, cle] of [['marquee', CLE_A], ['nue', null], ['autre', CLE_B]]) {
        if (cas !== 'marquee' && q !== 80) continue;   // les témoins : à la qualité la plus basse (le plus de bruit)
        const j = jpeg.decode(vignetteDe(k, cle ? { cle, id, q } : { q }, F), { useTArray: true, formatAsRGBA: true });
        const t0 = Date.now(); const lu = F.lireMarqueCle(j.data, j.width, j.height, CLE_A); ms += Date.now() - t0; lectures++;
        if (cas === 'marquee') { if (lu.etat === 'lu' && lu.id === id) st[q]++; else if (lu.etat === 'lu') fausses++; } else if (lu.etat === 'lu') temoinsFaux++;
      }
    }
    console.log(`   lues justes : JPEG 90 ${st[90]}/8 · JPEG 85 ${st[85]}/8 · JPEG 80 ${st[80]}/8 · lues fausses ${fausses} · témoins lus ${temoinsFaux}/16 · ${Math.round(ms / lectures)} ms par lecture`);
    dit(fausses === 0 && temoinsFaux === 0, 'M10 aucune lecture fausse, aucun témoin lu (photo nue, clé d’un autre vendeur)', `${fausses} / ${temoinsFaux}`);
    dit(st[90] >= 6, `M10 JPEG 90 : au moins 6 vignettes sur 8 relues (${st[90]}/8) — une vignette pas lue ne relie rien`, st[90]);
  });

  clearInterval(tenue);
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
