# 1er déc. 2026 — Frais annexes (lot `claude/frais-annexes`) : DÉJÀ LIVRÉ pour l'essentiel, un manque mesuré

Demande validée par Julien : frais d'emballage (par vente ou forfait mensuel), boosts payés (lus si l'extension les voit,
sinon saisis), frais de plateforme lus ; le « bénéfice net » les intègre avec sa couverture ; jamais un frais inventé.

## Constat (code de `main` et base, lecture seule, 1er déc.)

| frais | où il est déjà |
|---|---|
| emballage **par vente** | champ « Emballage » de la vente (`coutsVente`, src/beneficePaire.js, 10 nov.) ; catalogue d'emballages à coût (`vrm_emballages`) |
| emballage **forfait par vente** | « Forfait » (`vrm_forfait_emballage`, src/ForfaitEmballage.jsx, 21 nov.), éteint par défaut, une saisie passe devant |
| emballage **mensuel** | Comptabilité › Dépenses, catégorie « Emballage » ou abonnement mensuel (`comptaChargesMois`), déduit du bénéfice net du mois (« + Dépense » en deux touchers) |
| boosts **saisis** | champ boost de la fiche ([11][0] du relevé) ; frais non confirmés ⇒ bénéfice « au plus » (src/vraiBenefice.js) |
| frais de plateforme **lus** | eBay `totalMarketplaceFee` (argent reçu), Vestiaire prix − versé (`fraisVc`), Vinted / Leboncoin : aucun au vendeur |
| bénéfice net + couverture | `vraiBenefice` (Statistiques › Gains, export comptable : la même règle), « 5 sur 7 », manques nommés |

## Le manque : les boosts LUS

Mesuré en base le 1er déc. (projections scalaires) : les 14 lignes `harvest_*_billing` portent **une seule** ligne de
facturation au total (un virement bancaire) — **aucun boost** ; `vinted_suivi_*.boostes` est vide sur les 7 comptes.
La forme d'une ligne de boost dans la facturation Vinted n'a donc **jamais été vue** : poser un montant « lu » sur une
fiche d'après un repérage par mots (`extractBoosts`) serait inventer (§2.3, brief §9). Rien n'a été codé.

## ÉTAT À LA REPRISE

Geste qui débloque : que Julien booste une annonce puis ouvre « Porte-monnaie › Historique » sur Vinted (l'extension
capte la facturation) ; une session mesure alors la forme (`select=data->payload->invoice_lines`) et pose le boost sur la
fiche de SON annonce (par `item_id`, jamais par titre), seulement si le champ est vide, jamais en écrasant une saisie.
