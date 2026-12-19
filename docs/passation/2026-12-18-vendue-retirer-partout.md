# 18 déc. — Vendu sur un site ⇒ « à retirer sur les autres », dès l'e-mail

Branche `claude/vendue-retirer-partout-18dec`. Aucune extension touchée (aucune version montée).

## La demande de Julien

> « Dès qu'un article est vendu sur un site, il faut le retirer sur les autres » — et recevoir une notification :
> « attention, j'ai remarqué que le N°125 est vendu (vu par e-mail) : va vérifier en rechargeant l'extension, et retire-le
> sur Leboncoin / eBay / Vestiaire ».

Cas réel : une vente Vinted arrivée SEULEMENT par e-mail (l'extension Orion ne l'avait pas captée) n'a déclenché ni
retrait ni alerte.

## Ce qui existait (mesuré dans le code le 18 déc.)

| chemin | vente lue par l'extension | vente reconnue par e-mail |
|---|---|---|
| liste « Retirée partout » (`vrm_retirer_partout`, l'extension met Leboncoin en pause, masque Vinted) | oui (l'app la publie) | **non** : l'app ne lit que les ventes captées |
| retrait eBay par le serveur (`retirerDEbayServeur`) | — | Vinted : seulement si SA transaction est captée ; Vestiaire : oui ; **Leboncoin / eBay : non** |
| notification « double vente » (`notifierDoubleVente`) | — | Vinted, Vestiaire : **seulement** si une annonce est PROUVÉE en ligne ailleurs ; Leboncoin « Mes annonces » lue il y a plus de 24 h ⇒ **silence** (le cas réel) ; ventes Leboncoin / eBay par e-mail : rien |
| notification « bilan » (`notifierRetraitsBilan`) | oui (une fois par N°) | non |

⚠️ **Trouvé en passant (pas corrigé ici)** : depuis la migration 058 (10 déc.), le navigateur ne lit plus aucune ligne
`ebay_tokens*`. Or l'app lit `ebay_tokens_vendu_direct` (vente eBay vue en secondes, 11 déc.) pour la joindre à ses
listes : elle n'y voit plus rien, en silence. À reprendre dans un lot eBay (copier la ligne sous un autre nom, comme
`vrm_vendu_email` ci-dessous).

## Ce qui change

Module pur `api/_lib/vendu-retirer.js` (serveur, app et banc exécutent les mêmes fonctions).

1. **UNE notification par vente** (famille « double vente », étiquette `vr-{site}-{N°}` : le bordereau et l'e-mail
   « vendu » d'une même vente, ou un rejeu, n'en font qu'une) — remplace l'ancienne alerte :
   « Vendu : N°125 · Air Max 90 » / « À retirer sur Leboncoin, eBay · vu par e-mail : ouvre Vinted pour confirmer ».
   - **à retirer** : annonce PROUVÉE en ligne (par identité : SKU `VRM-{n°}` traduit, référence VRM, lien posé, fiche) ;
   - **retiré d'eBay ✓** : le journal du retrait automatique (relu après le retrait du serveur) ;
   - **à vérifier sur Leboncoin** (NOUVEAU) : son annonce existe, en vente d'après la règle, mais « en ligne » n'est pas
     prouvé (lecture de plus de 24 h, jamais faite, partielle) — avant : le silence ; jamais « à retirer » ;
   - **vu par e-mail : ouvre Vinted pour confirmer** : la transaction n'est pas captée (vente pas prouvée).
   - Elle ouvre la feuille « Retirée partout » de CE N° (`cible=retirerpartout`). Texte dans les cinq langues (sorte
     `venduRetirer`, `api/_lib/notif-redaction.js`). Le N° est noté dans `vrm_retraits_bilans` : le bilan de
     l'extension ne redit pas la même vente.
2. **Les ventes Leboncoin et eBay SÛRES reconnues par e-mail** (expéditeur signé) : l'annonce vendue ⇒ son N° par
   identité (`numerosAnnonceLbc`, `numeroAnnonceEbay`) ⇒ retrait eBay du serveur (vente Leboncoin) et la notification.
3. **La ligne `vrm_vendu_email`** (écrite par le serveur) : la vente vue par e-mail et ses annonces ailleurs, par identité.
   L'app la joint à ses listes (`fusionnerVenduEmail`, Comptabilite.jsx) :
   - vente **PROUVÉE** (Vinted : sa transaction captée ⇒ annonce ⇒ fiche ⇒ le même N° que le titre ; Leboncoin / eBay :
     e-mail sûr) ⇒ `items` : le chemin existant agit (Leboncoin en pause, Vinted masquée, eBay par le serveur), avec
     toutes ses gardes ;
   - **vue par e-mail seulement** ⇒ `pasSurs`, raison `email` : RIEN d'automatique (l'extension ne lit que `items`) ; la
     feuille montre chaque annonce « Vente vue par e-mail » avec le pas à pas ;
   - vente que l'app a lue elle-même (`ventesLues`) ⇒ sa liste fait foi ; plus de 48 h ⇒ ignorée.
   - ⚠️ Pas le préfixe `ebay_tokens` (illisible au navigateur depuis 058).

Garde-fous inchangés : jamais de suppression Vinted, Leboncoin = pause, eBay = quantité 0 / fin selon la règle du 9 déc.,
Vestiaire = « à toi » ; plafonds de l'extension intacts (rien de neuf n'est cliqué).

## Limite assumée

Leboncoin n'est mis en pause qu'au prochain passage de l'app (c'est elle qui publie la liste que lit l'extension), comme
avant ; la notification, elle, part dès l'e-mail. Une vente Vinted jamais captée reste « vue par e-mail » : rien
d'automatique tant que l'extension ne l'a pas lue (ouvrir vinted.fr suffit).

## Preuves

- Banc `scripts/bancs/vendu-retirer-email.cjs` (EXÉCUTE la route `api/email-inbound.js`, puis la fusion de l'app, le moteur
  de l'extension `rpPlan` et le guide de la feuille) : 33 contrôles. `--mutation=prouve|lues|email|bilan|verifier|identite`
  : chacune rougit. Copié dans origin/main : rouge (module absent).
- `scripts/bancs/double-vente-push.cjs` mis à jour : « Leboncoin pas prouvé en ligne » ⇒ « à vérifier » (avant : rien) ;
  l'URL ouvre la feuille ; ses 4 mutations rougissent toujours.
- Captures 390 px sombre : banc `scripts/bancs/vendu-retirer-capture.cjs`.

## Geste de Julien

Aucun : rien à installer. Couper : Réglages → Notifications → « Double vente ».
