# 23 déc. — Pays Vinted en euros et republication à 30 par jour (extension 5.776.0)

Branche `claude/ext-pays-repub-23dec`, partie de `claude/ext-robustesse-23dec` (5.773.0, non publiée), dans laquelle
`claude/train-ext-15-23dec` (#2413, 5.771.0, qui portait déjà « pays en euros » `payseuro`, 12 pays) a été fusionnée pour
ne pas refaire ce travail. Numéro 5.776.0 attribué par le coordinateur (5.774 et 5.775 pris par d'autres branches).

## Les deux décisions de Julien (23 déc., réponses dans le chat)

1. « Oui, pays en euros » : l'extension lit les Vinted des pays en euros comme vinted.fr.
2. « 30 par défaut » : 30 republications par jour et par compte par défaut (50 avant).

## 1. Pays en euros

**La liste** : `VINTED_PAYS_EURO` dans `vinted-sync-extension/background.js` = be, nl, es, pt, at, lu, ie, fi, sk, lt,
gr, hr (#2413) **+ si, lv, ee** (ajoutés ici). Avec fr, com, it, de : 19 domaines.

Vérification des domaines : l'accès direct aux sites vinted.* est refusé par le réseau de la session (proxy). Recherche :
Vinted a ouvert l'Irlande, la Grèce et la Croatie en 2024, l'Estonie, la Lettonie et la Slovénie en 2025 (résultats annuels
2025 publiés en avril 2026). Les domaines vinted.si / vinted.lv / vinted.ee suivent la convention de tous les autres pays
(vinted.<code pays>) mais n'ont pas pu être ouverts depuis la session. **À vérifier par Julien** : ouvrir
https://www.vinted.si, https://www.vinted.lv et https://www.vinted.ee. Si l'un n'existe pas, le retirer de
`VINTED_PAYS_EURO` puis lancer `node scripts/pays-vinted.cjs`. Un domaine en trop ne lit rien (aucun onglet ne l'ouvre),
mais il apparaît dans la demande d'autorisation de Chrome.

**Une seule liste** : `node scripts/pays-vinted.cjs` recopie la liste (jamais à la main) dans :
- chaque filtre d'adresse `vinted\.(fr|com|…)` des scripts de l'extension (fond, page, panneau, fenêtre, formulaire) ;
  les filtres mélangés d'avant (`…|pl|cz|co\.uk`, ou les 23 pays) sont ramenés à la liste : vinted.pl n'est plus accepté
  par `HOTE_PANNEAU`, `VINTED_HOTE`, `RE_ONGLET_VINTED`, `CONFIG_HOTE`, le formulaire ;
- le manifeste : `host_permissions` et les 5 blocs `content_scripts` qui servent vinted.fr ;
- la base Orion approuvée nommément (`scripts/tests/orion-base-validee.py`) ;
- deux règles de l'app : `src/favorisVinted.js`, `src/tesDonnees.js`.
`--verifie` rend rouge si une copie diffère. Les 9 `chrome.tabs.query` qui listaient des domaines en dur (dont
plusieurs vinted.fr seul) prennent `ONGLETS_VINTED`. Les règles des e-mails et des liens collés (tous les pays, pour LIRE
un identifiant) ne sont pas touchées.

**Hors euro** : `VINTED_PAYS_HORS_EURO` (pl PLN, cz CZK, co.uk GBP, hu HUF, ro RON, se SEK, dk DKK) ne sert qu'à DIRE.
`paysVintedDe(url)` rend `{ pays, pris }` (+ `monnaie`). La fenêtre de l'icône demande `paysOnglet` au fond pour l'onglet
actif : sur vinted.pl, une phrase en haut (`#paysHorsEuro`, `data-pays-hors-euro`) : « vinted.pl n’est pas pris
en charge (autre monnaie que l’euro) : rien n’est lu ici. » (5 langues). Rien ne s'y lit : le manifeste n'ouvre pas ces
domaines, chaque filtre les refuse, `compteConnecte` ne prend jamais leur cookie. Le panneau dans la page ne peut pas
s'y afficher (aucun script de page sur ces domaines) : c'est la fenêtre de l'icône qui le dit.

**Identité** : un compte vinted.be est le compte de SON cookie (`compteConnecte` → `domaineCompteOnglet` → `activeAccountId`),
identifié par `user_id`, cloisonné comme les autres ; vinted.fr ouvert reste prioritaire (#2413, inchangé).

**L'argent** reste en euros, sans conversion (§3 International) : `montantCommande` écarte toute autre devise (#2413).

**Limite connue** : les ~98 liens d'annonce de l'app sont écrits `https://www.vinted.fr/items/<id>` ; pour un compte
vinted.be le lien ouvre l'annonce sur vinted.fr (même catalogue pour la zone euro de l'Ouest). Pas réécrit ici.

### ⚠️ La nouvelle autorisation de Chrome

Ajouter des domaines au manifeste fait **redemander une autorisation par Chrome à la mise à jour** (l'extension est
désactivée tant qu'il n'a pas accepté, sur une installation par la boutique ; avec le zip, Chrome affiche les nouveaux
sites au rechargement). L'app le dit en une phrase dans le bloc « Une mise à jour est prête » tant que l'extension
installée est avant la 5.776.0 (capacité `payshorseuro`) : « Chrome va demander d'autoriser les sites Vinted des autres
pays en euros : accepte, rien d'autre ne change. » (`ext.maj.autorisation`, 5 langues, `data-etat-maj-autorisation`).

## 2. Republication : 30 par jour par défaut

- `REPUB_PAR_JOUR = 30` (défaut), `REPUB_PAR_JOUR_MAX = 50` (une liste reçue n'en prend jamais plus de 50).
- `plafondRepubJour(uid)` : SA cadence `vinted_cadence.comptes[uid].repubJour` (bornée 1–50), sinon 30 ; cadence pas lue
  ⇒ 30, jamais plus. `gardeJourRepub` compte comme avant (base ET ce Chrome, le plus grand) contre ce plafond ; la phrase dit
  le nombre réel (« 30 articles republiés sur ce compte ces dernières 24 h… »).
- Le réglage (`src/reglagesAutoLigne.js`, recopié par `audit-reglages-auto.cjs --recopie`) : `RA_CADENCE_DEFAUT.repubJour = 30`,
  bornes [1, 50] ; monter au-dessus de 30 ET au-dessus de ce qu'il avait posé ⇒ `code: 'confirmation', repub: true`, rien
  écrit ; un nombre déjà posé est gardé si la demande ne le porte pas, et le garder ne redemande rien.
- Le panneau (Paramètres → Cadence) : un curseur « Republications par jour » 1–50, « 30 par défaut, 50 au plus. », au-dessus
  de 30 « Au-delà de 30, Vinted peut te repérer. » ; la confirmation dit « Plus de 30 republications par jour sur ce compte ? »
  (même mécanique que « plus vite ⇒ confirmation ») ; « Défaut » remet 30. Banc `panneau-5437` (partie D, rouge sur l’extension d’avant ; ses Paramètres ouverts par leur rangée, ce qui répare aussi B).
- Les programmations (`src/repubProgramme.js` `conditionsDepart`, recopiée par `recopier-gardes-extension.cjs`) prennent
  `plafondJour` : le fond passe `plafondRepubJour`, l'app `cadenceDe(load('vinted_cadence'))`.
- Aucun texte visible de l'app ne disait « 50 republications » ; les commentaires du fond sont mis à jour.

## Contrôles

- `scripts/audit-pays-repub.cjs` (nouveau, le VRAI background.js par `_fond-vm.cjs`) : vinted.be/si/lv/ee reconnus,
  compte de l'onglet vinted.be = son cookie ; vinted.pl/co.uk/cz/se refusés et dits (message `paysOnglet`) ; 29 ⇒ la 30ᵉ
  passe, 30 ⇒ la 31ᵉ refusée par défaut ; cadence 50 ⇒ la 31ᵉ passe, 50 ⇒ refusée ; 80 ou la cadence d'un autre compte
  n'y changent rien ; cadence pas lue ⇒ 30 ; confirmation exigée pour 50 ; 45 posé gardé ; programmations à 30 / à SON
  plafond ; `pays-vinted.cjs --verifie`. Rouge sur le code d'avant (5.773.0 et 5.771.0) et sur 10 mutations.
- `scripts/audit-pays-euro.cjs` mis à jour (15 pays), `--mutation` rouge partout.
- `audit-coherence` : `payshorseuro` → `paysVintedDe`, `repubjour30` → `plafondRepubJour`.

## Fusion

`claude/train-ext-15-23dec` fusionnée ici (conflits : la modification en vol de 5.773 + le journal de la photo retirée
de 5.771 gardés tous les deux ; `horlogeRamenee` de 5.773 + `opts` du tour de 5.771). Quand #2410 et #2413 seront dans
`main`, fusionner `main` ici. ⚠️ La branche #2413 contient un dossier `.agir-boutons-mut-Goz2XP/` (copie de mutation
d'un banc, ~centaines de fichiers) committé par erreur : à retirer avant de fusionner #2413.

## Gestes de Julien

- Installer la 5.776.0 et **accepter la demande d'autorisation de Chrome** (nouveaux sites Vinted).
- Vérifier que vinted.si, vinted.lv et vinted.ee existent (voir plus haut).

## 3. Aucun prix d'offre dans l'extension (demande du coordinateur, nouvelle grille)

La grille est maintenant 9,99 € (Essentiel) / 19,99 € (Tout VRM) / 24,99 € (Vinted + eBay, « Bientôt »). Les phrases de
repli de l'extension disaient encore « Extension (10 €) », « Tout VRM (20 €) ». Le texte du serveur (`message` de
`/api/compte?mode=permis`) était déjà dit d'abord (`permisGeste`) ; les replis (`PHRASES_PERMIS` plan, quota, comptes,
kops ; la série du Gratuit `refusSerieOffre` ; le panneau V-Tools/Souk `tt3_offre_texte`) ne portent plus AUCUN prix :
« Pas compris dans ton offre : rien n'est parti. Les offres sont dans VRM (Paramètres → Abonnement). » L'exemple de la
note des tranches (`pp_tranches_note`, des prix d'articles) passe de « 20-40:6 » à « 30-45:6 » pour ne pas ressembler à un
prix d'offre.

`scripts/audit-prix-extension.cjs` : A aucun « 10 € », « 20 € », « 25 € » (ni « €20 », « 10 euros », « 10,00 € ») dans
le code de `vinted-sync-extension/` (commentaires retirés par un petit lecteur qui suit chaînes et regex) ; B le VRAI
background.js : un refus du serveur avec son texte ⇒ ce texte mot pour mot, sans texte ⇒ un repli sans « € ». Rouge sur
le code d'avant (7 lignes) et sur 5 mutations. Les fiches des boutiques et la politique `public/legal/extension.html`
nomment aussi si, lv, ee (`audit-paquets-boutiques`, `audit-web-store`).

## Train ext 16 (23 déc.) : vinted.si, .lv et .ee retirés

Le coordinateur a demandé de ne garder que les domaines dont l'existence est prouvée, soit par un site qui répond, soit par une source officielle de Vinted. Aucun des trois ne l'est depuis cette session :
- le proxy refuse www.vinted.si, www.vinted.lv, www.vinted.ee et company.vinted.com ;
- la recherche ne trouve que la presse : n1info.si et svet24.si pour vinted.si, rien du tout pour .lv et .ee ;
- aucun communiqué de Vinted n'a été trouvé.

Ils sont donc retirés de `VINTED_PAYS_EURO`, puis la liste a été recopiée par `node scripts/pays-vinted.cjs`. On reste à 16 domaines.

Les audits suivent :
- `audit-pays-repub` P1 exige maintenant que si, lv et ee ne soient jamais « pris » ;
- une nouvelle mutation, « vinted.si remis sans preuve », doit faire passer l'audit au rouge.

Pour les rajouter, il faut une preuve (le site joint, ou un communiqué de company.vinted.com), puis une ligne dans `VINTED_PAYS_EURO` et `node scripts/pays-vinted.cjs`.
