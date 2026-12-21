# 21 déc. 2026 — Extension 5.744.0 : l'onglet « Achats » du panneau (`ongletachats`)

Branche `claude/ext-onglet-achats-21dec`, partie de `claude/train7-21dec` (5.743.0). **Pour le train extension 8** :
PR ouverte vers `main`, pas fusionnée.

## La demande (Julien, 21 déc.)

> « Dans l'extension les favoris, les annonces, les ventes et les achats. […] là, ça met « est-ce que tu autorises
> l'extension à lire tes comptes d'achat ». C'est pas forcément ouf. Il faudrait plutôt mettre un onglet achat dédié.
> Tu vois, avec déjà tous les achats des comptes. Comme ça, on voit si l'extension capte bien, etc. »

Et sur les offres : Kops seulement dans l'offre à **20 €** (la « 15 € » qu'il avait citée est fondue dans la 20 €).

## Ce qui est livré

- **Un onglet « Achats »** dans le panneau, après Ventes : barre latérale (ordinateur), feuille « Plus » (téléphone),
  barre courte. Il est montré sur vinted.fr et hors site (`pageMontree6`). Il n'est pas montré sur Leboncoin ni sur Vestiaire.
- **Le bandeau « Autorise VRM à lire tes comptes d'achat » (`tiersBandeauHtml`) ne s'affiche plus sur chaque page.** L'accord
  Kops (la permission optionnelle de Chrome pour kops.gg, qu'on ne peut pas éviter) ne se propose plus que sur la ligne
  Kops de l'onglet Achats, avec le même bouton `data-tt-autoriser`. La notification Chrome unique
  `tiersNotifier('autoriser')` existe toujours.
- **Les achats de TOUS ses comptes Vinted**, comptes d'achat compris, sont groupés par compte comme dans Messages : le
  compte de l'onglet d'abord, puis chaque autre compte, du plus récent au plus ancien dans chaque groupe.
- **Chaque ligne** montre :
  - l'article, avec sa photo ;
  - le prix ;
  - l'état : payé, expédié, au point relais, reçu, annulé, retour, litige, ou « — » ;
  - au point relais : le **code de retrait en tête** et le point sur sa propre ligne ;
  - le suivi ;
  - « lu il y a … ».

  Le code ne s'affiche que pour un achat payé, expédié ou au point. Il ne s'affiche jamais sur un achat reçu ou annulé.
- **Une lecture honnête par compte** (`data-lecture`) :
  - `jamais` : pas encore lu, avec le geste à faire en une ligne (« ouvre vinted.fr sur ce compte ») ;
  - `en-cours` : en lecture ;
  - `lu` : lu il y a X min ;
  - `pas-su` : « — » avec la raison, quand la base n'a pas répondu.

  Une liste vide ne se dit « aucun achat » que si la lecture a bien eu lieu.
- **La lecture se fait toute seule, sans aucune question.** Si les achats du compte de l'onglet sont vieux ou n'ont jamais
  été lus, ils sont relus par `retourSurVinted`, dans le budget de lecture. Il n'y a aucune écriture vers Vinted.
- **L'état ne lit jamais `needs_action`** : sur un achat, il ne veut pas dire « à retirer » (CLAUDE.md §5). Le point relais
  ne se dit que sur une preuve :
  - le texte de l'état (`AT_RELAY`) ;
  - ou l'arrivée relevée dans `panel_colis_relais` (`arriveLe` ou code) pour CE n° de transaction.

  Le texte d'un bordereau donne « payé ».

### Kops (offre à 20 € seulement)

- **Le contrôle de l'offre est une seule fonction nommée : `kopsDansOffre()`** (background.js, bloc `<kops-offre>`).
  C'est le point que l'agent de `claude/offres-finales-21dec` doit brancher. Aujourd'hui, elle lit
  `permisGeste('clic','vinted',{verifier:true})` (la route serveur `/api/compte?mode=permis`) et répond :
  - plan `pro` (20 €) ⇒ `oui` ;
  - plan `gratuit`, `extension` ou `solo` ⇒ `non` ;
  - toute autre réponse, ou une lecture ratée ⇒ `pas-su`.

  Si l'offre n'est pas `oui`, Kops reste **caché**. La ligne dit pourquoi : « dans l'offre à 20 € » ou « offre pas lue — ».
- **Un achat Kops se relie à un achat Vinted UNIQUEMENT par une identité** : n° de transaction, n° d'annonce, n° de suivi,
  code de retrait (`relierKopsAchats`). Une identité qui désigne plusieurs achats est ambiguë et ne relie rien. Le titre
  n'est jamais utilisé : deux enregistrements Kops au titre identique à un achat restent séparés, et le banc le vérifie.
- Un enregistrement Kops qui ne se relie à aucun achat apparaît en ligne « Kops » sous le compte s'il appartient à un compte
  connu, sinon dans le bloc Kops. Ces lignes n'ont pas de photo.

### « Dans Kops, pas encore relié » : la ressemblance propose, son toucher relie (§5)

Problème vu sur la capture : une ligne « Seulement dans Kops » ressemblait trait pour trait à l'achat Vinted juste au-dessus, comme
s'il y avait un doublon. Le titre ne relie toujours rien. La règle (`ressembleAchat`, background.js) :

- **Ce qui « ressemble »** : même compte ; les mots de marque et de modèle du titre le plus court sont tous dans l'autre, avec au
  moins 2 mots en commun ; les mêmes nombres (taille) ; le même prix au centime ; les dates à 3 jours au plus.
- **UN seul achat ressemble** ⇒ la ligne demande « Même achat que celui au-dessus ? », rappelle de quel achat il s'agit (titre,
  prix, date) et propose deux boutons : « Relier » et « Non ».
- **Deux achats ou plus ressemblent** ⇒ aucune question. La ligne affiche « 2 achats possibles : choisis le bon », et chaque
  achat possible a son bouton « Relier ».
- **Son toucher** est envoyé au fond (`achatsLier`) et rangé dans `chrome.storage.local.vrmAchatsLiens`, avec le propriétaire
  vérifié :
  - `liens` : clé Kops → n° de transaction Vinted ;
  - `refus` : la paire « clé Kops | n° de transaction ».

  Une ligne reliée se fond dans l'achat Vinted : « Kops : Payé · relié par toi ». « Non » est retenu, et la question ne revient
  plus pour cette paire. Les liens d'un autre compte VRM ne s'appliquent pas. Rien n'est envoyé à Vinted ni à la base.
- **La section** s'appelle maintenant « Dans Kops, pas encore relié ».

## Les données lues (lecture seule)

Tout passe par **un seul `sbGet`** (`id=in.(…)`) :
- `harvest_{uid}_orders_purchased`, projeté sur 25 commandes par compte avec `idxCarte` (jamais `select=data`) ;
- `harvest_{uid}_suivi_*` ;
- `panel_colis_relais`.

S'y ajoute Kops : `vrmTiersAchats` (copie locale, propriétaire vérifié).

## Les preuves

| contrôle | nouveau code | train 7 (`git archive origin/claude/train7-21dec`) |
|---|---|---|
| `node scripts/audit-onglet-achats.cjs` (exécute le vrai background.js par `_fond-vm.cjs`, plus la source du panneau, l'i18n en 5 langues, la version) | **27/27 vert** | 1 vert, 26 rouges |
| `node scripts/bancs/ext-onglet-achats.cjs` (vraie sortie du fond + vrai panneau, Playwright, 1512 et 390 px, sombre et clair) | **30/30 vert** | 6 verts, 23 rouges (dont « le bandeau n'est plus sur Accueil ») |

Mutations, **toutes rouges** :
- `titre` : relier Kops par titre ;
- `ambigu` : ignorer l'unicité ;
- `needs` : retirer la règle bordereau ⇒ payé ;
- `offre` : ouvrir Kops à l'offre Extension ;
- `jamais` : jamais lu ⇒ « lu » ;
- `basevide` : base en panne ⇒ « jamais ».

Ajout du 21 déc. (la suggestion), **audit 36/36 vert**, banc **42/42 vert**. Sur le code d'avant la suggestion (`7effda6250`) :
5 rouges. Mutations, toutes rouges :
- relier seul sur la ressemblance : 3 rouges ;
- ignorer le « Non » : 1 rouge ;
- poser la question quand deux achats ressemblent : 1 rouge.

Nouvelle capture : `relier-dark-1512` (après son toucher : « Kops : Payé · relié par toi »).

Toujours verts : `audit-coherence`, `audit-extension-feuille` (17/0), `audit-lien-panneau`, `audit-couleurs-app` (11/0) et
`audit-extension-zip` (0 ❌, zips refaits par `node scripts/zip-extension.cjs`).

Captures regardées (dossier non suivi `scripts/bancs/captures/ext-onglet-achats/`) :
- `pro-dark-1512` : trois comptes, l'achat au point relais avec son code, le compte jamais lu ;
- `pro-light-1512` ;
- `pro-dark-390` ;
- `kops-droit-dark-1512` : l'accord Kops sur la ligne ;
- `extension-dark-1512` : Kops caché, avec « dans l'offre à 20 € » ;
- `offre-pas-lue-light-1512` : « — ».

Chacune a sa version `-bas` (fin de la liste). Les données du banc sont inventées (`_onglet-achats-donnees.cjs`) : aucune
fixture réelle.

## Design

- C'est le v4 de l'extension.
- Pas de pastille.
- Un onglet choisi est une tuile un peu plus claire, avec une diode de 6 px.
- Rayon 10–12.
- Ni orange ni rouge.
- Classes `.ac9` (bloc CSS « 5.744 (ongletachats) »).
- Tous les textes sont des clés `ac9_*`, `v6_achats` et `c_achats` de `vrm-ui.js`, en 5 langues.

## Ce qui reste / risques

- **Conflits possibles** avec `claude/kops-retours-21dec`, qui touche aussi background.js. À fusionner dans le train 8 avec un
  vrai `git merge`.
- `kopsDansOffre` attend le branchement de l'agent des offres finales. Si la forme du permis change, il suffit d'adapter
  cette seule fonction.
- La permission Chrome pour kops.gg reste une question de Chrome. On ne peut pas l'éviter : c'est une permission
  optionnelle.

## Geste de Julien

Installer l'extension **5.744.0** quand le train 8 sera servi. Rien d'autre.
