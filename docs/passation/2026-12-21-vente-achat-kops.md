# 21 déc. 2026 — Relier une vente à un achat Kops (lot vente-achat-kops, ext. 5.745.0 `achatsliens`, train 8)

Julien (21 déc.) : « Je veux qu'on ait aussi la possibilité de relier une vente à un achat Kops, bien sûr. »
Branche `claude/vente-achat-kops-21dec`, partie de `claude/ext-onglet-achats-21dec` (#2386, onglet Achats du panneau) :
**à fusionner après #2386, dans le train extension 8.**

## Ce qui existait
- Le lien vente ↔ achat : `vinted_sale_overrides[tx]` ou la fiche de l'annonce `vinted_annonce_numeros[item]`
  (`buyFromId`, `buyPrice`, instantané `buyFrom`) ; écrit par `relierAchat` → `confirmerLiaison` → `opsRelierGlisse`
  (src/relierGlisser.js, qui ne garde que `buyPrice` / `buyFromId` / `buyFrom`).
- La feuille unique « Relier » (src/relier/FeuilleRelier.jsx) : suggestions par ressemblance (montrées), « Relier » = SON toucher.
- Les achats Kops : l'extension écrit `harvest_{owner}_achats_tiers_t3` ; l'app les lit (`achatsDeLignesTiers`) et les
  fusionne aux achats Vinted par identité (`fusionAchatsImportes`, n° de transaction / annonce), sinon une commande `_importe`.
- Le lien fait dans l'onglet Achats du panneau (#2386, `achatsLier`) restait dans `chrome.storage.local` : l'app ne le voyait pas.

## Ce qui est fait
- **Extension 5.745.0 (`achatsliens`)** : SON toucher « Relier » dans l'onglet Achats est recopié dans une ligne dédiée
  `harvest_{owner}_achats_liens` (relue puis fusionnée ; lecture ratée ⇒ rien écrit, dit ; un « Non » jamais recopié).
  Aucune migration : une ligne `harvest_*` de plus, comme les autres lignes de l'extension.
- **Une seule rangée** : l'app lit ces liens (`lireLiensKops`, projeté `select=id,liens:data->liens`, 60 s) ; un achat Kops
  relié par lui à un achat Vinted fusionne avec lui (`_kopsPar: 'toi'`), comme un même n° (`'identite'`). Jamais par titre.
- **La feuille « Relier »** : les achats seulement dans Kops y sont, marqués « Kops · compte » (`data-fr-kops="seul"`) ; un achat
  Vinted qui porte Kops dit « Vinted · Kops ». Prix = montant LU dans Kops (`montantKops`) ; incertain / absent ⇒ « — » et la
  raison (« Montant pas sûr dans Kops »), jamais 0.
- **La porte = l'offre** : `kopsDansOffreApp` (src/abonnement/kopsOffre.js, UN helper nommé, à brancher par l'agent de
  `claude/offres-finales-21dec` sur `droitsDuPlan(plan).kops`) : 20 € (`pro`), propriétaire ou `droits.kops` ⇒ oui ; Gratuit /
  Extension / Solo / fin ⇒ non ; rien lu ⇒ « pas su ». Hors « oui », les achats seulement Kops quittent la feuille et une note dit
  « Achats Kops cachés (N) : offre à 20 € » (ou « offre pas lue »). L'offre Extension (10 €) voit l'app en aperçu : rien à relier.
- **Le lien** (`ecritureLienKops`, src/venteAchatKops.js) : l'identité = `buyFromId` + la clé Kops (`buyFromKops`, et
  `buyFrom.kopsCle` puisque les écritures ne gardent que l'instantané) ; prix = montant lu pour CET achat seulement, un lot
  jamais divisé ; une **saisie à la main n'est jamais écrasée** — celle de la fiche ET celle tapée sur la vente
  (`entreeVuePicker`, la vente gagne à l'écran : `fusionEntreeVente`). Un 2e lien vers le même achat passe par la question
  « détacher » existante (`detacherAvantRelier`), sauf un lot.
- **La fiche de la vente** : « Acheté via Kops · 80 € · le 12/12 » (téléphone : la rangée Achat de la fiche ; ordinateur : la
  rangée Achat du volet, `LiensVente`), le toucher ouvre l'achat ; « — » + raison quand le montant n'est pas lu.
- **Deux pannes trouvées par le banc et réparées** :
  1. `montantPropose` (src/prixAchatPropose.js) faisait `v.lignes.map` sur une ventilation d'import (CSV, Kops) qui n'a pas de
     lignes : l'écran Ventes tombait (« reading 'map' ») dès qu'un achat importé était proposé dans « Relier ».
  2. `prixPayeAchat` comptait le prix d'un montant INCERTAIN dans la marge d'une suggestion : désormais `null`.

## Preuves
- `node scripts/audit-vente-achat-kops.cjs` : 47 verts ; `--mutations` : 15/15 tuées (dont : auto-lien par ressemblance,
  saisie écrasée, saisie de la vente oubliée, doublon Kops + Vinted, 0 montré pour un inconnu, montant incertain posé, offre
  Extension ouverte, « pas su » montré, la ventilation sans lignes, l'incertain dans la marge, l'extension qui recopie un « Non »
  ou écrit sur une lecture ratée). Sur le code d'avant (`--racine`) : rouge (modules absents).
- Banc `scripts/bancs/vente-achat-kops.cjs` (390 sombre, 1512 clair et sombre) : feuille, « — », une rangée, rien relié à
  l'ouverture, SON toucher, la fiche, la saisie gardée, l'offre Solo. Captures REGARDÉES.

## Ce qui reste (à dire)
- Hors Kops, un lien d'achat ORDINAIRE pose toujours le prix du reçu par-dessus une saisie de la fiche (comportement d'avant,
  pas touché ici) ; les autres appels de `ecritureRelierAchat(a)` sans entrée (glisser, série) gardent la règle Kops du prix mais
  pas la garde de saisie.
- 5.745.0 peut entrer en collision avec un autre lot du train 8 : l'intendant du train renumérote.
- Les pastilles vertes « ✓ Relié · 80 € » de la colonne Achat (d'avant) ne sont pas touchées par ce lot.
