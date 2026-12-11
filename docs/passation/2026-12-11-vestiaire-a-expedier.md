# 11 déc. 2026 · Vestiaire : la vente « à envoyer » et son bordereau — ext. 5.600.0

Branche `claude/vestiaire-a-expedier`. Julien, mot pour mot : « l'extension capte pas bien le statut à expédier des ventes
Vestiaire et les bordereaux ». Le même jour, il montre Ventes à l'ordinateur : une vente Vestiaire (un sac) apparaît tout en bas,
sous « Autres en cours · 1 », dans une rangée pauvre. Elle n'a ni photo, ni N°, ni date limite, ni bordereau. Elle est dite
« Pas su · Vendue ». Elle n'est pas dans « À envoyer » et le filtre des sites ne propose que « Vinted ».

## Mesure (lecture seule, FORMES et comptes seulement — aucune valeur réelle ici)

- `vc_ventes` porte 4 ventes. La dernière lecture date du 11 déc. vers 12 h 16.
  - `lectures.ventes` : complète, `total: 0`. C'est une bizarrerie : le total n'est pas le nombre lu. Elle n'est pas corrigée ici.
  - `lectures['a-expedier']` : la dernière lecture date du **28 nov.** La page « Mes ventes » ne demande plus
    `users/me/awaiting-shipping-items`.
  - Traces : la page demande `/ots/sales` sans onglet (4 ventes) et `/ots/sales?status=ACTION_NEEDED` (1 vente).
- La vente du sac a cette forme : `etat: 'ACTION_NEEDED'`, `sources: ['ventes']`, `aExpedier: false`,
  `statutVc: 'shipmentInProgress'`, `etapesVc.sellerShipment: 'pending'`, et `bordereau: { id: 'vc_label_{productId}', at }`.
  - Elle a aussi un transporteur, un n° de suivi, une photo, un titre et un compte.
  - Elle n'a ni `limite` ni `etiquette`.
  - La ligne `vc_label_{productId}` existe, avec son PDF en `b64`.
  - Son N° existe aussi dans `main.vrm_vc_numeros`.
- Ce que `/ots/sales` donne par vente : `status`, `action.type`, `action.title`, `action.context.url`.
  - Il n'y a ni date limite d'envoi, ni adresse de bordereau. Le bordereau vient de la frise (`contents/timeline/seller`), déjà lue
    par la veille 5.590.

**Cause** : seule la liste « à expédier » posait `aExpedier`, et la page ne la demande plus.
- La vente était donc `aExpedierVc = false`. Elle était absente de « À envoyer », de Colis et de Ma journée.
- Elle était aussi absente du lot « Imprimer N bordereaux » et du filtre des sites.
- Elle restait sous « Autres en cours », où cette rangée n'affichait jamais de photo.
- Son bordereau était bien capté et rangé, mais aucun écran ne le montrait.

## Ce qui change

1. **Règle** (`api/_lib/vestiaire-regle.js`, une seule pour l'app, le widget, les rappels et le panneau de l'extension) :
   - `attendEnvoiLuVc(v)` : l'état `ACTION_NEEDED` lu sur une LISTE de Vestiaire (`sources` contient `ventes`) rend la vente à
     envoyer.
   - Une preuve d'envoi (frise) l'emporte toujours.
   - Relue `IN_PROGRESS` ou `CANCELLED` : la vente n'est plus à envoyer.
   - Une absence ne conclut jamais rien.
   - `gesteVc(v)` lit `actionVc` et dit « confirmer » ou « envoyer ». Sinon il ne dit rien.
   - La copie dans background.js (`<statut-commande-regle>`) est refabriquée par `audit-statut-commandes --recopie`.
2. **Extension 5.600.0** :
   - `vc-inject.js` garde le mot `action.type`, et rien d'autre. `background.js` le range en `actionVc` (`motActionVc`).
   - Un état relu sans action efface l'action d'avant.
   - Capacité `vcaction`.
3. **Ventes (natif)** :
   - La vente Vestiaire à envoyer a la même rangée qu'une vente Vinted : site, N°, photo, prix lu, date, bordereau
     « prêt ». « Imprimer » ouvre `imprimerBordereauVc`, et la vente compte dans « Imprimer N bordereaux ».
   - Le filtre des sites propose « Vestiaire ».
   - La tuile « À envoyer » de Ma journée compte la vente.
   - Les rangées « Autres en cours » portent la photo quand elle est connue.
4. **Colis** : sans bordereau, la carte dit le geste au lieu de « Bordereau : pas su ». Selon le cas, c'est « Confirme la vente
   sur Vestiaire » ou « ouvre la vente sur Vestiaire ».

## Ce que Vestiaire ne permet pas

- `/ots/sales` ne donne **aucune date limite d'envoi**. La date limite reste « — » sauf si l'e-mail la donne : elle n'est jamais
  devinée.
- Le bordereau n'existe qu'une fois la vente confirmée. Avant, la carte dit le geste à faire.

## Preuves

- `node scripts/audit-vestiaire-action-needed.cjs` (vrai `background.js` par `_fond-vm.cjs`) : 26 verts.
  - Contre l'arbre d'avant (`--racine`) : 15 rouges.
  - `--mutations` : 9 sur 9 tuées, chacune pour sa raison.
- Banc `scripts/bancs/vestiaire-a-expedier-lu.cjs`, aux largeurs 390 et 1512, avec des fixtures inventées : vert après la
  correction, et 8 rouges (1512) ou 7 rouges (390) sur un build de main d'avant.
- Audits : statut-commandes, vestiaire-a-expedier, coherence, extension-zip, traduction, quoi-de-neuf, tdz, variables,
  marqueurs-conflit, identite, vestiaire-vente-complete, vocabulaire-article.

## Pas vérifié

Rien n'a été essayé sur le vrai vestiairecollective.com. Les valeurs possibles de `action.type` n'ont pas été mesurées : seule la
forme l'a été. Un mot inconnu ne donne aucun geste, il ne donne jamais un faux geste.

## Geste de Julien

Installer l'extension 5.600.0, puis ouvrir « Mes ventes » sur Vestiaire une fois.
