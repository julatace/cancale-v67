// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN SÉRIE » — LES RÈGLES (21 déc. 2026, publier-serie ; docs/passation/2026-12-21-publier-refonte.md, « Phase 2 »)
//  Julien (après la vidéo d'Optisell, « 100 articles en photo en une heure ») : « je vais pouvoir faire ça sur VRM », « tu fais
//  exactement ce qu'il fait, modification des photos, modification du fond… et ça doit être gratuit ». Tout est fait ICI, dans le
//  navigateur : aucun serveur, aucune clé, aucune IA payante. Refusé : une vue « pliée » ou « portée » GÉNÉRÉE (une photo
//  d'un article qui n'existe pas dans cet état — CLAUDE.md §3).
//  Ce fichier est PUR (testable dans node) : le regroupement des photos en articles, l'état de chaque article, les « photos
//  vendeur » (fond + lumière, aucun contenu inventé), le cadrage commun, la netteté et le débruitage légers, la couleur jamais
//  changée (seule la luminance bouge : src/enAttente/autoPhoto.js garde la mesure).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// ── LES ARTICLES ───────────────────────────────────────────────────────────────────────────────────────────────────
// Par défaut, UNE photo = UN article. `liens[i] === true` : la photo i est « le même article que la précédente » (i ≥ 1).
// Rend [{ photos: [index…] }] dans l'ordre ; jamais une photo perdue ni comptée deux fois.
export function articlesDepuisPhotos(n, liens = []) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i > 0 && liens[i] === true && out.length) out[out.length - 1].photos.push(i);
    else out.push({ photos: [i] });
  }
  return out;
}
// « Même article que la précédente » d'un toucher (la première photo n'a pas de précédente).
export function basculerLien(liens, i) {
  const l = Array.isArray(liens) ? liens.slice() : [];
  if (!(i > 0)) return l;
  l[i] = !l[i];
  return l;
}
// Glisser une photo SUR la précédente (ou sur n'importe quelle photo de l'article d'avant) la range dans cet article :
// seules des photos CONSÉCUTIVES se regroupent (l'ordre de la pellicule fait foi).
export function lierAPrecedente(liens, i) { const l = Array.isArray(liens) ? liens.slice() : []; if (i > 0) l[i] = true; return l; }
// Déplacer une photo garde ses liens cohérents : la photo déplacée commence un article (rien n'est fusionné par surprise).
export function deplacer(ordre, liens, de, vers) {
  const o = ordre.slice(), l = liens.slice();
  if (de === vers || de < 0 || vers < 0 || de >= o.length || vers >= o.length) return { ordre: o, liens: l };
  const [x] = o.splice(de, 1); o.splice(vers, 0, x);
  const [lx] = l.splice(de, 1); l.splice(vers, 0, false); void lx;
  if (l.length) l[0] = false;
  return { ordre: o, liens: l };
}

// ── L'ÉTAT D'UN ARTICLE (la grille) ─────────────────────────────────────────────────────────────────────────────────
// 'attente' (pas encore traité) · 'traitement' (photos) · 'analyse' · 'erreur' · 'verifier' (un champ « à vérifier » ou requis
// manquant) · 'pret' (tout est là et confirmé) · 'envoye' (dans la file de publication).
export const REQUIS = Object.freeze(['titre', 'categorie', 'etat', 'prix']);
export function etatArticle(a) {
  if (!a || typeof a !== 'object') return 'attente';
  if (a.envoye) return 'envoye';
  if (a.erreur) return 'erreur';
  if (a.phase === 'traitement' || a.phase === 'analyse' || a.phase === 'attente') return a.phase;
  const aVerifier = Object.values(a.marques || {}).some((m) => m === 'verifier');
  return manqueArticle(a).length || aVerifier ? 'verifier' : 'pret';
}
// Ce qui MANQUE encore à un article (dans l'ordre de la fiche) : la carte et le bouton le nomment. La taille ne manque pas dans une
// catégorie que Vinted sert SANS taille (un livre, un sac : `sansTaille`, posé par Serie.jsx depuis la grille lue).
export function manqueArticle(a) {
  const v = (a && a.champs) || {};
  const plein = (k) => (k === 'prix' ? Number(String(v.prix || '').replace(',', '.')) > 0 : !!String(v[k] || '').trim());
  return ['titre', 'categorie', 'taille', 'etat', 'prix'].filter((k) => (k === 'taille' ? !v.sansTaille && !plein(k) : REQUIS.includes(k) && !plein(k)));
}
// La grille de tailles LUE de sa catégorie (`g` : { options, sansTaille } ; null/undefined = pas lue ⇒ rien ne change) ⇒ les champs
// corrigés, ou null si rien ne bouge. Sans taille ⇒ une taille proposée par erreur est retirée.
export function suivreGrille(a, g) {
  if (!a || !a.champs || !g) return null;
  const sans = g.sansTaille === true, c = a.champs;
  if (!!c.sansTaille === sans && !(sans && String(c.taille || '').trim())) return null;
  const marques = { ...(a.marques || {}) }; if (sans) delete marques.taille;
  return { champs: { ...c, sansTaille: sans, ...(sans ? { taille: '' } : {}) }, marques };
}
export const compter = (articles) => {
  const c = { attente: 0, traitement: 0, analyse: 0, erreur: 0, verifier: 0, pret: 0, envoye: 0 };
  for (const a of articles || []) c[etatArticle(a)]++;
  return c;
};
// « Tout publier » : seulement les PRÊTS (jamais un article à vérifier, jamais deux fois).
export const aPublier = (articles) => (articles || []).filter((a) => etatArticle(a) === 'pret');

// ── LES PHOTOS VENDEUR (préréglages : un fond + une lumière, aucun contenu inventé) ─────────────────────────────────
// Les fonds sont des neutres (CLAUDE.md §3 Palette : ni orange ni violet). Béton et bois clair sont DESSINÉS ici (bruit et veines
// procéduraux, graine fixe : le même fond pour toute la série).
export const FONDS_SERIE = Object.freeze({
  blancCasse: { cle: 'blancCasse', type: 'uni', couleur: [244, 242, 238] },
  grisClair: { cle: 'grisClair', type: 'uni', couleur: [230, 231, 234] },
  beton: { cle: 'beton', type: 'beton', couleur: [196, 196, 192] },
  boisClair: { cle: 'boisClair', type: 'bois', couleur: [222, 206, 182] },
  degrade: { cle: 'degrade', type: 'degrade', couleur: [242, 242, 244], bas: [214, 216, 220] },
  // (24 déc., publier-masse — Julien : « propose le détourage et plein de fonds différents ») : blanc pur, pastels doux (ni
  // orange ni violet), lin, et le « studio » (mur clair, sol un peu plus sombre, horizon fondu : l'ombre de contact s'y pose).
  blancPur: { cle: 'blancPur', type: 'uni', couleur: [255, 255, 255] },
  studio: { cle: 'studio', type: 'studio', couleur: [246, 246, 247], bas: [222, 223, 226] },
  sauge: { cle: 'sauge', type: 'degrade', couleur: [226, 233, 222], bas: [206, 216, 202] },
  brume: { cle: 'brume', type: 'degrade', couleur: [228, 234, 241], bas: [206, 215, 226] },
  sable: { cle: 'sable', type: 'degrade', couleur: [241, 234, 222], bas: [224, 213, 196] },
  poudre: { cle: 'poudre', type: 'degrade', couleur: [242, 230, 230], bas: [228, 210, 212] },
  lin: { cle: 'lin', type: 'lin', couleur: [232, 226, 214] },
});
// L'ordre de la galerie (src/masse/Masse.jsx `GalerieFonds`).
export const ORDRE_FONDS = Object.freeze(['blancPur', 'blancCasse', 'grisClair', 'studio', 'degrade', 'sauge', 'brume', 'sable', 'poudre', 'boisClair', 'lin', 'beton']);
// `lumiere` : un léger éclairage du FOND seulement (vignette douce) ; l'article garde ses couleurs.
export const PRESETS = Object.freeze({
  studio: { cle: 'studio', fond: 'blancCasse', ombre: 0.30, vignette: 0.04 },
  beton: { cle: 'beton', fond: 'beton', ombre: 0.38, vignette: 0.10 },
  lifestyle: { cle: 'lifestyle', fond: 'boisClair', ombre: 0.34, vignette: 0.06 },
});
export const PRESET_DEFAUT = 'studio';
// Le réglage d'une série : « Fond propre » ÉTEINT par défaut ; allumé ⇒ « Studio ». Un réglage illisible reprend le défaut.
export function reglageSerie(x) {
  const r = x && typeof x === 'object' ? x : {};
  const preset = PRESETS[r.preset] ? r.preset : PRESET_DEFAUT;
  const fond = FONDS_SERIE[r.fond] ? r.fond : PRESETS[preset].fond;
  // (22 déc., annonce-complete) le FORMAT (4:5 par défaut, ou carré ; l'ancien 3:4 reste lisible), redressé et recadré sur
  // l'article (allumés par défaut, src/serie/cadrage.js) — aucun ne touche à l'article lui-même.
  const format = ['4:5', '1:1', '3:4'].includes(r.format) ? r.format : '4:5';
  return { fondPropre: r.fondPropre === true, preset, fond, format, redresser: r.redresser !== false, recadrer: r.recadrer !== false };
}

// Un générateur à graine (le même fond pour toute la série, rien d'aléatoire d'une photo à l'autre).
function graine(s) { let x = s >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
// Le fond en RGBA w×h.
export function pixelsFondSerie(cle, w, h, { vignette = 0 } = {}) {
  const f = FONDS_SERIE[cle] || FONDS_SERIE.blancCasse;
  const out = new Uint8ClampedArray(w * h * 4);
  const r = graine(0x5eed);
  let bruit = null;
  if (f.type === 'beton') {          // un bruit doux à deux échelles (le grain et les nuages du béton)
    const gw = Math.ceil(w / 8) + 2, gh = Math.ceil(h / 8) + 2; const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = r();
    bruit = (x, y) => { const gx = x / 8, gy = y / 8, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const v = (a, b) => g[Math.min(gh - 1, b) * gw + Math.min(gw - 1, a)];
      return (v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx) * (1 - fy) + (v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx) * fy; };
  }
  const cx = w / 2, cy = h / 2, dmax = Math.hypot(cx, cy) || 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = f.couleur.slice();
    if (f.type === 'beton') { const n = (bruit(x, y) - 0.5) * 22 + (r() - 0.5) * 10; c = c.map((v) => v + n); }
    else if (f.type === 'bois') { const veine = Math.sin((y + Math.sin(x / 90) * 6) / 7) * 6 + Math.sin(y / 23) * 4; c = c.map((v, k) => v + veine * (k === 2 ? 0.7 : 1)); }
    else if (f.type === 'degrade') { const t = y / Math.max(1, h - 1); c = c.map((v, k) => v * (1 - t) + f.bas[k] * t); }
    else if (f.type === 'studio') { const t = y / Math.max(1, h - 1); const sol = 1 / (1 + Math.exp(-(t - 0.62) * 22)); c = c.map((v, k) => v * (1 - sol) + f.bas[k] * sol - (1 - sol) * t * 6); }
    else if (f.type === 'lin') { const tr = Math.sin(x * 1.9) * 2.2 + Math.sin(y * 2.3) * 2.2 + (r() - 0.5) * 7; c = c.map((v) => v + tr); }
    if (vignette) { const d = Math.hypot(x - cx, y - cy) / dmax; const k = 1 - vignette * d * d; c = c.map((v) => v * k); }
    const i = (y * w + x) * 4; out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = 255;
  }
  return out;
}

// ── LE CADRAGE COMMUN (toute la série au même gabarit) ──────────────────────────────────────────────────────────────
// La boîte de l'article dans son masque (alpha > seuil) ; null s'il n'y a rien.
export function boiteMasque(a, w, h, seuil = 0.5) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > seuil) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
// Où poser l'article dans le cadre de sortie (W×H, 3:4) : centré, à `part` de la plus petite dimension utile, posé un peu
// sous le centre (le « sol » du studio). Le MÊME calcul pour chaque photo ⇒ des articles à la même taille sur toute la série.
export const PART_SERIE = 0.74;
export function placement(boite, W, H, part = PART_SERIE) {
  if (!boite || !(boite.w > 0) || !(boite.h > 0)) return null;
  const k = Math.min((W * part) / boite.w, (H * part) / boite.h);
  const dw = boite.w * k, dh = boite.h * k;
  return { k, x: (W - dw) / 2 - boite.x * k, y: (H - dh) / 2 + H * 0.03 - boite.y * k, dw, dh };
}

// ── LA NETTETÉ ET LE DÉBRUITAGE, LÉGERS (luminance seulement : les couleurs ne bougent pas) ─────────────────────────
const L = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
// Un masque flou (« unsharp ») sur la luminance : chaque canal reçoit le MÊME décalage (la teinte ne change pas), borné.
export function nettete(img, { force = 0.35, seuilBruit = 4 } = {}) {
  const { data: d, width: w, height: h } = img; const out = new Uint8ClampedArray(d);
  const lu = new Float32Array(w * h); for (let i = 0; i < w * h; i++) lu[i] = L(d, i * 4);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const flou = (lu[i - w - 1] + lu[i - w] + lu[i - w + 1] + lu[i - 1] + lu[i] + lu[i + 1] + lu[i + w - 1] + lu[i + w] + lu[i + w + 1]) / 9;
    const ecart = lu[i] - flou;
    // Débruitage : un petit écart (le grain) est LISSÉ ; un grand (un bord) est renforcé.
    const dl = Math.abs(ecart) < seuilBruit ? -ecart * 0.5 : Math.max(-24, Math.min(24, ecart * force));
    const j = i * 4; out[j] = d[j] + dl; out[j + 1] = d[j + 1] + dl; out[j + 2] = d[j + 2] + dl;
  }
  return { data: out, width: w, height: h };
}
// La teinte moyenne (degrés) et la saturation d'une zone : la preuve que la couleur de l'article n'a pas bougé.
export function teinteMoyenne(img, a = null, seuil = 0.5) {
  const { data: d, width: w, height: h } = img; let sx = 0, sy = 0, ss = 0, n = 0;
  for (let i = 0; i < w * h; i++) {
    if (a && a[i] <= seuil) continue;
    const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    ss += c; n++; if (c < 0.04) continue;
    let t = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; t *= Math.PI / 3; sx += Math.cos(t) * c; sy += Math.sin(t) * c;
  }
  return n ? { teinte: ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360, saturation: ss / n } : null;
}

// ── LA FILE DE TRAITEMENT (100 photos : une à la fois, l'écran ne gèle jamais) ──────────────────────────────────────
// `traiter(i)` rend une promesse ; entre deux photos, la main est rendue au navigateur. `surProgres({ fait, total, i })`.
export async function fileTraitement(n, traiter, { surProgres = null, rendre = () => new Promise((ok) => setTimeout(ok, 0)), arreter = () => false } = {}) {
  let fait = 0; const res = [];
  for (let i = 0; i < n; i++) {
    if (arreter()) break;
    try { res[i] = await traiter(i); } catch (e) { res[i] = { ok: false, raison: (e && e.message) || 'erreur' }; }
    fait++; if (surProgres) surProgres({ fait, total: n, i });
    await rendre();
  }
  return res;
}

// ── « TOUT PUBLIER » : DANS LES PLAFONDS ─────────────────────────────────────────────────────────────────────────────
// La file de publication (`vrm_aussi_file`, src/enAttente/fileAussi.js) garde au plus `max` tâches ; l'extension en prend UNE à la
// fois, au nom du compte de l'onglet, dans SES plafonds (50 actions/h, pauses tirées au hasard, arrêt au captcha) — rien n'est
// contourné ici. `jobs` : la file LUE (null = pas lue ⇒ rien n'est envoyé : une lecture ratée n'écrit rien).
// Rend { envoyer: [articles], restent: n, raison } — jamais un article « à vérifier », jamais deux fois.
const ACTIFS_FILE = ['attente', 'en-cours', 'brouillon', 'a-choisir'];
export function lotPublication(articles, jobs, max) {
  const prets = aPublier(articles);
  if (jobs == null || typeof jobs !== 'object') return { envoyer: [], restent: prets.length, raison: 'file-pas-lue' };
  const occupees = Object.values(jobs).filter((j) => j && ACTIFS_FILE.includes(j.etat)).length;
  const place = Math.max(0, (Number(max) || 0) - Object.keys(jobs).length);
  const envoyer = prets.slice(0, place);
  return { envoyer, restent: prets.length - envoyer.length, raison: prets.length > envoyer.length ? 'file-pleine' : '', occupees };
}
