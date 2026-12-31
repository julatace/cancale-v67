// (22 déc.) « via Souk » : l'achat lu sur Souk reste un achat Vinted, l'outil en marque (comme Kops).
// Le texte (`souk.pastille`, la même ligne que la branche de Souk) ; une langue pas encore chargée ⇒ le nom de l'outil seul.
import { tr } from '../i18n/index.js';
export const pastilleSouk = () => { const v = tr('souk.pastille'); return v && v !== 'souk.pastille' ? v : 'Souk'; };
