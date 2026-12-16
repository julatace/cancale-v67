// en · la garde de cohérence des données (11 déc., lot coherence-donnees)
export default {
  "coherence.ligne": {
    "one": "{n} item to check",
    "other": "{n} items to check"
  },
  "coherence.pourquoi": "These figures contradict each other: VRM does not show them as true. Nothing was changed.",
  "coherence.voir": "View",
  "coherence.panneau.titre": "Data consistency",
  "coherence.panneau.at": "Checked on this device on {quand}.",
  "coherence.panneau.jamais": "Not checked on this device yet.",
  "coherence.etat.ok": "ok",
  "coherence.etat.passu": "not checked yet",
  "coherence.nom.vendue-presente": "Sold and in stock",
  "coherence.r.vendue-presente": {
    "one": "{n} sold item still counted in stock",
    "other": "{n} sold items still counted in stock"
  },
  "coherence.d.vendue-presente": "The sale is proven: the item is no longer counted in stock.",
  "coherence.nom.envoi-parti": "To send and gone",
  "coherence.r.envoi-parti": {
    "one": "{n} parcel to send and already gone",
    "other": "{n} parcels to send and already gone"
  },
  "coherence.d.envoi-parti": "The departure is proven: check the parcel on Vinted.",
  "coherence.nom.numero-double": "Duplicate No.",
  "coherence.r.numero-double": {
    "one": "{n} No. on two items",
    "other": "{n} Nos. on two items"
  },
  "coherence.d.numero-double": "Write another No. on one of the boxes.",
  "coherence.nom.fiche-hors-comptes": "No. from another account",
  "coherence.r.fiche-hors-comptes": {
    "one": "{n} No. on an item of an unknown account",
    "other": "{n} Nos. on items of an unknown account"
  },
  "coherence.d.fiche-hors-comptes": "This account is not one of yours: link it or ignore these Nos.",
  "coherence.nom.mauvais-compte": "Filed under the wrong account",
  "coherence.r.mauvais-compte": {
    "one": "{n} item filed under another account",
    "other": "{n} items filed under another account"
  },
  "coherence.d.mauvais-compte": "VRM shows it under the account that proves it.",
  "coherence.nom.achat-vente": "Purchase counted as sale",
  "coherence.r.achat-vente": {
    "one": "{n} purchase seen in your sales",
    "other": "{n} purchases seen in your sales"
  },
  "coherence.d.achat-vente": "A transaction cannot be both your purchase and your sale.",
  "coherence.nom.compte-exclu": "Excluded account in a total",
  "coherence.r.compte-exclu": {
    "one": "{n} sale from an excluded account",
    "other": "{n} sales from an excluded account"
  },
  "coherence.d.compte-exclu": "An excluded account is in no total.",
  "coherence.nom.montant-illisible": "Unreadable amount",
  "coherence.r.montant-illisible": {
    "one": "{n} unreadable amount",
    "other": "{n} unreadable amounts"
  },
  "coherence.d.montant-illisible": "Other currency or misread price: never converted, never guessed.",
  "coherence.nom.deux-mois": "Sale in two months",
  "coherence.r.deux-mois": {
    "one": "{n} sale counted twice",
    "other": "{n} sales counted twice"
  },
  "coherence.d.deux-mois": "A sale counts in one month only.",
  "coherence.nom.dates-impossibles": "Impossible date",
  "coherence.r.dates-impossibles": {
    "one": "{n} impossible date",
    "other": "{n} impossible dates"
  },
  "coherence.d.dates-impossibles": "Future date, or money received before the sale: re-read the sale on Vinted.",
  "coherence.nom.doublon": "Duplicate",
  "coherence.r.doublon": {
    "one": "{n} line shown twice",
    "other": "{n} lines shown twice"
  },
  "coherence.d.doublon": "The same sale comes from two readings.",
  "coherence.nom.totaux": "Totals that don’t match",
  "coherence.r.totaux": {
    "one": "{n} total differs between screens",
    "other": "{n} totals differ between screens"
  },
  "coherence.d.totaux": "Reopen Money: VRM recounts your figures.",
  "coherence.nom.passu-zero": "“Unknown” shown as 0",
  "coherence.r.passu-zero": {
    "one": "{n} unknown figure shown as 0",
    "other": "{n} unknown figures shown as 0"
  },
  "coherence.d.passu-zero": "An unread figure is written “—”.",
  "coherence.nom.a-envoyer": "“To send” count",
  "coherence.r.a-envoyer": {
    "one": "{n} gap in the count to send",
    "other": "{n} gaps in the count to send"
  },
  "coherence.d.a-envoyer": "Vinted says more parcels to send: open Sales.",
  "coherence.nom.bordereau-annulee": "Label of a cancelled sale",
  "coherence.r.bordereau-annulee": {
    "one": "{n} label of a cancelled sale",
    "other": "{n} labels of cancelled sales"
  },
  "coherence.d.bordereau-annulee": "Don’t print: the sale is cancelled.",
  "coherence.nom.etat-contredit": "Status contradicted by Vinted",
  "coherence.r.etat-contredit": {
    "one": "{n} sale refunded according to Vinted",
    "other": "{n} sales refunded according to Vinted"
  },
  "coherence.d.etat-contredit": "Vinted says it was refunded: it is not counted as sold.",
  "fiab.ctl.l.coherence-donnees": {
    "one": "{n} inconsistency in your data",
    "other": "{n} inconsistencies in your data"
  },
  "fiab.ctl.d.coherence-donnees": "Nothing was changed. Open Settings → Data → Data security for details.",
  "fiab.ctl.g.coherence-donnees": "View"
};
