// « QUOI DE NEUF » À L'OUVERTURE (15 déc., revue-parfaite-a) : les îles « Nouveau » et la carte de Ma journée n'ont besoin
// que des nouveautés récentes (src/nouveautesRecentes.js) et des règles (src/nouveautesRegles.js). La liste complète
// (src/nouveautes.js, 67 Ko compressés) ne part plus qu'avec Paramètres → Quoi de neuf. Mêmes règles, même résultat.
import { NOUVEAUTES_RECENTES, TRADUCTIONS_RECENTES, chargerTraductionsRecentes } from './nouveautesRecentes.js';
import * as R from './nouveautesRegles.js';
export { lireVues, nouveautesCarte, marquerVues, feuilleNouveau, feuilleMontree } from './nouveautesRegles.js';
// (18 déc., train) Les traductions arrivent PAR LANGUE (src/nouveautesRecentesBuild.js) : `chargerLangue(l)` avant de montrer
// quoi que ce soit dans cette langue ; pas encore là ⇒ rien (le même « [] » qu'avant les îles), jamais du français à sa place.
let TRAD = TRADUCTIONS_RECENTES;
const chargees = new Set(['fr']);
const enCours = new Map();
export const languePrete = (l) => !l || chargees.has(l) || !chargerTraductionsRecentes;
export function chargerLangue(l) {
  if (languePrete(l)) return Promise.resolve(true);
  if (!enCours.has(l)) enCours.set(l, Promise.resolve().then(() => chargerTraductionsRecentes(l)).then((m) => {
    const d = (m && m.default) || {};
    const n = { ...TRAD };
    for (const [id, o] of Object.entries(d)) n[id] = { ...(n[id] || {}), ...o };
    TRAD = n; chargees.add(l); return true;
  }).finally(() => enCours.delete(l)));
  return enCours.get(l);
}
export const nouveautesAVoir = (ctx = {}, vuesBrut = null) => (languePrete(ctx && ctx.langue) ? R.nouveautesAVoir(ctx, vuesBrut, NOUVEAUTES_RECENTES, TRAD) : []);
