# 29 déc. 2026 — revue « Aujourd'hui » : ce qui a été corrigé

Branche `claude/v18-rv-aujourdhui-29dec` (partie de `claude/v18-suite-28dec`). Extension inchangée (5.818.0).
17 points relevés par la revue complète de la zone « Aujourd'hui » ; chacun revérifié dans le code avant d'y toucher.

## Corrigés

| point | fichier | ce qui change |
|---|---|---|
| « C'est vérifié » échoue en silence | `src/VeilleJournee.jsx` | l'écriture ratée se dit sous les gestes (`role="alert"`, `rva.veille.pasEnregistre`, 5 langues) ; le bouton passe par `tr()` |
| eBay seul : « N commandes à envoyer » + rangée « À envoyer N » | `AujourdhuiV4Plus.jsx`, `Aujourdhui.jsx` | `nGeste` : la rangée se tait quand le bouton blanc dit déjà le même N |
| Ma semaine : part eBay = héros + « Ventes » | `src/MaSemaine.jsx` | la part eBay ne paraît que si eBay est une PART du total (`ebayPart`) |
| Pilotage : brut du héros sur les finalisées seules | `src/aujourdhui/modele.js` `chiffresFenetre` | passe par `beneficeBrutFenetre` (finalisées + en cours), couverture et prix manquants de la même population ; contrôle H3c (`audit-journee-stats`) |
| Ma semaine : brut partiel présenté complet | `src/journalSemaine.js` | moins de ventes comptées que vendues ⇒ partiel « k sur n », aucune flèche ; contrôle J5b (`audit-journal-semaine`) |
| « Rien d'urgent » sur un pas su | `src/maSemaine.js` `gestesPourEcran` | `publication` ou `nonComptees` ⇒ prix pas su ; contrôle (`audit-bilan-dimanche`) |
| « au moins 0 » au bilan de la semaine | `src/bilanSemaine.js`, `src/semaine/BilanSemaine.jsx` | aucun nombre lu ⇒ `null` (« — ») ; un minimum nul s'écrit « — » ; contrôle B5 (`audit-bilan-semaine-ext`) |
| Par site : un site pas lu disparaît | `src/aujourdhui/Branche.jsx`, `Aujourdhui.jsx` `ParSite`, `src/natif/Graphe.jsx` `Repartition` | le site pas lu (`venduManque`) reste, « — », hors barre et hors % |
| Courbe : bénéfice d'un jour incomplet | `Aujourdhui.jsx` `Pilotage`, `Graphe.jsx` | `bp` gardé : « (incomplet) » au toucher et au lecteur d'écran, rond creux sur la ligne |
| Comptes : un compte pas lu disparaît | `modele.js` `parCompteEtSite` | `partiel` sans rien compté ⇒ gardé en « — » à la fin ; `hors` (compte écarté) jamais ; contrôle F4b (`audit-aujourdhui`) |
| ~300 calculs à chaque rendu | `Branche.jsx`, `Comptabilite.jsx` | les cartes en plus sont gardées tant que leurs sources (`cle` : S, objectif, coque, relevé, publications, minute) ne changent pas |
| Dernières ventes : tris et recherches répétés | `Comptabilite.jsx` `dernieresJ` | un tri (60, puis les 5 premières), les annonces indexées une fois. **Pas** de mémoire du résultat : ses N° dépendent de trop de sources (un N° faux ne se voit pas, §5) |
| eBay relu en 5 allers-retours à chaque retour | `Comptabilite.jsx` | versements, suivis, étiquettes, marques en parallèle ; la dernière lecture gardée 5 min en mémoire de la page, par vendeur (une lecture ratée la vide) |
| Journal / capté / extras relus en série | `src/aujourdhui/lectures.js` | les trois en parallèle ; dernière réponse lue gardée 5 min en mémoire, par vendeur, puis relue |

## Écartés

- **CA écrit deux fois (Jour / Semaine)** : Julien a demandé le 14 déc. « CA, panier, bénéfice, et pareil pour le mois et la semaine » ; le banc `journee-indicateurs` (I1, I2) l'exige. Retirer la case irait contre sa demande.
- **QR des retraits sur n'importe quel hôte** : une liste blanche d'hôtes ne peut pas être bâtie sans mesurer les hôtes réels des QR en base (SQL lourd interdit) ; une liste fausse cacherait de vrais QR (fonction perdue). À reprendre avec une mesure.
- **« À envoyer » sans eBay au tout premier chargement** : la mémoire de 5 min règle les retours d'onglet ; le premier chargement d'une session garde l'ancien comportement (rien ne dit ici si le vendeur a un compte eBay sans attendre la lecture).
