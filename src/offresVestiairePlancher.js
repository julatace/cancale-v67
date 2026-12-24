// (30 nov., ext. 5.467 `vcaccepteroffre`) À part de src/offresVestiaire.js, qui reste sans import (des audits le copient seul).
import { cleNum } from '../api/_lib/numerotation.js';
import { plancherBaisse } from './reglesAuto.js';

// ── (30 nov., ext. 5.467 `vcaccepteroffre`) SON PLANCHER pour une offre Vestiaire ────────────────────────────
// Le N° de l'article par IDENTITÉ (référence VRM / lien, `numDe(produit)` de l'écran), puis LA règle des baisses et de la
// garde du prix (`plancherBaisse` : prix mini posé, sinon ta règle générale). Un N° porté par deux fiches ⇒ `undefined`
// (« pas su », jamais deviné) ; pas de N° ou ni mini ni achat ⇒ null. L'extension refait le calcul (`plancherPourGarde`)
// et tranche : l'écran ne fait que le DIRE avant (`{ c, de }`, centimes).
export function plancherOffreVc(num, fiches, achatsParNum) {
  const k = cleNum(num);
  if (!k) return null;
  const l = Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && typeof f === 'object' && f.numero != null && cleNum(f.numero) === k);
  if (l.length > 1) return undefined;
  return plancherBaisse(l[0] || { numero: k }, achatsParNum && typeof achatsParNum === 'object' ? achatsParNum : null);
}
