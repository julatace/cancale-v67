// (14 nov., lot argent-prix) Les phrases courtes des cartes, d'une seule source (§5 : la phrase qui
// explique un chiffre vient de la même source que lui). Aucune règle ici : elles LISENT les sorties
// de src/litigesEcran.js, src/tauxOffres.js, src/prixVoulu.js.
import { tr, nombre } from './i18n/index.js';

export const pctTexte = (p) => (p == null ? '—' : `${nombre(p, { maximumFractionDigits: 1 })} %`);
// 112 : « Retours 13 % · Litiges 7 % » (taux « — » sous 3 ventes du modèle) ; « au moins » si une cause n'est pas lue.
export function texteTauxRetours(l) {
  if (!l) return '';
  // (14 déc., chiffres-coherents — audit visuel #11) « au moins 0 % » ne dit rien (CLAUDE.md §5 : « au moins 0 » ne se dit jamais) :
  // une cause pas lue et aucun cas prouvé ⇒ « — » (pas su), jamais un zéro présenté comme un plancher.
  const t = (x) => (l.auMoins ? (x == null || !(x > 0) ? '—' : tr('ap.auMoins') + ' ' + pctTexte(x)) : pctTexte(x));
  return tr('ap.ret.taux', { r: t(l.tauxRetour), l: t(l.tauxLitige) });
}
