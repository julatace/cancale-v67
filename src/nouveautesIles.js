// « QUOI DE NEUF » À L'OUVERTURE (15 déc., revue-parfaite-a) : les îles « Nouveau » et la carte de Ma journée n'ont besoin
// que des nouveautés récentes (src/nouveautesRecentes.js) et des règles (src/nouveautesRegles.js). La liste complète
// (src/nouveautes.js, 67 Ko compressés) ne part plus qu'avec Paramètres → Quoi de neuf. Mêmes règles, même résultat.
import { NOUVEAUTES_RECENTES, TRADUCTIONS_RECENTES } from './nouveautesRecentes.js';
import * as R from './nouveautesRegles.js';
export { lireVues, nouveautesCarte, marquerVues, feuilleNouveau, feuilleMontree } from './nouveautesRegles.js';
export const nouveautesAVoir = (ctx = {}, vuesBrut = null) => R.nouveautesAVoir(ctx, vuesBrut, NOUVEAUTES_RECENTES, TRADUCTIONS_RECENTES);
