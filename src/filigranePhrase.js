// (1er janv. 2027, v25-publier) LA PHRASE d'un envoi arrêté par le filigrane (src/filigraneGarde.js) : la raison et le geste, la même partout.
import { tr } from './i18n/index.js';
const SUES = ['lecture', 'cle', 'marque', 'autre', 'ecriture', 'offre', 'vide', 'ext-pose', 'ext-article'];
export const phraseFiligrane = (detail) => tr('fg.refus.' + (SUES.includes(detail) ? detail : 'marque'));
// La réponse de la file (`{ raison: 'filigrane', detail }`) ⇒ sa phrase ; toute autre raison ⇒ `sinon`.
export const phraseRefusFile = (r, sinon) => (r && r.raison === 'filigrane' ? phraseFiligrane(r.detail) : sinon);
