// fr · la garde de cohérence des données (11 déc., lot coherence-donnees)
export default {
  "coherence.ligne": {
    "one": "{n} donnée à vérifier",
    "other": "{n} données à vérifier"
  },
  "coherence.pourquoi": "Ces données se contredisent : VRM ne les montre pas comme vraies. Rien n’a été changé.",
  "coherence.voir": "Voir",
  "coherence.panneau.titre": "Cohérence des données",
  "coherence.panneau.at": "Vérifié sur cet appareil le {quand}.",
  "coherence.panneau.jamais": "Pas encore vérifié sur cet appareil.",
  "coherence.etat.ok": "ok",
  "coherence.etat.passu": "pas encore vérifié",
  "coherence.nom.vendue-presente": "Vendu et en stock",
  "coherence.r.vendue-presente": {
    "one": "{n} article vendu encore compté en stock",
    "other": "{n} articles vendus encore comptés en stock"
  },
  "coherence.d.vendue-presente": "La vente est prouvée : l’article n’est plus compté en stock.",
  "coherence.nom.envoi-parti": "À envoyer et parti",
  "coherence.r.envoi-parti": {
    "one": "{n} colis à envoyer et déjà parti",
    "other": "{n} colis à envoyer et déjà partis"
  },
  "coherence.d.envoi-parti": "Le départ est prouvé : vérifie le colis sur Vinted.",
  "coherence.nom.numero-double": "N° en double",
  "coherence.r.numero-double": {
    "one": "{n} N° porté par deux articles",
    "other": "{n} N° portés par deux articles"
  },
  "coherence.d.numero-double": "Écris un autre N° sur l’un des cartons.",
  "coherence.nom.fiche-hors-comptes": "N° d’un autre compte",
  "coherence.r.fiche-hors-comptes": {
    "one": "{n} N° sur un article d’un compte inconnu",
    "other": "{n} N° sur des articles d’un compte inconnu"
  },
  "coherence.d.fiche-hors-comptes": "Ce compte n’est pas dans tes comptes : relie-le ou ignore ces N°.",
  "coherence.nom.mauvais-compte": "Rangé sous le mauvais compte",
  "coherence.r.mauvais-compte": {
    "one": "{n} donnée rangée sous un autre compte",
    "other": "{n} données rangées sous un autre compte"
  },
  "coherence.d.mauvais-compte": "VRM la montre sous le compte qui la prouve.",
  "coherence.nom.achat-vente": "Achat compté comme vente",
  "coherence.r.achat-vente": {
    "one": "{n} achat vu dans tes ventes",
    "other": "{n} achats vus dans tes ventes"
  },
  "coherence.d.achat-vente": "Une transaction ne peut pas être à la fois ton achat et ta vente.",
  "coherence.nom.compte-exclu": "Compte exclu dans un total",
  "coherence.r.compte-exclu": {
    "one": "{n} vente d’un compte exclu",
    "other": "{n} ventes d’un compte exclu"
  },
  "coherence.d.compte-exclu": "Un compte exclu n’entre dans aucun total.",
  "coherence.nom.montant-illisible": "Montant illisible",
  "coherence.r.montant-illisible": {
    "one": "{n} montant illisible",
    "other": "{n} montants illisibles"
  },
  "coherence.d.montant-illisible": "Autre devise ou prix mal lu : jamais converti, jamais deviné.",
  "coherence.nom.deux-mois": "Vente dans deux mois",
  "coherence.r.deux-mois": {
    "one": "{n} vente comptée deux fois",
    "other": "{n} ventes comptées deux fois"
  },
  "coherence.d.deux-mois": "Une vente ne compte que dans un mois.",
  "coherence.nom.dates-impossibles": "Date impossible",
  "coherence.r.dates-impossibles": {
    "one": "{n} date impossible",
    "other": "{n} dates impossibles"
  },
  "coherence.d.dates-impossibles": "Date future, ou argent reçu avant la vente : relis la vente sur Vinted.",
  "coherence.nom.doublon": "Doublon",
  "coherence.r.doublon": {
    "one": "{n} ligne affichée deux fois",
    "other": "{n} lignes affichées deux fois"
  },
  "coherence.d.doublon": "La même vente vient de deux lectures.",
  "coherence.nom.totaux": "Totaux qui ne se recoupent pas",
  "coherence.r.totaux": {
    "one": "{n} total différent d’un écran à l’autre",
    "other": "{n} totaux différents d’un écran à l’autre"
  },
  "coherence.d.totaux": "Rouvre Argent : VRM recompte tes chiffres.",
  "coherence.nom.passu-zero": "« Pas su » affiché 0",
  "coherence.r.passu-zero": {
    "one": "{n} chiffre pas su affiché 0",
    "other": "{n} chiffres pas sus affichés 0"
  },
  "coherence.d.passu-zero": "Un chiffre pas lu s’écrit « — ».",
  "coherence.nom.a-envoyer": "Nombre « À envoyer »",
  "coherence.r.a-envoyer": {
    "one": "{n} écart sur le nombre à envoyer",
    "other": "{n} écarts sur le nombre à envoyer"
  },
  "coherence.d.a-envoyer": "Vinted dit plus de colis à envoyer : ouvre Ventes.",
  "coherence.nom.bordereau-annulee": "Bordereau d’une vente annulée",
  "coherence.r.bordereau-annulee": {
    "one": "{n} bordereau d’une vente annulée",
    "other": "{n} bordereaux de ventes annulées"
  },
  "coherence.d.bordereau-annulee": "N’imprime pas : la vente est annulée.",
  "coherence.nom.etat-contredit": "État contredit par Vinted",
  "coherence.r.etat-contredit": {
    "one": "{n} vente remboursée selon Vinted",
    "other": "{n} ventes remboursées selon Vinted"
  },
  "coherence.d.etat-contredit": "Vinted la dit remboursée : elle n’est pas comptée comme vendue.",
  "fiab.ctl.l.coherence-donnees": {
    "one": "{n} incohérence dans tes données",
    "other": "{n} incohérences dans tes données"
  },
  "fiab.ctl.d.coherence-donnees": "Rien n’a été changé. Pour le détail : Paramètres → Données et sécurité → Sécurité des données.",
  "fiab.ctl.g.coherence-donnees": "Voir"
};
