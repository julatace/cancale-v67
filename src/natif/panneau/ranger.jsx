// ── src/natif/panneau/ranger.jsx — « Ranger par » compte, marque, taille (31 déc., Julien : « tri par marque, taille, compte ») ──
// La valeur vient d'un champ LU de l'annonce ou de la vente (jamais du titre, §5) : la même règle que les filtres (src/articles/facettes.js,
// `propre` et `cleValeur` : « NIKE » et « nike » sont une marque). Sans valeur : « Sans marque », à la fin.
import { propre, cleValeur, valeursArticle } from '../../articles/facettes.js';
import { tr } from '../../i18n/index.js';

const par = (cle, lire) => ({ cle, libelle: tr('px.ranger.' + cle), sans: tr('px.ranger.sans.' + cle), groupe: (l) => { const v = propre(lire(l)); return v ? { cle: cleValeur(v), titre: cle === 'taille' ? tr('vv.taille', { t: v }) : v } : null; } });
// Le libellé d'une marque = la première écriture rencontrée : une seule par groupe (l'intertitre), donc jamais deux noms pour une marque.
export const rangementsAnnonces = () => { const lus = new Map(); const v = (a) => { let x = lus.get(a); if (!x) { x = valeursArticle(a); lus.set(a, x); } return x; };
  return [par('compte', (l) => l.compteArticle), par('marque', (l) => v(l.a).marque), par('taille', (l) => v(l.a).taille)]; };
export const rangementsVentes = () => [par('compte', (l) => l.compteArticle), par('marque', (l) => l.r && l.r.marque), par('taille', (l) => l.r && l.r.taille)];
