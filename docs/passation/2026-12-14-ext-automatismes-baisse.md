# 14 déc. — Automatismes de baisse : les défauts confirmés (branche `claude/ext-fix-baisse-14dec`)

Audit des automatismes du 14 déc. (liste « baisse », 7 constats + le doublon « prise coupée » de la liste « coupure »).
Preuve commune : `scripts/audit-baisse-coupures.cjs` (le VRAI `background.js` dans un vm, `_fond-vm.cjs`) —
`--prouve` joue chaque mutation (elle doit rougir) et le code d'`origin/main` (les contrôles nommés doivent rougir).
La version de l'extension n'est PAS montée (l'intégration le fera une seule fois).

## A. Une baisse « prise » puis coupée restait « pris » à vie (haute)
- **Avant** : la prise (`attente → pris`) est notée avant d'agir ; worker tué / Chrome fermé pendant le geste ⇒ aucune
  issue écrite, rien ne relisait un `pris`, et `cmdsPrixRegle` (3 règles) + le cycle de vie sautaient l'annonce pour toujours.
- **Après** : `reprendrePrisCoupes` (appelé par `prixAttenteTickUn` après `viderPrixAttIssues`) tranche une prise sans
  issue depuis 30 min par le prix RANGÉ relu APRÈS la prise (dressing Vinted, `lbc_listings.seenAt`, `vc_listings.vuAt`),
  sans aucune requête vers le site ni rejouer l'écriture : prix voulu ⇒ `fait` ; prix d'avant ⇒ `refuse` `coupee` ;
  autre ⇒ `incertain` `coupee-ecart` ; rien relu en 24 h ⇒ `incertain` `coupee-pas-relue`. Défense : `cmdPrixBloque` —
  un `pris` de plus de 6 h ne bloque plus (règles Vinted/Leboncoin/Vestiaire, cycle de vie ; `prisLe` projeté).
  L'app dit « Coupée avant de partir : rien n'a changé » / « Coupée en route : vérifie le prix » (5 langues, `PrixPartout.jsx`).
- **Preuve** : A1–A9 ; rouges sur origin/main : A1 A2 A3 A5 A7 ; 7/7 mutations.

## B. La règle Vinted exigeait un « format appris » que le chemin par défaut n'utilise plus (haute)
- **Avant** : `regleBaisseTickUn` sautait toute annonce sans `vrm_vinted_modele[id].corps` (lu en `select=data` à chaque
  passage, §4.4), alors que `baisserPrixVinted` n'en a besoin que sur le formulaire (`vrmModifChemin: 'interface'`) ;
  par défaut (requêtes de la page, 5.569) il relit l'annonce. Les `raisons` étaient jetées : rien n'était dit.
- **Après** : `cheminModif()` ; format exigé seulement en `interface`, lu projeté pour les seules annonces dues
  (`c{k}:data->"{id}"->>corps`, par 40). Le bilan du passage (`vrmRegleBaisseBilan[uid]` : dues, raisons) est rangé
  pour le panneau/l'app (l'affichage de ce bilan n'est pas fait ici).
- **Preuve** : B1–B3 ; rouges sur origin/main ; mutations « format exigé partout », « jamais exigé », « bilan pas rangé ».

## C. eBay : une baisse notée « en-cours » puis coupée bloquait l'annonce à vie (haute)
- **Avant** (`api/_lib/ebay-automatismes.js`) : la note `en-cours` est posée avant `ReviseInventoryStatus` ; instance tuée
  (route manuelle : 40 s de budget sous un plafond de 60 s), note finale ratée ou exception ⇒ `continue` à chaque passage,
  rien de dit. Même motif pour offres, paliers, seuils.
- **Après** : baisse — au-delà de `EN_COURS_COUPE_MS` (30 min), `GetItem` tranche : prix voulu ⇒ `fait` (`coupee-relue`),
  prix d'avant ⇒ `refuse` (`coupee`), sinon `incertain` ; jamais de Revise dans ce passage ; avant 30 min ⇒ sauté et DIT
  (`en-cours`). Un geste ne commence que s'il reste 15 s avant `finA` (écriture + relecture). Offres, paliers, seuils :
  un `en-cours` de plus de 30 min devient `incertain` (la période borne l'offre ; l'offre déjà répondue reste notée ; le seuil
  réellement posé est relu au passage suivant par `jugerSeuil`). Relances : NON touché — tout état bloque déjà la remise en
  vente de l'ancienne annonce (jamais deux remises en vente) ; à trancher avec Julien. Raisons traduites (5 langues, `eauto.raison.*`).
- **Preuve** : `scripts/audit-ebay-automatismes.cjs` C3 (3 contrôles) — rouges sur origin/main (3 ❌), verts après (67 ✅),
  mutations `--mutation=encours`, `encoursrelu`, `encoursmuet` rouges.

## D. Une baisse jamais partie relançait le compteur ; Leboncoin et Vestiaire déposaient sans onglet (moyenne)
- **Avant** : `derniere = max(demandeLe)` de TOUTES les commandes liées (périmée, annulée, refusée comprises) dans les
  3 règles ; `regleBaisseLbcTickUn` / `regleBaisseVcTickUn` déposaient sans onglet du site ouvert, la commande attendait
  (`prixAttPeutPartir`) puis périmait 24 h plus tard — et repoussait la baisse suivante de `jours` jours.
- **Après** : `derniereBaissePrix` — seules fait, incertaine, prise, en attente et refusée `prix-change` comptent ; les
  autres bloquent un nouvel essai 24 h (`raisons.reessai`, dit). Leboncoin et Vestiaire : `prixAttPeutPartir({ site })`
  avant de déposer, sinon `{ saute: 'onglet' }`. Audits adaptés (ils ouvrent maintenant l'onglet du site, la RÈGLE a
  changé, pas son orthographe) : `audit-lbc-vc-interesses` (monterRegle), `audit-panneau-carte` (I), `audit-registres-ext` (B-lbc, B-vc).
- **Preuve** : D1–D5 ; rouges sur origin/main : D1 D2 D4 D5 ; 5 mutations.

## E. Règle Leboncoin : seul le lien posé à la main servait d'identité (moyenne)
- **Avant** : `regleBaisseLbcTickUn` lisait `vrm_lbc_liens` seul (sinon `sansLien`) et exigeait une fiche (`sansFiche`) ;
  une annonce publiée par VRM ou portant « VRM-n° » ne baissait jamais. `plancherPourGarde('leboncoin')` ignorait
  `vrm_articles_sites`.
- **Après** : `numeroAnnonceLbc` — la lecture de `numeroLbcIdentite` (app) : lien d'abord ; sinon `customRef` (VRM-n°),
  `ref`, le N° de la paire publiée par VRM (`lbc_publiees`), traduits par la remise à zéro (`numeroLbcLu`, la règle 013
  déjà recopiée dans l'extension) ; une seule identité, sinon rien ; jamais le titre. `plancherAnnonceLbc` (calqué sur
  `plancherAnnonceVc`) : faits de l'annonce + fiche du N° (deux fiches ⇒ rien), le plus haut ; utilisé par la règle et
  par `plancherPourGarde('leboncoin')`.
- **Écart à la correction proposée** : pas de bloc `<lbc-identite-regle>` refabriqué par `--recopie` — l'extension a déjà
  les briques identiques (`refVRMDe`, `cleNum`, `numeroLbcLu`) ; et le « N° écrit » dans la description (réglage
  `vrm_numero_ecrit`, `lireNumeroEcrit` de l'app) n'est PAS lu par la règle (une identité de moins que l'app, jamais une de trop).
- **Preuve** : E1–E4 ; rouges sur origin/main : E1 E3 E4 ; 5 mutations.

## F. Cycle de vie : l'étape « baisse » marquée faite dès le dépôt (basse)
- **Avant** : `noterFait()` suivait le dépôt de la commande ; périmée, annulée ou refusée, l'étape restait dans `faits`.
  La recherche « une baisse attend déjà » lisait les 400 commandes les plus récentes de tous les sites.
- **Après** : au dépôt, l'étape note `attend: { id, i }` (le quota du jour reste pris au dépôt) ; au passage suivant,
  `meta->>etat` de cette commande : `fait`/`incertain` ⇒ étape faite ; en attente / prise ⇒ elle attend ; autre (périmée,
  annulée, remplacée, refusée, absente) ⇒ l'étape revient. Lecture ratée ⇒ rien ne change. La recherche des commandes
  ouvertes est filtrée par `meta->>cle=eq.vinted:{id}` et `in.(attente,pris)` (toutes les pages), avec `cmdPrixBloque`.
- **Preuve** : F1–F3 ; rouges sur origin/main : F1 F2 ; 3 mutations.
