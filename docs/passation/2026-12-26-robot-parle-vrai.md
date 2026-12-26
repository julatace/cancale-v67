# Le robot ne parle que s'il a raison — 26 décembre 2026 (`robot-parle-vrai`)

Branche `claude/ro-robot`, partie de `claude/refonte-ordi-26dec`. Version de l'extension et zips : à poser par le train (rien monté ici).

Julien, par écrit : « le robot parle toujours, j'espère il dit pas de la merde ou des fausses annonces ? Parce qu'il dit beaucoup
de la merde quand même, le petit robot. » Les audits du robot étaient verts : ils jugeaient chaque règle sur des données choisies
pour elle. On l'a donc fait parler sur une copie de vraies lectures (hors du dépôt), à trois horloges : le jour même, 2 jours et
40 jours plus tard. Le code qui l'écoute n'est pas versionné (il lit des données réelles) ; les défauts entendus sont rejoués avec
des données inventées par `scripts/audit-robot-parle-vrai.cjs`.

## Ce qu'il peut dire (inventaire)
| voix | où | maintenant |
|---|---|---|
| île du robot qui guide | `src/robot/guide.js`, `anomalies.js`, `Intelligence.jsx` | anomalies à geste ; « Kops / VTools / pro / 1er compte » la 1re semaine seulement |
| notifications du conseiller | `src/conseils/*`, `src/ebay/conseils.js` | UNE, la plus pressée, si `utile` |
| conseil du jour, bilan du lundi | `src/robot/conseils/*`, `ZoneRobot.jsx` | inchangés (zone fixe, rien de poussé) ; jamais un sujet déjà dit |
| « Demander au robot » | `DemanderRobot.jsx` | + « Ce que je vois » : tout ce que ses règles trouvent vrai, dit ou pas |
| vente : fête, bulle « vente lue », île « capté » | `FeteVente.jsx`, `VenteLue.jsx`, `CapteNotif.jsx` | une vente = une annonce (par transaction), née il y a moins de 48 h |
| robot de la page (extension) | `vrm-capte.js`, `robotLu`, `annoncerCapteUn` | vente, argent reçu, annulation, offre, colis arrivé, bordereau, code, personne intéressée |
| journal du robot, « Maintenant » | `src/robotJournal.js`, `RobotMaintenant.jsx` | tout y reste ; à voix haute : un geste attendu, ou ce que VRM a fait seul |
| favoris, publication, retours d'action | `vrm-capte.js` | inchangés (son geste ou sa question) |

## La porte
`src/robot/parole.js` (app) et `<robot-changements-regle>` de `src/robotChangements.js` (app = extension) : il ne parle de
lui-même que si la lecture est entière et fraîche, le fait prouvé par identité, utile (`geste` ou `evenement`), pas déjà dit
(identité, et un SUJET par jour toutes voix confondues), le chiffre celui de l'écran. Deux messages par jour au plus dans l'app.

## Ce qui était faux (et la mesure)
- **Langue** : l'état d'une commande était comparé mot à mot. La même liste relue en anglais ⇒ « 124 ventes mises à jour ». Une
  étape (`rcEtape`) est comparée désormais.
- **« Nouvelle vente »** : tout ce que VRM n'avait pas encore lu. Un compte rouvert après 40 jours annonçait des dizaines de
  « nouvelles ventes » (168 en tout, 92 déjà terminées, 16 annulées) — au robot, à l'île et au téléphone. 48 h maintenant.
- **Annulées fêtées** : « 1 nouvel achat » déjà remboursé, « 1 nouvelle vente » annulée.
- **« Tout est à jour »** après la lecture d'UNE liste d'UN compte. Retiré.
- **« Lu : 176 annonces (+—) »** au point de départ et à chaque changement de compte. Retiré.
- **« 9 comptes reliés, VRM lit 9 comptes »** quand 8 n'étaient plus lus. Texte corrigé, plus poussé.
- **« X n'est plus lu »** pour chaque compte pas ouvert depuis 24 h, à chaque fois (deux par jour). Un seul message, si plus AUCUN
  compte n'est lu depuis 48 h.
- **« Tu n'as jamais ouvert Republier / Favoris »** : seuls certains onglets sont comptés. Phrase corrigée.
- **« N colis au point depuis trop longtemps »** d'après une liste vieille de 40 jours. La liste doit être du jour.
- **« Encore en ligne ailleurs »** d'après une lecture du site de plus de 3 jours : plus poussé (lisible).
- **« {marque} partent en moins d'un jour »** : une annonce republiée porte sa dernière date. Délai « pas su » pour elles.

## Ce qui reste
- Les annonces captées de Vinted n'ont pas de date de création (`created_at_ts` absent) : « nouvelle annonce » n'est jamais dite.
- L'extension installée (5.805) garde son ancienne voix sur les pages Vinted jusqu'à la version du train ; l'app filtre déjà
  ce qu'elle lui envoie.
