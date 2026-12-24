// ── src/ebay/ventesEtats.js — LES VENTES eBAY RANGÉES PAR ÉTAT (10 déc., Julien : « ventes annulées, en cours, litige, retour.
// Du coup, retour va avec litige. » ; « On doit carrément avoir un VRM eBay parfaitement autonome »). ─────────────────────────────
// L'onglet eBay (src/ecrans/EspaceEbay.jsx → Ventes) montre UNE case par état ; une commande est dans UNE case, et UNE seule :
//   · « encours »   : à expédier, partie mais l'argent encore retenu par eBay (en route), et tout ce qui est « à vérifier »
//                     (paiement pas confirmé, annulation demandée pas tranchée, expédition à confirmer) — un « pas su » reste
//                     VISIBLE ici, jamais caché ;
//   · « terminees » : partie (FULFILLED / SHIPPED lu chez eBay) et plus rien de retenu : aucune retenue de paiement, ou toutes
//                     libérées (`argentLibereEbay`, la règle de la frise) — eBay ne dit pas la livraison dans `getOrders` : la
//                     libération de la retenue est la seule fin LUE ;
//   · « annulees »  : la règle des ventes annulées (src/ventesAnnulees.js, LE propriétaire) : « CANCELED », ou remboursée EN
//                     ENTIER (`FULLY_REFUNDED`) — jamais redéfinie autrement ici ;
//   · « retours »   : remboursée EN PARTIE (la paire est partie, un retour ou un litige se règle) — avec les retours et litiges
//                     lus chez eBay, montrés dans la même case par l'écran (`rendre('retours')`).
// L'état de chaque commande vient d'UNE règle : `etatCommandeEbay` (api/_lib/ebay-etat-commande.js). Rien n'est deviné d'une
// date ni d'un titre. Exécuté par scripts/audit-ebay-ventes-etats.cjs (+ --mutation).
import { etatCommandeEbay } from '../../api/_lib/ebay-etat-commande.js';
import { argentLibereEbay } from '../friseSites.js';

export const ETATS_VENTES_EBAY = Object.freeze(['encours', 'terminees', 'annulees', 'retours']);

// (24 déc., ebay-p0) Exportée : « eBay garde l'argent » ne se dit que si la retenue est LUE (`paymentHolds`, argent pas libéré).
export const retenueEnCours = (o) => {
  const pays = o && o.paymentSummary && Array.isArray(o.paymentSummary.payments) ? o.paymentSummary.payments : [];
  const holds = pays.flatMap((p) => (p && Array.isArray(p.paymentHolds) ? p.paymentHolds : []));
  if (!holds.length) return false;
  return !argentLibereEbay(o).lu;
};

export function etatVenteEbay(o) {
  if (!o || typeof o !== 'object') return 'encours';
  const e = etatCommandeEbay(o);
  const paiement = String(o.orderPaymentStatus || '').toUpperCase();
  if (e.kind === 'cancelled') return 'annulees';
  if (e.kind === 'refunded') return paiement === 'FULLY_REFUNDED' ? 'annulees' : 'retours';
  if (e.kind === 'shipped') return retenueEnCours(o) ? 'encours' : 'terminees';
  return 'encours';   // à expédier, partielle, paiement / annulation / expédition à vérifier
}

// Le détail d'« En cours » (pour la ligne et l'ordre : à expédier d'abord, puis à vérifier, puis en route).
export function sousEtatEnCours(o) {
  const e = etatCommandeEbay(o);
  if (e.peutExpedier) return 'envoyer';
  if (e.kind === 'shipped') return 'enroute';
  return 'averifier';
}

// Les commandes ⇒ { encours, terminees, annulees, retours } (chacune une liste) ; null / undefined passent tels quels (pas su,
// en cours : jamais une liste vide inventée).
export function rangerVentesEbay(commandes) {
  if (commandes === undefined) return undefined;
  if (!Array.isArray(commandes)) return null;
  const r = { encours: [], terminees: [], annulees: [], retours: [] };
  for (const o of commandes) { if (o && o.orderId != null) r[etatVenteEbay(o)].push(o); }
  const rang = { envoyer: 0, averifier: 1, enroute: 2 };
  r.encours.sort((a, b) => rang[sousEtatEnCours(a)] - rang[sousEtatEnCours(b)]);
  return r;
}
