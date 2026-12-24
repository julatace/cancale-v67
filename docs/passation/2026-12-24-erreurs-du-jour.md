# « Erreurs du jour » — propositions 49 et 50 (24 déc. 2026)

Accord de Julien : « balance les 50 ». Pendant la semaine du lancement, Julien voit chaque matin les VRAIES erreurs des
nouveaux clients, et le compteur d'e-mails du jour face au plafond Brevo (300 par jour).

## Ce qui existait déjà, et ce qui est réutilisé (aucune collecte neuve)

| source | où c'est rangé | lu par |
|---|---|---|
| plantages de l'app | `app_data` `plantage_*` du vendeur (src/plantages.js, message nettoyé) | `lirePlantagesLignes` (api/_lib/plantages-comptes.js, sorti de `listerPlantagesComptes`, même requête) |
| pannes de l'extension (5.774 `pannesvrm`) | table `vrm_ext_pannes` (migration 070, **pas appliquée**) | `lirePannesLignes7j` (api/_lib/pilotage-extension.js, sorti de `lirePannes7j`, même requête) |
| autodiagnostic (5.613 `autodiag`) | `pl` des lignes `ext_appareil_*` | lecture projetée `owner,id,pl:data->pl` |
| « Écrire à VRM » (avec capture) | `demande_aide_*` du vendeur, scellées | `listerDemandesAide` (sceau vérifié ; adresse NON lue ici) |
| e-mails du jour | ligne neutre `vrm_emails_jour` (`jour`, `autres`, `bilan`, api/_lib/bilan-mois.js) | lecture projetée |

Pas repris : les alertes anonymes `plantages_terrain_*` (sans vendeur : déjà dans Technique), les « Envoyer un rapport »
de l'extension (`ext_rapport_*`, une ligne par vendeur, déjà dans Réglages), les journaux Vercel (pas d'accès sans
`VERCEL_TOKEN`, et ils portent des adresses).

## Ce qui est construit

- **`api/_lib/erreurs-du-jour.js`** — règle pure + lectures + route + passage du matin.
  - Une cause = un type : app par `cleType` de la veille (noms minifiés, chiffres, fichiers hachés réunis) ; extension par
    fonction·type·champ (versions réunies, listées) ; lecture par clé·code·chemin ; les demandes en une carte.
  - Par cause : vendeurs DISTINCTS sur 24 h, fois, 1re fois cherchée sur 7 jours (`nouveau` si elle date du jour),
    dernière fois, geste suggéré (code `edj.g.*` : ouverture bloquée ⇒ « À corriger en premier », forme changée ⇒ « coupe
    si ça dure », 401/403 de lecture ⇒ « session expirée chez eux », demandes ⇒ « Réponds dans Demandes »…).
  - Le propriétaire, le propriétaire neutre et le bruit (`BRUIT`, morceaux périmés, CSP) sont écartés.
  - **Identifiant** : `#` + 6 signes de l'empreinte HMAC du vendeur (`empreinteVendeur`, la même que la 070 : un vendeur
    a le même identifiant dans les quatre sources). Jamais son UUID, son e-mail ni son nom ; les messages sont repassés
    par `nettoyer`.
  - Trois états : une source illisible = `pas-su` + raison (`migration-070` nommée), jamais une liste vide ; le résumé dit
    « au moins » quand une source manque.
  - **E-mails** : `autres + bilan` de la ligne SI elle est d'aujourd'hui (Paris) ; sinon « — » (« pas encore compté
    aujourd'hui » / « pas encore de compteur » / « pas lu »). Ce qui n'est PAS compté est nommé sous « Pourquoi ? » :
    codes d'inscription envoyés par Supabase, e-mails hors du passage du matin (demandes d'aide, preuves d'adresse,
    factures). `bilan` = parts RÉSERVÉES (rendues si pas utilisées) : le chiffre est « envoyés ou réservés ».
- **Route** : `GET /api/compte?mode=pilotage&quoi=erreurs-jour` (`&frais=1`), propriétaire seul (403 sinon, rien lu),
  mémoire 2 min. Aucune 13e fonction.
- **Carte** : `src/admin/BlocErreursDuJour.jsx`, EN TÊTE de l'Administration › Pilotage (avant « Vinted a changé ? »).
  Textes `edj.*` dans `src/i18n/langues/{fr,en,es,it,de}/erreursJour.js`. Pas de ligne « Quoi de neuf » (invisible des clients).
- **Matin** : `passageErreursDuMatin` dans le passage du matin d'`api/ship-reminders.js` (`globales && !soir && !reveil`,
  aucun nouveau `moment`). Une notification au propriétaire par jour de Paris, journée RÉSERVÉE par comparer-et-échanger
  (`erreurs_du_jour_memo`, `reserverDedup`) avant d'envoyer — les relances GitHub du matin n'envoient pas deux fois. Les
  7 premiers matins (comptés depuis le 1er passage, `debut` dans le mémo) : toujours, même « rien de neuf ». Ensuite :
  seulement s'il y a une cause, une demande, une source pas lue, ou des e-mails ≥ 80 % du plafond. Catégorie
  `signalement` (heures calmes respectées), lien `/?tab=administration`. Texte : « Erreurs du jour : 3 causes » /
  « 5 vendeurs touchés, 1 nouvelle · 2 demandes d’aide · e-mails 41/300 · détail dans Administration. »

## Preuves

- `node scripts/audit-erreurs-du-jour.cjs --prouve` : règle, vraie route contre un faux Supabase qui sert la forme
  (projections, `like` échappé, 404 de la 070, demande scellée et sceau faux, page en panne), matin (7 matins, 8e muet,
  relance du même jour, réservation ratée), branchement ; **9 mutations ⇒ rouge**. Rouge sur la branche d'avant (module absent).
- `scripts/bancs/erreurs-du-jour.cjs` (390 tactile et 1512) : causes, rien, panne ; captures à regarder (`SHOTS=…`).

## Gestes de Julien

Aucun pour la carte. Pour voir les pannes de l'extension : appliquer la migration 070 (déjà dans ses gestes). Pour que le
compteur couvre les codes d'inscription : rien de possible côté VRM (Supabase les envoie lui-même).
