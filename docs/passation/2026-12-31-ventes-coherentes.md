# 31 déc. — Ventes : chaque onglet ne montre que ce qui le concerne (branche `claude/v19-ventes`)

Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout le rapport » ; Terminées : « un chiffre d'affaires, des
statistiques », « voir les transporteurs » ; Litiges : « afficher le compte, trier par compte » ; « mets les vrais logos à chaque fois ».

## D'où sortait « 38 argent reçu »
« Mes envois » (`MesEnvois`, `mesEnvoisCalc`) comptait À PART de la liste toutes les ventes Vinted parties depuis 45 jours, les ventes
FINALISÉES comprises : une vente payée est sous « Terminées », pas en route. Ses tuiles ne tombaient pas non plus sur le nombre de l'onglet.

## Ce qui a changé
- **En route** (`src/ventes/enRoute.js`, `TeteRoute.jsx`) : « En route · 30 · 1 860 € en attente », puis les étapes de CES colis en puces
  (En chemin · Au point · Retiré · Revient · Autres). Somme des puces = nombre de l'onglet ; une puce filtre la liste. L'argent = le montant de
  chaque rangée (`montantAExpedier`), sans les retours ni les ventes déjà payées. Suit le filtre site / compte. La date de l'argent reçu
  reste dans la fiche de chaque vente (sa piste) ; les ventes payées sont sous « Terminées ».
- **Terminées** (`bandeTerminees.js`, `BandeTerminees.jsx`) : Vendu · Ventes · Prix moyen · Bénéfice, sur Tout / 7 j / 30 j / Mois / Année. La
  période filtre AUSSI la liste : chaque nombre se vérifie dessous. Bénéfice = la colonne « Net » (`NET_VENTES.de`), sa couverture à côté,
  un toucher ouvre la saisie en série des prix d'achat. « Vendu » est daté à la vente : ni l'argent reçu, ni le chiffre à déclarer.
- **Transporteur** sur chaque vente terminée : la règle de Colis (`transporteurVente`), par SON n° de transaction. Pas lu ⇒ carton gris « — ».
- **Comptes** : bouton « Tous les comptes ⌄ » à droite de « Toutes · N », dans chaque onglet (téléphone). Les cartes de litiges et de
  retours portent le compte et suivent le filtre (`SelonFiltreVentes.jsx`) ; avant, « Litiges 1 » au-dessus de deux litiges.
  Défaut trouvé par le banc : `ouvrirFiltreSitesComptes` n'ouvrait rien quand la barre est réduite à la puce « Tous » (repère manquant).
- **Logos** : eBay = le logo officiel publié par eBay (paquet npm `@ebay/skin` 19.41.0), ses quatre couleurs, une source
  (`src/plateformes/marques.js`), page d'accueil comprise. Règle « aucune couleur de marque » remplacée par « seulement celles d'un logo
  officiel » (`audit-plateformes-logo` A2c, `rendu-sites` M3, `audit-rouge-doublon`).
  **Manquent** (sites des marques bloqués depuis cette session) : Vinted, Kops, Mondial Relay, Chronopost, Colissimo, La Poste, Relais
  Colis, GLS, Colis Privé, InPost, BRT, SEUR, Amazon — rien redessiné, l'actuel reste. Un fichier officiel se pose dans `marques.js`
  (sites) ou `transporteursVisuels.js` (transporteurs), sans rien d'autre à changer.

## Mesuré sur la copie du 27 déc. (lecture locale)
Transporteur connu sur 67 des 340 ventes finalisées des 6 derniers mois (6 sur 6 des 30 derniers jours) ; aucun des 1 890 plus vieux :
leurs bordereaux n'ont jamais été reçus par VRM, ou ont été rangés avant la lecture du transporteur. Rien n'est deviné.

## Preuves
`node scripts/audit-ventes-coherentes.cjs [--mutation]` ; banc `scripts/bancs/ventes-coherentes.cjs` (390 et 1440 ; `MUTER=…`).
