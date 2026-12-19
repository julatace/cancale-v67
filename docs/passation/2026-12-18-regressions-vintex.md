# 18 déc. 2026 — Republier, modifier, masquer, baisser, répondre, offres : comparés à Vintex (ext. 5.695.0)

## Ce que Julien a dit
« Pour les messages aux favoris, les republications, masquer, modifier les prix, on avait tout copié sur Vintex, et je ne
sais pas pourquoi ça a été modifié depuis : ça ne marche plus. » Puis : répondre à une conversation depuis VRM (délai au
hasard), accepter / contre-offre / refuser une offre. Les favoris sont traités à part (#2238, #2239).

## Comparé au code d'origine (5.576 republier, 5.575 modifier, 5.583 jetons)
Fonctions comparées texte pour texte (`vintedPageRepub`, `recreerParRequetes`, `cheminRepub`, `ECRITURES_REPUB`,
`PAUSES_REPUB_PAGE`, `vintedPageModif`, `modifEnPlacePage`, `modifierAnnonceVinted`, `cheminModif`, `corpsModifPage`,
`baisserPrixVinted`, `masquerCoeur`, `masquerAilleursTickUn`, `regleBaisseTickUn`) :
- **aucun changement de chemin** depuis la 5.583 : mêmes hôtes, adresses, ordre, corps, délais tirés au hasard, chemin par
  défaut `requetes` (ni `vrmRepubChemin` ni `vrmModifChemin` repassés au formulaire) ; entre 5.635 et 5.694 : rien du tout.
  Les ajouts du 14 déc. sont des garde-fous (« parti » noté avant le brouillon et la suppression, Reprendre sans seconde
  suppression, la baisse par règle n'exige plus le format appris quand elle passe par les requêtes, vendue ailleurs sautée).
- **Le jeton** : le 8 déc., les favoris sont passés au jeton que la PAGE tient maintenant (meta, puis sa config
  `CSRF_TOKEN`) AVANT celui gardé par le fond (403 ACCESS_DENIED d'un jeton d'une session d'avant). La republication et la
  modification avaient gardé l'ancien ordre (meta, PUIS le fond, puis la config). La meta n'existe plus sur vinted.fr :
  chaque écriture partait avec le jeton gardé par le fond.

## Mesuré en production (lecture seule, compteurs seulement)
- `panel_diag_capture` de Julien (5.635, relevé le 18 déc. 13:45) : `repub_csrf_entete` **17**, `repub_csrf_meta` 0,
  `repub_csrf_config` 0 ; aucun `modif_csrf_*` ; `vinted_frein_403` 68. Le jeton de la page n'a jamais servi.
- `repub_trace_*` : la dernière republication (12 déc., 5.635) est passée entière (brouillon 200, suppression 200, mise en
  ligne 200) : le chemin marche quand le jeton gardé est encore bon.
- `actions_compte_*` (projection `arret`, `ev`) : sur un compte, **`arret: "deconnecte"` depuis le 17 déc. 20:31 UTC** (un 401
  de la page), sur un autre **`arret: "moderation"` depuis le 14 déc.** Un arrêt bloque TOUT geste (`porteDiscretion` →
  `captchaEnCours`) : republier, modifier, masquer, baisser, répondre, offres. C'est la panne vue ces jours-ci ; elle est
  réparée par #2238/#2239 (modération retirée, `deconnecte` levé sur une lecture normale), dont cette branche part.
- Ses appareils tournent en 5.635, 5.676, 5.586, 5.476 : chaque version d'avant garde ses arrêts.

## La correction (5.695.0)
- `vintedPageRepub` (`<jeton-page-repub-regle>`) et `vintedPageModif` (`<jeton-page-modif-regle>`) : meta, puis la config
  de la page, le jeton du fond en DERNIER recours ; `repub_csrf_fond_perime` / `modif_csrf_fond_perime` notés quand ils
  diffèrent (jamais la valeur). Rien d'autre ne change : liste blanche, ordre, corps, délais, gardes.

## Les autres gestes, vérifiés
- **Masquer / afficher** : par la page de l'annonce (interface, 5.414), seulement si le geste a été APPRIS (Julien l'a fait
  une fois sur vinted.fr). Inchangé depuis la 5.583. Vintex n'a jamais été capturé en train de masquer : rien n'est
  copié ni deviné. Pour le faire « comme Vintex », il faut une capture de l'Observateur pendant que Vintex masque.
- **Baisse par règle** : `regleBaisseTickUn` → `baisserPrixVinted` → `modifEnPlacePage` (la séquence de Vintex), donc
  corrigée avec la modification.
- **Répondre depuis VRM** : `Agir.jsx` → commande `repondre` → `distanceExecuter` → `executerPourApp` : temps d'écriture
  tiré au hasard 2 à 6 s (continu, jamais deux fois le même), compte de l'onglet revérifié pendant l'attente, puis la
  réponse tapée et envoyée dans la conversation (interface), « fait » seulement accepté. Vérifié par l'audit (deux réponses,
  deux délais différents ; 403 ⇒ jamais « fait »). Les conversations de l'app ont des n° (300/300 mesurés), le chemin de
  Vintex (`messaging/main/conversations/{uuid}/replies`) exige l'uuid : il sert le panneau, pas l'app (l'uuid n'est jamais deviné).
- **Accepter / contre-offre / refuser** : les trois existent (`GestesOffreVinted`) et passent par l'interface de la page
  (offre relue : la même, au même prix ; garde du prix ; SA confirmation pour accepter ; plancher sauf SA case pour la
  contre-offre). Audits verts. L'adresse du refus chez Vintex n'a jamais été capturée : pas de version « requêtes ».

## Preuves
- `audit-repub-requetes-vintex` Q12 (neuf) : page sans meta, jeton dans sa config, jeton périmé gardé par le fond ⇒ les 5
  écritures portent celui de la page ; diag `config` + `fond_perime`, jamais `entete`. Sur le code d'avant : 2 rouges
  (`repub_csrf_entete` ×5, exactement le diag mesuré chez Julien). Mutation `jeton-fond-dabord` rouge.
- `audit-modifier-annonce-vintex` M14 (neuf) : pareil pour attributs + PUT ; rouge sur le code d'avant et par mutation.
- `audit-ecriture-humaine` (2 contrôles neufs) : la réponse depuis l'app attend 2–6 s au hasard, deux délais différents ;
  mutation « délai fixe » rouge.
- Verts : audit-actions-app, audit-a-distance, audit-tout-interface, audit-baisse-prix, audit-garde-prix,
  audit-table-vintex, audit-favoris-requetes-vintex, audit-republier, audit-prix-attente, audit-coherence, audit-extension-zip.

## Geste de Julien
Installer **5.695.0** dans CHAQUE Chrome (et Orion) — remplacer le dossier, ⟳. Les arrêts d'avant ne tombent qu'avec la
nouvelle version sur l'appareil qui les a posés. Puis recharger l'onglet vinted.fr de chaque compte.

## Incertain
Si Vinted a changé ses requêtes depuis le 8 déc., seul une nouvelle capture le dira : Observateur allumé pendant que
Vintex republie, modifie un prix, masque et refuse une offre.

## Suite (18 déc. après-midi) — republication acceptée affichée « à reprendre » (ext. 5.701.0)

Capture de Julien (données réelles, gardée hors du dépôt) : « Republication · 0 sur 1 », « Modifications terminées », coffre/brouillon/suppression faits, « En ligne : arrêtée ici ».

Mesuré en base (lecture seule, scalaires) : la mise en ligne de 15:09 (UTC) a été ACCEPTÉE (200, `code` 0, `item.id` rendu). La relecture n'interrogeait que la page 1 du dressing (20 annonces, ordre « pertinence ») : la nouvelle annonce n'y était pas (vérification de Vinted ou simple ordre), d'où « à reprendre ».

Corrigé (`background.js`) :
- après la completion, si Vinted a rendu un identifiant, VRM relit CETTE annonce par son identifiant (`annonceParId`, GET `item_upload/items/{id}`) ; en ligne ⇒ fait ;
- sinon « Publiée · Vinted vérifie » (état `verification`, compté FAIT dans « 1 sur 1 »), jamais « à reprendre » ni « arrêtée » ; `suiviVerifTick` la relit SEUL (lecture seule, budget de lecture, compte de l'onglet), 3 à 8 min au hasard entre deux relectures, 6 fois au plus, puis « En ligne » au bilan ;
- « Reprendre » sur une annonce en vérification ne renvoie rien ;
- titre de la fenêtre : « Republication terminée » pour une republication (`m3_suivi_fin_republier`, 5 langues), « Modifications terminées » reste pour une modification.

Preuves : `audit-repub-requetes-vintex` Q13 (rouge sur l'ancien code ; mutations `sans-relecture-id`, `verif-a-reprendre`, `suivi-delai-fixe` rouges) ; banc `scripts/bancs/republier-verif.cjs` (390 sombre/clair, 1512 sombre, données inventées).
Reste non mesuré : la forme exacte d'une annonce « en vérification » chez Vinted (aucune capture) — VRM ne l'affirme pas, il dit « Vinted vérifie » tant qu'il ne la voit pas en ligne.
L'app (`src/repubEtapes.js`) ne connaît pas encore l'état `verification` : l'atelier la montre comme en cours jusqu'à la relecture.
