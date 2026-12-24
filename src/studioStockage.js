// ── STUDIO PHOTO : LES NOUVELLES PHOTOS DANS SUPABASE STORAGE (24 déc., prop. 45, studio-storage) ──
//
// POURQUOI : mesuré en base le 24 déc. (lecture seule) — `studio_photos_*` = 5 lignes, 7,9 Mo, la plus grosse 3,47 Mo :
// les photos y sont des data-URL DANS le JSON (docs/passation/2026-12-10-echelle-base-serveur.md §3.2). Chaque lecture
// de la ligne, chaque copie de nuit, chaque projection `like` traîne ces Mo.
//
// LA RÈGLE (docs/passation/2026-12-24-studio-stockage.md) :
//   · une NOUVELLE image (`img`, `detoure`, `ameliore`) est rangée dans le seau PRIVÉ `studio`, dossier `{owner}/` (une
//     politique par propriétaire, migration 078) ; la ligne garde à sa place une RÉFÉRENCE `stockage:studio/{chemin}` et,
//     pour `img`, une `vignette` (240 px) que les projections affichent ;
//   · une image DÉJÀ dans la base (lue en data-URL) y RESTE, telle quelle, même si elle change de page : rien n'est
//     déplacé (scripts/migrer-studio-stockage.cjs l'écrit pour plus tard, jamais lancé ici) ;
//   · LIRE : les lecteurs centraux (`lireStudio`, `lireStudioTout`) rendent la data-URL à la place de la référence — tous
//     les écrans d'hier inchangés. Une référence qui ne se relit pas ⇒ la lecture rend `null` (« pas su ») : jamais une
//     photo manquante présentée comme un dossier complet, jamais une écriture sur une lecture ratée ;
//   · ÉCRIRE : la data-URL relue redevient sa référence (jamais recopiée dans la base) ; une nouvelle est d'abord
//     téléversée, puis l'écriture (comparer-et-échanger) est rejouée avec la référence ;
//   · SEAU ABSENT (migration pas appliquée), session sans propriétaire, téléversement refusé : le studio range DANS LA
//     BASE comme avant (`rangement: 'base'`), et l'écran le dit. Aucune photo perdue.
//
// Module PUR côté logique (le `fetch` est celui du navigateur) : exécuté par scripts/audit-studio-stockage.cjs.

export const SEAU = 'studio';
export const PREFIXE_REF = `stockage:${SEAU}/`;
export const CHAMPS_IMAGE = Object.freeze(['img', 'detoure', 'ameliore']);
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RE_CHEMIN = /^[0-9a-f-]{36}\/[A-Za-z0-9]{1,12}\/[A-Za-z0-9_-]{1,80}\.(jpg|png|webp)$/;
const RE_DATA = /^data:(image\/(?:jpeg|jpg|png|webp));base64,/i;

export const estRef = (v) => typeof v === 'string' && v.startsWith(PREFIXE_REF) && RE_CHEMIN.test(v.slice(PREFIXE_REF.length));
export const cheminDeRef = (v) => (estRef(v) ? v.slice(PREFIXE_REF.length) : null);
export const estDataImage = (v) => typeof v === 'string' && RE_DATA.test(v);

const ownerDe = (base) => {
  try {
    const o = typeof base.owner === 'function' ? base.owner() : base.owner;
    if (o && RE_UUID.test(String(o))) return String(o);
    const w = base.withOwner ? base.withOwner({}) : null;
    return w && w.owner && RE_UUID.test(String(w.owner)) ? String(w.owner) : '';
  } catch (_) { return ''; }
};

// ── Ce qui a été relu : data-URL ⇄ référence, et les data-URL déjà DANS la base ────────────────────────────────
// Bornés (une session qui parcourt beaucoup de dossiers ne garde pas tout en mémoire) : une entrée oubliée ne coûte
// qu'un nouveau téléchargement à la lecture ; à l'écriture, une data-URL relue mais oubliée est reconnue comme
// « déjà dans la base » (inverse) ou retéléversée sous un nouveau nom (jamais perdue).
const MAX_CACHE = 120;
const _resolu = new Map();      // référence → data-URL
const _inverse = new Map();     // data-URL → référence
const _enLigne = new Set();     // data-URL lues DANS la base (anciennes photos : elles y restent)
const borner = (m) => { while (m.size > MAX_CACHE) { const k = m.keys().next().value; if (m instanceof Map) m.delete(k); else m.delete(k); } };
const retenir = (ref, url) => { _resolu.set(ref, url); _inverse.set(url, ref); borner(_resolu); borner(_inverse); };
export const noterEnLigne = (photos) => {
  for (const p of Array.isArray(photos) ? photos : []) for (const c of CHAMPS_IMAGE) if (p && estDataImage(p[c])) _enLigne.add(p[c]);
  while (_enLigne.size > MAX_CACHE * 3) _enLigne.delete(_enLigne.values().next().value);
};
export const _viderMemoire = () => { _resolu.clear(); _inverse.clear(); _enLigne.clear(); _etat = { v: null, at: 0 }; };

// ── Le seau est-il prêt ? (une sonde : lister SON dossier, 1 élément) ─────────────────────────────────────────
// 'pret' · 'absent' (seau ou politique manquants : 400/403/404) · 'inconnu' (réseau) — mémorisé 10 min ('pret' pour la session).
let _etat = { v: null, at: 0 };
export const etatStockage = () => _etat.v;
export async function sonderStockage(base, f = fetch) {
  const owner = ownerDe(base);
  if (!owner) return 'absent';
  if (_etat.v === 'pret' || (_etat.v && Date.now() - _etat.at < 10 * 60 * 1000)) return _etat.v;
  let v = 'inconnu';
  try {
    const r = await f(`${base.url}/storage/v1/object/list/${SEAU}`, { method: 'POST', headers: { ...base.auth({ 'Content-Type': 'application/json' }) }, body: JSON.stringify({ prefix: `${owner}/`, limit: 1, offset: 0 }) });
    if (r.ok) { const j = await r.json().catch(() => null); v = Array.isArray(j) ? 'pret' : 'inconnu'; }
    else v = [400, 401, 403, 404].includes(r.status) ? 'absent' : 'inconnu';
  } catch (_) { v = 'inconnu'; }
  _etat = { v, at: Date.now() };
  return v;
}

// ── octets ⇄ data-URL (navigateur et Node, sans FileReader) ───────────────────────────────────────────────────
const versBase64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
export const octetsDe = (dataUrl) => {
  const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(dataUrl || ''));
  if (!m) return null;
  const bin = atob(m[2].replace(/\s+/g, '')); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const type = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  return { u, type, ext: type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg' };
};

// La vignette d'une photo (240 px de large, JPEG 0,7) — dans le navigateur seulement ; ailleurs '' (rien n'est inventé).
export const vignetteDe = (dataUrl, largeur = 240) => new Promise((ok) => {
  try {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return ok('');
    const im = new Image();
    im.onload = () => { try { const w = Math.min(largeur, im.naturalWidth || largeur), h = Math.round(w * (im.naturalHeight || 1) / (im.naturalWidth || 1)); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); const u = cv.toDataURL('image/jpeg', 0.7); ok(/^data:image\/jpeg/.test(u) ? u : ''); } catch (_) { ok(''); } };
    im.onerror = () => ok('');
    im.src = dataUrl;
  } catch (_) { ok(''); }
});

// ── TÉLÉVERSER une nouvelle image ⇒ sa référence (ou null : refusé, on range dans la base) ──────────────────────
const nomSur = (s) => String(s == null ? '' : s).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'photo';
export async function televerser(base, cle, photoId, champ, dataUrl, f = fetch) {
  const owner = ownerDe(base);
  const o = octetsDe(dataUrl);
  if (!owner || !o || !/^[A-Za-z0-9]{1,12}$/.test(String(cle))) return null;
  const alea = Math.random().toString(36).slice(2, 10);
  const chemin = `${owner}/${cle}/${nomSur(photoId)}-${nomSur(champ)}-${alea}.${o.ext}`;
  if (!RE_CHEMIN.test(chemin)) return null;
  try {
    const r = await f(`${base.url}/storage/v1/object/${SEAU}/${chemin}`, { method: 'POST', headers: { ...base.auth({ 'Content-Type': o.type, 'x-upsert': 'false', 'cache-control': '31536000' }) }, body: o.u });
    if (!r.ok) return null;
  } catch (_) { return null; }
  const ref = PREFIXE_REF + chemin;
  retenir(ref, dataUrl);
  return ref;
}

// ── TÉLÉCHARGER une référence ⇒ data-URL (ou null : pas su) ───────────────────────────────────────────────────
export async function telecharger(base, ref, f = fetch) {
  if (_resolu.has(ref)) return _resolu.get(ref);
  const chemin = cheminDeRef(ref);
  if (!chemin) return null;
  // Jamais le dossier d'un autre : la politique le refuse de toute façon, l'app ne le demande même pas.
  const owner = ownerDe(base);
  if (owner && !chemin.startsWith(owner + '/')) return null;
  try {
    const r = await f(`${base.url}/storage/v1/object/authenticated/${SEAU}/${chemin}`, { headers: base.auth() });
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    if (!buf.length) return null;
    const type = /\.png$/.test(chemin) ? 'image/png' : /\.webp$/.test(chemin) ? 'image/webp' : 'image/jpeg';
    const url = `data:${type};base64,${versBase64(buf)}`;
    retenir(ref, url);
    return url;
  } catch (_) { return null; }
}

// ── LIRE : les photos d'un dossier, références remplacées par leurs data-URL ───────────────────────────────────
// Rend la liste (nouveaux objets) · null si UNE référence ne se relit pas (pas su : rien n'est montré comme complet).
export async function resoudrePhotos(base, photos, f = fetch) {
  const l = Array.isArray(photos) ? photos : [];
  noterEnLigne(l);
  const refs = [...new Set(l.flatMap((p) => CHAMPS_IMAGE.map((c) => p && p[c]).filter(estRef)))];
  if (!refs.length) return l;
  const lus = new Map(); let ko = false; let i = 0;
  const ouvrier = async () => { while (i < refs.length && !ko) { const ref = refs[i++]; const u = await telecharger(base, ref, f); if (!u) { ko = true; return; } lus.set(ref, u); } };
  await Promise.all([ouvrier(), ouvrier(), ouvrier(), ouvrier()]);
  if (ko) return null;
  return l.map((p) => { if (!p) return p; let q = p; for (const c of CHAMPS_IMAGE) if (estRef(p[c])) { if (q === p) q = { ...p }; q[c] = lus.get(p[c]); } return q; });
}

// Avant de donner la ligne RELUE à `changer` (écriture) : les références déjà relues dans cette session redeviennent
// leur data-URL (l'écran qui affiche le résultat voit des images) ; les autres restent des références (vraies, jamais
// vides : `ph.detoure ? …` garde son sens).
export const hydrater = (photos) => (Array.isArray(photos) ? photos : []).map((p) => {
  if (!p) return p; let q = p;
  for (const c of CHAMPS_IMAGE) if (estRef(p[c]) && _resolu.has(p[c])) { if (q === p) q = { ...p }; q[c] = _resolu.get(p[c]); }
  return q;
});

// ── ÉCRIRE : la liste que `changer` a rendue ⇒ la liste à ranger dans la ligne ─────────────────────────────────
// `lues` : la ligne relue (brute). `televerses` : Map data-URL → { ref, vignette } (ce tour). `enBase` : vrai ⇒ ranger
// les nouvelles dans la base (seau absent, ou téléversement refusé). Rend { photos, manquants: [{ id, champ, url }] }.
export function versStockage(photos, lues, { televerses = new Map(), enBase = false } = {}) {
  const dejaEnBase = new Set();
  for (const p of Array.isArray(lues) ? lues : []) for (const c of CHAMPS_IMAGE) if (p && estDataImage(p[c])) dejaEnBase.add(p[c]);
  const manquants = [];
  const out = (Array.isArray(photos) ? photos : []).map((p) => {
    if (!p || typeof p !== 'object') return p;
    const q = { ...p };
    for (const c of CHAMPS_IMAGE) {
      const v = q[c];
      if (typeof v !== 'string' || estRef(v)) continue;
      if (_inverse.has(v)) { q[c] = _inverse.get(v); continue; }             // relue de Storage : sa référence, jamais recopiée
      if (!estDataImage(v)) continue;
      if (dejaEnBase.has(v) || _enLigne.has(v) || enBase) continue;          // ancienne (ou seau fermé) : reste dans la base
      const t = televerses.get(v);
      if (t) { q[c] = t.ref; if (c === 'img' && t.vignette) q.vignette = t.vignette; continue; }
      manquants.push({ id: q.id, champ: c, url: v });
    }
    // La vignette n'a de sens qu'à côté d'une image rangée dans Storage.
    if (q.vignette && !estRef(q.img)) delete q.vignette;
    return q;
  });
  return { photos: out, manquants };
}

// La liste rendue à l'écran après une écriture : les références remplacées par ce qu'on sait (data-URL relue ou
// téléversée à l'instant). Jamais de requête ici.
export const pourEcran = (photos) => hydrater(photos);
