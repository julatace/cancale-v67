// UN MESSAGE ÉCRIT À LA MAIN QUI FAIT BANNIR (12 nov., sécurité des comptes ; 1er janv. 2027 : la réponse depuis l'app l'avait perdue).
// Les mots : src/messageSur.js. La feuille « Envoyer quand même » : `verifierMessageAvantEnvoi` (src/App.jsx), branchée ici au
// démarrage — le composeur (src/agir/Agir.jsx) ne dépend pas de la coque.
import { lignesRisqueMessage, phraseRisqueMessage } from '../messageSur.js';

let feuille = null;
export const brancherFeuilleMessage = (f) => { feuille = typeof f === 'function' ? f : null; };

// true : rien à redire, ou SON « Envoyer quand même ». Sans la feuille, la question du navigateur : jamais un envoi sans sa réponse.
export async function messagePermis(texte, site) {
  if (!lignesRisqueMessage(texte, site).length) return true;
  if (feuille) return (await feuille(texte, site)) === true;
  try { return window.confirm(phraseRisqueMessage(site)) === true; } catch (_) { return false; }
}
