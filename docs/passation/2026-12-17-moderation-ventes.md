# 17 déc. 2026 — « Vinted a modéré ce compte » à tort : une absence n'est pas une modération (ext. 5.677.0)

## Le signalement
Julien (capture du robot sur vinted.fr, iPhone/Orion) : « Pourquoi c'est marqué que Vinted a modéré ce compte ? J'ai rien fait. »
Le robot disait « Vinted a modéré ce compte : regarde », VRM arrêté (0 geste fait).

## Mesuré (lecture seule, aucune donnée recopiée ici)
- La ligne `moderation_vinted_{uid}` du compte : 4 événements `disparue` ouverts, tous à la même milliseconde (14 déc. au soir).
  Aucune `masquee`, aucun `banni`, aucun `restreint`. L'arrêt `moderation` a été posé par ces 4 « disparues ».
- Ces 4 annonces : ni dans SES suppressions (`harvest_{uid}_supprimees`), ni dans les articles des transactions lues.
- La liste des ventes de ce compte (`harvest_{uid}_orders_sold`) n'avait **pas été relue depuis le 21 nov.**
  (dernière relecture de ventes, tous comptes confondus : 16 déc. 17:56). Une vente faite depuis est invisible.
- 4 annonces sorties d'un coup = très probablement un lot de 4 vendu (sa messagerie montre « Lot 4 articles »).
  Pas prouvé par identité (la liste des ventes n'a pas d'`item_id`).

## La règle (src/moderationVinted.js, recopiée dans background.js par `audit-alerte-moderation --recopie`)
`evenementsDressingModeration({ …, ventesRelues })` : une annonce absente du dressing ne devient une « disparue » que si la
liste des VENTES de ce compte a été relue APRÈS cette lecture du dressing (`ventesRelues === true`). Sinon (`false`, `null`
= pas su, absent) : aucune « disparue », donc ni alerte, ni notification, ni arrêt « modéré » ; elle est REPORTÉE
(`reportees`) — `guetterDressing` garde son état d'avant dans `vrmModerationVu`, la lecture suivante la rejuge.
Témoins de « ventes relues » (`ventesReluesDepuis`) : ce Chrome (`vrmCmdConnus[uid_orders_sold].at`, posé à chaque lecture
écrite OU inchangée) puis la ligne rangée (`capturedAt`, projeté). Lecture ratée ⇒ `null` ⇒ rien.
Une annonce **masquée** (`is_hidden`, vue) reste une alerte : seule l'absence attend.
C'est la règle §5 « jamais déduite d'une ABSENCE », appliquée aussi à « modéré ».

## Preuves
- `node scripts/audit-alerte-moderation.cjs` : 75 verts (R5e–R5i, E4b–E4e nouveaux : lot de 4, 50 articles identiques,
  ventes pas relues / vieilles / illisibles, reportée rejugée après relecture).
- Sur `origin/main` (git archive + audit copié dedans) : 9 rouges, dont E4b qui montre exactement la panne
  (« disparue » rangée + `vrmCaptcha.quoi = 'moderation'`).
- Mutations : règle qui ignore les ventes ⇒ 9 rouges ; reportées non gardées ⇒ E4d rouge ; vieille liste acceptée ⇒ E4c rouge.

## Ce qui reste (autres PR)
- (d) POURQUOI les ventes de ce compte ne sont plus relues depuis le 21 nov. : à mesurer et corriger.
- L'arrêt déjà posé sur son compte reste jusqu'à son « Reprendre » (rien n'est parti) ; les 4 « disparues » déjà rangées
  restent ouvertes dans la ligne (elles se ferment si elles reviennent).
- (b) annulation par e-mail non reliée gardée + avertissement « Peut-être faux » ; (c) « ventes pas relues depuis N jours ».
