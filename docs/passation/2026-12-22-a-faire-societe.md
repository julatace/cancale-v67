# À faire au passage en société (SAS ou SASU), décisions de Julien du 22 déc. 2026

Aujourd'hui, VRM est vendu sous la micro-entreprise de David Fournier (franchise de TVA, art. 293 B du CGI).
Julien prévoit de passer en SAS ou en SASU. Ce jour-là :

1. **Mentions légales et CGV** : remplacer l'identité dans `public/legal/editeur.js` (nom, forme, adresse, SIRET, RCS, TVA, directeur de la publication). Les 7 pages légales lisent ce seul fichier.
2. **Médiateur de la consommation** : le désigner (ex. CM2C, Medicys), le poser dans `editeur.js`, puis remettre `mediateur` dans `VRM_EDITEUR_OBLIGATOIRES`. Depuis le 22 déc., le médiateur ne ferme plus le paiement (décision de Julien, prévenu du risque d'amende) ; les CGV disent « en cours de désignation ».
3. **Stripe** : passer le compte au nom de la société. Le support Stripe peut copier les clients et leurs cartes vers le nouveau compte ; les abonnements y sont recréés sans que les clients ressaisissent leur carte. Prévenir les abonnés du changement de libellé sur leur relevé.
4. **Particuliers du Royaume-Uni** : ils sont bloqués au paiement depuis le 22 déc., parce que la TVA britannique est due dès le 1er abonné, sans seuil. Les ouvrir seulement après l'inscription à la TVA britannique (HMRC), avec un comptable. Les pros britanniques (n° de TVA) sont déjà acceptés.
5. **TVA** : sortie probable de la franchise 293 B selon le régime choisi, ce qui change la mention des factures, les prix TTC et l'OSS pour les particuliers de l'UE au-delà de 10 000 €/an. À voir avec le comptable avant de toucher aux prix.
