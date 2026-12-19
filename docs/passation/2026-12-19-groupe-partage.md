# 19 déc. 2026 — Groupes : partager ses ventes et ses achats avec le propriétaire, sur SON accord

Branche `claude/groupe-partage-19dec`, brouillon **070** (PAS appliqué).

## La demande (Julien, mot pour mot)
> « Donc après, du coup, dans les groupes, donc la personne, quand elle rejoint le groupe, elle dit,
> bah voilà, monsieur machin est le propriétaire du groupe. Donc, est-ce que tu autorises VRM à
> publier du coup tes ventes et tes achats à cette personne-là ? Donc après, du coup, le créateur du
> groupe pourra voir et avoir accès aux ventes et aux achats de ses membres du coup. »
>
> « Il peut cacher certaines marques, il peut cacher certaines informations. Donc l'idée, ouais, c'est
> que la personne puisse voir également aussi l'évolution, donc ses statistiques, l'évolution de ce
> qu'il a fait. […] Pour pouvoir en fait après les proposer du coup aux propriétaires de groupe pour
> voir un peu et suivre l'évolution des ventes de leurs clients. »
>
> « Tout ça doit encore être bien agencé, bien designé. »

L'usage : le propriétaire d'un groupe (un « coach ») suit les progrès de ses élèves.

## Le parcours
1. **Le membre rejoint** un groupe d'accompagnement (code ou invitation, 025/051). La page du
   groupe s'ouvre, et la **feuille d'accord** avec elle (une fois). Elle s'ouvre aussi tant qu'aucun
   choix n'est posé, et de nouveau si le groupe a changé de propriétaire.
2. **La feuille** dit :
   - « *Coach Alice* est le propriétaire du groupe » (son nom public de communauté,
     `vrm_accomp_groupes.createur_nom`) ;
   - la question de Julien, presque mot pour mot ;
   - **ce qu'il verra** : l'article, le prix, la date, le site, le statut ;
   - **jamais partagé** : acheteurs et vendeurs, messages, adresses, n° de suivi, codes de retrait,
     données bancaires, e-mails ;
   - **« Ce que tu partages »**, une rangée repliée qui montre ses défauts (« Liste et chiffres · rien
     de caché ») et s'ouvre sur ses réglages :
     - la portée : « Liste et chiffres » ou « Chiffres seulement » ;
     - cacher le prix de vente, le prix d'achat et la marge, le site ou le titre ;
     - cacher des marques (ses marques les plus vendues proposées, plus une saisie libre ; 50 au plus) ;
   - un aperçu (« Ce mois, Coach Alice verrait 9 ventes, 512 € »), calculé avec SES masques ;
   - **deux choix de même poids** : « Ne pas partager » et « Autoriser ». Rejoindre sans partager est permis.
3. **Sur la page du groupe**, la carte « Partage avec Coach Alice » affiche l'état (Partagé / Non) et
   le résumé de ses réglages. Elle porte deux gestes : « Réglages » et « **Arrêter le partage** ».
   L'arrêt coupe l'accès sur le serveur tout de suite et efface ce qui avait été publié. Quitter le
   groupe, en être retiré, ou un groupe fermé arrêtent aussi le partage (déclencheurs de la 070).
4. **Le propriétaire** voit un onglet **« Suivi »** dans son groupe :
   - une bande en tête : partagent N / M, ventes et vendu du groupe sur la période ;
   - une rangée par membre (ventes · vendu, flèche de tendance) ;
   - les membres qui n'ont pas accepté, ou qui ont arrêté, affichent « Ne partage pas » ;
   - un toucher ouvre la fiche du membre : sa **Progression** puis sa liste (si « Liste »).

   C'est en lecture seule : aucune écriture, aucune action sur les comptes du membre.
5. **« Ma progression »** est un bloc de Statistiques, côté membre. C'est exactement ce que voit le
   propriétaire, avec la même règle, calculée sur SES ventes.

## La Progression (même règle que « Mes chiffres »)
`progression()` (`src/communaute/partageGroupe.js`) consomme `src/statsVendeur.js` (PR #2282) sans le
recopier. Sur la semaine ou le mois :
- ventes : nombre, montant, panier moyen ;
- délai de vente (de la mise en ligne à la vente) ;
- marge, seulement sur les ventes dont le prix d'achat est connu (« sur k / n ») ;
- achats : nombre et dépense ;
- tendance contre la période d'avant **à date égale** ;
- 8 semaines ou 6 mois en barres.

« Pas su » s'écrit « — », jamais 0, et un total partiel s'écrit « au moins ». Les marques cachées
sortent aussi des totaux : la fiche le dit (« Hors marques masquées (n) »).

## Où la vie privée est tenue (par couches)
1. **L'app du membre** ne publie que des lignes réduites : `{t, s, a, m, p, c, l}` pour une vente et
   `{t, s, a, m, p}` pour un achat. Aucun compte, aucun acheteur, aucun identifiant
   (`ventesAPublier`, `achatsAPublier`). Rien ne part sans un « Autoriser » rendu par la base.
2. **La base (070)** :
   - elle reconstruit chaque ligne champ par champ à l'écriture (`vrm_gp_ligne`), donc une clé inconnue est jetée ;
   - elle n'accepte une publication que si un accord actif existe ;
   - elle filtre les marques et les champs **à la lecture** (`vrm_gp_filtrer`) ;
   - seule la clé de service lit pour le propriétaire (`vrm_gp_lire_proprietaire`), et elle revérifie
     propriétaire, groupe ouvert, membre accepté, accord donné À CE propriétaire, et abonnement ;
   - elle tient un journal de chaque décision, arrêt et sortie (`vrm_gp_journal`).
3. **La route** (`api/_lib/groupe-partage.js`, actions `partage-…` de `/api/compte?mode=communaute`,
   aucune fonction ajoutée) passe l'identité VÉRIFIÉE de la session, jamais un champ du corps. Elle
   repasse une liste blanche (`projeterMembre`) et ne renvoie aucune liste pour « Chiffres seulement ».

Une marque est cachée si elle est la marque de la ligne, ou un mot de son titre. Les achats n'ont pas
de marque lue, donc c'est le titre qui compte. Cela cache volontairement un peu trop.

## Limite connue
Les bornes de semaine et de mois sont calculées sur le serveur, en heure UTC (Vercel). L'app compte
en heure de Paris. Une vente faite entre minuit et 1 h (2 h l'été) le 1er du mois peut tomber dans le
mois d'avant chez le propriétaire. Aucun total n'est faux, seule la frontière bouge d'une heure.

## Preuves
- `node scripts/audit-groupe-partage.cjs` monte un vrai Postgres jetable avec la 070 posée deux fois,
  puis exécute les RPC et la vraie route avec des membres inventés. Il couvre :
  - accord donné, refusé, arrêté ;
  - membre parti, non-membre, propriétaire d'un autre groupe ;
  - changement de propriétaire (l'accord est redemandé) ;
  - « Chiffres seulement » ;
  - marques et champs cachés absents de TOUTE réponse, totaux compris ;
  - champs interdits absents.

  `--prouve` lance 11 mutations : accord ignoré, propriétaire ignoré, non-propriétaire, sortie gardée,
  champ interdit dans la base ou la route, champs ou marques ignorés, portée élargie, identité prise
  dans le corps. Chacune doit le rendre ROUGE.
- `scripts/bancs/groupe-partage.cjs` exécute la vraie route en 390 sombre, 1512 sombre et 390 clair.
  - Côté membre : la feuille, ses réglages, la carte, l'arrêt.
  - Côté propriétaire : le suivi, la fiche d'Inès (Adidas et prix d'achat cachés, total du mois
    recalculé à la main) et Hugo (chiffres seuls, aucune ligne).
  - Ma progression.
  - Partout : 44 px, aucun débordement, aucun champ interdit à l'écran ni dans la réponse.

## Fichiers partagés touchés (à surveiller en fusion)
- `api/_lib/communaute.js` : un import et une ligne de dispatch (`partage-`). L'action `partage` de la 068 n'est pas touchée.
- `src/communaute/GroupesPro.jsx` :
  - l'onglet `suivi` pour le propriétaire ;
  - la carte de partage sur la page d'adhésion ;
  - « Rejoindre » ouvre la page du groupe.
- `src/ecrans/Stats.jsx` (« Ma progression »), `src/aujourdhui/StatsBranche.jsx` (rangement du relevé),
  `src/App.jsx` (republication en arrière-plan quand l'accord est actif), `src/communaute/groupes.css`
  (section `pgp-*`).
- La branche `claude/communaute-separee-19dec` (Mes groupes / Revendeurs) n'existait pas sur le dépôt
  au moment du travail. Ce lot ne touche que la partie Groupes (`GroupesPro.jsx`), pas la carte.
- Dépend de la PR #2282 (`src/statsVendeur.js`), dont les commits sont dans cette branche.

## Geste de Julien (sans terminal)
1. Ouvre https://supabase.com, ton projet VRM, puis **SQL Editor** dans le menu de gauche.
2. Clique **New query**.
3. Ouvre sur GitHub le fichier `supabase/brouillons/070-groupe-partage.sql`. Clique « Raw », sélectionne
   tout (Cmd+A) et copie (Cmd+C).
4. Colle dans l'éditeur Supabase et clique **Run**.
5. En bas, le message « **ESSAI OK : partage des ventes et achats avec le propriétaire du groupe…** »
   doit apparaître. Le fichier ne supprime rien et peut être relancé sans risque. S'il affiche
   « vrm_gp_prealable », c'est que la 025 manque : dis-le à une session.

Avant ce geste, l'onglet « Suivi » dit « Le suivi arrive bientôt » et aucune feuille ne s'ouvre (la
route rend « non installé »).
