// ════════════════════════════════════════════════════════════════════════════
//  LES MESURES D'UN VÊTEMENT (23 déc. 2026, lot ebay-publier-ia) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « mesures des vêtements (champs dédiés + petit schéma, remplis si visibles, sinon À vérifier) ».
//  · Les champs dépendent de la FORME du vêtement (haut, bas, robe), lue sur le chemin de la catégorie eBay ; une
//    chaussure, un sac, un objet n'a AUCUN champ (pas de mesure inventée pour ce qui ne se mesure pas ainsi).
//  · L'IA ne pose une mesure QUE si elle la LIT sur une photo (mètre ruban posé, étiquette de mesures) : 0 ou absent
//    ⇒ vide, « À vérifier ». Une valeur hors des bornes d'un vêtement réel ⇒ refusée, vide (jamais corrigée).
//  · Une mesure tapée par le vendeur n'est jamais réécrite (la fusion de passe.js).
//  · Unité : le centimètre, à plat (comme les annonces de mode d'eBay.fr).
// ════════════════════════════════════════════════════════════════════════════

const norme = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Chaque champ : bornes en cm (à plat), pour refuser une lecture absurde.
export const CHAMPS_MESURES = Object.freeze({
  haut: Object.freeze([
    Object.freeze({ cle: 'longueur', min: 30, max: 130 }),
    Object.freeze({ cle: 'aisselles', min: 25, max: 90 }),
    Object.freeze({ cle: 'epaules', min: 25, max: 80 }),
    Object.freeze({ cle: 'manches', min: 5, max: 95 }),
  ]),
  bas: Object.freeze([
    Object.freeze({ cle: 'taille', min: 20, max: 80 }),
    Object.freeze({ cle: 'hanches', min: 25, max: 90 }),
    Object.freeze({ cle: 'entrejambe', min: 5, max: 110 }),
    Object.freeze({ cle: 'longueur', min: 20, max: 140 }),
  ]),
  robe: Object.freeze([
    Object.freeze({ cle: 'longueur', min: 40, max: 180 }),
    Object.freeze({ cle: 'aisselles', min: 25, max: 90 }),
    Object.freeze({ cle: 'taille', min: 20, max: 80 }),
    Object.freeze({ cle: 'hanches', min: 25, max: 90 }),
  ]),
});
export const FORMES = Object.freeze(Object.keys(CHAMPS_MESURES));

// La forme d'un vêtement d'après le chemin de sa catégorie ; '' = pas un vêtement mesurable (ou pas sûr).
export function formeVetement(chemin) {
  const c = norme(chemin);
  if (!c || /\b(chaussures?|baskets?|sneakers?|bottes?|sandales?|sacs?|bijoux|montres?|lunettes?|ceintures?|chapeaux?|casquettes?)\b/.test(c)) return '';
  if (/\b(robes?|combinaisons?)\b/.test(c)) return 'robe';
  if (/\b(pantalons?|jeans?|shorts?|jupes?|leggings?|joggings?|bas)\b/.test(c)) return 'bas';
  if (/\b(t shirts?|tee shirts?|chemises?|pulls?|sweats?|hoodies?|vestes?|manteaux|blousons?|polos?|tops?|hauts?|gilets?|doudounes?|maillots?|chemisiers?|parkas?)\b/.test(c)) return 'haut';
  return '';
}
export const champsDe = (forme) => (CHAMPS_MESURES[forme] || []);

// Une mesure lue : un nombre (ou « 52,5 », « 52 cm ») dans les bornes, arrondi au demi-centimètre ; sinon null.
export function mesureLue(v, champ) {
  if (!champ) return null;
  const s = typeof v === 'number' ? String(v) : String(v == null ? '' : v).replace(/cm$/i, '').trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const n = Math.round(Number(s) * 2) / 2;
  return n >= champ.min && n <= champ.max ? n : null;
}

// Les mesures rendues par l'IA, filtrées : { valeurs: {cle: n}, aVerifier: [cle] } (chaque champ de la forme est l'un ou l'autre).
export function mesuresDeIa(brut, forme) {
  const champs = champsDe(forme);
  const o = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {};
  const valeurs = {}, aVerifier = [];
  for (const ch of champs) {
    const n = mesureLue(o[ch.cle], ch);
    if (n == null) aVerifier.push(ch.cle); else valeurs[ch.cle] = n;
  }
  return { valeurs, aVerifier };
}

// Le bloc « Mesures » de la description : SEULEMENT les mesures posées (par lui ou lues), dans l'ordre de la forme.
// `noms` : { cle: libellé traduit }. Aucune mesure ⇒ ''.
export function texteMesures(valeurs, forme, noms = {}, titre = 'Mesures à plat') {
  const l = champsDe(forme).filter((ch) => valeurs && Number.isFinite(Number(valeurs[ch.cle])) && Number(valeurs[ch.cle]) > 0)
    .map((ch) => '• ' + (noms[ch.cle] || ch.cle) + ' : ' + String(valeurs[ch.cle]).replace('.', ',') + ' cm');
  return l.length ? titre + '\n' + l.join('\n') : '';
}

// Le schéma (petit dessin) : les traits de chaque mesure, en coordonnées d'un carré de 100. Pur (le rendu est dans le .jsx).
export const SCHEMAS = Object.freeze({
  haut: Object.freeze({ contour: 'M30 12 L42 8 Q50 14 58 8 L70 12 L90 30 L80 40 L72 32 L72 92 L28 92 L28 32 L20 40 L10 30 Z',
    traits: Object.freeze({ longueur: [50, 10, 50, 92], aisselles: [28, 36, 72, 36], epaules: [30, 14, 70, 14], manches: [72, 14, 88, 32] }) }),
  bas: Object.freeze({ contour: 'M28 8 L72 8 L78 92 L56 92 L50 40 L44 92 L22 92 Z',
    traits: Object.freeze({ taille: [28, 12, 72, 12], hanches: [26, 30, 74, 30], entrejambe: [50, 42, 54, 92], longueur: [80, 8, 80, 92] }) }),
  robe: Object.freeze({ contour: 'M36 8 L44 8 Q50 14 56 8 L64 8 L68 30 L62 44 L82 92 L18 92 L38 44 L32 30 Z',
    traits: Object.freeze({ longueur: [50, 10, 50, 92], aisselles: [32, 26, 68, 26], taille: [38, 44, 62, 44], hanches: [30, 60, 70, 60] }) }),
});
