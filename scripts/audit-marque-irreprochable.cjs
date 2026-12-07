// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA MARQUE À CLÉ, VERSION 2 : IRRÉPROCHABLE (2 déc. 2026, lot marque-irreprochable)
//
//  Julien : « le filigrane doit être irréprochable » ; « pas reconnu à part la photo quand elle est modifiée » ; « on va
//  peut-être republier des articles et échanger les photos, donc le filigrane doit s'adapter ».
//  Ce que l'audit EXÉCUTE (la vraie règle src/enAttente/filigraneCle.js, en Node, sur des photos INVENTÉES) :
//    G1  la GRILLE est retrouvée : recadrage 13 % décentré, rotation 3°, zoom 1,4 ⇒ l'identifiant juste ;
//    O1  le MIROIR et le QUART DE TOUR ⇒ l'identifiant juste ;
//    E1  la CORRECTION D'ERREURS : sous un bruit fort et un flou, l'identifiant juste ; le code seul sous bruit σ = 1 : ≥ 90 % de mots justes (répétition seule : ≈ 7 %) ;
//    F1  AUCUNE LECTURE FAUSSE : photos sans marque lues avec des clés tirées au hasard, photos marquées par un AUTRE vendeur
//        ⇒ « rien » à chaque fois ; F2 la borne calculée (TENTATIVES_MAX × 2⁻⁴⁰) < 10⁻⁹ ;
//    A1  une marque reposée sur une photo refaite s'ALIGNE sur celle qui se lit encore (corrélation ≥ 0,4) ;
//    I1  20 photos IDENTIQUES marquées de 20 identifiants ⇒ chacune LE SIEN (et recadrée de 10 %) ;
//    V1  la VERSION 1 (photos déjà marquées) se relit — seulement si l'identifiant est l'un de SES dossiers v1 ;
//    C1  la copie de la règle dans l'extension (<filigrane-cle-regle>) est IDENTIQUE à l'app ;
//    S1  une photo AJOUTÉE à un dossier marqué reçoit SA marque ; déjà marquée du dossier ⇒ inchangée ; REFAITE par l'app ⇒ reposée
//        en dernier ; marquée d'un AUTRE
//        dossier ⇒ inchangée et dite (« conflit ») ; deux fiches ouvertes au même N° ⇒ rien n'est posé ;
//    R1  REPUBLIÉE (nouvelle annonce, même photo) ⇒ le MÊME dossier et le MÊME N° ; l'ancienne encore en ligne ⇒ conflit ;
//    R2  deux identifiants sur les photos d'une annonce (« x ») ⇒ pas su ; une annonce SANS marque ⇒ rien (numérotation
//        classique : « une annonce sans numéro en reçoit un ») ;
//    Q1  l'invisibilité : PSNR ≥ 40 dB, grain d'un fond uni ≤ 0,6 % de sa luminance (loi de Weber).
//    D1  (2 déc., « la marque EN DERNIER, puis relue ») `marquerVerifie` : une photo au fond BLANC PUR (fond blanchi par
//        « Améliorer ») que la marque simple ne passe pas à travers le « site » simulé est RENFORCÉE jusqu'à se relire ; une forme
//        illisible ⇒ { ok: false } et la photo INCHANGÉE (jamais « marquée » sans preuve) ; un autre identifiant lu ⇒ refus ;
//        une photo ordinaire passe au premier pas (la marque d'avant, inchangée).
//    W1  chaque chemin de l'app qui marque passe par la marque vérifiée : préparation et studio (photos.js), Republier à la
//        main (le Worker et son repli), Republier de l'extension (marqueApresReglage).
//  `--mutation` : douze mutations (dans des COPIES de la règle) — grille retirée, miroir retiré, correction d'erreurs remplacée par
//  une simple répétition, somme de 40 bits retirée, alignement ignoré, photo d'un autre dossier remarquée, copie de l'extension modifiée — chacune
//  doit ROUGIR l'audit ; rend 0 seulement si toutes rougissent.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), url = require('url');
const RACINE = path.join(__dirname, '..');
const SITE_K = 0.6, SITE_Q = 3, SITE_T = 0;   // D1 : le « site » simulé (réduit à 60 %, quantifié à 3 niveaux)
const REGLE = path.join(RACINE, 'src', 'enAttente', 'filigraneCle.js');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const DOSSIER = path.join(RACINE, 'src', 'enAttente', 'marqueDossier.js');
const ENATTENTE = path.join(RACINE, 'src', 'enAttente.js');

const MUTATIONS = {
  grille: { f: 'regle', sections: ['G1'], av: 'function grillesCandidates(A, Pattendu, rw, rh, combien = 10) {', ap: 'function grillesCandidates(A, Pattendu, rw, rh, combien = 10) { return [];' },
  miroir: { f: 'regle', sections: ['O1'], av: '    for (let o = 0; o < 8; o++) {\n      if (seule >= 0 && o !== seule) continue;', ap: '    for (let o = 0; o < 1; o++) {\n      if (seule >= 0 && o !== seule) continue;' },
  ecc: { f: 'regle', sections: ['E1'], av: 'function coder(info) {', ap: 'function coder(info) { return info.concat(new Array(K_CONV - 1).fill(0)).flatMap((b) => [b, b, b]);',
    av2: 'function viterbi(souple) {', ap2: 'function viterbi(souple) { { const out = []; for (let t = 0; t < N_INFO; t++) out.push(souple[3 * t] + souple[3 * t + 1] + souple[3 * t + 2] > 0 ? 1 : 0); return out; }' },
  somme: { f: 'regle', sections: ['F1'], av: '  if (!idValide(id)) return null;\n  const [h1, h2] = macCle(f, id);', ap: '  if (!idValide(id)) return null;\n  return id;\n  const [h1, h2] = macCle(f, id);' },
  dossier: { f: 'dossier', sections: ['S1'], av: "  if (lu.etat === 'lu' && lu.id !== d.id) return { img, etat: 'conflit' };\n", ap: '' },
  alignement: { f: 'regle', sections: ['A1'], av: '  const g = geometrie, M = G * SB', ap: '  const g = null, M = G * SB' },
  copie: { f: 'bg', sections: ['C1'], av: 'export const BITS_MAC_CLE = 40;', ap: 'export const BITS_MAC_CLE = 40;' },
  verification: { f: 'regle', sections: ['D1'], av: "    if (lus.every((l) => l.etat === 'lu' && l.id === id)) {", ap: '    if (true) {' },
  marge: { f: 'regle', sections: ['D1'], av: '      const mg = marge > 0 ?', ap: '      const mg = false ?' },
  cablage: { f: 'texte', sections: ['W1'], fichier: 'src/enAttente/photos.js', av: 'v = await marquerPixelsVerifies(d.data', ap: 'v = { ok: K_POSE(d.data' },
  bruit: { f: 'texte', sections: ['W1'], fichier: 'src/enAttente/marqueVerifiee.js', av: 'BRUIT_MARGE = 2.5;', ap: 'BRUIT_MARGE = 0;' },
  formes: { f: 'texte', sections: ['W1'], fichier: 'src/enAttente/marqueVerifiee.js', av: 'Object.freeze({ long: 800, q: 0.7 })', ap: 'Object.freeze({ long: 800, q: 0.8 })' },
};

async function charger(fichier, remplacements) {
  let t = fs.readFileSync(fichier, 'utf8');
  for (const [a, b] of remplacements) { if (!t.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); t = t.replace(a, b); }
  if (!remplacements.length) return import(url.pathToFileURL(fichier).href);
  const tmp = path.join(os.tmpdir(), `audit-marque-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, t);
  try { return await import(url.pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}

// ── Photos inventées (aucune donnée réelle), transformations en JS ─────────────
const rnd = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function photo(seed, w = 600, h = 800) {
  const r = rnd(seed), d = new Uint8ClampedArray(w * h * 4);
  // Décor : des taches rondes au hasard (aucune grille), un objet texturé au centre, un léger bruit.
  const taches = Array.from({ length: 60 }, () => [r() * w, r() * h, 30 + r() * 120, (r() - 0.5) * 50]);
  const cx = w * (0.4 + 0.2 * r()), cy = h * (0.45 + 0.1 * r()), rx = w * 0.3, ry = h * 0.16, col = [60 + 150 * r(), 60 + 150 * r(), 60 + 150 * r()];
  const fond = 150 + 60 * r();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = fond; for (const [tx, ty, tr, ta] of taches) { const q = ((x - tx) ** 2 + (y - ty) ** 2) / (tr * tr); if (q < 1) v += ta * (1 - q); }
    const dans = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    const i = (y * w + x) * 4;
    const g = dans ? (r() - 0.5) * 50 : 0;
    for (let c = 0; c < 3; c++) d[i + c] = (dans ? col[c] + g : v) + (r() - 0.5) * 10;
    d[i + 3] = 255;
  }
  return { w, h, data: d };
}
const copie = (p) => ({ w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) });
const px = (p, x, y, c) => { x = Math.max(0, Math.min(p.w - 1, x)); y = Math.max(0, Math.min(p.h - 1, y)); return p.data[(y * p.w + x) * 4 + c]; };
const bil = (p, x, y, c) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; return (px(p, x0, y0, c) * (1 - fx) + px(p, x0 + 1, y0, c) * fx) * (1 - fy) + (px(p, x0, y0 + 1, c) * (1 - fx) + px(p, x0 + 1, y0 + 1, c) * fx) * fy; };
function transformer(p, W, H, f) {   // f(X, Y) → [x, y] dans la source (null = blanc)
  const d = new Uint8ClampedArray(W * H * 4);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const s = f(X, Y), i = (Y * W + X) * 4;
    for (let c = 0; c < 3; c++) d[i + c] = s ? bil(p, s[0], s[1], c) : 255; d[i + 3] = 255; }
  return { w: W, h: H, data: d };
}
const rogne = (p, l, t, r, b) => transformer(p, Math.round(p.w * (1 - l - r)), Math.round(p.h * (1 - t - b)), (X, Y) => [X + p.w * l, Y + p.h * t]);
const tourne = (p, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = p.w / 2, cy = p.h / 2; return transformer(p, p.w, p.h, (X, Y) => { const x = c * (X - cx) + s * (Y - cy) + cx, y = -s * (X - cx) + c * (Y - cy) + cy; return x < 0 || y < 0 || x > p.w - 1 || y > p.h - 1 ? null : [x, y]; }); };
const zoom = (p, z) => { const cx = p.w / 2, cy = p.h / 2; return transformer(p, p.w, p.h, (X, Y) => [(X - cx) / z + cx, (Y - cy) / z + cy]); };
const miroir = (p) => transformer(p, p.w, p.h, (X, Y) => [p.w - 1 - X, Y]);
const quart = (p) => transformer(p, p.h, p.w, (X, Y) => [Y, p.h - 1 - X]);
function bruit(p, sigma, seed) { const r = rnd(seed), q = copie(p); for (let i = 0; i < q.data.length; i += 4) { const g = sigma * Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); for (let c = 0; c < 3; c++) q.data[i + c] = q.data[i + c] + g; } return q; }
function flou(p) { return transformer(p, p.w, p.h, (X, Y) => [X + 0.5, Y + 0.5]); }   // moyenne de 4 voisins (flou bilinéaire)

async function audit(mut) {
  let ok = 0, ko = 0;
  const actives = mut ? new Set(MUTATIONS[mut].sections) : null;
  const sec = (s) => !actives || actives.has(s);
  const dit = (v, t, d = '') => { if (v) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  — ' + String(d).slice(0, 300) : '')); } };
  console.log('audit-marque-irreprochable' + (mut ? ` (MUTATION : ${mut})` : ''));
  const m = mut ? MUTATIONS[mut] : null;
  const K = await charger(REGLE, m && m.f === 'regle' ? [[m.av, m.ap]].concat(m.av2 ? [[m.av2, m.ap2]] : []) : []);
  const CLE = Array.from({ length: 32 }, (_, i) => ((i * 37 + 11) & 255).toString(16).padStart(2, '0')).join('');
  const AUTRE = Array.from({ length: 32 }, (_, i) => ((i * 91 + 200) & 255).toString(16).padStart(2, '0')).join('');
  const marque = (p, id, cle = CLE) => { const q = copie(p); if (!K.poserMarqueCle(q.data, q.w, q.h, { cle, id })) throw new Error('pose'); return q; };
  const lit = (p, cle = CLE, o) => K.lireMarqueCle(p.data, p.w, p.h, cle, o);
  const juste = (p, id) => { const r = lit(p); return r.etat === 'lu' && r.id === id; };
  const base = photo(7), id0 = 612345, mk = marque(base, id0);

  if (sec('G1')) {
    const l = [['recadrée 13 % décentrée', rogne(mk, 0.09, 0.02, 0.04, 0.11)], ['tournée de 3°', tourne(mk, 3)], ['zoomée × 1,4', zoom(mk, 1.4)]];
    for (const [n, p] of l) dit(juste(p, id0), `G1 · ${n} ⇒ l’identifiant juste`, JSON.stringify(lit(p)));
  }
  if (sec('O1')) {
    dit(juste(miroir(mk), id0), 'O1 · en miroir ⇒ l’identifiant juste', JSON.stringify(lit(miroir(mk))));
    dit(juste(quart(mk), id0), 'O1 · un quart de tour ⇒ l’identifiant juste', JSON.stringify(lit(quart(mk))));
  }
  if (sec('E1')) {
    const p1 = bruit(mk, 14, 3), p2 = flou(bruit(mk, 10, 4));
    dit(juste(p1, id0), 'E1 · bruit fort (écart-type 14) ⇒ l’identifiant juste (correction d’erreurs)', JSON.stringify(lit(p1)));
    dit(juste(p2, id0), 'E1 · bruit 10 + flou ⇒ l’identifiant juste', JSON.stringify(lit(p2)));
    // LE CODE SEUL (sans image) : 300 mots de 60 bits, bruit gaussien d'écart-type 1 sur chaque symbole ±1 (mesuré le 2 déc. :
    // code convolutif + Viterbi ≈ 98 % de mots justes ; une simple répétition des bits ≈ 7 %).
    { const { coder, viterbi, N_INFO } = K.CODEC_CLE; let s = 9; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); let n = 0;
      for (let t = 0; t < 300; t++) { const info = Array.from({ length: N_INFO }, () => (r() < 0.5 ? 1 : 0)); const d = viterbi(coder(info).map((x) => (x ? 1 : -1) + g())); if (d.every((x, i) => x === info[i])) n++; }
      dit(n >= 270, `E1 · correction d’erreurs : ${n}/300 mots justes sous un bruit d’écart-type 1 (≥ 270)`); }
  }
  if (sec('D1')) {
    // Le « site » simulé en JS (aucun encodeur ici) : réduit à 60 %, puis un grain de quantification (arrondi à 4 niveaux près,
    // tramé) — il efface une marque faible sur un aplat, comme le JPEG du site.
    const site = (p) => { const r = transformer(p, Math.round(p.w * SITE_K), Math.round(p.h * SITE_K), (X, Y) => [X / SITE_K, Y / SITE_K]); const q = rnd(5);
      for (let i = 0; i < r.data.length; i++) if (i % 4 !== 3) r.data[i] = Math.round((r.data[i] + (q() - 0.5) * SITE_T) / SITE_Q) * SITE_Q; return r; };
    const blanc = (() => { const w = 600, h = 800, d = new Uint8ClampedArray(w * h * 4).fill(255); const r = rnd(11);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (((x - 300) / 170) ** 2 + ((y - 430) / 90) ** 2 < 1) { d[i] = 30; d[i + 1] = 140; d[i + 2] = 90; } }
      return { w, h, data: d }; })();
    const simple = marque(blanc, 4321), lsimple = lit(site(simple));
    const q = copie(blanc), v = await K.marquerVerifie(q.data, q.w, q.h, { cle: CLE, id: 4321, simuler: async (d, w, h) => { const s = site({ w, h, data: d }); return [{ rgba: s.data, w: s.w, h: s.h }]; } });
    const lv = lit(site(q));
    dit(!(lsimple.etat === 'lu' && lsimple.id === 4321) && v.ok && v.pas > 0 && lv.etat === 'lu' && lv.id === 4321,
      'D1 · fond BLANC PUR : la marque simple ne passe pas le « site » ; la marque VÉRIFIÉE est renforcée et s’y relit', JSON.stringify({ simple: lsimple.etat, v, relue: lv.etat }));
    { // La MARGE aux extrêmes : sur un blanc pur, la marque (marge demandée) se pose ENTIÈRE, des deux côtés d'un fond ramené
      // d'un à trois niveaux — sans elle, la moitié positive est rognée à 255.
      const wb = { w: 400, h: 400, data: new Uint8ClampedArray(400 * 400 * 4).fill(255) };
      K.poserMarqueCle(wb.data, wb.w, wb.h, { cle: CLE, id: 4321, marge: 1 });
      const v = []; for (let i = 0; i < wb.data.length; i += 4) v.push(wb.data[i]); v.sort((a, b) => a - b);
      const med = v[v.length >> 1], dessus = v.filter((x) => x > med).length / v.length, dessous = v.filter((x) => x < med).length / v.length;
      dit(dessus >= 0.25 && dessous >= 0.25 && med >= 250, `D1 · blanc pur, marge demandée : la marque des deux côtés (${(100 * dessous).toFixed(0)} % dessous, ${(100 * dessus).toFixed(0)} % dessus), fond ramené à ${med}`); }
    const q2 = copie(base), avant = Buffer.from(q2.data);
    const v2 = await K.marquerVerifie(q2.data, q2.w, q2.h, { cle: CLE, id: 4321, simuler: async (d, w, h) => [{ rgba: new Uint8ClampedArray(w * h * 4).fill(128), w, h }] });
    dit(!v2.ok && Buffer.from(q2.data).equals(avant), 'D1 · forme du site illisible ⇒ { ok: false } et la photo INCHANGÉE (jamais « marquée » sans preuve)', JSON.stringify(v2));
    const q3 = copie(base), v3 = await K.marquerVerifie(q3.data, q3.w, q3.h, { cle: CLE, id: 4321, simuler: async () => [{ rgba: mk.data, w: mk.w, h: mk.h }] });
    dit(!v3.ok && v3.raison === 'autre', 'D1 · la forme relue porte un AUTRE identifiant ⇒ refus', JSON.stringify(v3));
    const q4 = copie(base), v4 = await K.marquerVerifie(q4.data, q4.w, q4.h, { cle: CLE, id: 4321, simuler: async (d, w, h) => [{ rgba: d, w, h }] });
    const ref4 = marque(base, 4321);
    dit(v4.ok && v4.pas === 0 && Buffer.from(q4.data).equals(Buffer.from(ref4.data)), 'D1 · photo ordinaire : vérifiée au premier pas, pixels IDENTIQUES à la marque d’avant', JSON.stringify(v4));
  }
  if (sec('W1')) {
    const lire = (f) => { let t = fs.readFileSync(path.join(RACINE, f), 'utf8'); if (m && m.f === 'texte' && m.fichier === f) t = t.replace(m.av, m.ap); return t.replace(/\/\/.*$/gm, ''); };
    const ph = lire('src/enAttente/photos.js'), tr = lire('src/republierMainTravail.js'), rp = lire('src/ecrans/Republier.jsx'), bg = lire('vinted-sync-extension/background.js');
    const fn = (t, nom) => { const i = t.indexOf(nom); if (i < 0) return ''; let j = t.indexOf('\n}', i); return t.slice(i, j < 0 ? undefined : j); };
    dit(/marquerPixelsVerifies\(d\.data/.test(fn(ph, 'export async function marquerPhotosCle')) && !/poserMarqueCle\(/.test(fn(ph, 'export async function marquerPhotosCle')), 'W1 · préparation et studio (marquerPhotosCle) : la marque VÉRIFIÉE, aucune pose nue');
    dit(/marquerPixelsVerifies\(/.test(tr) && !/poserMarqueCle\(/.test(tr), 'W1 · Republier à la main, Worker : la marque VÉRIFIÉE');
    dit(/marquerPixelsVerifies\(/.test(fn(rp, 'async function marquerOctets')) && !/poserMarqueCle\(/.test(rp), 'W1 · Republier à la main, repli sans Worker : la marque VÉRIFIÉE');
    const ma = fn(bg, 'async function marqueApresReglage');
    dit(/FILIGRANE_CLE\.marquerVerifie\(/.test(ma) && !/poserMarqueCle\(/.test(ma), 'W1 · Republier de l’extension (marqueApresReglage) : la marque VÉRIFIÉE');
    // Les formes relues : les MÊMES dans l'app et l'extension, et toutes à une qualité ≤ 0,70 (la marge sous les sites, 7 déc.).
    const mv = lire('src/enAttente/marqueVerifiee.js');
    const formesApp = ((mv.match(/FORMES_SITES_MARQUE = Object\.freeze\(\[([^\n]*)\]\)/) || [])[1] || '').replace(/Object\.freeze\(|\)/g, '').replace(/\s+/g, '');
    const formesExt = ((fn(bg, 'function simulerSitesMarque').match(/for \(const f of \[([^\n]*?)\]\)/) || [])[1] || '').replace(/\s+/g, '');
    const qs = [...formesApp.matchAll(/q:([0-9.]+)/g)].map((x) => Number(x[1]));
    dit(formesApp && formesApp === formesExt && qs.length === 3 && qs.every((q) => q <= 0.7), 'W1 · formes relues identiques app / extension, qualité ≤ 0,70', formesApp + ' | ' + formesExt);
    // La marge de bruit : la même dans l'app et l'extension (même corps, même écart-type ≥ 2), appliquée à CHAQUE forme relue.
    const corps = (t, nom) => fn(t, nom).replace(/^[^{]*\{/, '').replace(/\s+/g, '');
    const sigmaApp = Number((mv.match(/BRUIT_MARGE = ([0-9.]+);/) || [])[1]), sigmaExt = Number((fn(bg, 'function simulerSitesMarque').match(/bruiterMarque\(v\.px\.data, ([0-9.]+)\)/) || [])[1]);
    dit(corps(mv, 'export function bruiter(') && corps(mv, 'export function bruiter(') === corps(bg, 'function bruiterMarque(') && sigmaApp >= 2 && sigmaApp === sigmaExt && /rgba: bruiter\(v\.rgba\)/.test(fn(mv, 'export function simulateurSites')), 'W1 · marge de bruit : la même dans l’app et l’extension, écart-type ≥ 2, sur chaque forme', sigmaApp + ' / ' + sigmaExt);
  }
  if (sec('A1')) {
    // Une photo REFAITE (recadrée, réduite) dont la marque se lit encore : la marque reposée s'ALIGNE sur elle (corrélation
    // des deux signaux ≥ 0,4) au lieu d'en croiser une seconde (≈ 0).
    const ref = (p) => transformer(p, 440, 600, (X, Y) => [X / 0.8 + 50, Y / 0.8 + 40]);
    const e = ref(mk), f0 = ref(base), lu = lit(e);
    const g1 = copie(f0); K.poserMarqueCle(g1.data, g1.w, g1.h, { cle: CLE, id: id0, geometrie: lu.geometrie });
    let sa = 0, sb = 0, ab = 0; for (let i = 0; i < f0.data.length; i += 4) { const a = e.data[i] - f0.data[i], b = g1.data[i] - f0.data[i]; sa += a * a; sb += b * b; ab += a * b; }
    const r = ab / Math.sqrt(sa * sb || 1);
    dit(lu.etat === 'lu' && r >= 0.4, `A1 · marque reposée sur une photo refaite : ALIGNÉE sur celle qui se lit encore (corrélation ${r.toFixed(2)} ≥ 0,4)`, JSON.stringify({ etat: lu.etat }));
  }
  if (sec('F1')) {
    let faux = 0, n = 0; const det = [];
    for (let s = 0; s < 6; s++) {
      const p = photo(100 + s);
      for (let k = 0; k < 4; k++) { const cle = Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(Math.imul(s * 31 + k * 7 + 1, i + 13) >>> 3) & 15]).join(''); const r = lit(p, cle); n++; if (r.etat === 'lu') { faux++; det.push(`sans marque s${s} k${k} → ${r.id}`); } }
      const pb = marque(p, 4000 + s, AUTRE); const r = lit(pb, CLE); n++; if (r.etat === 'lu') { faux++; det.push(`autre vendeur s${s} → ${r.id}`); }
    }
    dit(faux === 0, `F1 · aucune lecture sur ${n} photos sans SA marque (sans marque, clés au hasard ; marquées par un autre vendeur)`, det.join(' · '));
  }
  if (!mut) {
    const borne = K.TENTATIVES_MAX_CLE * Math.pow(2, -K.BITS_MAC_CLE);
    dit(K.BITS_MAC_CLE >= 40 && borne < 1e-9, `F2 · borne des lectures fausses : ${K.TENTATIVES_MAX_CLE} × 2⁻${K.BITS_MAC_CLE} = ${borne.toExponential(2)} < 10⁻⁹`);
  }
  if (sec('I1') && !mut) {
    let j = 0, jr = 0; const p = photo(55);
    for (let i = 0; i < 20; i++) { const id = 1000 + i * 37; const q = marque(p, id); if (juste(q, id)) j++; if (juste(rogne(q, 0.05, 0.05, 0.05, 0.05), id)) jr++; }
    dit(j === 20 && jr === 20, `I1 · 20 photos IDENTIQUES, 20 identifiants ⇒ chacune le sien (${j}/20, recadrées : ${jr}/20)`);
  }
  if (sec('V1') && !mut) {
    const q = copie(base); K.poserMarqueCleV1(q.data, q.w, q.h, { cle: CLE, id: 777 });
    const a = lit(q, CLE, { anciens: new Set([777]) }), b = lit(q, CLE), c = lit(q, CLE, { anciens: new Set([778]) });
    dit(a.etat === 'lu' && a.id === 777 && a.version === 1 && b.etat === 'rien' && c.etat === 'rien', 'V1 · une photo marquée en VERSION 1 se relit pour SON dossier v1 seulement (sinon rien)', JSON.stringify({ a, b, c }));
  }
  if (sec('C1')) {
    const bg = fs.readFileSync(BG, 'utf8').replace(m && m.f === 'bg' ? 'const BITS_MAC_CLE = 40;' : '\u0000', 'const BITS_MAC_CLE = 41;');
    const bloc = /\/\/ <filigrane-cle-regle>[^\n]*\n([\s\S]*?)\/\/ <\/filigrane-cle-regle>/.exec(bg);
    const attendu = fs.readFileSync(REGLE, 'utf8').replace(/^export /gm, '').replace(/\s+$/, '');
    dit(bloc && bloc[1].replace(/\s+$/, '') === attendu, 'C1 · la copie de la règle dans l’extension est IDENTIQUE à celle de l’app');
  }
  if (sec('S1')) {
    const D = await charger(DOSSIER, m && m.f === 'dossier' ? [[m.av, m.ap]] : []);
    const lire = async (img, cle) => K.lireMarqueCle(img.data, img.w, img.h, cle);
    const marquer = async (imgs, { cle, id }) => imgs.map((p) => marque(p, id, cle));
    const fiches = { a: { id: 'a', numero: '12', marquees: true, marqueId: 4242, marqueV: 2 }, b: { id: 'b', numero: '13', marquees: true, marqueId: 5151, marqueV: 2 } };
    const nue = photo(77);
    const r1 = await D.marquerPourDossier(nue, { fiches, numero: '12', cleVendeur: CLE, lire, marquer });
    dit(r1.etat === 'marquee' && juste(r1.img, 4242), 'S1 · photo AJOUTÉE sans marque ⇒ la marque de SON dossier (4242)', r1.etat);
    const deja = marque(nue, 4242), r2 = await D.marquerPourDossier(deja, { fiches, numero: '12', cleVendeur: CLE, lire, marquer });
    dit(r2.etat === 'deja' && r2.img === deja, 'S1 · déjà marquée du dossier ⇒ inchangée', r2.etat);
    const r2b = await D.marquerPourDossier(deja, { fiches, numero: '12', cleVendeur: CLE, lire, marquer, toujours: true });
    dit(r2b.etat === 'marquee' && juste(r2b.img, 4242), 'S1 · photo REFAITE par l’app (améliorée, détourée) ⇒ la marque du dossier reposée EN DERNIER', r2b.etat);
    const r3b = await D.marquerPourDossier(marque(nue, 5151), { fiches, numero: '12', cleVendeur: CLE, lire, marquer, toujours: true });
    dit(r3b.etat === 'conflit', 'S1 · refaite mais marquée d’un AUTRE dossier ⇒ jamais une deuxième marque (conflit)', r3b.etat);
    const autre = marque(nue, 5151), r3 = await D.marquerPourDossier(autre, { fiches, numero: '12', cleVendeur: CLE, lire, marquer });
    dit(r3.etat === 'conflit' && r3.img === autre, 'S1 · marquée d’un AUTRE dossier ⇒ inchangée et dite (conflit), jamais une deuxième marque', r3.etat);
    const r4 = await D.marquerPourDossier(nue, { fiches: { ...fiches, c: { id: 'c', numero: '012', marquees: true, marqueId: 9 } }, numero: '12', cleVendeur: CLE, lire, marquer });
    const r5 = await D.marquerPourDossier(nue, { fiches, numero: '99', cleVendeur: CLE, lire, marquer });
    dit(r4.etat === 'sans' && r5.etat === 'sans', 'S1 · deux fiches ouvertes au même N°, ou aucun dossier marqué ⇒ rien n’est posé', `${r4.etat} · ${r5.etat}`);
  }
  if (sec('R1') && !mut) {
    const E = await import(url.pathToFileURL(ENATTENTE).href).catch(() => null);
    if (!E || typeof E.identiteEnAttente !== 'function') dit(false, 'R1 · identiteEnAttente introuvable');
    else {
      const f = { id: 'a', numero: '12', marquees: true, marqueId: 4242, marqueV: 2 };
      const r1 = E.identiteEnAttente({ itemId: '9000002', codePhoto: 'k4242', ouvertes: [f], porteAilleurs: () => false });
      const r2 = E.identiteEnAttente({ itemId: '9000002', codePhoto: 'k4242', ouvertes: [f], porteAilleurs: () => true });
      dit(r1 && r1.numero === '12' && r1.par === 'marque', 'R1 · annonce REPUBLIÉE (nouvel identifiant), même photo ⇒ le MÊME dossier, le MÊME N°', JSON.stringify(r1));
      dit(r2 && r2.conflit, 'R1 · l’ancienne encore en ligne (le N° porté ailleurs) ⇒ conflit, rien n’est relié', JSON.stringify(r2));
      const r3 = E.identiteEnAttente({ itemId: '9000003', codePhoto: 'x', ouvertes: [f] });
      const r4 = E.identiteEnAttente({ itemId: '9000004', codePhoto: '', ouvertes: [f] });
      dit(r3 == null, 'R2 · deux dossiers lus sur ses photos (« x ») ⇒ pas su, rien n’est relié', JSON.stringify(r3));
      dit(r4 == null, 'R2 · annonce SANS marque (photos prises hors de VRM) ⇒ aucun dossier : la numérotation classique s’applique', JSON.stringify(r4));
    }
  }
  if (sec('Q1') && !mut) {
    // PSNR et grain sur une photo de studio : fond uni gris, objet au centre.
    const w = 600, h = 800, p = { w, h, data: new Uint8ClampedArray(w * h * 4) };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, dans = ((x - 300) / 180) ** 2 + ((y - 430) / 120) ** 2 < 1; for (let c = 0; c < 3; c++) p.data[i + c] = dans ? 90 + 30 * Math.sin(x * 0.8) * Math.sin(y * 0.6) : 228 - y * 0.03; p.data[i + 3] = 255; }
    const q = marque(p, 4242); let se = 0, sa = 0, na = 0;
    for (let i = 0; i < w * h; i++) { const d = q.data[i * 4] - p.data[i * 4]; se += d * d; const y = Math.floor(i / w), x = i % w; if (((x - 300) / 180) ** 2 + ((y - 430) / 120) ** 2 > 1.4) { sa += d * d; na++; } }
    const psnr = 10 * Math.log10(255 * 255 / (se / (w * h))), grain = Math.sqrt(sa / na), weber = 100 * grain / 205;
    dit(psnr >= 40 && weber <= 0.6, `Q1 · invisibilité : PSNR ${psnr.toFixed(1)} dB (≥ 40), grain du fond uni ${grain.toFixed(2)} niveau = ${weber.toFixed(2)} % de sa luminance (≤ 0,6 %)`);
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  return { ok, ko };
}

(async () => {
  if (process.argv.includes('--mutation')) {
    let toutes = true;
    for (const n of Object.keys(MUTATIONS)) { const r = await audit(n); const rouge = r.ko > 0; console.log(rouge ? `MUTATION ${n} : rouge ⇒ l’audit sait échouer\n` : `MUTATION ${n} : tout vert — l’audit ne prouve rien\n`); if (!rouge) toutes = false; }
    process.exit(toutes ? 0 : 1);
  }
  const r = await audit(null);
  process.exit(r.ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
