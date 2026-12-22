# 21 déc. 2026 — V-Tools et Souk lus comme Kops, réservés à l'offre 20 € (ext. 5.753.0)

Julien : « mets en place VTools, et Souk… l'extension doit reconnaître que c'est sur VTools, que c'est sur Souk, ça demande
l'autorisation pour lire (abonnement à 20 €), et ça lit absolument tout : tous les achats, toutes les ventes, tous les noms,
tous les numéros de compte, absolument tous les comptes ».

Branche `claude/vtools-souk-21dec`. Capacités `soukcapte` et `tiersoffre` (5.753.0).

## Ce qu'est Souk

**souk.to** (anciennement Vintalert) : un robot d'achat Vinted (Autobuy, Autocop), application sous `https://souk.to/app`.
Ses offres publiques sont Pro, Turbo et Business. Ses écrans :
- **Transactions** : Orders, Attempts, Archived ;
- **Accounts** ;
- **Messaging** ;
- **Settings → Pickup codes** (les codes viennent des e-mails transférés à `@shipping.souk.to`).

Une commande montre l'article, le compte, le prix, la livraison, le point relais, « Track » et le code de retrait.
Aucune API n'est documentée : l'extension lit ce que SA page reçoit, sur n'importe quel hôte que la page appelle.
Pour aller chercher une page suivante, elle ne rejoue que sur le même domaine, et seulement une fois le nom du curseur vu.

Souk ne VEND rien, et V-Tools non plus : les ventes viennent de Vinted lui-même. Un rôle vendeur est toujours écarté.

## Ce qui est lu (lecture seule, aucune écriture vers l'outil)

| | Kops | V-Tools (t2) | Souk (t4) |
|---|---|---|---|
| comptes (pseudo, identifiant Vinted, e-mail du compte, **photo**) | ✓ | ✓ | ✓ |
| achats (n° de transaction / article, prix, suivi, code et point relais, état) | ✓ | ✓ | ✓ (« Orders » avec n° de transaction) |
| messages | ✓ | ✓ | ✓ (« Messaging ») |
| tentatives / flux / alertes | — | — | **écartés** (`RE_CTX_PAS_ACHAT`, `estTentative`) |

Les lignes et les identités :
- La ligne `harvest_{owner}_achats_tiers_t4` porte « via Souk », et `…_messages_tiers_t4` les conversations.
- Une identité ne se relie que par n° de transaction, d'article ou de suivi, **jamais par le titre ni le prix**.
- Deux commandes au même titre et au même prix restent deux achats.

## La porte de l'offre (`<tiers-offre>`, background.js)

`tiersDansOffre()` est la même question que `kopsDansOffre` : elle appelle `permisGeste` en vérification, sans rien décompter.

| plan | V-Tools et Souk |
|---|---|
| `pro` | lus |
| `gratuit`, `extension`, `solo` | rien |
| autorisé sans plan (abonnement pas encore exigé, ou propriétaire) | lus |
| pas su | rien |

Kops (t1, t3) n'est pas bridé par cette porte.

La porte tient à deux endroits :
- les scripts ne s'enregistrent que sur les outils accordés ET dans l'offre (`tiersMotifsLus`) ;
- chaque réception (forme, achats, discussions) refuse avec `code: 'offre'`.

Hors offre, la carte de l'icône (`tiers.html?outil=souk&offre=non`) dit « Inclus dans l'offre Toutes les plateformes (20 €) ».
Elle mène à Paramètres → Abonnement, et aucun droit Chrome n'est demandé.

**Le droit Chrome est désormais demandé PAR outil** (`tiersPermisOutil`). Avant, il n'y avait qu'un droit pour tous les domaines :
en ajoutant Souk, quelqu'un qui avait accordé Kops et V-Tools n'aurait plus rien lu.

## Le robot

`tiersDireTotaux` garde la dernière signature des totaux par outil (`vrmTiersTotauxDits`).
- Les mêmes nombres ne sont jamais redits, ni sur un autre onglet ni après un rechargement.
- La page (vrm-capte.js) ne redit plus une phrase identique, même après 3 minutes.

## Côté app

`via: 'souk'` a été ajouté partout où V-Tools est nommé :
- kopsCapte, kopsMessages, comptesAjoutes, comptesKopsSeul ;
- filtrePlateforme, outilSuivi (carte Souk → souk.to/app), ArriveA, LogoSite (« S ») ;
- Impression, MessagesKops, ComptesMails, EcranADistance, parcoursCoef ;
- robotJournal (`rj.w.souk`) ;
- les textes dans les 5 langues.

La photo du compte lu suit (`comptesDeLignesTiers`).

**Pas touché, à faire par la branche de l'écran Achats** (numeros-achats-21dec) :
- `src/ecrans/Comptabilite.jsx` `siteAchatDe` doit accepter `'souk'` :
  `o._via === 'kops' || o._via === 'vtools' || o._via === 'souk'` ;
- `AchatsTableau.jsx` doit afficher la pastille `souk.pastille` (« via Souk ») à côté de celle de V-Tools.

## Preuves

`node scripts/audit-vtools-souk.cjs` exécute le vrai background.js et le vrai tiers-forme.js sur des réponses Souk SUPPOSÉES et inventées.
- Il est vert.
- `--mutations` : 11 sur 11 rouges.
- `--src <arbre de origin/main>` : rouge.

Audits mis à jour :
- `audit-achats-outil-tiers` : 8 motifs, l'ancre d'une mutation corrigée ;
- `audit-vtools-capte` et `audit-kops-capte` : des ancres de mutation périmées, dont une déjà périmée sur main ;
- `audit-web-store` : les hôtes souk.to sont justifiés dans les fiches.

## Suite du 21 déc. (coordinateur) — Kops réservé lui aussi, « Allumer », forme pas reconnue

- **Kops aussi dans Tout VRM seul** (grille du 21 déc. : Extension = « Sans … CRM ni Kops »). `TIERS_OFFRE_20` = t1–t4.
  `tiersDansOffre` demande d'abord la **sorte `kops`** au serveur (`permisGeste('kops', …, {verifier:true})` — la règle
  `decisionGeste` de la branche `claude/offres-finales-21dec` : `droitsDuPlan(plan).kops`, plan `null` ⇒ permis). Un serveur
  qui ne la connaît pas encore (celui de `main` : 400 ⇒ « pas su ») ⇒ la règle du nom du plan (`pro` oui ; gratuit, extension,
  solo non ; `null` + ok oui ; muet ⇒ pas su ⇒ rien). Même grille des deux côtés ; cache 60 s (pas su jamais gardé).
  ⚠️ À la fusion avec offres-finales : sa `tiersKopsPermis` fait double emploi avec ce porte-à-porte — garder UNE des deux
  (celle-ci couvre aussi V-Tools/Souk et l'enregistrement des scripts ; la carte « hors offre » de tiers.js vaut pour Kops).
- **« Allumer » du panneau** : `tiersPageAutoriser()` lit l'onglet actif ⇒ `tiers.html?outil=souk|vtools|kops` (+ `&offre=non`
  hors offre) ; aucun outil à l'écran ⇒ Kops.
- **Forme Souk / V-Tools pas reconnue** (`TIERS_FORME_SUPPOSEE` = t2, t4 — les champs sont SUPPOSÉS) : tant que rien n'a jamais
  été reconnu sur l'outil, une capture d'achats sans rien de sûr n'écrit **aucune ligne** (pas de « 0 achat ») ; le chemin
  d'API, les hôtes appelés et le nombre d'écarts (aucune valeur) sont gardés ICI (`vrmTiersFormeInconnue`), les clés des
  réponses le sont déjà (`vrmTiersFormes`, nom:type) ; le robot dit **une fois** « Souk : forme pas reconnue » (5 langues,
  `tot_forme`) ; le suivi porte `erreur: 'forme'` (« Pages de Souk pas reconnues : rien n’est rangé, VRM s’adaptera. »).
  Une session suivante : lire `chrome.storage.local` → `vrmTiersFormes.t4` et `vrmTiersFormeInconnue.t4`, ajuster
  `tiers-forme.js`.
- Preuves : `audit-vtools-souk` 16/16 mutations rouges (sections C, F, G) ; `kops-seul` (compte « Souk · achats ») ;
  `robot-kops-totaux` T6 (carte Kops hors offre).

## Gestes de Julien

1. Installer l'extension 5.753.0.
2. Ouvrir Souk (souk.to/app) et V-Tools une fois, toucher l'icône VRM (badge « ! »), puis « Autoriser ».
3. Avoir l'offre Tout VRM (20 €) : sinon la carte le dit et rien n'est lu — Kops compris.
