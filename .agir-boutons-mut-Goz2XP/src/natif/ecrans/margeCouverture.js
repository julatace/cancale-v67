// (13 déc., chiffres incohérents n° 20) LA COUVERTURE DE LA MARGE, lue sur le MÊME total que la tuile « Ventes » de l'écran.
// La marge (`releve.marge`) ne porte que sur les ventes FINALISÉES du relevé ; « Ventes » compte toutes les ventes de la fenêtre.
// « sur 17 ventes au prix connu (sur 17) » à côté de « Ventes 65 » se lisait comme complet : quand les finalisées ne couvrent
// pas toutes les ventes, l'écart est NOMMÉ (« 17 finalisées sur 65 · prix connu 17 »). Rien n'est recalculé ici.
import { tr, nombre } from '../../i18n/index.js';
export function detailMarge(Mg, C) {
  if (!Mg || Mg.pct == null) return '';
  const t = C && C.ventes && C.ventes.valeur != null ? Number(C.ventes.valeur) : null;
  if (t != null && t > Mg.n) return tr('v2.st.marge.fin', { n: nombre(Mg.n), t: nombre(t), k: nombre(Mg.nCout) });
  return tr('v2.st.marge.sur', { k: nombre(Mg.nCout), n: nombre(Mg.n) });
}
