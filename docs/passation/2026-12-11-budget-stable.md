# 11 déc. 2026 · budget-stable : chaque écran n'emporte que SON français

Branche `claude/budget-stable`. Elle fait suite à `claude/demarrage-leger` (PR #1954) : elle contient les mêmes coupes, puis ce qui suit.

## La mesure honnête (stable), mode lourd (`VITESSE_CPU=2`)

`VITESSE_HONNETE=1 node scripts/bancs/budget-vitesse.cjs` retient le script du service worker pendant la 1re ouverture. La page charge alors elle-même tout ce qu'elle montre, et tout est compté. Le récit de la mesure est dans `2026-12-11-demarrage-leger.md`.

| étape | Ma journée | Ventes | Messages |
|---|---|---|---|
| main (eb03edb) | 2 730 | — | 2 533 |
| + « Tout va bien ? » et Stock hors de Ma journée | 2 581 | | |
| + FacturePro hors de Ma journée | 2 500 | 2 576 | 2 435 |
| + chaque écran n'emporte que sa part du français (ce lot) | **2 256** | **2 330** | **2 185** |
| plafond actuel (jamais relevé) | 2 033 | 1 991 | 1 966 |

Ce sont des octets RETIRÉS, pas reclassés : `fr-reste` (253 Ko gz) n'est plus téléchargé à l'ouverture d'aucun des 13 écrans jugés (banc `francais-filet`). La part du démarrage (dans App) ne change pas.

L'ancienne mesure (celle de la CI) ne bouge pas : en mode lourd, Ma journée est à 2 038–2 046 et Ventes à 1 994–2 003 sur 5 passages, exactement comme sur main. Elle ne compte que ce qui arrive avant le service worker (App, sa feuille de style, Comptabilite). Les coupes de ce lot portent sur ce qui arrive après. La mesure honnête reste donc **facultative** (`VITESSE_HONNETE=1`), et la CI garde l'ancienne tant que le code ne passe pas les plafonds actuels avec elle.

## Ce qui a changé (au build seulement ; le dépôt garde `fr.js` complet)

1. **Une part par entrée** (`scripts/_francais-differe.cjs` `parEntree`, `vite.config.js` `\0vrm-fr-part:`).
   - Chaque module chargé à la demande qui peut lire une clé du reste importe d'abord SA part : les clés que lui et ses imports statiques (hors démarrage) peuvent lire.
   - Avant, il importait le reste entier.
   - Le filet (`src/i18n/index.js`) reste armé : une clé que l'analyse n'aurait pas vue charge encore le reste entier.
2. **Une section emporte le français des modules qu'elle importe** (`_sections-differees.cjs` `francaisDesMorceaux`, nouveau paramètre `demarrage`).
   - La carte « Relancer les favoris » (`RelanceFavorisCarte.jsx`) partait avec une section de Comptabilite sans son français.
   - Ses 6 clés (`rf.*`) armaient le filet, qui téléchargeait les 253 Ko à l'ouverture de Ma journée.
3. **Les imports à la demande des sections sont des entrées** (`analyser(..., sources)`).
   - `RecusEmail.jsx`, demandé par une section, n'avait pas de part.
   - Sur Achats, ses clés `emails.*` passaient donc par le filet.

## Preuves

- **`scripts/bancs/francais-filet.cjs`** (nouveau). Sur 13 écrans à 390 px, avec la base au poids réel de `vitesse.cjs`, il vérifie deux choses :
  - aucune clé demandée au filet ;
  - aucun `fr-reste` téléchargé.
- **Résultats :**
  - ce lot : 27 verts ;
  - arbre d'avant (eb03edb, banc copié dedans) : rouge sur Ma journée, Ventes et Messages, `fr-reste` téléchargé ;
  - état intermédiaire sans le point 2 : rouge sur Ma journée (`rf.carte.vinted, rf.depuisPasLues, rf.ecrire, rf.offresPasLues, rf.plus, rf.note`) ;
  - état intermédiaire sans le point 3 : rouge sur Achats (`emails.tousComptesCes, emails.actualiserRecus, emails.aucunRecuAchat`).
- `audit-francais-differe` et `audit-sections-differees` sont verts.

## Ce qui reste pour passer sous les plafonds (Ma journée : −223 Ko)

- `nouveautes` (41 Ko gz) : `useQuoiDeNeuf` le charge au montage.
  - Le reporter ferait apparaître la carte « Quoi de neuf » après coup.
  - Il faudrait d'abord un petit index (identifiants, dates) qui dise s'il y a quelque chose à montrer.
- Les ~25 petites pièces (AccueilNouveaux 17, RetoursLitiges 16, Feuilles 15, EspaceEbay 14, AccueilReste 10…) chargées quand elles deviennent visibles.
- Le gros reste est App (982 Ko gz de JS), sa feuille de style (401, lot #1929) et Comptabilite (271). C'est aussi tout ce que compte l'ancienne mesure.
