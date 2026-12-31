// Le titre de la période de Statistiques : « Octobre · comparé à septembre ». (31 déc., v19-vrai) Une FENÊTRE glissante (`bornesPeriode('j30')`,
// `jours`) se dit telle quelle, « Ces 30 derniers jours » : le mois de son premier jour s'affichait à sa place (« Novembre · comparé à
// octobre » le 27 décembre, au-dessus d'achats du 28 novembre au 27 décembre).
import { tr, localeCourante } from './i18n/index.js';
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function titrePeriodeStats(b) {
  if (b.jours) return maj(tr('v2.ps.fenetre.' + b.jours));
  if (b.type === 'semaine') return `Semaine du ${new Date(b.de).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' })} · comparée à la précédente`;
  if (b.type === 'annee') return `${new Date(b.de).getFullYear()} · comparée à ${new Date(b.prevDe).getFullYear()}`;
  return `${maj(new Date(b.de).toLocaleDateString(localeCourante(), { month: 'long' }))} · comparé à ${new Date(b.prevDe).toLocaleDateString(localeCourante(), { month: 'long' })}`;
}
