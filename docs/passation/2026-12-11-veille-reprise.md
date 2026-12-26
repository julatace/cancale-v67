# 11 déc. — La veille reprend à sa dernière lecture (bordereau reçu par e-mail « qui ne se met pas à jour »)

Julien : « J'ai reçu un bordereau par mail d'une vente que j'ai faite … ça ne se met pas à jour, je peux pas l'imprimer sur VRM. »

## Mesuré sur sa base (lecture seule)
- `email_bord_25090145006` écrit à 16:20 UTC (compte vendeurx_b, PDF + tampon, `meta` complet, transaction = la vente n° 250 lue dans `harvest_3900000011_orders_sold`, `needs_action`).
- Rien de masqué, rien de marqué imprimé pour cette transaction : la règle (`bordsParTransaction`, `expeditionsCalc`, `rangeeEnvoyer`) la rend imprimable dès que la liste des bordereaux est relue.
- Au passage : n° 280 et n° 300 sont marqués imprimés (10 et 4 déc.) — d'où « Imprimer 1 bordereau » (le n° 297).

## Cause
`creerVeille` (src/tempsReel.js) ne lisait que `maintenant − 10 min`. L'app de l'iPhone cachée plus longtemps : la prise Realtime gelée, la sonde du retour ne voyait plus la ligne, aucun `vrm:neuf` ⇒ Ventes gardait sa liste jusqu'à la relance.

## Correction
`borneSonde` : la sonde reprend à sa dernière lecture RÉUSSIE − 60 s (`MARGE_REPRISE_MS`), 24 h au plus (`REPRISE_MAX_MS`) ; une lecture ratée ne déplace rien. Une ligne déjà vue à la même version ne redit rien. Toutes les familles en profitent (ventes, achats, colis…), pas seulement les bordereaux.

## Preuve
`node --test scripts/tests/temps-reel.test.mjs` : 2 tests neufs, ROUGES sur le code d'avant, verts après (21/21 avec capte-en-direct).
Pas de `npm run build` ni de banc navigateur dans cette session (aucun `node_modules`, installation refusée par le réseau) : la CI les passe.
