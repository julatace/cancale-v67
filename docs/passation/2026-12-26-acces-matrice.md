# 26 déc. 2026 — Qui a le droit à quoi (relecture indépendante, branche `claude/ro-acces`)

Ce tableau n'est pas recopié des textes : il est **lu en faisant tourner le vrai code** (serveur, app, extension) avec un faux
client dans chaque situation. `node scripts/audit-acces-matrice.cjs` le revérifie ; un seul écart le rend rouge.
`--tableau` l'imprime en entier, `--mutation` prouve que l'audit sait échouer (14 règles réaffaiblies, 14 vues).

**Oui** = ouvert · **Non** = fermé · **Compté** = dans la limite du Gratuit (5 republications et 10 messages aux favoris par mois,
2 offres acceptées seules par jour).

## 1. Ce que chaque offre ouvre

| | Gratuit | Essai 3 j | 9,99 Vinted | 9,99 eBay | 19,99 Vinted | 19,99 eBay | 24,99 |
|---|---|---|---|---|---|---|---|
| Republier, messages aux favoris, offres acceptées seules (Vinted) | Compté | comme l'offre essayée | Oui | Non | Oui | Non | Oui |
| Autres automatisations Vinted (baisse de prix…) | Non | comme l'offre | Oui | Non | Oui | Non | Oui |
| Négociation Vinted par paliers (contre-offre automatique ; à la main : toutes les offres) | Non | comme l’offre essayée | Non | Non | Oui | Non | Oui |
| Gestes faits à la main (Vinted) | Oui | comme l'offre | Oui | Non | Oui | Non | Oui |
| Bordereaux | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| Piloter l'extension à distance (Vinted) | Non | comme l'offre | Oui | Non | Oui | Non | Oui |
| App : ses ventes | Oui (détail, sans totaux) | comme l'offre | Non (dans l'extension) | Oui | Oui | Oui | Oui |
| Stock, totaux, compta, statistiques | Non | dès 19,99 | Non | Non | Oui | Oui | Oui |
| Relier un achat, numéros de VRM, filigrane, Kops / V-Tools / Souk | Non | dès 19,99 | Non | Non | Oui | Oui | Oui |
| eBay : annonces, ventes, offres | Non | si eBay choisi | Non | Oui | Non | Oui | Oui |
| eBay : automatisations, fiches acheteurs, analyses | Non | 19,99 eBay | Non | Non | Non | Oui | Oui |
| IA en ligne (quand elle sera ouverte) | Non | **Non** | 20 annonces, 0 réponse | 20 annonces, 0 réponse | 25 + 500 | 25 + 500 | 300 + 5 000 |
| Widget de l'iPhone | Non | comme l'offre | Non | Oui, sans les sommes | Oui | Oui | Oui |
| Leboncoin, Vestiaire | « Bientôt » | « Bientôt » | « Bientôt » | « Bientôt » | « Bientôt » | « Bientôt » | « Bientôt » |

Le propriétaire de l'installation a tout, toujours. « Relier un achat » est un geste de l'extension sur Vinted : sur une offre eBay,
il est fermé comme les autres gestes Vinted.

## 2. Ce qui se passe quand l'abonnement bouge

| Situation | Ce qu'il garde |
|---|---|
| Paiement refusé (impayé) | Tout pendant 14 jours, sauf l'IA en ligne ; au 15ᵉ jour : le Gratuit |
| Impayé puis payé | Tout revient aussitôt |
| Résilié, mais mois déjà payé | Tout jusqu'à la fin du mois payé |
| Expiré | Le Gratuit ; ce qui date d'avant la fin reste lisible |
| Passe à plus cher | Ouvert dès que la différence est payée ; refusé par la banque ⇒ rien ne s'ouvre |
| Passe à moins cher | Il garde son offre jusqu'à la fin de la période payée |
| Change de site (Vinted ⇄ eBay) | L'autre site s'ouvre, le premier se ferme ; pas deux fois en 30 jours |
| Le serveur n'arrive pas à lire son abonnement | Un geste : « réessaie » (rien ne part). L'écran : il reste comme il était |
| Prix Stripe que VRM ne reconnaît pas | Rien n'est coupé (il paie) ; l'IA en ligne reste fermée |

Vérifié aussi : un événement Stripe en double, en retard ou dans le désordre ne coupe pas un payeur et ne rouvre pas un abonnement
fini ; un plan écrit dans une demande n'ouvre rien ; les limites du Gratuit suivent le compte Vinted, pas seulement le compte VRM.

## 3. Ce qui était faux et qui est corrigé

1. **Un abonné eBay était traité comme un abonné Vinted dans l'app.** La réponse « mon abonnement » ne lisait pas le site payé : à
   9,99 € eBay l'app se fermait, à 9,99 et 19,99 € elle disait eBay hors de l'offre. Les gestes, eux, étaient justes. (`api/compte.js` `ligneDe`,
   `planServeur` `plateformeStripe`.)
2. **Deux messages de Stripe dans la même seconde** pouvaient se ranger à l'envers et couper quelqu'un qui venait de payer. VRM relit
   maintenant l'abonnement chez Stripe ; pas de réponse ⇒ rien n'est écrit, Stripe réessaie.
3. **Une montée payée ou un changement de site** n'ouvrait les gestes qu'à l'arrivée du message de Stripe. C'est immédiat.
4. **Un automatisme eBay allumé continuait** après un passage à une offre qui ne le comprend pas, et l'écran refusait de l'éteindre.
   Le passage de fond (baisses, offres, messages et évaluations automatiques) suit maintenant l'offre ; le réglage est gardé et reprend si
   l'offre revient. Ce qui retire une annonce vendue ailleurs n'est pas touché.
5. **Le widget et les bilans ne connaissaient pas l'essai** : un essai à 9,99 € Vinted ouvrait le widget, un essai à 19,99 € d'un abonné à
   9,99 € le laissait fermé.
6. **Une montée refusée par la banque** annulait en silence une descente déjà prévue ; le message le dit maintenant.
7. « À distance » : une offre eBay passait pour Vinted à l'entrée de la file. L'IA à 9,99 € : une phrase disait encore 10 annonces au lieu de 20.

Aucun prix, aucune offre, aucune limite n'a changé. L'extension n'a pas été modifiée.

## 4. À savoir

- **CLAUDE.md §3 « Sans abonnement »** (21 déc. : rien de réel lisible) est plus strict que ce que fait l'app depuis le 23 déc. : le Gratuit
  voit le détail de ses ventes et achats, sans les totaux (ligne « Offres »). Le tableau ci-dessus dit ce que fait le code.
- L'accès de la base est simulé d'après les migrations 006 et 068 ; la production n'a pas été consultée.
- Les migrations 076 et 080 ne sont pas appliquées. La 076 ne connaît pas l'essai « offre du dessus » : à compléter avant de l'appliquer.
