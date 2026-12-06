# 30 nov. 2026 — Publier sans risque : achat, prix mini, « Autres sites » en file, branchés sur « En attente » · branche `claude/publier-achat-prixmini`

Suite de `2026-11-28-publier-achat-prixmini.md` (le travail du 28 nov., jamais fusionné). Entre-temps `main` a reçu
**« En attente de publication »** (`2026-11-29-en-attente.md`, trois PR + design) qui fait déjà le dossier, le N° réservé
avant de publier et la reconnaissance de l'annonce. Ce lot **retire le doublon** et **branche** le reste dessus.
Extension **5.472.0** (`aussifile`) — servie avec les contre-offres et les favoris classés par ventes (`claude/extension-1dec`) ; 5.471.0 est déjà servie par `main` (panneau Vestiaire / supprimer).

## Ce qui était déjà sur `main` — et a été RETIRÉ de la branche
| fait le 28 nov. ici | déjà sur main (29 nov.) | décision |
|---|---|---|
| Dossier « À publier » (`src/aPublier/DossierAPublier.jsx`, `HoteDossier.jsx`, `dossier.js`, `fichiers.js`) : photos ⇒ brouillons | « En attente » (`src/enAttente/`) : une fiche `vrm_fiches_neuves` `origine: 'en-attente'` | retiré (doublon) |
| « Donner un N° » aux brouillons (`donnerNumerosBrouillons`) | N° réservé à la CRÉATION (`creerArticleEnAttente` : `numerosServisLus`, pool append-only d'abord) | retiré |
| La photo d'un brouillon ≤ 8 ⇒ l'annonce PREND son N° (`decisionNumeroBrouillon` dans `<numerotation-passage>`) | photo = PROPOSITION seulement (« C'est celle-ci ? », SON toucher) ; identités : lien, « Réf. VRM-N », marque | retiré : sur main la ressemblance ne relie jamais seule (§2.4) |
| « Avant de publier » sur la fiche de la paire (`AvantPublierHote` dans `FichePaire`) | prix mini + calculette sur la fiche (idees-29), « Lier à un achat » dans Annonces | retiré de la fiche (le prix mini ne s'y dit qu'une fois) |
| `audit-dossier-a-publier.cjs` | `audit-identite` §19-21, `audit-numeros-nouvelles` | retiré |

## Ce que Julien obtient
1. **Sur l'article « En attente »** (Annonces → En attente → l'article), sous « Sur les sites », le bloc **« Avant de publier »** :
   - **Relier à un achat** : la feuille de SES achats pas reliés (du plus récent au plus ancien, suggestions en tête — jamais
     reliées seules) ; SON « Relier » relie. Le prix posé est le **montant du REÇU de CET achat** (par son n° de transaction,
     `propositionPrixAchat`) ; un lot n'est jamais divisé ; **le prix tapé à la création** (`vinted_buyprice_by_num[N°]`) est
     une saisie : jamais écrasé, et l'instantané ne dit alors pas « reçu » (`ficheAvecSaisie`, `champsLien`).
   - **Prix minimum accepté** : vide par défaut (« Rien d'automatique »), la garde du prix (0 / au-dessus refusés ; sous
     l'achat, ×10 / ÷10 ⇒ SA confirmation du chiffre). Écrit **d'abord** par N° dans `vrm_prix_mini` (la ligne que lit
     l'extension : moteur des offres, contre-offre, Agent VRM, favoris, baisse) — ratée ⇒ rien n'est posé — puis sur la fiche.
   - La ligne « Offres : … » dit ce que les moteurs feront.
2. **L'annonce reconnue PAR IDENTITÉ** (lien collé, « Réf. VRM-N », marque, SON toucher — `enAttente.fiche` posé par la
   numérotation) **hérite** de l'achat, de son prix et du prix mini (`heritageAvant`, Comptabilite, juste après
   `</numerotation-passage>`) : rien d'écrasé, le prix mini le plus récent gagne, une fois (la passe suivante ne change rien).
3. **« Autres sites »** (bouton de « Pour le poster ») : la feuille avant / après de « Publier aussi » (Leboncoin, Vestiaire),
   SES réponses aux champs « à choisir », puis **« Mettre en file »** — une tâche par site et par N° dans `vrm_aussi_file`.
   L'extension 5.472.0 la publie **seule, un site à la fois, dès qu'un onglet de ce site est ouvert** sur son ordinateur
   (même depuis le téléphone : la file attend l'ordinateur), par la page (`publierUnAussi` : gardes, plafonds, formulaire,
   relu avant « Publier »). **Jamais deux** (une tâche active par site et N° ; « en cours » noté AVANT le dépôt) ; vendue
   entre-temps (preuve) ⇒ annulée et dite ; « pas su » ⇒ « À vérifier », jamais relancée ; un refus dit quoi faire
   (« Aucune photo : ajoute-les à l'article. »…). L'état est sur la rangée du site : « En file », « Publication… », « Publiée »,
   « À choisir », « À vérifier », « Annulée », « Arrêtée ». Une REPRISE (compte bloqué) part avec ses photos d'ORIGINE.
   La rangée « Vestiaire · Publier avec l'extension » (le panneau ne savait pas publier une fiche, manque n°3 du 29 nov.)
   est remplacée par cette file.
4. « Préparer » (À publier) et « Publier aussi sur… » (depuis une annonce Vinted) gardent le bloc « Avant de publier ».
5. Vinted : inchangé (« Publier avec l'extension » / `creerVinted` du 29 nov.) ; eBay : le brouillon d'« En attente » (29 nov.).

## Preuves (toutes vertes ici)
- `audit-publier-achat-mini` : **42 verts, 12/12 mutations** — 50 achats identiques (suggestion ≠ lien, seul « Relier »
  appelle `ecritureLien`), reçu par identité, lot, saisie jamais écrasée ni dite « reçu », garde du prix, le VRAI background.js
  (moteur, contre-offre, Agent VRM, favoris, baisse) lit LE champ, prix mini par N° atteint l'annonce qui porte ce N° ;
  « En attente » : héritage par identité seulement, rien d'écrasé, pas de boucle, achat pas reproposé, prix mini posé
  seulement si la ligne de l'extension est écrite. Sur l'arbre d'avant (`git archive origin/main`) : rouge.
- `audit-file-aussi` : **18 verts, 7/7 mutations** (vrai fond) — sans onglet : attend ; onglet : part une fois ; « en cours »
  avant ; « faite » sur l'id du site ; jamais deux ; vendue ⇒ annulée ; preuves pas lues ⇒ rien ; plafond ⇒ attend ;
  pas su ⇒ jamais relancée ; article retiré ⇒ rien ; reprise ⇒ photos d'origine. Arbre d'avant : rouge.
- Banc `scripts/bancs/en-attente.cjs` : **120 verts** (390 tactile / 1512, clair / sombre ; +16 contrôles « V. » / « F. ») ;
  `--prouve` : 3 mutations rougissent (dont « le prix tapé oublié »). Banc `avant-publier.cjs` (Préparer, feuille, Publier
  aussi sur…) : 41 verts. Captures regardées (le « OK » se coupait lettre à lettre, le `<select>` blanc en sombre, « Photos 1 »
  pour 2 : corrigés).
- Verts : `audit-identite`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-vocabulaire-article`, les 18 `audit-*numero*`, `audit-politique-hotes`, `audit-icones`, `audit-boutons`,
  `python3 scripts/tests/*.py`, `node --test scripts/tests/*.test.mjs` (597, 1 sauté), `npm run build`.

## Limites
- Pas de vraie publication essayée ici (aucune donnée réelle) : la file part par `publierUnAussi`, le chemin de « Publier
  aussi sur… » (5.424) déjà servi ; son dépôt par la page n'a pas changé.
- Vinted n'est pas dans la file (son chemin reste « Publier avec l'extension ») ; eBay reste le brouillon d'« En attente ».
- Le heritage ne couvre que l'annonce Vinted reconnue ; une vente arrivée avant l'annonce prend le prix d'achat par N°
  (`vinted_buyprice_by_num`), pas le lien d'achat.

## Gestes de Julien
- Installer l'extension **5.472.0** (la file « Autres sites »).
