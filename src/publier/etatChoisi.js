// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTAT DE L'ARTICLE, C'EST LUI QUI DÉCIDE (27 déc. 2026)
//  Julien (« hyper important ») : quand il donne 20 photos, il choisit AVANT si l'IA doit être critique sur l'état ou non —
//  « toujours Très bon état » ; les modèles inventent de petits défauts. TROIS modes, une valeur fermée (jamais un texte libre) :
//   · `normal`   (défaut) : la règle tolérante (src/publier/etatTolerant.js), inchangée ;
//   · `critique` : tout défaut VISIBLE, même léger, est PROPOSÉ « à vérifier » — jamais écrit sans SON toucher ;
//   · `toujours` : SON état, posé tel quel ; l'annonce ne parle d'aucun défaut ; un défaut NET (le seuil d'aujourd'hui) devient
//     un simple repère « à regarder · photo 3 » sur CET article, jamais une question, jamais bloquant. « Neuf avec étiquette »
//     est possible ici, et seulement ici, parce que c'est LUI qui le choisit.
//  Rangé dans UNE ligne à elle, `vrm_etat_ia` { v, mode, etat, at } : l'app et l'extension la lisent et l'écrivent (la ligne
//  `main` n'est jamais écrite par l'extension). C'est le choix PAR DÉFAUT ; un lot puis un article peuvent avoir le leur.
//  Module PUR, exécuté par scripts/audit-etat-tolerant.cjs ; recopié dans l'extension (scripts/recopier-vrac-extension.cjs).
// ════════════════════════════════════════════════════════════════════════════
import { ETATS_DEPOT } from '../depot/regles.js';
import { SEUIL_DEFAUT, TYPES_NETS } from './defauts.js';
import { ETAT_PAR_DEFAUT, etatTolerant } from './etatTolerant.js';

export const LIGNE_ETAT_IA = 'vrm_etat_ia';
export const MODES_ETAT = Object.freeze(['normal', 'critique', 'toujours']);
export const ETATS_CHOISIS = ETATS_DEPOT;
export const ETAT_IA_DEFAUT = Object.freeze({ mode: 'normal', etat: ETAT_PAR_DEFAUT });

// Toujours une valeur complète et fermée ; une forme fausse ⇒ « Normal ».
export function lireEtatIA(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return { mode: MODES_ETAT.includes(o.mode) ? o.mode : 'normal', etat: ETATS_CHOISIS.includes(o.etat) ? o.etat : ETAT_PAR_DEFAUT };
}
export const memeEtatIA = (a, b) => { const x = lireEtatIA(a), y = lireEtatIA(b); return x.mode === y.mode && (x.mode !== 'toujours' || x.etat === y.etat); };
// Le choix qui vaut pour UN article : le sien, sinon celui du lot, sinon le défaut rangé.
export const etatIAPour = (article, lot, defaut) => lireEtatIA(article || lot || defaut);

// Le repère du mode « Toujours » : les photos (1, 2, 3…) où un défaut NET a été vu avec confiance, pas écarté par lui.
export function photosARegarder(defautsVus) {
  const l = (Array.isArray(defautsVus) ? defautsVus : []).filter((d) => d && TYPES_NETS.includes(d.type) && d.statut !== 'retire' && Number.isInteger(d.photo) && d.photo >= 0
    && (d.confiance == null || Number(d.confiance) >= SEUIL_DEFAUT));
  return [...new Set(l.map((d) => d.photo + 1))].sort((a, b) => a - b);
}

// IL CHANGE D'AVIS après l'analyse (un lot, un article) : l'état suit, sans nouvel appel à l'IA. `marque` : 'sur' | 'verifier' =
// posé par VRM ; absente = SA saisie, jamais réécrite. `lu` : l'état lu par l'IA. Rend { etat, marque } ou null (rien à changer).
export function etatApresChoix({ etat = '', marque = null, lu = '', defautsVus = [], defauts = '', etatIA } = {}) {
  if (String(etat || '').trim() && !marque) return null;
  const e = etatTolerant({ propose: lu, defautsVus, defauts, etatIA: lireEtatIA(etatIA) });
  const m = e.sur ? 'sur' : 'verifier';
  return e.valeur === etat && m === marque ? null : { etat: e.valeur, marque: m };
}
