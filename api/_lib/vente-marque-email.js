// ══════════════════════════════════════════════════════════════════════════════
//  LA VENTE VUE PAR E-MAIL, RELIÉE À SON N° PAR LA MARQUE DE SA PHOTO (2 déc. 2026, lot vente-email-marque)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (2 déc.) : « quand une vente arrive par e-mail et que l'extension est éteinte, le mail contient la photo de
// l'article ; si VRM lit la marque invisible de cette photo, il relie la vente à son N° sans l'extension ».
//
// MESURÉ (lecture seule, vraie base, 2 déc.) : les 40 e-mails de vente qui portent une photo la servent TOUS en
// `images1.vinted.net/t/{dossier}/150x210/{fichier}.jpeg?s={signature}` — une vignette JPEG de 150 × 200 px au plus
// (la taille est signée : une autre taille n'est pas demandable). Banc (images et clés inventées, chaîne « photo du
// studio → JPEG 0,84 → f800 JPEG 80 de Vinted → vignette 150×210 ») : la marque version 2 se relit sur 31/36 (JPEG 90),
// 26/36 (JPEG 80), 20/36 (JPEG 70) ; AUCUNE lecture fausse sur 216 essais (photo non marquée, clé d'un autre vendeur) —
// et la borne de la règle (somme à clé de 40 bits, ≤ 32 décodages) : ≤ 2,9 × 10⁻¹¹ par image. La version 1 (avant le
// 2 déc.) : 5/12 et 1/12 — elle n'est relue que pour SES dossiers marqués ainsi (`marqueV` absent).
// Détail : docs/passation/2026-12-02-vente-email-marque.md.
//
// LA RÈGLE (une seule marque, celle de src/enAttente/filigraneCle.js, importée telle quelle — jamais recopiée) :
//   · le vendeur est celui de l'adresse de RÉCEPTION (§5) — la lecture de SA clé et de SES fiches passe par `duVendeur` ;
//     la quarantaine (propriétaire neutre) ne lit rien ;
//   · SA clé (`main.data->vrm_cle_marque->>cle`, projetée — jamais `select=data`) ; aucune clé ⇒ aucune image téléchargée ;
//   · UNE image (la photo de l'e-mail, déjà choisie par `photoVenteEmail` : un serveur de photos d'annonces de Vinted),
//     délai court, taille et dimensions plafonnées, JPEG seulement, décodée en JS pur (`jpeg-js`, sans module natif) ;
//   · une lecture n'est retenue que JUSTE (seuil + somme à clé) ET quand SON identifiant est porté par UNE SEULE fiche
//     ouverte marquée (`vrm_fiches_neuves` : pas retirée, un N°, `marquees`, `marqueId`) — sinon RIEN ;
//   · « pas su » partout ailleurs (lecture ratée, image absente, délai) : rien n'est écrit sur la vente, rien n'est deviné.
// Ce module ne lève jamais : l'e-mail est TOUJOURS rangé comme avant (§5 « on ne jette aucun email »).

import jpeg from 'jpeg-js';   // décodeur JPEG en JS pur (BSD-3), aucun module natif
import { lireMarqueCle, cleValide, idValide } from '../../src/enAttente/filigraneCle.js';

export const MARQUE_EMAIL_OCTETS_MAX = 400 * 1024;   // une vignette de 150 × 210 pèse 3 à 16 Ko (mesuré au banc)
export const MARQUE_EMAIL_COTE_MAX = 1600;           // au-delà : pas une vignette d'e-mail, rien n'est décodé
export const MARQUE_EMAIL_DELAI_MS = 4000;           // le téléchargement de l'image
export const MARQUE_EMAIL_BUDGET_MS = 7000;          // le tout (clé, image, lecture, fiches) — au-delà : « pas su »
const RE_PHOTO = /^https:\/\/images\d*\.vinted\.net\/tc?\/[^\s"'<>]{8,480}$/i;

const str = (v) => String(v == null ? '' : v).trim();
// La clé d'un N° (« 007 » = « 7 », majuscules, sans espace) — la même que `cleNum` de l'app.
const cleN = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };

// LE DOSSIER d'un identifiant lu : la fiche ouverte marquée qui le porte, SEULE. Rend { numero, fiche } ou null.
// `fiches` : `vrm_fiches_neuves` (objet id → fiche). Deux fiches au même identifiant, ou au même N° ⇒ null.
export function dossierDeLaMarque(fiches, id) {
  if (!idValide(id) || !fiches || typeof fiches !== 'object' || Array.isArray(fiches)) return null;
  const ouvertes = Object.values(fiches).filter((f) => f && typeof f === 'object' && str(f.id) && str(f.numero) && !f.retireeAt);
  const memes = ouvertes.filter((f) => f.marquees && f.marqueId != null && Number(f.marqueId) === id);
  if (memes.length !== 1) return null;
  const f = memes[0], k = cleN(f.numero);
  if (!k || ouvertes.filter((x) => cleN(x.numero) === k).length !== 1) return null;
  return { numero: str(f.numero), fiche: str(f.id) };
}

// Les identifiants de SES dossiers marqués en VERSION 1 (pas de `marqueV: 2`) : la version 1 n'est relue que pour eux.
export function anciensMarques(fiches) {
  const s = new Set();
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) {
    if (f && f.marquees && !f.retireeAt && Number(f.marqueV) !== 2 && idValide(Number(f.marqueId))) s.add(Number(f.marqueId));
  }
  return s;
}

// Le JPEG d'une vignette en octets RGBA. Rend { data, width, height } ou null (pas un JPEG, trop grand, illisible).
export function decoderVignette(octets) {
  try {
    const b = Buffer.isBuffer(octets) ? octets : Buffer.from(octets || []);
    if (b.length < 4 || b.length > MARQUE_EMAIL_OCTETS_MAX || b[0] !== 0xFF || b[1] !== 0xD8) return null;
    const img = jpeg.decode(b, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 3, maxMemoryUsageInMB: 64 });
    if (!img || !(img.width > 0) || !(img.height > 0) || img.width > MARQUE_EMAIL_COTE_MAX || img.height > MARQUE_EMAIL_COTE_MAX) return null;
    return img;
  } catch (_) { return null; }
}

// Lit la photo d'un e-mail de vente. Dépendances passées (le banc sert les siennes) :
//   lireCle() → chaîne (clé) · '' (aucune) · null (pas su) ;
//   lireFiches() → objet · null (pas su) ;
//   telecharger(url) → Buffer · null.
// Rend { etat, numero?, marqueId?, fiche? } — etat ∈ 'relie' · 'sans-photo' · 'sans-cle' · 'rien' (aucune marque lue) ·
// 'sans-dossier' (lue juste, mais aucun dossier SEUL) · 'pas-su'. Seul 'relie' porte un N°.
export async function numeroParMarque(photo, { lireCle, lireFiches, telecharger, maintenant = () => Date.now() } = {}) {
  try {
    const url = str(photo);
    if (!RE_PHOTO.test(url)) return { etat: 'sans-photo' };
    const cle = await lireCle();
    if (cle === null || cle === undefined) return { etat: 'pas-su' };
    if (!cleValide(cle)) return { etat: 'sans-cle' };
    // Les fiches d'abord : sans elles, une lecture ne relierait rien (et on sait si la version 1 est à relire).
    const fiches = await lireFiches();
    if (!fiches || typeof fiches !== 'object') return { etat: 'pas-su' };
    const octets = await telecharger(url);
    if (!octets) return { etat: 'pas-su' };
    const img = decoderVignette(octets);
    if (!img) return { etat: 'pas-su' };
    const t0 = maintenant();
    const lu = lireMarqueCle(img.data, img.width, img.height, cle, { anciens: anciensMarques(fiches) });
    const ms = maintenant() - t0;
    if (!lu || lu.etat !== 'lu' || !idValide(lu.id)) return { etat: 'rien', ms };
    const d = dossierDeLaMarque(fiches, lu.id);
    if (!d) return { etat: 'sans-dossier', ms };   // lue juste, mais aucun dossier SEUL : rien n'est relié
    return { etat: 'relie', numero: d.numero, marqueId: lu.id, fiche: d.fiche, ms };
  } catch (_) { return { etat: 'pas-su' }; }
}

// Le tout borné dans le temps : au-delà de `budget`, « pas su » (la lecture continue peut-être, son résultat est ignoré).
export function numeroParMarqueBorne(photo, deps, budget = MARQUE_EMAIL_BUDGET_MS) {
  let minuterie = null;
  const delai = new Promise((res) => { minuterie = setTimeout(() => res({ etat: 'pas-su', delai: true }), budget); if (minuterie && minuterie.unref) minuterie.unref(); });
  return Promise.race([numeroParMarque(photo, deps), delai]).finally(() => clearTimeout(minuterie));
}

// LE N° QUE LES SUITES DU SERVEUR PRENNENT (double vente, retrait eBay) : le N° lu dans l'e-mail et celui de la marque
// doivent dire la même chose — deux N° différents ⇒ aucun (« deux identités qui se contredisent ⇒ rien », §5).
export function numeroDesSuites(numeroLu, numeroMarque) {
  const a = str(numeroLu), b = str(numeroMarque);
  if (a && b) return cleN(a) === cleN(b) ? a : '';
  return a || b;
}

// Les champs posés sur la ligne de vente (scalaires : la base les recopie dans `meta`, lus sans `select=data`).
export function champsMarque(r) {
  // « sans photo » et « sans clé » ne disent rien de la vente : rien n'est posé.
  // L'état est gardé (« rien », « sans-dossier », « pas-su ») : il MESURE en production le taux de lecture réel des vignettes.
  if (!r || r.etat !== 'relie') return r && ['rien', 'sans-dossier', 'pas-su'].includes(r.etat) ? { marqueEtat: r.etat } : {};
  return { marqueEtat: 'relie', numeroMarque: r.numero, marqueId: r.marqueId };
}
