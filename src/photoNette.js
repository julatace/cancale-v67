// ── UNE PHOTO NETTE DANS UNE VIGNETTE ORDINAIRE (19 déc., lot photos-nettes-ventes) ──
// Julien : « sur Ventes, TOUTES les photos sont floues ». La vignette v4 (`VignetteV4`, toutes les listes : Annonces,
// Stock, Achats, Aujourd'hui…) montrait l'adresse reçue telle quelle : la 150x210 de « Mes ventes / Mes achats » dans
// une case de 50 pt (150 px réels sur un iPhone ×3 : juste), et dans une carte de grille de 170 pt (510 px : trois fois
// trop petite). Ici, la même règle que `PhotoVinted` (src/photoTaille.js) : parmi les adresses DÉJÀ LUES du même fichier,
// la plus petite qui donne `facteurEcran()` px réels par point ; jamais fabriquée, jamais plus petite que celle reçue ; la
// plus grande n'est montrée qu'une fois chargée (préchargée à côté, jamais un trou) ; et quand le registre apprend plus
// tard une plus grande taille (transaction, coffre lus après), la vignette la prend.
import React from 'react';
import { noterPhotos, photoPour, photoAssez, largeurPhoto, largeurReelle, besoinAffiche, facteurEcran, ecouterTailles } from './photoTaille.js';

export const CASE_LISTE = 96;   // (29 déc.) la plus grande case d'une liste dense, en points
const CHARGEES = new Map();   // adresse reçue → la plus grande adresse déjà chargée pour elle (revenir sur l'écran : tout de suite)

export function usePhotoNette(src, taille = 0, { reduire = false } = {}) {   // (22 déc.) `reduire` : la plus petite taille connue qui suffit (`photoAssez`)
  const s = typeof src === 'string' ? src : '';
  const vinted = !!largeurPhoto(s);
  if (vinted) noterPhotos(s);
  const besoinCase = vinted && taille > 0 ? Math.ceil(facteurEcran() * taille) : 0;
  // (29 déc., photos-nettes-29dec) Une petite case (≤ 96 pt : une liste) prend d'office la plus petite taille connue qui suffit —
  // mesuré : la f800 (600 px) dans les vignettes de 44 pt du Stock et de 68 pt d'Annonces. Plus grande que prévu ⇒ la mesure au
  // chargement reprend la bonne (jamais floue).
  const petite = reduire || (taille > 0 && taille <= CASE_LISTE);
  const depart = besoinCase > 0 ? (petite ? photoAssez(photoPour(s, besoinCase), besoinCase) : photoPour(s, besoinCase)) : s;
  const [mieux, setMieux] = React.useState(null);
  const vus = React.useRef({ de: null, set: new Set(), px: 0 });
  if (vus.current.de !== s) vus.current = { de: s, set: new Set(), px: 0 };
  const deja = CHARGEES.get(s);
  // (29 déc.) une petite case ne reprend pas une grande déjà chargée ailleurs (une liste de 3 000 vignettes la décoderait en grand)
  const plus = mieux && mieux.de === s ? mieux.url : (!petite && deja && (largeurReelle(deja) || 0) > (largeurReelle(depart) || 0) ? deja : null);
  const courant = plus || depart;
  const essayer = React.useRef(null);
  essayer.current = () => {
    if (!vinted || typeof Image === 'undefined') return;
    const besoin = Math.max(vus.current.px, besoinCase);
    if (!(besoin > (largeurReelle(courant) || 0))) return;   // (29 déc.) la VRAIE largeur (f800 = 600)
    const cand = photoPour(courant, besoin);
    if (!cand || cand === courant || vus.current.set.has(cand)) return;
    vus.current.set.add(cand);
    const de = s, im = new Image();
    try { im.referrerPolicy = 'no-referrer'; } catch (_) {}
    im.decoding = 'async';
    im.onload = () => {
      if (!(im.naturalWidth > 0)) return;
      if (CHARGEES.size > 2000) CHARGEES.delete(CHARGEES.keys().next().value);
      CHARGEES.set(de, cand);
      if (vus.current.de === de) setMieux({ de, url: cand });
    };
    im.src = cand;
  };
  React.useEffect(() => { if (essayer.current) essayer.current(); }, [s, courant, besoinCase]);
  React.useEffect(() => (vinted ? ecouterTailles(() => essayer.current && essayer.current()) : undefined), [s, vinted]);
  const surCharge = React.useCallback((e) => {
    try {
      const im = e && e.currentTarget;
      if (!vinted || !im || !im.getBoundingClientRect) return;
      const r = im.getBoundingClientRect();
      let fit = 'cover'; try { fit = window.getComputedStyle(im).objectFit || 'cover'; } catch (_) {}
      const besoin = besoinAffiche(r.width, r.height, im.naturalWidth, im.naturalHeight, fit === 'contain' || fit === 'scale-down' ? 'contain' : 'cover', facteurEcran());
      if (besoin > 0 && vus.current.de === s) vus.current.px = Math.max(vus.current.px, besoin);
      if (essayer.current) essayer.current();
    } catch (_) {}
  }, [s, vinted]);
  return [courant, surCharge];
}
