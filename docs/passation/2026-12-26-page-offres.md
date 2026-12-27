# 26 déc. — La page « Offres » de l'extension (prix plancher, offre acceptée, négociation)

Demande écrite de Julien : « comment on applique la règle prix plancher, offre acceptée, etc. Accepter dès le prix… je veux que ça soit mis dans l'extension. »

## La règle, par offre VRM
- **9,99 €** : une offre au prix plancher ou au-dessus est acceptée, SON message (le même pour tous) part. En dessous : laissée (défaut) ou refusée avec son message. Ni palier, ni contre-offre automatique, ni IA. La contre-offre à la main reste ouverte.
- **19,99 € et 24,99 €** : un seul mode à la fois. « Négocier par paliers » (son exemple : 60 €, plancher 50 €, offre 40 € ⇒ 55 € proposés ; il revient à 50 € ⇒ accepté) ou « Accepter ou refuser ». L'IA écrit les mots, le code décide du prix. Éteint par défaut, essai d'abord (rien ne part).

## Où c'est
| quoi | où |
|---|---|
| la règle (seuils, décision, arrêts, filtre des textes) | `src/regleOffres.js`, `src/regleOffresReglage.js`, recopiés par `node scripts/audit-regle-offres.cjs --recopie` |
| la porte du serveur | sorte `negocier`, `OFFRE_MINIMALE.negociation` (`api/_lib/plan-regle.js`) ; l'IA : `droitsIa`. « Pas su » ne vaut pas oui |
| le fond | `offresPage` (lire, régler, aperçu, laisser), `jugerOffre`, `palierPourOffre`, `negociationPermise` (`background.js`) |
| la page | `vinted-sync-extension/vrm-offres.js`, un montage : `VRM_OFFRES.creer({ demander, rendre, gestes, etat, voirOffre })` ⇒ `{ html, lier }` ; clé de page `offres` |
| le réglage partagé avec l'app | `vrm_regle_prix` `{ v, choix, pct, bas, sous, at, par }` dans `vrm_reglages_auto` : le plus récent gagne |

## Défaut trouvé en chemin
À 9,99 €, une annonce n'a pas de N° donc pas de fiche : le prix plancher posé dans le panneau était rangé, mais aucun moteur ne le lisait. `planchersSansFiche` le rend lisible par identifiant d'annonce, sans créer de fiche.

## Preuves
`audit-regle-offres` (et `--mutation`), banc `ext-page-offres` (le vrai panneau répondu par le vrai fond), `audit-acces-matrice` (ligne « négocier par paliers »).
