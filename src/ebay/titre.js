// ═════════════════════════════════════════════════════════════════════════════
//  TITRE eBay AU MAXIMUM (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Un titre eBay de 80 caractères au plus, composé depuis la FICHE VRM de la paire (rien d'autre) :
//   marque · modèle · coloris · référence de style · taille (EU, puis US et UK convertis) · état.
// Module PUR (aucune lecture, aucun appel), exécuté par scripts/audit-ebay-fiche-texte.cjs.
//
// ⚠️⚠️ RIEN N'EST INVENTÉ (CLAUDE.md §2.3, §5) :
//   • marque      : la marque ENREGISTRÉE (Vinted, ou posée par lui sur la fiche) — jamais lue dans le titre ;
//   • modèle      : SES mots, ceux de son titre, débarrassés de la marque, de la taille, de la référence et de
//                   l'état qu'on réécrit à leur place (on n'ajoute AUCUN mot de modèle) ;
//   • coloris     : la couleur ENREGISTRÉE sur Vinted (un fait), sinon rien ;
//   • référence   : celle qu'il a POSÉE sur la fiche Sneakers, sinon l'unique référence lisible dans SON titre ;
//   • taille      : la pointure de la fiche ; US/UK seulement par la table de SA marque et de SON genre
//                   (src/ebay/pointures.js) — sans table sûre, la taille reste seule ;
//   • état        : l'état ENREGISTRÉ sur Vinted, traduit mot pour mot ; inconnu ⇒ omis.
//   Un champ inconnu est OMIS, jamais deviné. Le prix n'est pas dans ce module (il n'est jamais touché).
//
// ORDRE DE PRIORITÉ quand les 80 caractères ne suffisent pas (le premier gardé, le dernier lâché) :
//   1 marque · 2 modèle · 3 taille (EU, ou la taille seule) · 4 référence · 5 pointure US · 6 état ·
//   7 coloris · 8 pointure UK.
//   On lâche d'abord UK, puis le coloris, l'état, US, la référence ; si marque + modèle + taille dépassent
//   encore, le modèle est raccourci MOT par MOT (jamais au milieu d'un mot).
// ORDRE D'AFFICHAGE (inchangé quand on lâche) : marque modèle coloris référence taille état.
// La taille s'écrit « taille 42,5 » (Julien, 16 oct. : pas « T42 ») ; avec conversion : « taille EU 42,5 US 9 UK 8 ».
// ═════════════════════════════════════════════════════════════════════════════
import { convertirPointure, lirePointure, texteValeur } from './pointures.js';

export const TITRE_EBAY_MAX = 80;
export const PRIORITE = Object.freeze(['marque', 'modele', 'taille', 'ref', 'us', 'etat', 'couleur', 'uk']);
const ORDRE_AFFICHAGE = ['marque', 'modele', 'couleur', 'ref', 'taille', 'us', 'uk', 'etat'];

const propre = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
const sansAccent = (s) => propre(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const echap = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// L'ÉTAT : le libellé Vinted (fait) ⇒ le mot du titre, dans la langue du site eBay. Inconnu ⇒ ''.
const ETATS = {
  neufEtiquette: { fr: 'Neuf', en: 'New', de: 'Neu', it: 'Nuovo', es: 'Nuevo' },
  neuf: { fr: 'Neuf sans étiquette', en: 'New without tags', de: 'Neu ohne Etikett', it: 'Nuovo senza cartellino', es: 'Nuevo sin etiqueta' },
  tresBon: { fr: 'Très bon état', en: 'Very good', de: 'Sehr gut', it: 'Ottime condizioni', es: 'Muy buen estado' },
  bon: { fr: 'Bon état', en: 'Good', de: 'Gut', it: 'Buone condizioni', es: 'Buen estado' },
  correct: { fr: 'État correct', en: 'Fair', de: 'Akzeptabel', it: 'Discrete condizioni', es: 'Aceptable' },
};
export function cleEtat(etatVinted) {
  const e = sansAccent(etatVinted);
  if (!e) return '';
  if (/^neuf avec etiquette|^new with tags|^neu mit etikett/.test(e)) return 'neufEtiquette';
  if (/^neuf sans etiquette|^new without tags|^neu ohne etikett/.test(e)) return 'neuf';
  if (/^tres bon etat|^very good/.test(e)) return 'tresBon';
  if (/^bon etat|^good/.test(e)) return 'bon';
  if (/^satisfaisant|^satisfactory|^etat correct|^fair/.test(e)) return 'correct';
  return '';
}
export const motEtat = (etatVinted, langue = 'fr') => { const k = cleEtat(etatVinted); return k ? (ETATS[k][langue] || ETATS[k].fr) : ''; };

// Ce qu'on retire de SON titre pour garder le modèle : la marque, les tailles annoncées, la référence, l'état,
// le « VRM-123 », les signes orphelins. Ce qui reste est à lui ; on n'y ajoute rien.
export function modeleDeTitre(titre, { marque = '', ref = '', couleur = '' } = {}) {
  let t = ' ' + propre(titre) + ' ';
  if (!propre(titre)) return '';
  const motsMarque = propre(marque) ? [propre(marque), ...(/jordan/i.test(marque) ? ['air jordan', 'jordan'] : [])] : [];
  for (const m of motsMarque.sort((a, b) => b.length - a.length)) t = t.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + echap(m) + '(?=[^\\p{L}\\p{N}]|$)', 'giu'), '$1 ');
  t = t.replace(/\bVRM[-\s]?[A-Z]?\d+\b/gi, ' ');
  // tailles annoncées : « taille 42,5 », « T42 », « pointure 42 2/3 », « EU 42 », « US 9.5 », « UK8 », « 42⅔ »
  t = t.replace(/(^|[^\p{L}\p{N}])(tailles?|pointures?|size|t|eu|fr|us|uk)\s*[:.]?\s*(?:[mw]\s)?\d{1,2}(?:[.,]\d{1,2})?(?:\s*(?:1\/3|2\/3|1\/2|[⅓⅔½]))?(?=[^\p{L}\p{N}]|$)/giu, '$1 ');
  t = t.replace(/(^|[^\p{L}\p{N}])\d{2}\s*(?:1\/3|2\/3|[⅓⅔])(?=[^\p{L}\p{N}]|$)/gu, '$1 ');
  if (propre(ref)) t = t.replace(new RegExp(echap(propre(ref)).replace(/-/g, '[-\\s]?'), 'gi'), ' ');
  t = t.replace(/(^|[^\p{L}])(neuf|neuve|neufs|neuves)(\s+(avec|sans)\s+(etiquette|étiquette|boite|boîte))?(?=[^\p{L}]|$)/giu, '$1 ');
  t = t.replace(/(^|[^\p{L}])(tr[eè]s\s+bon\s+[ée]tat|bon\s+[ée]tat|[ée]tat\s+correct|satisfaisant|jamais\s+port[ée]e?s?)(?=[^\p{L}]|$)/giu, '$1 ');
  if (propre(couleur)) t = t.replace(new RegExp('(^|[^\\p{L}])' + echap(propre(couleur)) + '(?=[^\\p{L}]|$)', 'giu'), '$1 ');
  t = t.replace(/\s*[|/,;:+\-–—·]+\s*(?=[|/,;:+\-–—·]|$)/g, ' ').replace(/^[\s|/,;:+\-–—·]+|[\s|/,;:+\-–—·]+$/g, '');
  return propre(t);
}

// Coupe un texte à `n` caractères au plus, sur un mot (jamais au milieu d'un mot). '' si le premier mot dépasse.
const coupeMots = (s, n) => {
  if (s.length <= n) return s;
  const mots = s.split(' ');
  let out = '';
  for (const m of mots) { const c = out ? `${out} ${m}` : m; if (c.length > n) break; out = c; }
  return out.replace(/[\s|/,;:+\-–—·]+$/, '');
};

const MOT_TAILLE = { fr: 'taille', en: 'Size', de: 'Größe', it: 'Taglia', es: 'Talla' };

// LA RÈGLE. `fiche` : { marque, titre, couleur, ref, taille, genre, etat, pointure? ({sys,val} posée) }.
// Rend { titre, longueur, parts: [{ cle, texte, gardee }], omis: [cle] (lâchés pour la longueur),
//        absents: [cle] (inconnus : jamais devinés), conversion }.
export function composerTitreEbay(fiche = {}, { max = TITRE_EBAY_MAX, langue = 'fr' } = {}) {
  const L = MOT_TAILLE[langue] ? langue : 'fr';
  const virgule = L !== 'en';
  const marque = propre(fiche.marque);
  const couleur = propre(fiche.couleur);
  const ref = propre(fiche.ref);
  const pointure = fiche.pointure && fiche.pointure.sys ? fiche.pointure : lirePointure(fiche.taille, 'EU');
  let modele = modeleDeTitre(fiche.titre, { marque, ref, couleur });
  // Le nombre nu qui EST la pointure de la fiche (« Medalist low 41 ») : réécrit dans la taille, pas redit.
  if (pointure && pointure.sys === 'EU') {
    const nus = [texteValeur(pointure.val, true), texteValeur(pointure.val, false)].filter(Boolean).map(echap);
    modele = propre(modele.replace(new RegExp('(^|\\s)(' + nus.join('|') + ')(?=\\s|$)', 'g'), ' '));
  }
  const conv = pointure ? convertirPointure({ marque, genre: fiche.genre, taille: pointure }) : { etat: 'aucune', raison: 'taille' };
  const fmt = (v) => texteValeur(v, virgule);
  let taille = '', us = '', uk = '';
  if (conv.etat === 'ok') {
    taille = `${MOT_TAILLE[L]} EU ${fmt(conv.valeurs.EU)}`; us = `US ${fmt(conv.valeurs.US)}`; uk = `UK ${fmt(conv.valeurs.UK)}`;
  } else if (pointure) {
    taille = pointure.sys === 'EU' ? `${MOT_TAILLE[L]} ${fmt(pointure.val)}` : `${MOT_TAILLE[L]} ${pointure.sys} ${fmt(pointure.val)}`;
  } else if (propre(fiche.taille) && /^[A-Z0-9]{1,4}$/i.test(propre(fiche.taille))) {
    taille = `${MOT_TAILLE[L]} ${propre(fiche.taille).toUpperCase()}`;   // une taille lettre (M, XL) : telle quelle
  }
  const etat = motEtat(fiche.etat, L);
  // Le coloris déjà écrit dans SON modèle n'est pas redit ; la référence déjà dans le modèle non plus.
  const dans = (x) => x && new RegExp('(^|[^\\p{L}\\p{N}])' + echap(x) + '(?=[^\\p{L}\\p{N}]|$)', 'iu').test(modele);
  // Un coloris déjà dit par SON mot accordé (« blanche » pour Blanc, « grise » pour Gris) : même racine de 4 lettres.
  const racine = sansAccent(couleur).slice(0, 4);
  const couleurDite = !!couleur && (dans(couleur) || (racine.length >= 3 && sansAccent(modele).split(/[^a-z0-9]+/).some((w) => w.length >= racine.length && w.startsWith(racine))));
  const vals = { marque, modele, couleur: couleurDite ? '' : couleur, ref: dans(ref) ? '' : ref, taille, us, uk, etat };
  const connus = { marque, modele, couleur, ref, taille, us, uk, etat };
  const absents = PRIORITE.filter((k) => !connus[k]);
  const garde = new Set(PRIORITE.filter((k) => vals[k]));
  const assembler = (v) => ORDRE_AFFICHAGE.filter((k) => garde.has(k) && v[k]).map((k) => v[k]).join(' ');
  const omis = [];
  let v = { ...vals };
  for (const k of [...PRIORITE].reverse()) {
    if (assembler(v).length <= max) break;
    if (['marque', 'modele', 'taille'].includes(k)) continue;
    if (garde.has(k)) { garde.delete(k); omis.push(k); }
  }
  if (assembler(v).length > max && v.modele) {
    const sansModele = assembler({ ...v, modele: '' }).length;
    const place = max - sansModele - (sansModele ? 1 : 0);
    const court = place > 0 ? coupeMots(v.modele, place) : '';
    if (court !== v.modele) { v = { ...v, modele: court }; if (!court) { garde.delete('modele'); omis.push('modele'); } else omis.push('modele-court'); }
  }
  let titre = assembler(v);
  if (titre.length > max) titre = coupeMots(titre, max);   // ultime garde : jamais plus de `max`
  const parts = ORDRE_AFFICHAGE.filter((k) => vals[k]).map((k) => ({ cle: k, texte: garde.has(k) ? v[k] : vals[k], gardee: garde.has(k) }));
  return { titre, longueur: titre.length, parts, omis, absents, conversion: conv };
}

// Le titre proposé pour UNE annonce eBay, ou null s'il n'y a rien à proposer :
//   { etat: 'propose' | 'pareil' | 'vide', titre, avant, ... }.
export function propositionTitre(avant, fiche, opts) {
  const r = composerTitreEbay(fiche, opts);
  const a = propre(avant);
  if (!r.titre || r.titre.length < 3) return { ...r, etat: 'vide', avant: a };
  return { ...r, etat: r.titre === a ? 'pareil' : 'propose', avant: a };
}
