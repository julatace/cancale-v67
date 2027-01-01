// ═══════════════════════════════════════════════════════════════════════════
//  L'ARGENT eBAY DANS LA DEVISE DU COMPTE (23 déc. 2026, lot international-ebay-23dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22-23 déc.) : « un programme international pour que tout le monde puisse utiliser VRM pour eBay » ;
// « un Allemand pourra utiliser VRM avec la fiscalité allemande, un Américain pareil ? ».
//
// LA RÈGLE N'EST PAS NOUVELLE : c'est `montantRecuEbay` d'App.jsx (décision du 3 octobre : « l'argent que tu reçois »
// = `paymentSummary.totalDueSeller` − `totalMarketplaceFee`, le port de l'acheteur retiré, §2.8), écrite pour UNE
// devise donnée au lieu de l'euro seul. `recuEbayEn(o, 'EUR')` rend EXACTEMENT ce que rend `montantRecuEbay(o)`
// (scripts/audit-ebay-devise.cjs les compare sur les mêmes commandes) : la France ne bouge pas.
//
// LA DEVISE DU COMPTE est celle de SON marché eBay (`ebay-marches-table.js` : eBay.co.uk = GBP, eBay.com = USD, les
// sites européens = EUR), lue chez eBay (GetUser → `User.Site`). Elle est gardée TELLE QUELLE :
//   · un compte en livres compte en livres, un compte en dollars en dollars — jamais converti ;
//   · une commande dans une AUTRE devise que celle de son compte est écartée et dite (la règle d'avant : un compte
//     en euros qui reçoit des livres) ;
//   · les totaux ne mélangent jamais deux devises : un total PAR devise (`totauxParDevise`).
// Les commandes d'un compte en EUROS ne passent pas ici : `ventesFaites` / `ventesDeclarables` les comptent déjà.
//
// Module PUR (aucune lecture, aucun React).

// Les RAISONS sont des codes (jamais affichés tels quels) : l'écran les traduit (`raisonRecuDevise`, App.jsx ; `ebe.raison.*`).
// « devise XXX » garde la forme de `montantRecuEbay` (une commande dans une autre devise que celle du compte).
export const RAISON = Object.freeze({ deviseCompte: 'devise-compte', montant: 'montant-recu', frais: 'frais', pasSur: 'montant pas sûr', rembourse: 'rembourse-partiel', pasDatee: 'pas-datee' });

const lu = (m) => (m && typeof m === 'object' && m.value != null && String(m.value).trim() !== '' && isFinite(Number(m.value))) ? m : null;
const centimes = (m) => Math.round(Number(m.value) * 100);

// L'argent que rapporte UNE commande, dans la devise `devise` (celle du compte). `{ montant, devise, raison, portRetire? }` :
// `montant: null` et la raison quand le dû ou les frais sont absents, illisibles, ou dans une autre devise.
export function recuEbayEn(o, devise) {
  const dev = String(devise || '').toUpperCase();
  const d = lu(o && o.paymentSummary && o.paymentSummary.totalDueSeller);
  const f = lu(o && o.totalMarketplaceFee);
  if (!dev) return { montant: null, devise: '', raison: RAISON.deviseCompte };
  if (!d) return { montant: null, devise: dev, raison: RAISON.montant };
  if (d.currency !== dev) return { montant: null, devise: dev, raison: 'devise ' + (d.currency || 'inconnue') };
  if (!f) return { montant: null, devise: dev, raison: RAISON.frais };
  if (f.currency !== dev) return { montant: null, devise: dev, raison: 'devise ' + (f.currency || 'inconnue') };
  // §2.8 : le port payé par l'acheteur à eBay n'est pas une recette (même comparaison que `montantRecuEbay`).
  // (1er janv. 2027) Le dû peut contenir le port, une taxe collectée par eBay, ou être DÉJÀ net de frais : la forme qui tombe juste avec les
  // montants de la même commande (le récit : `montantRecuEbay`, App.jsx — audit-ebay-devise exige les deux règles égales).
  const cD = (m) => (m && m.currency === dev ? centimes(m) : 0);
  const ps = o && o.pricingSummary, sous = lu(ps && ps.priceSubtotal), port = lu(ps && ps.deliveryCost), remise = lu(ps && ps.deliveryDiscount);
  const dC = cD(d), fC = cD(f);
  let portC = 0, taxeC = 0, net = false;
  if (sous && sous.currency === dev) {
    const sC = cD(sous) - Math.abs(cD(lu(ps.priceDiscount))), pC = Math.max(0, cD(port) - Math.abs(cD(remise)));
    let tC = 0;
    for (const l of (Array.isArray(o.lineItems) ? o.lineItems : [])) for (const t of (l && Array.isArray(l.ebayCollectAndRemitTaxes) ? l.ebayCollectAndRemitTaxes : [])) tC += Math.max(0, cD(lu(t && t.amount)));
    let ecart = Infinity;
    for (const n of (fC > 0 ? [false, true] : [false])) for (const t of (tC > 0 ? [0, tC] : [0])) for (const p of (pC > 0 ? [0, pC] : [0])) {
      const e = Math.abs(dC - (sC + p + t - (n ? fC : 0)));
      if ((n || t) && e > 2) continue;   // « déjà net » et « taxe dedans » ne se concluent qu'à 2 centimes près, jamais au plus proche
      if (e < ecart) { ecart = e; net = n; taxeC = t; portC = p; }
    }
    if (ecart > 2) return { montant: null, devise: dev, raison: RAISON.pasSur };   // rien ne tombe juste ⇒ pas sûr, dit (`montantRecuEbay`)
  }
  const nC = dC - portC - taxeC - (net ? 0 : fC);
  return { montant: nC / 100, devise: dev, raison: '', brut: (nC + fC) / 100, ...(portC ? { portRetire: portC / 100 } : {}), ...(taxeC ? { taxeRetiree: taxeC / 100 } : {}), ...(net ? { fraisDejaRetires: true } : {}) };
}

// Une commande eBay est-elle une vente ? La MÊME garde que `ventesFaites` : payée, pas annulée (`engagee(o)` : la règle
// `commandeEbayEngagee` d'App.jsx, passée par l'appelant). Remboursée en partie : vendue, montant pas sûr ⇒ nommée.
const payee = (o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PAID';
const remboursePartiel = (o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PARTIALLY_REFUNDED';

// Les ventes eBay des comptes HORS EURO, dans la devise de LEUR compte.
//   · `ebay` : les commandes (marquées `_compte` par `marquerEbay`) ;
//   · `deviseDe(o)` : la devise du compte de la commande (`marcheEbayDeRef(o._compte).devise`) ;
//   · `engagee(o)` : la commande n'est pas annulée (`commandeEbayEngagee`) ;
//   · `exclu(o)` : le compte est écarté par son choix (facultatif).
// Rend `{ lignes: [{ ts, montant, devise, compte, tx }], nonComptees: [{ devise, raison, ts }] }`. Les comptes en euros
// sont ignorés (déjà comptés ailleurs). Une identité `orderId` n'est comptée qu'une fois.
export function ventesEbayHorsEuro(ebay, { deviseDe, engagee = () => true, exclu = null } = {}) {
  const lignes = [], nonComptees = [], vus = new Set();
  for (const o of (Array.isArray(ebay) ? ebay : [])) {
    if (!o || !o.orderId || vus.has(String(o.orderId))) continue;
    if (exclu && exclu(o)) continue;
    const dev = String((deviseDe && deviseDe(o)) || '').toUpperCase();
    if (!dev || dev === 'EUR') continue;
    const ts = Date.parse(o.creationDate || '') || null;
    if (remboursePartiel(o)) { vus.add(String(o.orderId)); nonComptees.push({ devise: dev, raison: RAISON.rembourse, ts }); continue; }
    if (!payee(o) || !engagee(o)) continue;
    vus.add(String(o.orderId));
    const r = recuEbayEn(o, dev);
    if (r.montant == null || !ts) { nonComptees.push({ devise: dev, raison: r.raison || RAISON.pasDatee, ts }); continue; }
    lignes.push({ ts, montant: r.montant, devise: dev, compte: String(o._pseudo || o._compte || ''), tx: String(o.orderId) });
  }
  return { lignes, nonComptees };
}

// UN TOTAL PAR DEVISE, jamais mélangés : `{ GBP: { montant, n }, USD: … }` sur les lignes dont `ts` est dans [debut, fin[.
// Sommes en centimes entiers.
export function totauxParDevise(lignes, debut = -Infinity, fin = Infinity) {
  const acc = {};
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    if (!l || !l.devise || !(l.ts >= debut && l.ts < fin) || !Number.isFinite(l.montant)) continue;
    const q = acc[l.devise] || (acc[l.devise] = { c: 0, n: 0 });
    q.c += Math.round(l.montant * 100); q.n += 1;
  }
  return Object.fromEntries(Object.entries(acc).map(([d, q]) => [d, { montant: q.c / 100, n: q.n }]));
}

// Les manques par devise (pour dire « au moins » à côté du bon total, jamais à côté d'un autre).
export function manquesParDevise(nonComptees, debut = -Infinity, fin = Infinity) {
  const acc = {};
  for (const x of (Array.isArray(nonComptees) ? nonComptees : [])) {
    if (!x || !x.devise) continue;
    if (x.ts != null && !(x.ts >= debut && x.ts < fin)) continue;   // sans date : peut être de la période ⇒ compté comme manque
    acc[x.devise] = (acc[x.devise] || 0) + 1;
  }
  return acc;
}
