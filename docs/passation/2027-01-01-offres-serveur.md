# 1er janv. 2027 — Chaque route du serveur, offre par offre (lot `claude/v21-offres-serveur`)

Julien : « rien ne doit être laissé au hasard et tout doit être bien classé dans les abonnements. » La règle reste `api/_lib/plan-regle.js` ;
aucun prix, offre ni quota n'a changé, aucune migration, aucune donnée de production lue ni écrite.

Preuve : `node scripts/audit-offres-routes.cjs` (`--tableau`, `--mutation`) EXÉCUTE les vraies routes dans 15 situations × 2 mondes (abonnement exigé
ou pas). Les gestes, l'accès eBay et l'IA : `audit-acces-matrice.cjs`. Une route neuve sans offre écrite rend l'audit rouge.

**Oui** = ouvert · **Non** = refusé par le serveur. Essai = comme l'offre essayée. Résilié, impayé de plus de 14 jours, essai fini = comme le
Gratuit. Impayé de moins de 14 jours = son offre (sauf l'IA). Ancien abonné et propriétaire = tout. **Abonnement pas exigé = tout le monde a tout**
(sauf l'IA en ligne, qui suit l'offre payée).

## Corrigé ici
| Ce qui n'allait pas | Maintenant |
|---|---|
| **Le N° donné dès la capture était refusé à TOUT LE MONDE** (Pro et Elite compris) tant que l'abonnement n'est pas exigé, et aux anciens abonnés | ouvert, comme dans l'app |
| « Partager le stock avec un aidant » s'ouvrait à 9,99 € | Pro et Elite ; un lien déjà créé se coupe toujours |
| Le rappel URSSAF et la CFE (avec la somme à déclarer) partait à 9,99 € ; l'échéance URSSAF était aussi dans le calendrier | Pro et Elite ; colis et rappels posés restent |
| Widget iPhone à 9,99 € eBay : le solde et « à venir » sortaient en clair | fermés, comme les autres sommes |
| Lien du comptable : créé sans abonnement ; impossible à couper à 9,99 € | créer = Pro et Elite ; couper = toujours |
| « Combien tu l'avais payé ? » envoyé à 9,99 € (écran fermé) | Pro et Elite |
| eBay à 9,99 € : le bénéfice de chaque promotion | Pro et Elite (403 « offre-compta ») |
| eBay : les alertes d'achat tournaient encore sans abonnement ou sans eBay dans l'offre | elles suivent l'accès et l'offre |
| « Mettre mes articles Vinted sur eBay » continuait après une descente d'Elite à Pro | se tait, et le journal dit « Elite seulement » |
| L'IA qui lit les e-mails (éteinte aujourd'hui) se serait ouverte à 9,99 € | Pro et Elite |
| « Achat via Kops » sur un e-mail à 9,99 € (restes d'une ancienne offre) | retiré de la réponse |
| E-mails d'essai de l'offre à 9,99 € : la somme vendue | le nombre de ventes, sans la somme |

## Le tableau
| Fonction | Gratuit | Starter Vinted | Starter eBay | Pro | Elite | Où c'est tenu | Verdict |
|---|---|---|---|---|---|---|---|
| Republier, favoris, offres acceptées seules | compté | Oui | Non | Oui (Vinted) | Oui | `mode=permis`, `mode=favoris` (`decisionGeste`) | juste |
| Autres automatisations Vinted | Non | Oui | Non | Oui (Vinted) | Oui | `mode=permis` | juste |
| Contre-offre automatique par paliers | Non | Non | Non | Oui (Vinted) | Oui | `mode=permis`, sorte `negocier` | juste |
| Gestes à la main (Vinted) | Oui | Oui | Non | Oui (Vinted) | Oui | `mode=permis` | juste |
| Bordereaux | Oui | Oui | Oui | Oui | Oui | `mode=permis`, `lignes-geste` | juste |
| Relier un achat, filigrane, Kops et Souk | Non | Non | Non | Oui | Oui | `mode=permis`, `lignes-tiers` | juste |
| N° VRM dès la capture | Non | Non | Non | Oui | Oui | `mode=numeroter` | corrigé |
| À distance | Non | Oui | Non | Oui (Vinted) | Oui | `lignes-geste`, `commande-etat` | juste |
| Réglages des automatismes | Oui | depuis l'extension | Oui | Oui | Oui | `mode=automatismes` | juste |
| Porte-monnaie, relevés, avis laissés | Non | Non | Non | Oui | Oui | `lignes-geste` (`fluxHorsOffre`), migrations 076/082 | juste ; en base : à vérifier |
| Lecture en tâche de fond | fenêtre de 10 min | Oui | — | Oui | Oui | `lecture-ponctuelle`, `lignes-geste` | juste |
| Stock partagé (aidant) | Non | Non | Non | Oui | Oui | `mode=aidant` | corrigé |
| Lien du comptable | Non | Non | Non | Oui | Oui | `mode=comptable` | corrigé |
| Calendrier : colis, retraits, rappels | Non | Oui | Oui | Oui | Oui | `mode=agenda` | juste |
| Calendrier et notification : URSSAF, CFE | Non | Non | Non | Oui | Oui | `mode=agenda`, `ship-reminders` | corrigé |
| Bilans (semaine, mois), seuils | Non | Non | Non | Oui | Oui | `ship-reminders` (`comptaFermee`) | juste |
| Facture neuve (Vinted, autres sites, automatique) | Non | Non | Non | Oui | Oui | `facture-pro`, `facture-autre`, `factures-auto` | juste |
| Facture déjà émise (relire, renvoyer, annuler) | Non | Oui | Oui | Oui | Oui | décision du 27 déc. | juste |
| Widget : colis | Non | Non | Oui | Oui | Oui | `api/widget.js` | juste |
| Widget : sommes, solde, à venir | Non | Non | Non | Oui | Oui | `CHAMPS_CALCULS_WIDGET` | corrigé |
| E-mails reliés et triés (extension) | Non | Oui | Oui | Oui | Oui | `email-rattacher` (`droitsEmails`) | juste |
| E-mails : N° VRM, achat Kops | Non | Non | Non | Oui | Oui | `emails-offre.js` | corrigé pour Kops |
| IA qui lit les e-mails (éteinte) | Non | Non | Non | Oui, payé | Oui, payé | `email-ia-secours.js` | corrigé |
| IA en ligne : annonces | Non | 10 par mois, payé | 10 par mois, payé | 25, payé | 300, payé | `api/ai.js` (`droitsIa`) | juste |
| IA en ligne : réponses, favoris | Non | Non | Non | Oui, payé | Oui, payé | `api/ai.js` | juste |
| eBay : annonces, ventes, offres, messages, étiquettes | Non | Non | Oui | Oui (eBay) | Oui | `api/ebay.js` (`decisionEbayPlan`) | juste |
| eBay : automatismes, retours acceptés seuls | Non | Non | Non | Oui (eBay) | Oui | `api/ebay.js`, `moteurEbayOuvert` | juste |
| eBay : fiches acheteurs (CRM) | Non | Non | Non | Oui (eBay) | Oui | `api/ebay.js` | juste |
| eBay : statistiques, courbe, sommes de la pub | Non | Non | Non | Oui (eBay) | Oui | `api/ebay.js` | juste |
| eBay : bénéfice des promotions | Non | Non | Non | Oui (eBay) | Oui | `api/ebay.js` | corrigé |
| eBay : solde et virements (montants d'eBay) | Non | vente déjà faite | Oui | Oui | Oui | décision écrite dans `ebay-gerer.js` | juste |
| eBay : trafic, « pourquoi ça ne vend pas » | Non | Non | Oui | Oui (eBay) | Oui | aucune ligne | **à trancher** |
| eBay : recherches et alertes d'achat | Non | Non | Oui | Oui (eBay) | Oui | `api/ebay.js`, `ship-reminders` | corrigé |
| eBay : annonces « Prévues » | Non | Non | Oui | Oui (eBay) | Oui | `actionEbayServeur` | juste |
| Articles Vinted mis sur eBay | Non | Non | Non | Non | Oui | `autoregler`, `deuxSitesOuverts` | corrigé |
| Vendu ailleurs ⇒ retiré d'eBay | Non | Oui | Oui | Oui | Oui | l'accès seul (sécurité, 26 déc.) | juste |
| Brancher Claude : colis, en ligne, messages | Non | Non | Oui | Oui | Oui | `ship-reminders?moment=mcp` | juste |
| Brancher Claude : ventes, argent, favoris | Non | Non | Non | Oui | Oui | `droitsDeRegle` | juste |
| Notifications (ventes, colis, retraits, extension) | Non | Oui | Oui | Oui | Oui | `push.js` (`accesVendeur`) | juste |
| « Combien tu l'avais payé ? » | Non | Non | Non | Oui | Oui | `prix-achat-demande.js` | corrigé |
| Suivi des colis chez le transporteur | Non | Oui | Oui | Oui | Oui | `api/relais.js` | juste |
| Catalogue privé (lien d'articles) | lien fermé | Oui | Oui | Oui | Oui | l'accès seul | **à trancher** |
| Communauté, groupes | Non | Oui | Oui | Oui | Oui | fonctions SQL (`vrm_acces_pour`) | **à trancher** |
| Organisation, équipe | Non | Oui | Oui | Oui | Oui | `mode=operations`, 016 | **à trancher** (pas ouvert) |
| Super PDP : envoyer une facture déjà faite | Non | Oui | Oui | Oui | Oui | l'accès seul | **à trancher** |
| Lien d'aide 24 h (ses colis seulement) | Non | Oui | Oui | Oui | Oui | l'accès seul | juste |
| Photos dans le nuage (Studio) | Non | Oui | Oui | Oui | Oui | SQL 078/087 (`vrm_acces_ok`) | **à trancher** |
| Parrainage, affiliation, aide, avis, compte, RGPD | Oui | Oui | Oui | Oui | Oui | sa session | juste |
| Administration, banc de l'IA, alertes | propriétaire | — | — | — | — | propriétaire seul | juste |

## À trancher par Julien
Le tableau dit l'état actuel. Aucune décision écrite ne dit à partir de quelle offre :
1. **eBay, trafic et « pourquoi ça ne vend pas » à 9,99 €.** Les statistiques eBay sont à 19,99 €, ces deux écrans montrent les mêmes vues. Conseil : Pro.
2. **Catalogue privé, communauté, photos dans le nuage.** À 9,99 € Vinted leurs écrans sont fermés dans l'app, le serveur accepterait encore. Conseil : les ranger
   dans Pro, la communauté pouvant rester ouverte à tous les abonnés.
3. **Super PDP.** Conseil : Pro, avec les factures ; relire le statut d'une facture déjà envoyée resterait permis.
4. **eBay relu en fond** pour un abonné Pro Vinted qui a gardé un compte eBay relié. Conseil : le laisser, ses ventes eBay déjà faites doivent rester suivies.

## Pas vérifié
- La base de production et ses migrations (076 et 082 : les flux de compta sautés en base).
- `app_data` se lit directement par l'app (RLS) : à 9,99 € Vinted, les données restent lisibles par qui appelle la base avec sa propre session. Ce sont
  SES données ; les fermer demande une migration. Déjà dit le 24 déc.
- Les quelque 170 actions eBay ne sont pas jouées une par une : leurs portes le sont (geste, automatisme, CRM, analyses, promotion). Les autres lignes sont lues dans le code.
- Aucun appel réel à eBay, Vinted ou Stripe.
