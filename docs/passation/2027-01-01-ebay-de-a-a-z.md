# eBay de A à Z : de l'inscription à la déclaration (1er janvier 2027)

Branche `claude/v24-ebay-compta`. Vendeur inventé, 15 commandes, particulier puis pro (`scripts/_vendeur-ebay-invente.cjs`).
Aucune donnée de production, extension pas touchée. « Marche » = contrôle vert rejoué aujourd'hui, sur un faux serveur aux formes d'eBay,
**jamais sur un vrai compte eBay**.

| étape | état | preuve |
|---|---|---|
| Inscription, offre, essai | marche | `inscription-parcours`, `audit-essai-trois-jours`, `audit-offres-routes` |
| Connexion, refus, retour, session finie | marche | `ebay-callback`, `audit-ebay-connexion`, `audit-ebay-sans-reconnexion` |
| Import des annonces et des ventes | marche | `ebay-import-reussite` |
| Publication | marche | `ebay-publication-complete` |
| Vente : en ligne, à envoyer, vendue | marche | `ebay-seul-parcours` (un rouge de navigation, plus bas) |
| Paiement, commande pas payée | marche | `ebay-paiements-fideles`, `audit-ebay-de-a-a-z` C2 |
| Bordereau, envoi, suivi, livraison | marche côté règles | `ebay-etiquette-verif`, `audit-ebay-livraison`, `audit-suivi-colis` ; écran `ebay-colis` rouge depuis avant |
| Retour, litige | pas prouvé à l'écran | routes vertes (`audit-ebay-route`) ; `ebay-apres-vente-*`, `ebay-litiges-24dec` rouges depuis avant |
| Remboursement total, annulation | marche : dans aucun total | `audit-ebay-de-a-a-z` C2 |
| Remboursement partiel | **corrigé** : à part dans son seul mois ; son montant n'est pas calculé | C1, D1, D2 |
| Frais et argent reçu | **corrigé** : frais retirés deux fois quand le dû est déjà net | A3, A5, G1 |
| Taxe collectée par eBay | **corrigé** : comptée en recette | A4 |
| CA au bon mois | **corrigé** : commandée le 31 décembre, payée le 2 janvier = janvier | A7, B1, B2, D3 |
| Devise étrangère | marche : à part et dite, jamais convertie | C1, `audit-ebay-devise` |
| Cotisations d'un vendeur sans Vinted | **corrigé** : « pas encore calculé » sans fin | banc `ebay-de-a-a-z` |
| Ventes pas comptées d'un mois passé | **corrigé** : « 580 € » sans rien dire ; maintenant « 3 ventes pas encore dedans » | banc, contrôle D |
| Cotisations prélevées par eBay (2027) | marche, sur une forme supposée | `urssaf-precompte`, `audit-urssaf-precompte` |
| Bénéfice | marche si le prix d'achat et la date de publication sont connus, sinon « — » | `argent-par-site` |
| Facture, registre, export | marche | `facture-pro`, `livre-registre`, `compta-export` |
| TVA | règles vertes, écran pas prouvé | `audit-tva-marge`, `audit-tva-clients` ; banc `tva-marge` rouge depuis avant |
| Seuils, DAC7 | **corrigé** : les ventes à part d'une année salissaient les autres | I1, I2, `dac7-comptes` |
| Déclaration de revenus | **corrigé** (même cause) : 2027 = 200 €, case 5KO, complet | I2, `audit-argent-choix` |

Chaque correction : rouge sur la base `20382aec`, vert après ; quatre mutations rouges (`audit-ebay-de-a-a-z --mutation`).

## À trancher par Julien
**Le port payé par l'acheteur.** VRM ne le compte pas dans le CA à déclarer. La fiche Urssaf PPN-FP-03 (article 267 du CGI) dit que le port
facturé au client est compris dans le CA, sauf débours stricts. Si elle s'applique à lui, VRM déclare trop peu. Rien n'a été changé.

## À faire au prochain train d'extension
L'extension garde l'ancienne copie des règles (`background.js`, `vrm-regles-achat.js`, `vrm-gestion-regles.js`) : elle peut afficher un autre
reçu que l'app. `audit-gestion-egalite` est **rouge sur cette branche pour cette raison** (vert avant) : refabriquer la copie, nouvelle version.

## Pas confirmé
Les pages urssaf, impots, service-public et eBay sont bloquées par le réseau d'ici : lecture d'extraits de recherche seulement.
- Confirmé par ces extraits : CA = montant encaissé, commissions comprises ; prélèvement par les plateformes au 1er janvier 2027 ;
  plafond 203 100 € ; TVA 85 000 / 93 500 € ; DAC7 30 ventes ou plus de 2 000 € ; taux 12,3 % + 0,1 % pour **2026**.
- Taux et seuils de TVA propres à **2027** : pas trouvés.
- Sens exact de `totalDueSeller` chez eBay (net ou brut de frais) : sources contradictoires. VRM conclut seulement si les comptes tombent juste à
  2 centimes ; sinon il garde l'ancienne lecture. Une vraie commande eBay le dira.
- Nom du champ du prélèvement dans l'API Finances d'eBay.
- Date : VRM prend le jour du paiement de l'acheteur, eBay prélève au versement. Les deux peuvent tomber dans deux mois différents.

## Bancs rouges avant ce travail, identiques sur la base
Repères périmés, réparés ici : `ebay-seul-parcours` (reste : l'onglet eBay se montre avant que le compte soit relié ; voulu ou non, à dire),
`argent-par-site` (la date de publication manquait au jeu).
Non triés : `ebay-argent-vente`, `ebay-apres-vente-ecran`, `ebay-apres-vente-journee`, `ebay-connexion-belle`, `ebay-colis`, `ebay-comptes`,
`international-ebay`, `suivi-urssaf` (1512), `facture-vente-pro`, `ebay-litiges-24dec`, `ebay-chiffres`, `frais-carte`, `declarer-guide` (1512, style),
`essentiel-leger`, `tva-marge`. Un rouge ancien peut cacher un vrai défaut : ces écrans ne sont pas prouvés.
