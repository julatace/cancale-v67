// (20 déc., suite-trains) LA lecture des profils de comptes (pro ou pas, identifiant d'entreprise) que le robot
// (src/robot/Intelligence.jsx) et le bravo du compte pro (src/CompteProSiret.jsx) demandaient chacun au démarrage :
// une seule requête, partagée pendant une minute (banc budget-vitesse : aucune adresse lue deux fois).
// Une lecture ratée n'est pas gardée : le prochain qui demande relit (« pas su » ne vaut pas « rien »).
export const SELECT_PROFILS = 'id=like.harvest_*_profile&select=id,uid:data->>uid,login:data->payload->user->>login,business:data->payload->user->business,business_account_id:data->payload->user->business_account_id,business_account:data->payload->user->business_account';
const GARDE_MS = 60000;
let enCours = null, at = 0;
export function lireProfilsComptes(lireTout) {
  const t = Date.now();
  if (enCours && t - at < GARDE_MS) return enCours;
  at = t;
  const p = Promise.resolve().then(() => lireTout(SELECT_PROFILS));
  enCours = p;
  p.then((l) => { if (!Array.isArray(l) && enCours === p) enCours = null; }, () => { if (enCours === p) enCours = null; });
  return p;
}
