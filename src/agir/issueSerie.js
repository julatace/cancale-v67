// ═══════════════════════════════════════════════════════════════════════════
// L'ISSUE D'UN GESTE EN SÉRIE, ARTICLE PAR ARTICLE (11 déc., recherche-historique)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « gestes en série partout », chaque article dit ce qui lui est arrivé. Avant, une feuille en série
// disait « 5 parties » : un dépôt dans la file, pas un fait. Ici, la règle PURE de l'état d'UN article :
//   · `fait`    — SEULEMENT quand l'extension a relu le résultat chez le site (suivi `etat === 'fait'`, src/agir/suivi.js) ;
//   · `refuse`  — la porte a dit non (raison de `peutAgir`), la base n'a pas pris la commande, ou l'extension a refusé ;
//   · `attente` — déposé, pas encore pris, ou en cours ;
//   · `passu`   — déposé mais pas relu (lecture ratée), ou « pas sûr » écrit par l'extension : jamais compté comme fait.
// Un article « déjà en attente » (la même commande déjà dans la file) n'est ni fait ni refusé : en attente.
// Module PUR : la feuille (BaisseSerie, ModifierAnnonces) et `scripts/audit-recherche-historique.cjs`.
import { phraseSuivi } from './suivi.js';

// `depot` : l'issue d'`envoyerGeste` ({ ok, id } | { ok: false, raison, verdict }) ou undefined (pas encore envoyé).
// `vue`   : la commande relue (undefined pas encore · null pas su · vue).
export function etatArticleSerie(depot, vue) {
  if (!depot) return { etat: 'avant', raison: '' };
  if (!depot.ok) {
    if (depot.raison === 'deja') return { etat: 'attente', raison: '' };
    const r = depot.verdict && typeof depot.verdict.raison === 'string' ? depot.verdict.raison : String(depot.raison || 'base');
    return { etat: 'refuse', raison: r };
  }
  const p = phraseSuivi(vue);
  if (p.etat === 'fait') return { etat: 'fait', raison: '' };
  if (p.etat === 'attente' || p.etat === 'pris') return { etat: 'attente', raison: p.vars && p.vars.raison ? String(p.vars.raison) : '' };
  if (p.etat === 'passu' || p.etat === 'incertain') return { etat: 'passu', raison: '' };
  return { etat: 'refuse', raison: p.vars && p.vars.raison ? String(p.vars.raison) : '' };
}

// Le bilan d'une série : { fait, refuse, attente, passu, total } — `parArticle` vient d'`envoyerSerie`, `vues` = { [cle]: vue }.
export function bilanSerie(parArticle, vues = {}) {
  const b = { fait: 0, refuse: 0, attente: 0, passu: 0, total: 0 };
  for (const a of Array.isArray(parArticle) ? parArticle : []) {
    const e = etatArticleSerie(a, vues ? vues[a.cle] : undefined).etat;
    if (b[e] != null) b[e]++;
    b.total++;
  }
  return b;
}

// Les gestes qu'une série ne fait JAMAIS (§3 : la suppression passe toujours par SON clic, une annonce à la fois).
export const GESTES_JAMAIS_EN_SERIE = Object.freeze(['supprimer']);
export const gestePermisEnSerie = (g) => !GESTES_JAMAIS_EN_SERIE.includes(String(g || ''));
