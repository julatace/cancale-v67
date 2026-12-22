# 22 déc. — « À retirer » : le lieu exact de chaque point, et « Itinéraire »

Branche `claude/retrait-lieu-exact-22dec` (créée depuis `claude/retraits-cartes-22dec`). Reprise d'un agent arrêté : son travail non
commité (date limite : source et écart e-mail/transporteur, 3 fichiers) a été gardé, puis terminé. Exemples inventés.

## Mesuré sur la vraie base (lecture seule, comptes par forme, aucune valeur recopiée)
Colis « à retirer » rangés depuis les e-mails (`email_track_*`, disponibles, entrants) :

| transporteur | lignes | lieu lu | avec code postal | avec rue | horaires | date limite |
|---|---|---|---|---|---|---|
| Mondial Relay | 117 | 111 | 98 | 42 | 0 | 95 |
| Vinted (e-mail sans transporteur, « autre ») | 91 | 91 | 91 | 42 | 0 | 0 |
| Chronopost | 35 | 27 | 25 | 8 | 21 | 32 |
| Vinted Go | 34 | 33 | 1 | 29 | 5 | 14 |
| Relais Colis, La Poste / Colissimo, DPD | 0 | — | — | — | — | — |

Suivi transporteur (`transp_*`) : Mondial Relay ne donne aucun lieu ni date (119 lignes) ; Chronopost donne le commerce, le code
postal et la ville (33/39), jamais la rue ; Vinted Go donne la rue (14) ou la ville (18) et l'identifiant du point (18), une date
sûre une fois. Aucun horaire n'est lu chez un transporteur. Relais Colis, La Poste et DPD : aucune ligne, rien à mesurer.

## Ce qui change
- `fusionTransporteur` (api/_lib/suivi-colis.js) : le POINT du transporteur, lu APRÈS le dernier e-mail du même n°, gagne quand les
  codes postaux diffèrent ; plus ancien, l'e-mail garde le sien ; l'écart est gardé dans les deux cas (`lieuEcart`), et `lieuSource`.
  Même règle pour la date limite sûre (`limiteEcart`, `limiteSource`, repris de l'agent) ; « vers le » ne remplace rien.
- `src/colis/lieuExact.js` (pur) : nom du commerce ou du casier, rue, code postal + ville, horaires LUS (heure de Paris), source
  (transporteur · e-mail · Vinted), écarts, lien « Itinéraire » (Plans / Google Maps, sans clé ; jamais sur un nom seul).
- AchatsV3 : `LieuDuPoint` sous l'en-tête « Ville · Commerce » de chaque point (téléphone et ordinateur) ; « Adresse pas lue »,
  « Horaires pas lus » dits ; l'écart : « L'e-mail dit …, le transporteur dit … Gardé : … ».
- Le rappel de la veille existait (13 nov., `rappelsRetraitDuJour`) : il suit maintenant la date du transporteur quand elle gagne.

## ⚠️ À trancher par Julien : l'Itinéraire
Le 19 déc. Julien avait dit « pas un lien vers l'itinéraire » (garde I1 de `audit-point-verifie`). La demande du 22 déc. le redemande
sur chaque carte de retrait : UNE exception, nommée (I1c), sur l'en-tête d'un point d'Achats seulement. S'il confirme le refus :
retirer la ligne `data-av-itineraire` de `LieuDuPoint` et le contrôle I1c.

## Preuves
- `node scripts/audit-retrait-lieu-exact.cjs` : 24 contrôles (règle serveur et rappel EXÉCUTÉS) ; `--prouve` 8/8 mutations rouges.
- `audit-point-verifie` 55/0, `audit-retraits-cartes` 15/0, `audit-traduction`, `audit-quoi-de-neuf` verts.
- Banc `scripts/bancs/retraits-cartes.cjs` (390 et 1512), captures regardées.
