// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTAT D'UN ARTICLE — TOLÉRANT (23 déc. 2026, lot nouvel-article-anime)
//  Julien (23 déc.) : « pour les états, essaye de mettre d'office très bon état, sois tolérant ; ne dis pas qu'il y a des
//  petits défauts alors qu'il n'y en a pas forcément ». UNE règle pour les trois sources (IA de Chrome, IA en ligne, règles),
//  appliquée dans `proposerAnnonce` (src/publier/annonceVinted.js), par où passent « Nouvel article » et la série :
//   · par défaut « Très bon état » (sûr : c'est SA règle, pas une lecture) ;
//   · plus bas (« Bon état », ou « Satisfaisant » si la lecture le disait) SEULEMENT sur une preuve : un défaut NET vu avec
//     confiance (`SEUIL_DEFAUT`, un type de `TYPES_NETS`, pas retiré par lui), ou un défaut DIT ou GARDÉ par lui (texte) ;
//     alors « à vérifier » ;
//   · « Neuf sans étiquette » lu reste proposé, « à vérifier » ; « Neuf avec étiquette » JAMAIS proposé : seulement s'il le
//     choisit ;
//   · SON choix n'est jamais réécrit.
//  Module PUR, exécuté par scripts/audit-etat-tolerant.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { SEUIL_DEFAUT, TYPES_NETS } from './defauts.js';

export const ETAT_PAR_DEFAUT = 'Très bon état';
const BAS = Object.freeze(['Bon état', 'Satisfaisant']);
const s = (v) => String(v == null ? '' : v).trim();
const norm = (v) => s(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Une PREUVE de défaut : vu net et sûr (et pas retiré par lui), ou écrit / dit / gardé par lui.
export function defautProuve({ defautsVus = [], defauts = '' } = {}) {
  if (s(defauts)) return true;
  // Brut (sortie d'une IA : `confiance`) ou déjà PROPOSÉ par `defautsProposes` (filtré au seuil, `statut` posé, sans confiance).
  return (Array.isArray(defautsVus) ? defautsVus : []).some((d) => d && TYPES_NETS.includes(d.type) && d.statut !== 'retire'
    && (d.confiance != null ? Number(d.confiance) >= SEUIL_DEFAUT : d.statut === 'propose' || d.statut === 'garde'));
}

// `propose` : l'état lu (IA) ou '' ; `choisi` : SON choix (jamais réécrit). Rend { valeur, sur, par, raison }.
export function etatTolerant({ propose = '', defautsVus = [], defauts = '', choisi = '' } = {}) {
  if (s(choisi)) return { valeur: s(choisi), sur: true, par: 'saisi', raison: 'choisi' };
  const p = s(propose);
  if (defautProuve({ defautsVus, defauts })) {
    const bas = BAS.find((e) => norm(e) === norm(p));
    return { valeur: bas || 'Bon état', sur: false, par: 'regles', raison: 'defaut' };
  }
  if (norm(p) === norm('Neuf sans étiquette')) return { valeur: 'Neuf sans étiquette', sur: false, par: 'ia', raison: 'lu' };
  return { valeur: ETAT_PAR_DEFAUT, sur: true, par: 'regles', raison: p && norm(p) !== norm(ETAT_PAR_DEFAUT) ? 'tolerant' : 'defaut' };
}
