# 11 déc. 2026 · Le robot qui conseille (robot-conseiller)

Julien : « fais un robot qui conseille » — « Oui sur toute l'app ». Le petit robot de l'extension (`vrm-capte.js`)
vit maintenant dans l'app et dit, en tête des écrans, **le geste qui presse**, puis les autres derrière « +N ».
Décision du 11 déc. : « dis article, pas paires » — toutes les phrases du robot disent « article(s) ».

## Les pièces

| pièce | fichier | rôle |
|---|---|---|
| le dessin | `src/robot/dessin.js` (refabriqué par `scripts/recopier-robot-extension.cjs`, `--verifie` dans l'audit) | le SVG de `vrm-capte.js`, à l'identique |
| le robot | `src/robot/Robot.jsx`, `robot.css` | attitudes `afaire` · `bien` · `souci` · `passu` ; clignement ; mouvement réduit respecté |
| le moteur | `src/conseils/moteur.js` (pur) | `conseiller({ donnees, regles, ecran, memoire, maintenant, contexte })` → `conseils` · `encours` · `passu` · `ajour` |
| les règles | `src/conseils/regles.js` (`REGLES`) | une règle = une notion, elle CONSOMME ce qu'un écran publie |
| les sources | `src/conseils/sources.js` | publications → données, trois états (`undefined` en cours · `null` pas su · valeur) |
| la ligne | `src/conseils/LigneConseil.jsx`, `conseils.css` | chargée À LA DEMANDE (`RobotConseilLazy` dans `App.jsx`), place réservée `.vrm-rc-place` |
| les textes | `src/i18n/langues/{fr,en,es,it,de}/robotConseiller.js` | 51 clés `rc.*` |
| l'audit | `scripts/audit-robot-conseiller.cjs` (`--prouve` : 14 mutations rouges) | EXÉCUTE moteur, règles et sources |
| le banc | `scripts/bancs/robot-conseiller.cjs` | 390 tactile et 1512, clair et sombre : pressant, à jour, pas su, écarté puis fait changé, aucun saut |

## Les règles de départ (phrase française exacte · geste)

| id | source (propriétaire) | phrase | geste |
|---|---|---|---|
| `colis-envoyer` | `vrm_colis_aposter` (Ma journée) | « N colis à envoyer, le premier au plus tard demain. » / « … dont R en retard. » ; sur Ma journée et Ventes (qui écrivent déjà le nombre) : « Le premier colis à envoyer part au plus tard … » / « R colis sont en retard : envoie-les d'abord. » / « Des colis attendent d'être envoyés. » — une date ESTIMÉE (vente + 7 j) n'est jamais dite | Voir les colis |
| `colis-retirer` | `vrm_colis_retirer` (Achats) | « N colis à retirer, le premier au plus tard … » / « … dont U au dernier jour de garde. » ; sans nombre : « Des colis attendent d'être retirés. » | Voir |
| `numeros-double` | centre de notifications (`dv:'num'`) et `vrm_a_trancher` | « N N° portés par deux articles : le mauvais article peut partir. » — le SEUL point rouge | Corriger |
| `vendu-en-ligne` | centre de notifications (`dv:true`) | « N articles vendus sont encore en ligne ailleurs : retire-les avant une double vente. » | Retirer |
| `urssaf` | centre de notifications (`job:'urssaf'`, `rappelUrssaf`) | « Déclaration URSSAF {mois} à faire, au plus tard … » | Déclarer |
| `offres-attente` | chiffre `robot.offres` (Messages, `Comptabilite.jsx`) | « N offres attendent ta réponse. » | Répondre |
| `prix-mini` | chiffre `annonces.prixMini` (Annonces) — seulement si les offres automatiques sont allumées | « N annonces sans prix mini : les offres automatiques n'acceptent rien sans lui. » | Choisir |
| `prix-achat` | `vrm_a_trancher` (`achats-sans-prix` : annonces numérotées sans prix d'achat) | « N articles sans prix d'achat : saisis-les pour que ton bénéfice les compte. » ; sans nombre : « Des prix d'achat manquent : saisis-les pour un bénéfice juste. » | Saisir |
| `repub-interrompue` | chiffre `robot.repub` | « N republications se sont arrêtées en route. » | Reprendre |
| `compte-a-relire` | `comptesARelireDe(liveStatsVus)` | « {compte} n'a pas été relu depuis J jours : ouvre Vinted sur ce compte. » | Mes comptes |
| `extension` (ordinateur seulement) | chiffre `coque.extension` | « Ton extension n'est pas à jour : certains gestes ne passent plus. » / « L'extension n'est pas dans ce navigateur … » | Mettre à jour / Installer |
| — | tout lu, rien à faire | « Tout est à jour. » | — |
| — | une source pas sue | « Pas encore tout lu : je ne peux pas dire si tout est à jour. » | — |

Tri : ce qui presse (argent, délai) > ce qui fait vendre > l'entretien ; à urgence égale, le poids de la règle puis le
plus grand nombre. eBay : `src/ebay/conseils.js` (`REGLES_EBAY`, `donneesEbay` facultatif), chargé seul par
`import.meta.glob` — chantier `claude/ebay-incroyable`.

## Où il paraît

Ma journée (tous les sites mêlés), Ventes, Achats, Annonces, Stock (`garage`), Argent (`compta`), Messages — chaque écran
filtré sur SES règles (`ecrans`). Le nombre que l'écran écrit déjà n'est pas répété (`SANS_N` : toutes sur Ma journée ;
`colis-envoyer` sur Ventes ; `colis-retirer` sur Achats). Le conseil montré se tait dans la bulle d'accompagnement
(`data-robot-dit`, `src/accompagnement.js`) : jamais deux fois le même conseil sur un écran.
Sans abonnement (`lectureSeuleActive`) : la ligne se tait. Base injoignable (`baseKO`) : pas de ligne.
**Toujours SOUS le titre de l'écran** (jamais au-dessus). Au téléphone, le titre est dans la barre de la coque : la ligne
se pose en tête de l'écran (`AttenteEcran`), dans la gouttière de 22 px. À l'ordinateur, un écran qui écrit SON titre dans
la page pose `PlaceRobot` (`src/robot/ici.jsx`) juste dessous — Ma journée (`natif/ecrans/Aujourdhui.jsx`), Achats et
Messages (tête `v2-tete-tache`, `App.jsx`), Argent (`ecrans/Compta.jsx`), Stock (`stockV2/StockV2.jsx`) — et la coque y
rend la ligne par un portail (`RobotIci`) ; sans place (Annonces, Ventes : titre dans la coque), en tête de l'écran.
La place réserve la hauteur de la ligne : rien ne glisse à son arrivée (banc R6, R7). Base injoignable : la place reste
vide (52 px) sur ces écrans.

## La ligne

Une hauteur fixe (60 px au téléphone, texte sur 3 lignes à 13 px ; 52 px ailleurs, 2 lignes à 14 px), réservée par la
coque (`RC_RESERVE`) avant le chargement ; au téléphone, la gouttière de 22 px et le libellé du geste rangé (la rangée
entière se touche, un chevron). Chaque conseil remonte sa ligne (clé `id|fait`) : aucun nœud ne glisse quand le conseil
change. « Pas su » n'est dit qu'après la pose des sources (5 s) ; avant, la place reste vide.

## « Pas maintenant »

Mémoire par compte VRM, synchronisée : SA ligne `vrm_robot_conseils` (`{ rev, ecartes: { id: { f, at } } }`, 60 au plus),
écrite par comparer-et-échanger sur `data.rev` (lecture ratée ⇒ rien n'est écrit), recopiée sur l'appareil
(`vrm_robot_conseils_copie:{uid}`). Un conseil écarté revient seulement si son FAIT a changé (nombre, date…), et jamais le
jour même de l'écart (§2.10). Tant que la mémoire n'est pas lue, la place reste vide (un conseil écarté ne clignote pas).

## Refusé (et pourquoi)

Les refus du 11 octobre ne reviennent pas sous un autre nom : prix conseillé à la mise en ligne, badge « bonne affaire »,
saisonnalité, acheteurs fidèles, rappel des messages sans réponse depuis 24 h, rappel des évaluations, alerte « achat
jamais arrivé », alerte « argent bloqué », « imprimer la journée ». `INTERDITS` dans `moteur.js` écarte toute règle dont
l'id ou la source les nomme, et l'audit est rouge si une règle de `REGLES` en porte un. Aucune IA, aucune clé (§2.9) :
des règles sur ce que l'app lit déjà. Aucune fenêtre : une ligne. Aucun orange : le point « à faire » est à l'encre.

## Pas branché / pas vérifié

- `robot.repub` : aucun écran ne le publie encore (l'atelier Republier ne compte pas ses brouillons interrompus sous une
  forme sûre) ⇒ la règle `repub-interrompue` ne parle jamais ; sur Annonces elle ne bloque rien (`requis: false`).
- `vendu-en-ligne` ne connaît que le nombre du centre de notifications (pas les N°).
- Le geste de chaque conseil passe par `allerTrancher` (la navigation des « à trancher ») : vérifié au banc pour
  l'apparition, pas pour chaque destination.
