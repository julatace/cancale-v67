# 3 déc. 2026 — Argent clair : ce que je déclare, douze mois reçu / vendu (branche `claude/argent-clair`)

Julien, 3 déc. (mot pour mot) : « Dans l'argent … c'est pas du tout clair. On doit vraiment avoir une vraie évolution par
mois avec l'argent qu'on a reçu et l'argent qu'on a généré. […] j'ai ma déclaration d'URSSAF à faire. Le 1er décembre et
j'ai oublié de le faire. Et je ne sais pas du tout quoi déclarer […] l'argent que j'ai reçu, pas l'argent que j'ai vendu,
parce que des fois il y a des litiges. Donc l'argent que j'ai reçu dans mon porte-monnaie Vinted pendant 1 mois. Donc du
1er novembre au 31. »

## Ce qui était faux ou flou
- Argent → Mois s'ouvrait sur le mois EN COURS (« Reçu en décembre », 3 jours de données) : le mois à déclarer (novembre)
  n'était nulle part en tête. Il fallait passer par l'onglet « Déclarer », où la carte « Prochaine déclaration » dépend du
  rythme choisi, puis « Mois bouclé » — trois cartes pour une question.
- « Reçu » et « Vendu » n'étaient jamais côte à côte sur une durée : six rangées « Reçu » (Mois), un tableau 6 périodes
  à trois colonnes (Vendu et reçu, replié), une courbe de 30 jours (Statistiques).
- Aucune règle n'était fausse : le CA déclaré est bien daté au versement (`ventesDeclarables`, `montantPeriodeUrssaf`).
  Le manque réel, ce sont les ventes finalisées SANS date de versement (1 825 mesurées le 1er déc.) : elles ne comptent
  dans aucun mois ; l'écran ne disait pas lesquelles pèsent sur le mois à déclarer.

## Ce que montre l'écran maintenant (Argent → Mois, en tête) — `src/natif/ecrans/ArgentDeclaration.jsx`
1. **Le chiffre** : « Novembre 2026 » (‹ › pour changer de mois, défaut = dernier mois fini), « À déclarer à l'URSSAF »
   (« Argent reçu » hors micro), le montant en grand (« au moins » si partiel, « — » si pas su ; jamais « au moins 0 »),
   UNE ligne : « N ventes sans date de versement › » (ouvre la liste : titre, date de vente, site, compte, montant) ou
   « Toutes les ventes sont datées » / « Déclaré le 2 déc. » / « Calcul ancien : ouvre Ventes ». « Copier » (montant
   complet d'un mois fini seulement) et « J'ai déclaré » (micro, ouvre le registre `vrm_urssaf_declare` existant).
   Sous « Pourquoi ce chiffre ? » : reçu ≠ vendu, litiges, ventes sans date, cotisations estimées (taux choisi).
2. **Reçu et vendu, mois par mois** : douze mois, deux barres par mois (Reçu = accent : vert la nuit, encre le jour ;
   Vendu = gris), un minimum hachuré, un « pas su » = trait à la base ; légende ; la ligne d'info du mois survolé/choisi ;
   toucher un mois le choisit ; table cachée pour le lecteur d'écran.
3. **{Mois} en détail** : Reçu, Vendu (n ventes), sans date de versement (n ›), puis les versements du mois (livre des
   recettes, `recettesDe`), 6 puis « Voir les N ».
Le reste d'Argent (le mois en cours, dépenses, rapports) est inchangé, en dessous.

## Les règles (aucune nouvelle, aucune recopiée) — `src/argentDeclaration.js`
- À déclarer = `montantPeriodeUrssaf(dueDuMois(ym), ligne publiée, taux)` ; reçu par mois = `recuPublieEntre` ; vendu =
  `bilanLignes` sur `ventesFaites` ; déclaré = `moisDeclare`.
- Seule mise en ordre neuve : les ventes sans date qui pèsent sur un mois sont celles VENDUES au plus tard ce mois-là
  (`aDater.parMois`, mois de vente ; une vente de décembre ne peut pas avoir été versée en novembre) + celles sans date de
  vente. Elles sont nommées, jamais ajoutées. Aucun changement à `vinted_urssaf_mois` ⇒ rien à refabriquer côté serveur.

## Porte-monnaie (point 2 de la demande) : DÉJÀ lu par la page, pas d'extension
L'extension capte déjà la réponse que la page Porte-monnaie charge elle-même (`inject.js`, famille `billing` →
`storeReleve`, `wallet/invoices/current`), apprend l'adresse d'un mois passé de SA navigation (5.378, `relevemois`), range
`harvest_{uid}_releve_{mois}` (n° de transaction, date, montant) et note la forme inconnue (`harvest_{uid}_forme_releve`).
`src/versementReleve.js` date une vente par SON n° de transaction après 5 accords avec la 450. Mesuré le 1er déc. :
`invoice_lines: []`, `history: []` sur le grand compte — la page ne charge aucun mouvement par cette adresse. Aucune version
5.512.0 n'est donc nécessaire ; la feuille « Sans date de versement » dit le geste (garder vinted.fr ouvert, ouvrir une fois
Porte-monnaie → Historique).

## Preuves
- `node scripts/audit-argent-declaration.cjs` : 28 verts (exécute `ventesDeclarables`, `caDeclarableParMois`,
  `montantPeriodeUrssaf`, `recuDuMois`, `recuPublieEntre`, `bilanLignes` sur des ventes inventées : vendue en novembre et
  versée en décembre ⇒ décembre ; remboursée ⇒ nulle part ; sans date ⇒ nommée, « au moins », pas comptée ; vendue en
  décembre sans date ⇒ ne pèse pas sur novembre). `--prouve` : 10/10 mutations rouges. Sur `origin/main` : rouge (module absent).
- Banc `scripts/bancs/argent-clair.cjs` (390 tactile et 1512, clair et sombre, base inventée `volume`).
- Verts : audit-urssaf, audit-mois-boucle, audit-prevision-urssaf, audit-rappel-urssaf, audit-argent, audit-traduction,
  audit-quoi-de-neuf ; `npm run build`.

## Geste de Julien
Aucun pour l'écran. Pour que novembre soit complet : garder vinted.fr ouvert sur le grand compte (dates de versement).

## Suite du 3 déc. — « Déclarer » (Julien, capture à 1512 : « améliore ça c'est moche », puis « simple, minimaliste, beau ; les couleurs sont bien »)
- **En tête de « Déclarer »** : le même bloc (`ArgentDeclarationBloc`, `avecDetail={false}`) : « Novembre 2026 · Reçu · à déclarer
  avant le 31 déc. » (micro au rythme MENSUEL enregistré seulement : `limiteDeclaration` ; trimestriel ou pas choisi ⇒ rien
  deviné), le montant, « Copier » (lien), « J'ai déclaré » (le SEUL bouton plein), et UNE ligne calme pour le mois en retard le
  plus récent (« Octobre : pas encore noté déclaré › », le choisit). Puis le graphique reçu / vendu.
- **Clôturer 2026** (`src/ClotureVue.jsx`, `src/styles-cloture-annee.css`) : plus de pastilles d'état (un point d'encre pour
  « à faire », le mot reste pour le lecteur d'écran) ; les verbes sont des liens d'encre (plus de contour) ; « Saisir tes prix
  d'achat » = une ligne calme (règle 10), sans gros chiffre ; la couverture du CA en UNE ligne (« 845 ventes pas encore datées
  · 59 ventes au montant illisible ») ; « année pas finie » sous « Pourquoi ? » ; le reste de l'année versé sans mois connu dit
  à côté du total (« dont 37 507 € versés sans mois connu ») : le total et les mois ne se contredisent plus ; plus de barres
  avec 12 valeurs entassées (les douze mois sous « Voir les 12 mois ») ; « Impôt sur le revenu » dit la CASE (« case 5TA ·
  Reporte ton chiffre d'affaires 2026 »), plus le montant répété.
- « Prochaine déclaration » (`PrevisionUrssafCarte`) reste en dessous, son « J'ai déclaré » passe en bouton teinté.
- Graphique : une colonne par mois, 1/12 de la largeur (la règle commune « 44 px de large » poussait les douze mois hors
  du graphique à 390 px ; la cible reste haute de la piste entière).
- Preuves : `audit-cloture-simple` (+4 contrôles, rouges sur `origin/main` : décembre « — », aucune valeur entassée, montant
  pas deux fois, couverture en une ligne) ; banc `argent-clair` (+ D : « Déclarer » s'ouvre sur le chiffre, aucune pastille ni
  bouton à contour dans la clôture, un bouton plein, pas deux fois le même montant, date limite dite ; G : les douze mois en
  une rangée dans le graphique).

## Après la fusion de main (3 déc. soir)

Les bancs existants (compta-finitions, compta-claire, accessibilite, nouveau-vendeur, audit-versements-auto) rougissaient :
- un nombre une fois (§7) : l'info du graphique ne dit que le mois SURVOLÉ ; le détail ne redit ni Reçu ni Vendu (le chiffre
  et le graphique les portent) ; dans « Déclarer », le bloc d'en tête garde le mois, sa date limite et les douze mois, la carte
  de déclaration dessous garde le chiffre, « Copier » et « J'ai déclaré » ; les six mois « Reçu » de Mois restent montés, cachés ;
- les douze colonnes du graphique (27 px de large à 390 px) sont un raccourci au doigt hors de l'arbre d'accessibilité : « ‹ › »
  (44 px, clavier) et le tableau pour lecteur d'écran portent le choix et les valeurs ;
- « Aucun versement ce mois-là » ne prend plus l'opacité de la barre vide (classe `n-ard-barre-vide` pour le SVG) ;
- la raison « à dater » est la clé `RAISON_SANS_VERSEMENT` de src/registres.js (jamais écrite dans Argent).
