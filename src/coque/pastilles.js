// (29 déc., revue coque) LES PASTILLES DE LA COQUE QUI DISENT UN NOMBRE PARTIEL — la règle sœur d'Aujourd'hui, jamais une deuxième.
//   · Achats (`vrm_colis_retirer`) : la MÊME règle que le bilan d'Aujourd'hui (src/bilanMinute.js `colisEnCours`) — des achats au
//     point relais qu'aucune identité ne relie (`enVerification`) ⇒ « au moins » : un point, jamais un nombre qui se dirait complet
//     (comme `lireColisBadge` pour Ventes). Publication de plus de 12 h ou contradictoire ⇒ rien (pas su).
//   · Messages : un compte dont les conversations n'ont pas pu être lues ⇒ le nombre est « au moins » : un point s'il y a déjà
//     quelque chose à lire, rien sinon (jamais « 1 » quand un autre compte n'a pas été lu).
import { colisEnCours } from '../colisEnCours.js';
import { invariantsColisRetirer } from '../design/carteChiffres.js';

export const FRAICHEUR_RETIRER_MS = 12 * 3600000;

export function badgeRetraits(pub, maintenant = Date.now()) {
  if (!(pub && typeof pub === 'object' && Number.isFinite(pub.total))) return null;
  if (!(maintenant - (Number(pub.at) || 0) < FRAICHEUR_RETIRER_MS)) return null;
  if (invariantsColisRetirer(pub).length) return null;
  const re = colisEnCours(null, pub).aRetirer;
  if (re.n == null) return null;
  return re.auMoins ? (re.n > 0 ? true : null) : re.n;
}

// `n` : le nombre connu (lus seulement) ; `partiel` : un compte au moins n'a pas été lu.
export function pastilleMessagesPartielle(n, partiel) {
  const v = Number(n) > 0 ? Number(n) : 0;
  if (!partiel) return v;
  return v > 0 ? true : 0;
}
