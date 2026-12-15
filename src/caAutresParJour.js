// ══════════════════════════════════════════════════════════════════════════════
// LE FINALISÉ DE LEBONCOIN, eBAY ET VESTIAIRE, PAR JOUR DE VENTE (11 nov., parité)
// ══════════════════════════════════════════════════════════════════════════════
// Statistiques → « CA entre deux dates » ne sommait que Vinted (`caFinaliseParJour`
// de la coque) et l'écrivait « Vinted, tous comptes ». Ici, la MÊME population que
// « Finalisé par plateforme » (src/ecrans/Stats.jsx, `caParPlateforme`) :
//   · Leboncoin : vente (`isSeller`), ni annulée, finalisée (`lbcFinalisee`), prix lu ;
//   · eBay      : commande PAID engagée, à l'argent reçu (`montantRecuEbay`, frais retirés,
//                 port jamais compté — §2.8) ;
//   · Vestiaire : versée ou terminée, au montant reçu SÛR (`montantRecuVc`).
// Datées au jour de VENTE (heure locale), comme le Vinted de la coque. Rien n'est deviné :
//   · une plateforme pas lue (`null`) est NOMMÉE dans `pasLues` — le total dit « au moins » ;
//   · une vente finalisée sans date ou au montant pas sûr est COMPTÉE à part (`horsTotal`,
//     par plateforme) — elle n'est dans aucun jour, et l'écran le dit ;
//   · un compte écarté (`excluAutre`, Paramètres → Plateformes → Mes comptes) n'entre nulle part.
// Les règles sont passées par l'appelant (`R`) : les mêmes fonctions que le reste de l'app.
// (30 nov., lot benefices-jours) Datées au jour de PARIS (`jourVente`), comme `caFinaliseParJour` et le bénéfice publié.
import { jourVente } from "./ventesJours.js";
const jourLocal = (t) => jourVente(t);

export function caAutresParJour({ lbc, ebay, vestiaire, excluAutre = null, R }) {
  const parJour = {}, pasLues = [], horsTotal = {};
  const ajoute = (plateforme, t, eur) => {
    if (!Number.isFinite(t) || t <= 0) { horsTotal[plateforme] = (horsTotal[plateforme] || 0) + 1; return; }
    const k = jourLocal(t);
    const c = parJour[k] || (parJour[k] = { ca: 0, n: 0, cents: 0 });
    c.cents += Math.round(eur * 100); c.n += 1; c.ca = c.cents / 100;
  };
  const exclu = (p, v) => !!(excluAutre && excluAutre(p, v));
  // Leboncoin
  if (lbc === null) pasLues.push('Leboncoin');
  else for (const o of (Array.isArray(lbc) ? lbc : [])) {
    if (!o || o.isSeller !== true || exclu('leboncoin', o) || R.lbcAnnulee(o) || !R.lbcFinalisee(o)) continue;
    const eur = o.price != null ? Number(o.price) / 100 : NaN;
    if (!Number.isFinite(eur)) { horsTotal.Leboncoin = (horsTotal.Leboncoin || 0) + 1; continue; }
    // Une date saisie sans heure (« 2026-11-03 ») est le jour même, à midi (jamais la veille en UTC).
    const d = String(o.dateVente || '').trim();
    ajoute('Leboncoin', /^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + 'T12:00:00') : Date.parse(d), eur);
  }
  // eBay
  if (ebay === null) pasLues.push('eBay');
  else for (const o of (Array.isArray(ebay) ? ebay : [])) {
    if (!o || String(o.orderPaymentStatus || '').toUpperCase() !== 'PAID' || !R.commandeEbayEngagee(o) || exclu('ebay', o)) continue;
    const eur = R.montantRecuEbay(o).eur;
    if (eur == null) { horsTotal.eBay = (horsTotal.eBay || 0) + 1; continue; }
    ajoute('eBay', Date.parse(o.creationDate || ''), eur);
  }
  // Vestiaire — LA règle commune (`finalisesVestiaire`, la même que « Finalisé par plateforme »).
  if (vestiaire === null) pasLues.push('Vestiaire');
  else {
    const f = finalisesVestiaire(Array.isArray(vestiaire) ? vestiaire.filter((v) => !exclu('vestiaire', v)) : [], R);
    if (f.pasSur) horsTotal.Vestiaire = (horsTotal.Vestiaire || 0) + f.pasSur;
    for (const x of f.sures) ajoute('Vestiaire', x.t, x.eur);
  }
  return { parJour, pasLues, horsTotal };
}

// ══════════════════════════════════════════════════════════════════════════════
// (16 nov., lot plateformes-restes) VESTIAIRE : UNE SEULE RÈGLE DU « FINALISÉ » (§5, une
// règle par notion). « Finalisé par plateforme » écrivait « — » dès qu'UNE vente avait un
// montant pas sûr, pendant que « CA entre deux dates » comptait les sûres et disait l'autre
// hors total : deux réponses pour la même notion. La règle de §5 tranche (« on somme ce
// qu'on connaît et on affiche la couverture, le manque NOMMÉ ») : les deux écrans lisent ICI
//   · finalisée = ni annulée, étape « versée » ou « terminée » (`etapeMotVc`) ;
//   · `sures` : au montant reçu SÛR (`montantRecuVc`) — { v, eur, t (date de vente) } ;
//   · `pasSur` : finalisées au montant pas sûr — COMPTÉES pour être dites, jamais sommées.
// `resumeFinaliseVestiaire` en tire la ligne de la carte : rien de sûr ⇒ `ca: null` (jamais
// « au moins 0,00 € ») ; des sûres ET des pas sûres ⇒ la somme des sûres, `auMoins`, et le
// nombre hors total.
export function finalisesVestiaire(ventes, R) {
  const sures = []; let pasSur = 0;
  for (const v of (Array.isArray(ventes) ? ventes : [])) {
    if (!v || R.vcVenteAnnulee(v)) continue;
    const et = R.etapeMotVc(v); if (et !== 'versee' && et !== 'terminee') continue;
    const eur = R.montantRecuVc(v).eur;
    if (eur == null) { pasSur++; continue; }
    sures.push({ v, eur, t: R.dateVenteVc(v) });
  }
  return { sures, pasSur };
}
export function resumeFinaliseVestiaire(ventes, R) {
  if (ventes === undefined) return { ca: null, etat: 'lecture' };
  if (!Array.isArray(ventes)) return { ca: null, etat: 'pas-lu' };
  const f = finalisesVestiaire(ventes, R);
  const cents = f.sures.reduce((s, x) => s + Math.round(x.eur * 100), 0);
  if (!f.sures.length) return { ca: null, etat: f.pasSur ? 'pas-sur' : 'aucune', pasSur: f.pasSur, n: 0 };
  return { ca: cents / 100, etat: f.pasSur ? 'au-moins' : 'lu', auMoins: f.pasSur > 0, pasSur: f.pasSur, n: f.sures.length };
}

// La somme d'une plage [du, au] (clés « AAAA-MM-JJ », bornes comprises, l'une ou l'autre vide).
export function sommePlage(parJour, du, au) {
  let cents = 0, n = 0;
  for (const [k, v] of Object.entries(parJour || {})) {
    if (du && k < du) continue;
    if (au && k > au) continue;
    cents += Math.round((Number(v && v.ca) || 0) * 100); n += Number(v && v.n) || 0;
  }
  return { ca: cents / 100, count: n };
}
