// Le titre de la période de Statistiques : « Octobre · comparé à septembre ». (31 déc., v19-vrai) Une FENÊTRE glissante (`bornesPeriode('j30')`,
// `jours`) se dit telle quelle, « Ces 30 derniers jours » : le mois de son premier jour s'affichait à sa place (« Novembre · comparé à
// octobre » le 27 décembre, au-dessus d'achats du 28 novembre au 27 décembre).
import { tr, localeCourante } from './i18n/index.js';
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function titrePeriodeStats(b) {
  if (b.jours) return maj(tr('v2.ps.fenetre.' + b.jours));
  if (b.type === 'semaine') return tr('v2.ps.titre.semaine', { j: new Date(b.de).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' }) });
  if (b.type === 'annee') return tr('v2.ps.titre.annee', { a: new Date(b.de).getFullYear(), b: new Date(b.prevDe).getFullYear() });
  const mois = (d) => new Date(d).toLocaleDateString(localeCourante(), { month: 'long' });
  return tr('v2.ps.titre.mois', { a: maj(mois(b.de)), b: mois(b.prevDe) });
}
