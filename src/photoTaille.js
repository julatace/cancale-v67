// ── LA BONNE TAILLE DE PHOTO POUR CHAQUE AFFICHAGE (23 nov., lot photos-nettes) ──
// Julien (capture iPhone) : « toutes les photos sont floues » — en plein écran, la photo
// d'un achat était une vignette 150 × 210 agrandie.
//
// LA MESURE (vraie base, lecture seule, 23 nov.) :
//   · « Mes achats » / « Mes ventes » (`my_orders`) ne donnent QU'UNE vignette 150x210
//     (727 achats et 772 ventes en ont une ; aucune autre taille) ;
//   · le dressing (`harvest_*_listings`) et le coffre (`coffre_*`) rangent la pleine
//     taille (`/tc/…`, `full_size_url`) ; le détail de transaction (`harvest_*_txn_*`)
//     range `order.items[].photos[]` avec f800 + thumbnails (70x100 · 150x210 · 310x430) ;
//   · CHAQUE taille a SA signature (`?s=…`) : réécrire « 150x210 » en « f800 » donne une
//     adresse que Vinted n'a jamais donnée. ⇒ on ne fabrique AUCUNE adresse : on choisit
//     parmi celles que l'app a déjà lues pour LE MÊME FICHIER (clé `clePhoto`, la même que
//     la visionneuse : l'hôte et le répertoire de taille retirés). Mesuré : 498 ventes sur
//     772 ont une plus grande taille connue (dressing, coffre, détail) ; 34 achats sur 727.
//   · Aucune requête nouvelle vers Vinted : seulement des adresses déjà lues, chargées
//     comme les autres photos de l'app. Une plus grande taille n'est montrée qu'une fois
//     CHARGÉE (préchargée à côté) : la petite reste à l'écran d'ici là, jamais un trou.
//
// LA RÈGLE : une image se montre à au moins 2 pixels réels par point affiché (écran Retina) ;
// une vignette de 44 pt veut ≥ 88 px, une carte de 180 pt ≥ 360 px, le plein écran la plus
// grande taille connue. On prend la PLUS PETITE taille connue qui suffit (pas de pleine
// taille dans une liste quand 310 suffit) ; sinon la plus grande connue ; jamais plus petit
// que celle qu'on a.
import { clePhoto, noterTaillesAvec } from './visionneuse.js';
import { economiseDonnees } from './economieDonnees.js';   // (24 déc.) l'économiseur de données du téléphone

export const FACTEUR_RETINA = 2;
// Une pleine taille (`/tc/…`, `full_size_url`) : sa largeur n'est pas écrite dans l'adresse.
export const LARGEUR_PLEINE = 4096;
export const MAX_FICHIERS = 6000;

const adresse = (v) => (typeof v === 'string' && /^https:\/\//i.test(v) && v.length < 1200 ? v : '');

// La largeur (px) d'une adresse Vinted, lue dans SON chemin ; null : pas sue (autre site…).
export function largeurPhoto(url) {
  const u = adresse(url);
  if (!u || !/^https:\/\/(?:[a-z0-9-]+\.)*vinted\.net\//i.test(u)) return null;
  const chemin = u.split('?')[0];
  if (/\/tc\//i.test(chemin)) return LARGEUR_PLEINE;
  let m = /\/f(\d{2,4})\//i.exec(chemin); if (m) return Number(m[1]);
  m = /\/(\d{2,4})x(\d{2,4})\//i.exec(chemin); if (m) return Number(m[1]);
  return null;
}

// (29 déc., lot photos-nettes-29dec — Julien : « les photos des articles que j'ai sont toutes floues ») LA VRAIE LARGEUR.
// MESURÉ (vraie base, lecture seule) : une photo du dressing porte `url` …/f800/… avec `width` 600 × `height` 800 — « f800 »
// veut dire 800 px de HAUT pour une photo en portrait (le cas des articles), 600 de large. Le chemin disait 800 : une case qui
// voulait 601 à 800 px réels (200 à 266 pt sur un iPhone ×3, 300 à 400 pt à l'ordinateur ×2) se contentait de la f800 et
// l'agrandissait jusqu'à un tiers — floue. La largeur JUGÉE est donc la vraie : celle que Vinted donne avec l'adresse
// (`width` de la photo, d'une vignette « thumbNxM » de même taille), sinon, pour « fNNN », les trois quarts de NNN (portrait
// 3:4, la forme mesurée ; une photo en paysage, plus large, n'est jamais dite trop large). `largeurPhoto` reste ce que dit
// le chemin (l'ordre des tailles ailleurs dans l'app).
export const PORTRAIT = 3 / 4;
export function largeurEstimee(url) {
  const w = largeurPhoto(url); if (!w) return null;
  const chemin = String(url).split('?')[0];
  return /\/f\d{2,4}\//i.test(chemin) && !/\/tc\//i.test(chemin) ? Math.round(w * PORTRAIT) : w;
}
// La vraie largeur d'une adresse : celle que Vinted a donnée avec elle (rangée par `noterPhotos`), sinon l'estimée.
export function largeurReelle(url) {
  const u = adresse(url); if (!u) return null;
  const c = clePhoto(u); const m = c ? _tailles.get(c) : null;
  const w = m ? m.get(u) : 0;
  return w > 0 ? w : largeurEstimee(u);
}

// clé de fichier → Map(adresse → vraie largeur)
const _tailles = new Map();
export function oublierTailles() { _tailles.clear(); }

function noterUne(url, largeur) {
  const u = adresse(url); if (!u) return false;
  if (!largeurPhoto(u)) return false;
  const est = largeurEstimee(u);
  // Une largeur donnée par Vinted n'est crue que si elle est plausible pour CETTE taille (de −25 % à +40 % de l'estimée : un paysage f800 fait 800) : la vignette
  // « thumb428x624 » porte l'adresse f800 avec une largeur d'affichage de 321 — l'image chargée reste la f800.
  const donnee = Number.isFinite(largeur) && largeur > 0 && largeur <= LARGEUR_PLEINE ? Math.round(largeur) : 0;
  const w = donnee && (/\/tc\//i.test(u.split('?')[0]) || (donnee >= est * 0.75 && donnee <= est * 1.4)) ? donnee : est;
  if (!w) return false;
  const c = clePhoto(u); if (!c) return false;
  let m = _tailles.get(c);
  if (!m) { if (_tailles.size >= MAX_FICHIERS) _tailles.delete(_tailles.keys().next().value); m = new Map(); _tailles.set(c, m); }
  const deja = m.get(u);
  if (deja && (deja === w || (!donnee && deja !== est))) return false;   // une largeur DONNÉE n'est jamais effacée par l'estimée
  m.set(u, w);
  annoncer();
  return true;
}

// (19 déc., lot photos-nettes-ventes) Julien : « sur Ventes, TOUTES les photos sont floues ». MESURÉ (vraie base, lecture
// seule) : les 906 ventes qui ont une photo dans « Mes ventes » n'ont QUE la vignette 150x210 ; 382 d'entre elles ont, dans
// leur transaction rangée, le MÊME fichier en f800 et en pleine taille. Mais la photo affichée était déjà montée (et mesurée)
// quand la transaction arrivait : elle ne relisait jamais le registre. ⇒ le registre PRÉVIENT qui l'écoute qu'il a appris
// une adresse (une fois par tour, jamais pendant un rendu), et la photo montée reprend sa mesure.
const _ecoutes = new Set();
let _annonce = null;
function annoncer() {
  if (!_ecoutes.size || _annonce) return;
  _annonce = setTimeout(() => { _annonce = null; for (const f of [..._ecoutes]) { try { f(); } catch (_) {} } }, 0);
}
export function ecouterTailles(f) { if (typeof f !== 'function') return () => {}; _ecoutes.add(f); return () => { _ecoutes.delete(f); }; }

// Les pixels réels par point de CET écran : 2 au moins (la règle), 3 sur un iPhone récent (mesuré : une vignette de 56 pt
// y veut 168 px, la 150x210 de « Mes ventes » n'y suffit pas). Plafonné à 3 (au-delà, aucun écran ne le montre).
export function facteurEcran() {
  if (economiseDonnees()) return 1;   // (24 déc.) économiseur de données : 1 pixel par point, aucune haute définition
  let d = 0; try { d = Number(globalThis.devicePixelRatio) || 0; } catch (_) {}
  return Math.max(FACTEUR_RETINA, Math.min(3, d));
}

// Range les tailles d'une photo : une adresse, un objet photo Vinted ({ url, full_size_url,
// thumbnails[{ url, width }] }) ou une liste de ceux-là. Rend le nombre d'adresses neuves.
export function noterPhotos(p, profondeur = 0) {
  if (profondeur > 3 || p == null) return 0;
  if (typeof p === 'string') return noterUne(p) ? 1 : 0;
  if (Array.isArray(p)) { let n = 0; for (const x of p.slice(0, 40)) n += noterPhotos(x, profondeur + 1); return n; }
  if (typeof p !== 'object') return 0;
  let n = 0;
  // (29 déc.) `width` de la photo = la largeur de SON `url` (mesuré : f800 ⇒ 600) ; celle d'une vignette = la sienne.
  const wPhoto = Number(p.width) > 0 ? Number(p.width) : undefined;
  for (const k of ['url', 'full_size_url', 'src', 'imageUrl']) if (typeof p[k] === 'string' && noterUne(p[k], k === 'full_size_url' ? LARGEUR_PLEINE : k === 'url' ? wPhoto : undefined)) n++;
  if (Array.isArray(p.thumbnails)) for (const t of p.thumbnails.slice(0, 12)) if (t && typeof t.url === 'string' && noterUne(t.url, Number(t.width) > 0 ? Number(t.width) : undefined)) n++;
  return n;
}

// Les tailles connues du fichier de `url` : [{ url, largeur }], de la plus petite à la plus grande.
export function taillesConnues(url) {
  const c = clePhoto(url); const m = c ? _tailles.get(c) : null;
  return m ? [...m.entries()].map(([u, l]) => ({ url: u, largeur: l })).sort((a, b) => a.largeur - b.largeur) : [];
}

// L'adresse à montrer pour un besoin de `besoin` px réels (largeur). Jamais plus petite que `url`.
export function photoPour(url, besoin) {
  const u = String(url || '');
  const w0 = largeurReelle(u);
  if (!u || !w0) return u;
  // (24 déc., lot comptes-confiance) Économiseur de données allumé : jamais une taille PLUS GRANDE que celle reçue
  // (ni affichée, ni préchargée — l'appelant ne précharge que ce que cette fonction lui rend de différent).
  if (economiseDonnees()) return u;
  const L = taillesConnues(u).filter((t) => t.largeur > w0);
  if (!L.length || !(besoin > w0)) return u;
  const assez = L.find((t) => t.largeur >= besoin);
  return (assez || L[L.length - 1]).url;
}
export const pleineTaille = (url) => photoPour(url, Infinity);

// (22 déc., stock-rapide — Julien : « rapide même avec 1000 articles ») LA PLUS PETITE QUI SUFFIT, même plus petite que celle reçue :
// une vignette de 50 pt d'une liste de 3 000 articles n'a pas à télécharger une f800 (800 px) quand Vinted a déjà donné la 310x430
// du MÊME fichier (adresse lue, jamais fabriquée — la règle d'en haut). Rien de connu d'assez grand et plus petit : l'adresse reçue.
export function photoAssez(url, besoin) {
  const u = String(url || '');
  const w0 = largeurReelle(u);
  if (!u || !w0 || !(besoin > 0) || w0 <= besoin) return u;
  const assez = taillesConnues(u).find((t) => t.largeur >= besoin && t.largeur < w0);
  return assez ? assez.url : u;
}

// Le besoin en px réels (largeur de l'image) d'une image affichée `cssL` × `cssH` points, dont
// l'image chargée fait `nl` × `nh` px, en `cover` (rognée) ou `contain`.
export function besoinAffiche(cssL, cssH, nl, nh, ajustement = 'cover', facteur = FACTEUR_RETINA) {
  if (!(cssL > 0) || !(cssH > 0) || !(nl > 0) || !(nh > 0)) return 0;
  const k = ajustement === 'contain' ? Math.min(cssL / nl, cssH / nh) : Math.max(cssL / nl, cssH / nh);
  return Math.ceil((facteur > 0 ? facteur : FACTEUR_RETINA) * k * nl);
}

// Les photos des articles que la visionneuse range (dressing, galeries) nourrissent aussi ce registre.
noterTaillesAvec(noterPhotos);
