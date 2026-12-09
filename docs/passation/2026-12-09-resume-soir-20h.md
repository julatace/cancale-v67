# 9 déc. — Résumé du soir à 20 h : « Demain : 3 colis, 2 retraits » (lot `resume-soir-20h`)

Demande validée par Julien : UNE notification le soir à 20 h (heure de Paris) qui résume le lendemain,
seulement s'il y a quelque chose à faire. Branche `claude/resume-soir-20h` (`claude/resume-soir` existait
déjà : le lot AT du 10 nov.).

## Ce qui existait (vérifié avant de coder — rien n'est doublé)
Le résumé du soir (10 nov., lot AT ; 16 nov., `alerte-soir-colis`) : `api/ship-reminders.js?moment=soir`
(cron Vercel `/api/rappel-soir` 18:00 UTC + passage horaire GitHub `resume-soir-heure.yml` + relances
`relances-soir.yml`), catégorie `soir` (famille « Rappels », allumée par défaut comme toutes les familles),
mémo `soir_reminder_dedup` écrit AVANT l'envoi (une fois par soir et par vendeur), colis à déposer par la règle du
widget (`txsAExpedier`, limite LUE ; estimée = « vérifie »). Aucun cron, aucune fonction ajoutés (12 fonctions).

## Ce qui change
- **Heure** : sans heure choisie, **20 h heure de Paris, été comme hiver** (`HEURE_SOIR_DEFAUT`,
  `soirALHeure`, api/_lib/notif-textes.js). L'hiver le cron Vercel (19 h) attend ; le passage horaire (19:13 UTC)
  et les relances la servent. Avant : 19 h (16 nov.).
- **À retirer** = TOUS les colis à retirer (arrivée prouvée, aucune fin prouvée par aucune identité : la règle du
  rappel du matin, `rappelsRetraitDuJour` nouveau `jourCible: 'tous'`), plus seulement ceux au dernier jour demain.
- **Sonne seulement pour du neuf** : un colis à déposer pas encore dit (ou dont la limite LUE est demain), un colis
  arrivé au point depuis le dernier résumé (mémo `retraits` par n° de suivi), un dernier jour demain pas dit le
  matin, une offre Vestiaire qui expire. Rien de neuf ⇒ rien (« pratique, pas chiant »).
- **Quand elle part, elle compte TOUT** (les colis déjà dits compris) : jamais un total partiel présenté comme
  complet. Les N° ne sont redits que pour les colis neufs.
- **Texte** : titre « Demain : 3 colis, 2 retraits » (le format du 10 nov., gardé : `audit-vocabulaire-article` E2
  fige les exemples ; ce qui dépasse 40 caractères reste au corps), corps « … à déposer · … à retirer à <lieu> »,
  dans la langue du compte (fr/en/es/it/de, `texteSoir({ langue })`, `langueDuVendeur`) ; le français déjà validé
  est gardé pour une seule sorte.
- **Pas su ⇒ rien** : préférences illisibles ⇒ rien (avant : le cron gardait son défaut) ; retraits illisibles ⇒ ni
  nombre ni « 0 ».
- **Réglage** : Paramètres → Notifications → « Résumé du soir » : Auto (20 h) · 18–22 h · **Éteint**
  (`push_prefs.soirActif = false`, lu par `resumeSoirActif`). Allumé par défaut : c'est la règle des notifications
  existantes (toutes les familles `def: true`). Textes de la ligne par `tr()`.
- **Comptes** : un compte écarté des totaux garde ses colis à déposer — la règle de Colis (app `toShip` : « un colis à
  poster n'est pas une préférence d'affichage », widget) ; « comptes sélectionnés » vaut pour les totaux d'argent.
- Pas de lecture des publications `vrm_colis_aposter` / `vrm_colis_retirer` à 20 h : elles vivent 12 h et l'app peut
  ne pas avoir été ouverte ; on garde les copies serveur des mêmes règles (widget, rappel du matin).

## Preuves
- Banc `scripts/bancs/rappel-soir.cjs` (vraie route, fausse base cloisonnée à deux vendeurs, faux Web Push) : 66/66.
  Sur `origin/main` (git archive) : 18 rouges. Il ne rapportait plus un rouge déjà présent sur main (lecture GLOBALE
  de la sonde des captures, `SELECT_LIGNES` : ids, vendeurs, dates, aucune donnée) : exemptée nommément.
- Mutations (11, voir le rapport de la PR) : chacune rouge.
- `audit-notifs-redaction` 141/0, `audit-cibles-notif`, `audit-colis-heure` 41/0, `audit-fonctions-api`,
  `audit-notifs-belles`, `audit-traduction`, `audit-quoi-de-neuf` : verts.
- Rouges DÉJÀ sur `origin/main`, hors CI, pas ce lot : `colis-tous-sites` (3, attend « à poster »), `bilan-semaine` (17).

## Geste de Julien
Aucun.

## Suite (même jour)
- Un dernier jour demain déjà rappelé le matin reste COMPTÉ le soir, mais son « dernier jour » n'est pas redit
  (`veille` / `etat` dans `rappelDuSoir`) — `audit-rappels-paire` juge « une notification par colis et par jour »
  sur le mot « dernier » (le total des retraits le nomme désormais) ; son soir passe à 20 h 05.
- `audit-charge-rappels` joue ses passages du soir à 20 h 30 (Paris) du jour : il jugeait sinon deux silences.
- Rouges déjà sur `main`, pas de ce lot : `audit-sms-expediteurs` (M1–M3), `audit-compte-restreint` E7b.
