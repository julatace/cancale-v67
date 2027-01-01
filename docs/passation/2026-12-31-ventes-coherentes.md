# 31 déc. — Ventes : chaque onglet ne montre que ce qui le concerne (branche `claude/v19-ventes`)

Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout le rapport » ; Terminées : « un chiffre d'affaires, des
statistiques », « voir les transporteurs » ; Litiges : « afficher le compte, trier par compte » ; « mets les vrais logos à chaque fois ».

## D'où sortait « 38 argent reçu »
« Mes envois » (`MesEnvois`, `mesEnvoisCalc`) comptait À PART de la liste toutes les ventes Vinted parties depuis 45 jours, les ventes
FINALISÉES comprises : une vente payée est sous « Terminées », pas en route. Ses tuiles ne tombaient pas non plus sur le nombre de l'onglet.

## Ce qui a changé
- **En route** (`src/ventes/enRoute.js`, `TeteRoute.jsx`) : UNE ligne — les étapes de CES colis en puces (En chemin · Au point · Livré · Revient) et
  l'argent attendu d'eux. Somme des puces = nombre de l'onglet. **La rangée écrit l'étape de SA puce** (`etapeRoute` : la piste du
  transporteur, sinon l'état prouvé, sinon le mot de Vinted) : « Livré » n'est plus compté « En chemin ». Une vente payée n'y est plus ; sa piste
  (transporteur, dates, argent reçu) s'ouvre dans sa fiche depuis « Terminées ».
- **Terminées** (`bandeTerminees.js`, `BandeTerminees.jsx`, `periodeVue.js`) : Vendu · Ventes · Prix moyen · Bénéfice sur Tout / 7 j / 30 j / Mois / Année. La
  période filtre AUSSI la liste : chaque nombre se vérifie dessous. Bénéfice = la colonne « Net », sa couverture sous le chiffre ; toucher la
  case ouvre la saisie des prix d'achat. Téléphone : la période est dans la ligne « Toutes · N … Tous les comptes ». Ordinateur : période et
  chiffres sur une ligne ; « Période » du menu du tableau (Tout, 7 et 30 jours) y est passée, avec le mois et l'année en plus — il n'y a
  jamais eu de dates libres ici ; Litiges, Retours, Annulées et Toutes gardent la leur.
- **Rangée du téléphone** (`SousVente.jsx`) : deux lignes, 84 px (130 après le premier jet) : titre · taille + prix, puis site · N° · date ou étape ·
  logo du transporteur seul (nommé pour le lecteur d'écran) · compte. Transporteur pas lu ⇒ rien. Six ventes entières à 390 × 844.
- Ce que les chiffres comptent : le « ? » du titre (`src/aideEcrans.js`), au survol à l'ordinateur.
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
