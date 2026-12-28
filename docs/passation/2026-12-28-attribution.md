# 28 déc. — Chiffres d'activité : une règle par notion (lot attribution)

Julien : « bien faire les distinctions entre chaque chiffre, hyper cohérent : messages aux favoris, républications,
délais avant la vente, ventes générées par les messages aux favoris envoyés par VRM ».

## Les règles (après)

| notion | règle | propriétaire | copies |
|---|---|---|---|
| Message envoyé | relu « parti » chez Vinted (un message pas vu n'est jamais compté ; un « à vérifier » relu parti entre à l'heure de son envoi) | extension `noterEnvoiFavori` | — |
| Vente obtenue par un message aux favoris | même n° d'annonce, vente PROUVÉE, même n° d'acheteur que le destinataire, après le message, ≤ 14 j (`FV_JOURS`) ; acheteur pas lu d'un côté ⇒ « à vérifier » (« au moins »), jamais compté | `src/favorisVentes.js` | `background.js` (bloc recopié), `statsVendeur.js`, `bilanSemaine.js` (`BS_JOURS`), `favorisParcours.js`, `favorisPerso.js` (`FP_VENDU_JOURS`), `api/_lib/usage-pilotage.js` (`FENETRE_VENTE_JOURS = FV_JOURS`) |
| Délai message → vente | médiane (≥ 3 cas), n dit | `favorisVentes.js` | — |
| Délai avant la vente | vente prouvée − mise en ligne de l'annonce ACTUELLE (après une republication : la republication), médiane ≥ 3, k sur n | `statsVentes.js` `delaisPar` | « Ce qui se vend » (App.jsx), Stats.jsx, Mes chiffres |
| Délai depuis la 1re mise en ligne | la chaîne des republications de VRM remontée par identité | `statsVendeur.js` `delaiDepuisPremiere` | Mes chiffres (à côté) |
| Republiée | la nouvelle annonce RELUE en ligne (lue dans un dressing) ou vendue ; sinon « à relire » | `statsAutomatismes.js` | — |

## Ce qui était faux (avant)

- Statistiques › Pilotage montrait deux règles sur la même carte : « Vendues ensuite » / « Taux de vente » (la même
  annonce, n'importe quel acheteur) à côté de « Ventes obtenues » (règle stricte). Retiré, un seul chiffre.
- `fvEnvoiDeVente` n'exigeait l'acheteur que s'il était lu des deux côtés : une vente sans acheteur lu était attribuée.
- Historique des envois : aucune fenêtre. Versions du message (extension) : la même annonce, n'importe qui.
- Pilotage serveur : 30 jours, la même annonce, n'importe qui.
- Extension : `fpVentesDatees` ne lisait pas l'acheteur ; un message dont l'envoi n'était pas vu était compté envoyé.
- Délai avant la vente : « Temps moyen de vente » (moyenne) en tête de « Ce qui se vend » ; moyenne en second sur Stats
  et Mes chiffres.
- Republications comptées à l'acceptation par Vinted, jamais relues.

Sur le jeu de l'audit, le code d'avant donnait 5 ventes obtenues (Pilotage), 7 (serveur), 6 (versions) pour 3 vraies.

## Preuve

`node scripts/audit-attribution-activite.cjs` (25 contrôles, `--prouve` : 12 mutations rouges ; rouge sur b4d1de29f6).
Plus `audit-favoris-ventes`, `audit-journee-stats`, `audit-stats-vendeur`, `audit-bilan-partage`,
`audit-favoris-classement`, `audit-favoris-perso`, `audit-stats-automatismes` (`repub_pas_relue`),
`scripts/tests/usage-pilotage.test.mjs`.

## Décision pour Julien

La fenêtre de 14 jours (existante, `FV_JOURS`) vaut maintenant partout, serveur compris (30 j avant).
