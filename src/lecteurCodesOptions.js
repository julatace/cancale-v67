// ════════════════════════════════════════════════════════════════════════════
//  LES RÉGLAGES DU LECTEUR DE CODES (18 déc., lot scanner-colis — Julien, vidéo iPhone : « ça ne reconnaît pas les
//  codes de retrait et les numéros de suivi sur les colis »). Partagés par le worker (src/lecteurCodes.worker.js) et
//  par l'audit qui EXÉCUTE la lecture (scripts/audit-scanner-reconnaissance.cjs) : une seule source.
//
//  MESURÉ (18 déc., zxing-cpp 3.1.7, étiquettes INVENTÉES) :
//   - `maxNumberOfSymbols: 1` : sur une étiquette qui porte un code de tri en 2D (DataMatrix) À CÔTÉ du Code 128 du n° de
//     suivi — la forme des étiquettes Chronopost, Colissimo, DPD, Vinted Go —, le lecteur rendait le 2D en premier, à
//     chaque image : le n° de suivi n'était JAMAIS lu (à 5 px/mm). Désormais : jusqu'à 4 codes par image, tous rendus.
//   - `tryInvert: false` : un QR clair sur fond sombre (le code de retrait affiché par une app en mode sombre) n'était
//     jamais lu. Désormais essayé aussi en négatif.
//   Coût mesuré : ≈ le même (image 1080 × 1920 sans code : 66 ms avant, 45 ms après, même machine).
//  Aucune règle d'identité ici : le texte lu est rendu tel quel (src/scanColis.js, src/scanUniversel.js décident).
// ════════════════════════════════════════════════════════════════════════════

// Les formats IMPRIMÉS sur les étiquettes (Code 128 : Mondial Relay, Chronopost, Colissimo, Vinted Go ; DataMatrix :
// Chronopost, DPD, Colissimo ; QR : Vinted Go, Relais Colis, codes de retrait), plus EAN-13 (la boîte : « pas un n° de
// suivi », dit) et les 1D bon marché (Code 39, ITF).
// (1er janv. 2027, lot v22-scan) + Aztec : le code CARRÉ des étiquettes Chronopost et Colissimo. MESURÉ sur de vrais bordereaux filmés de
// travers (20° et 35°) ou flous : il se lit là où le grand code-barres ne se lit plus. Il n'était pas demandé au lecteur.
export const FORMATS_LECTEUR = ['Code128', 'DataMatrix', 'QRCode', 'Aztec', 'EAN13', 'Code39', 'ITF'];
export const SYMBOLES_PAR_IMAGE = 4;
export const OPTIONS_LECTEUR = Object.freeze({
  formats: FORMATS_LECTEUR, tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true,
  maxNumberOfSymbols: SYMBOLES_PAR_IMAGE, textMode: 'Plain',
});
// (18 déc.) La PAGE d'un bordereau PDF rendue (src/ecrans/Comptabilite.jsx `codesEtiquettePdf`) : tous ses codes.
export const OPTIONS_PAGE = Object.freeze({ ...OPTIONS_LECTEUR, maxNumberOfSymbols: 16 });

// Une image « plate » (aucun contraste) : la caméra n'a rien donné (image noire). Mesuré sur un échantillon de pixels.
export function imagePlate(data, w, h) {
  if (!data || !(w > 0 && h > 0)) return true;
  const pas = Math.max(1, Math.floor((w * h) / 4096));
  let mini = 255, maxi = 0;
  for (let i = 0; i < w * h; i += pas) {
    const j = i * 4; const l = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
    if (l < mini) mini = l; if (l > maxi) maxi = l;
    if (maxi - mini > 6) return false;
  }
  return true;
}

// PLUSIEURS codes lus dans la même image : celui qui est un n° de suivi d'une forme connue (`reconnu(texte)`, la règle
// de src/scanColis.js) passe en premier ; un seul est traité par image (un 2e code ne doit pas interrompre le premier) ;
// aucun reconnu ⇒ les codes à tour de rôle d'une image à l'autre (`tour`), pour qu'un code de tri ne cache pas l'autre.
export function codeAPrendre(vals, reconnu, tour = 0) {
  const L = (Array.isArray(vals) ? vals : []).filter((x) => typeof x === 'string' && x.length);
  if (!L.length) return null;
  if (L.length === 1) return L[0];
  const r = typeof reconnu === 'function' ? L.find((x) => { try { return !!reconnu(x); } catch (_) { return false; } }) : null;
  if (r) return r;
  return L[((tour % L.length) + L.length) % L.length];
}
