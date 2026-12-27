// (27 déc., panne de la base) UN SIGNAL BAVARD NE RELIT PAS À CHAQUE MOT : la première fois tout de suite, puis au plus une fois par `ms` ;
// le dernier signal d'une rafale n'est jamais perdu (il part à la fin du délai). `fin()` au démontage.
// Les mots de l'extension qui changent une vente à envoyer (src/ecrans/Comptabilite.jsx), et leur rythme.
export const ENVOIS_RELIRE_MS = 60000;
export const QUOI_ENVOIS = new Set(['ventes', 'label', 'preuves', 'versements', 'annulee', 'retour', 'captures']);
export function auPlusToutesLes(ms, faire, { maintenant = Date.now, minuteur = setTimeout, annuler = clearTimeout } = {}) {
  let dernier = -Infinity, t = null;
  const partir = () => { t = null; dernier = maintenant(); faire(); };
  const f = () => { if (t) return; const reste = dernier + ms - maintenant(); if (reste <= 0) partir(); else t = minuteur(partir, reste); };
  f.fin = () => { if (t) { annuler(t); t = null; } };
  return f;
}
