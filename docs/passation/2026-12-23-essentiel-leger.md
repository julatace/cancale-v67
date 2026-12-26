# 23 déc. 2026 — Essentiel léger (lot `claude/essentiel-leger-23dec`)

Décisions de Julien, relayées par le coordinateur. Le code fait foi ; ce fichier dit le pourquoi.

## La grille
- **Gratuit** : Vinted, quotas serveur (republications, favoris, offres auto). Les gestes FAITS À LA MAIN sont permis par le
  serveur (`decisionGeste` : `clic` permis). Restent nets : le détail (ventes, achats et codes de retrait, litiges, annonces), Messages et
  l'impression des bordereaux (`ECRANS_DETAIL_GRATUIT`).
- **Essentiel 9,99 €** (`extension`) : Vinted OU eBay au choix (eBay « Bientôt », `plateformes-ouvertes.js`), 5 comptes,
  toutes les automatisations sans limite (relances prédéfinies et évaluation de l'acheteur comprises, eBay aussi :
  `crmreglages`, `crmregler`, `crmpasser`), SON numéro sur ses bordereaux. Ne comprend pas : le Stock (écran fermé,
  `EcranStockFerme`), la numérotation VRM, les achats reliés, le filigrane, la compta, les statistiques, le CRM (fiches
  acheteurs) ni la lecture de Kops, V-Tools et Souk.
- **10 annonces IA offertes** à 9,99 € : `IA_EN_LIGNE.extension` (10 annonces, 0 réponse, budget 0,50 €, abonné PAYÉ, jamais
  pendant l'essai). Une annonce IA = une génération complète d'un article. Le même article (identité vérifiée) ne recompte pas
  jusqu'à 50 générations ; `brouillon:<id>`, que le serveur ne vérifie pas, regroupe 5 générations au plus.
  Une réponse IA à 9,99 € ⇒ 403 `reponses-hors-offre`. Aucune autre IA à 9,99 € (`iaPermise` reste fermée).
- **Tout VRM 19,99 €** (`pro`) : Vinted ou eBay au choix, tout. **Tout VRM 2 plateformes 24,99 €** (`illimite`) : Bientôt.
- **Essai** de 3 jours : 9,99 € et 19,99 € seulement (`PLANS_ESSAI`), même quand eBay ouvrira.
- Ancien `solo` : jamais bridé ; l'IA de Chrome lui reste ouverte, dans l'app et dans l'extension (5.796).

## Flux hors offre (Gratuit, 9,99 €)
Ces flux ne sont pas envoyés à VRM : `_billing`, `_releve_*`, `_forme_releve`, `_versement_*` et `_avis_laisses`.
- La règle : `FLUX_HORS_OFFRE` dans plan-regle.
- Le serveur refuse ces lignes dans `lignes-geste` (raison `flux-hors-offre`).
- L'extension 5.796 ne les envoie pas (`retirerFluxHorsOffre`, robot « Envoi sauté »).
- La migration **076** (ÉCRITE, PAS APPLIQUÉE) les saute en base (BEFORE ⇒ NULL).
- `_profile`, `_feedbacks` et `_membres` partent toujours : ils servent la règle avis, l'alerte avis négatif et la note de l'acheteur.

## « Où est mon numéro »
- SA règle (`vrm_numero_ecrit.motif`) : marques (le défaut), après SON préfixe, après le dernier tiret.
- Un aperçu sur ses annonces s'affiche AVANT « Utiliser cette règle ».
- Le bloc `<numero-ecrit-lecture>` est recopié dans l'extension.
- Le tampon lit le titre et la lecture de la description PAR item_id.
- Deux annonces présentes du même site sous un même N° écrit : rien n'est posé (`numerosAPoser`).

## Mesures (lecture seule, 23 déc.)
- `vrm_acces_pour` en production = la définition de la 068 : l'abonné à 9,99 € écrit directement. La 069 recollait la clause
  « Extension = aperçu » de la 063 : corrigée dans le fichier (069 pas appliquée en production).
- Plafonds d'écriture : la plus grosse ligne mesurée fait 756 Ko (2 073 ventes, ≈ 365 o par vente). Le Gratuit à 2 Mo tient
  ≈ 5 700 ventes. La 9,99 € écrit sous le plafond de la base (3 000/h, 16 Mo). Le compteur horaire n'a encore aucune ligne :
  le minorant mesuré est de 82 lignes distinctes écrites dans l'heure, tous comptes confondus. Rien n'a été relevé.

## Ancienne ligne « Offres » de CLAUDE.md §3 (déplacée telle quelle)
| **Offres** | ⚠️ **23 déc. (Julien : « Oui, 1 à 3 mois » ; prix gelé « Oui »)** : PAUSE de 1/2/3 mois, proposée en résiliant seulement (mensuel actif, ni essai ni impayé), après le mois payé, statut `en_pause` = sans abonnement, reprise seule, une par 6 mois ; « ton prix est gelé tant que tu restes abonné » (CGV v7, `vrm_plan`) — `2026-12-23-pause-prix-gele.md`. ⚠️⚠️ **23 déc., 14 h 27 (Julien : « c'est à partir de 19,99 la compta », « le détail, pas la somme », « ni les analyses »)** : totaux, analyses, compta dès 19,99 € (`OFFRE_MINIMALE.compta`) ; 9,99 € = automatismes + détail ; gratuit et 9,99 € : sommes, stats, analyses au faux gabarit, bots (Kops, V-Tools, Souk) vers 19,99 € (`2026-12-23-achats-sans-kops.md`). **23 déc. (« oui crm et Kops pour les 19,99… »)** : CRM et Kops à 19,99 € et plus, 5 comptes Vinted à 9,99 € ; eBay « Bientôt » (24,99 € non payable). **22 déc. (Julien)** : **Gratuit** 1 compte Vinted, 5 republications + 10 favoris/MOIS, 2 offres/jour, annonces actuelles lues à l'ouverture, ni historique ni IA · **9,99 €** (`extension`) UNE plateforme (Vinted OU eBay, serveur), 5 comptes, automatisations illimitées SANS IA, ni CRM ni Kops · **19,99 €** (`pro`) une plateforme AVEC l'IA, CRM, Kops · **24,99 €** (`illimite`) Vinted ET eBay ; an 99,99/199,99/249,99 ; essai 3 j sur toutes, un par compte ; −30 % à vie aux 20 premiers, −10 % 21e–100e, jamais cumulés ; le SERVEUR décide (`mode=permis`) — `2026-12-22-gratuits-legers.md`. |

## 24 déc. · banc `offre-999-parcours` remis au vert (109 verts, 21/21 mutations)
- Faux défauts : R8, places, R9 tombaient parce que le Stripe du banc n'avait pas de calendrier (`subscription_schedules`). Or depuis le 23 déc., une descente part à la fin de la période (décision de Julien). Le banc les simule maintenant et joue la bascule (`X.finDePeriode`).
- Vrai défaut 1 : à 9,99 €, la route permettait encore « relier un achat » (sorte `achat`). C'est refusé maintenant (`plan-regle.js` `decisionGeste`, raison `plan`), avec la phrase « Ce geste est dans Tout VRM (19,99 €) ». Avant, elle disait « fait partie des offres payantes » à quelqu'un qui paie déjà.
- Vrai défaut 2 : la CGV, article « IA en ligne », disait que l'IA n'était pas comprise « dans l'offre à 9,99 € ». Cela contredisait l'article Essentiel et ses 10 annonces offertes. La phrase est corrigée ; la version des CGV n'a pas bougé.
- Les attentes de l'ancienne grille sont réécrites en citant les décisions du 23 déc. : filigrane, N° VRM, achats reliés, compta, 10 annonces IA (0/10), descente à la fin de la période, tableau, CGV.
