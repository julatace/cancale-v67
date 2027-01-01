// (29 déc., revue vinted-annonces) Le bénéfice d'un article tel qu'il s'écrit : « 60 € », ou « 60 € avant frais eBay » quand la
// commission de la plateforme du prix n'est pas connue (`beneficeAvantFrais`, src/articles/modele.js) ; pas su ⇒ null (« — »).
import { tr } from '../i18n/index.js';
const NOM = { ebay: 'eBay', vestiaire: 'Vestiaire' };
export const beneficeTexte = (a, euros) => (!a || a.benefice == null ? null
  : a.beneficeAvantFrais ? tr('egalite.benefice.avantFrais', { m: euros(a.benefice), site: NOM[a.beneficeAvantFrais] || a.beneficeAvantFrais }) : euros(a.benefice));
