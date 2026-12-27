// « Renoncer au contrat ici » : ce que l'écran montre, pur (src/abonnement/Retractation.jsx ; jugé par
// scripts/audit-retractation-en-ligne.cjs). Le serveur décide (api/_lib/retractation.js) : ici, rien n'est calculé.
export const ROUTE_RETRACTATION = '/api/compte?mode=retractation';
// La ligne des Paramètres : pendant les 14 jours SEULEMENT, à un abonné qui a payé (`x.retractation`, lu de SON abonnement).
export const lignePermise = (x) => !!(x && typeof x === 'object' && x.proprietaire !== true && x.retractation && /^\d{4}-\d{2}-\d{2}$/.test(String(x.retractation.limite || '')));
// L'étape montrée : 'lecture' · 'recue' (déjà faite) · 'demande' (1) · 'confirmation' (2) · 'non' (délai passé…) · 'panne'.
export function etapeRetractation(r, confirme) {
  if (r === undefined) return 'lecture';
  if (!r || typeof r !== 'object' || r.ok !== true) return r && r.raison === 'fini' ? 'non' : 'panne';
  if (r.demande) return 'recue';
  if (r.possible !== true) return 'non';
  return confirme ? 'confirmation' : 'demande';
}
// Le bouton « Continuer » : un nom et « à titre personnel ». Rien n'est coché d'avance.
export const peutContinuer = (nom, particulier) => particulier === true && String(nom || '').trim().length >= 2;
