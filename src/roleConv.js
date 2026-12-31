// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
// Le bloc est celui de src/reponseAcheteur.js, mot pour mot (scripts/audit-reponse-acheteur.cjs R1c).
// <ra-role-regle> (28 déc., Julien : « l'IA répond seulement aux acheteurs de MES annonces, jamais quand c'est moi qui achète ») —
//    PAR IDENTITÉ, jamais le texte : le côté que Vinted donne dans la transaction (`current_user_side`), sinon l'annonce du fil est
//    EXACTEMENT une annonce de SON dressing lu (`parId`, son n°). Ni l'un ni l'autre ⇒ 'pas_su' : aucune réponse, et c'est DIT.
function raRoleConv(f, parId) {
  if (!f) return 'pas_su';
  if (f.achat === true) return 'achat';
  if (f.vend === true) return 'vend';
  return f.item && parId && typeof parId === 'object' && parId[f.item] ? 'vend' : 'pas_su';
}
// </ra-role-regle>
export { raRoleConv };
