# 23 déc. — Extension « conseils » : meilleures heures, quoi republier d'abord, venir de Vintex/Bleam, aide (ext. 5.777.0)

Julien, 23 déc. : « Les 8 (Recommended) » — ce lot porte les idées 2, 3, 7 et 8 (les idées 1, 4, 5 et 6 —
programmer sur 30 jours, tout mettre en pause, annuler, actions groupées — sont celles de l'agent ext-gestes, 5.778.0).
Branche `claude/ext-conseils-23dec` (partie de `claude/ext-pratique-23dec`). Aucune migration. Aucune lecture Vinted en plus.

## Idée 2 — Les meilleures heures de republication, sur SES ventes
- Règle pure : `src/meilleureHeure/meilleureHeure.js` (`meilleureHeureCompte`, `meilleuresHeuresParCompte`, `grilleParis`,
  `prochainMomentParis`). Ventes PROUVÉES seulement (`liveStats.venduLignes`, Vinted, date de VENTE, jamais celle du
  versement), par compte, jour × heure **à l'heure de Paris** (le banc tourne en `TZ=Pacific/Auckland` pour le prouver).
  Une vente sans heure n'entre pas (elle est comptée à part, « sur N ventes datées à l'heure »). Seuil : **30 ventes**
  datées ; en dessous « Pas assez de ventes pour conclure · N ventes ; il en faut 30 ». Pas de pic net ⇒ « plat ».
  Aucune IA.
- L'app publie le résumé par compte dans la ligne `vrm_heures_vente` (`src/meilleureHeure/publier.js`,
  `useHeuresComptes` : seulement si la signature change, 1,5 s après le rendu d'Annonces, jamais au démarrage).
- Où on le voit : sous l'en-tête de CHAQUE compte dans « À republier en priorité » (`HeuresCompte.jsx`, « Pourquoi ? »
  donne la couverture) ; dans le panneau, sous « Programmer à … » de l'atelier Republier (capacité `heuresvente`,
  `heuresVenteCarte` lit `vrm_heures_vente`, cache 30 min) avec « Choisir le dim. 27 déc. à 18:00 » qui REMPLIT le champ
  — jamais imposé, rien ne part sans son « Programmer » + « Confirmer ».

## Idée 3 — Quoi republier d'abord
- `RepublierPriorite.jsx` : la liste triée garde sa raison par ligne ; **plus rien n'est coché d'avance**
  (`selectionParDefaut = () => new Set()`), « à confirmer » n'est jamais proposé (inchangé).
- `src/RepubProgramme.jsx` (ProgrammerRepub) n'est monté nulle part : non touché exprès.

## Idée 7 — Venir de Vintex ou Bleam
- Réglages → L'extension → « Venir de Vintex ou Bleam » (`src/venirDe/`). Fichier CSV/JSON (≤ 2 Mo) ou texte collé.
  Aucun format d'export public trouvé chez Vintex ni Bleam (vintex.app et friptadium.com injoignables d'ici, recherche
  sans résultat) : lecture **générique** par synonymes de colonnes (`COLONNES`, FR/EN), séparateur deviné.
- Prix mini : **seulement par IDENTIFIANT Vinted** (nombre ou lien `vinted.*/items/<id>`) d'une annonce LUE de ce compte ;
  titre seul ⇒ « pas reliée » listée ; identifiant absent des annonces lues ⇒ refusé ; annonces pas lues ⇒ rien
  (« pas su ») ; prix mini déjà posé ⇒ gardé sauf SON choix « Remplacer » ; prix mini au-dessus du prix ⇒ refusé.
- Messages types : variables traduites (`{username}`⇒`{pseudo}`, `{item}`⇒`{article}`, `{price}`⇒`{prix}`), variable
  inconnue ⇒ refusé, ajoutés aux siens (8 au plus), jamais remplacés.
- Rythme : copie des bornes de `RA_CADENCE_BORNES` ; hors bornes ⇒ refusé et dit en mots (jamais rogné) ; « Garder le
  mien » par défaut ; plus vite que l'actuel ⇒ confirmation.
- Aperçu d'abord, rien n'est écrit avant « Importer » ; écriture par comparer-et-échanger sur `vrm_reglages_auto` ;
  lecture ratée ⇒ rien n'est écrit (`src/venirDe/ecrire.js`).

## Idée 8 — Aide dans le panneau et dans l'app
- 13 questions écrites depuis le CODE (`src/aideExtension/aide.js`) : arrêt (paliers 15/30/60/120/240 min, oubli 6 h),
  captcha (prudence 24 h, 20 actions/h), ralentir (403/429), plafonds (50/h, favoris 15/h, jour 200 « Discrétion »),
  compte de l'onglet, Republier, programmée « Pas partie », meilleures heures, favoris (20–60 s), offres, baisse,
  « — », importer. Recherche sans accents. `REPONSE_SOUS_HEURES = 24` (« Réponse sous 24 h », une constante).
- Discord : `DISCORD_AIDE` dans `src/contact.js` est VIDE ⇒ aucun lien affiché (`discordLien()` n'accepte que
  discord.gg / discord.com en https). Le remplir suffit.
- App : Réglages → Aide → « Aide de l'extension » (tr(), 5 langues). Panneau : Paramètres → L'extension → « Aide »
  (capacité `aidepanneau`) ; le bloc `<aide-extension-donnees>` de `vrm-ui.js` est REFABRIQUÉ par
  `node scripts/audit-ext-conseils.cjs --recopie` (jamais à la main) ; textes du panneau en français.

## Preuves
- `scripts/audit-ext-conseils.cjs` (42 verts ; `--prouve` : 16 mutations toutes rouges ; rouge sur l'arbre a8ac365b02).
- Bancs : `republier-priorite` (heures par compte, rien coché ; les 4 rouges « segment À republier » et « Aujourd'hui »
  sont d'avant ce lot, la page du banc n'existait pas sur la base), `repub-programmee` (meilleures heures + Aide du
  panneau, 72 verts), `ext-conseils` (Venir de + Aide, 56 verts) — 390 et 1512, clair et sombre, captures regardées.
- audit-traduction, -parametres, -icones (`livre`, `entrer` ajoutées), -boutons, -quoi-de-neuf, -coherence,
  -extension-zip, -demarrage, -poids-demarrage (1590 Ko), -fonctions-api : verts. `vite build` vert.

## Geste de Julien
- Aucun. Facultatif : coller l'adresse d'invitation Discord dans `DISCORD_AIDE` (`src/contact.js`).
