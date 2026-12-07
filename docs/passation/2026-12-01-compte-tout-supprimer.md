# 1er déc. 2026 — « Tout supprimer » pour un compte Vinted

Julien : « je veux que tu ajoutes dans les paramètres, en plus de la fonction désactiver un compte, de tout supprimer (pour un compte Vinted) ».

Branche `claude/compte-tout-supprimer` (PR #1642), refaite le 7 déc. directement sur `main` : #1592 (`claude/parametres-pro`) a été fermée sans fusion, ce lot n'en dépend plus.

## Où

Paramètres → Comptes liés (« Mes comptes ») → la carte du compte Vinted → **Gérer** → « Tout supprimer », à côté de
l'interrupteur « dans les totaux » (désactiver) et de « Supprimer des données… » (l'effacement récupérable d'avant, inchangé).

## L'inventaire mesuré (base de production, lecture seule, 1er déc.)

Lecture SQL `SELECT` seulement, identifiants et projections scalaires (jamais `data` d'une ligne lourde), rien écrit.
Motifs d'`id` contenant l'uid d'un compte de `vinted_accounts` (16 comptes) :

| motif | lignes | comptes |
|---|---|---|
| `harvest_{uid}_*` (txn, conv, label, suivi, listings, orders_*, billing, inbox, enligne, notifications, favoris_archive, feedbacks, profile, seen_urls, pickup_points, supprimees, forme_releve, ~70 familles `wreq_*`) | 3 455 | 16 |
| `coffre_{uid}_*` (annonces archivées) | 1 079 | 15 |
| `actions_compte_{uid}_{nav}` | 49 | 11 |
| `courbes_annonces_{uid}_{nav}` | 27 | 9 |
| `vrm_frein_relais_{uid}` | 14 | 14 |
| `photo_emprunte_{uid}` | 10 | 10 |
| `vinted_suivi_{uid}` | 9 | 9 |
| `import_vinted_{uid}` | 8 | 8 |
| `vrm_favoris_reglages_{uid}` | 6 | 6 |
| `journal_vrm_{uid}_{nav}` | 5 | 1 |
| `vrm_relances_{uid}` | 3 | 3 |
| `favoris_reponses_{uid}_{nav}` | 3 | 1 |
| `repub_trace_{uid}_{nav}`, `observation_vinted_{uid}_{nav}`, `moderation_vinted_{uid}` | 1 chacun | 1 |
| `vinted_brouillon_{n}` dont `data.uid` = le compte | 13 | — |

Clés par uid DANS des lignes partagées :

| ligne | clé | qui l'écrit | ce que fait « Tout supprimer » |
|---|---|---|---|
| `main` | `vinted_account_emails`, `vinted_accounts_hidden`, `vrm_comptes_bloques` (mesurées) ; `vinted_account_phones`, `vrm_roles_comptes`, `vrm_annonces_retirees`, `vrm_messages_retires`, `vinted_account_labels` (lues dans le code) | l'app | retire l'entrée du compte (le nom reste si la compta est gardée) |
| `panel_comptes_etat.comptes`, `vrm_avis_bas.comptes`, `relais_ext.vUid`, `panel_accounts_off` | l'extension | **rien** : l'app n'écrit pas les lignes de l'extension (elle l'écraserait) ; le compte écarté, elle cesse d'y écrire pour lui |
| `backup_incident_*` | le serveur (sauvegardes) | rien (copies de secours) |
| `colis_suivi_*` (`data.uid`) | le suivi transporteur, par n° de suivi | rien (un colis, pas une ligne du compte) |

Droits mesurés : `authenticated` a `DELETE` sur `app_data` et `vinted_accounts`, politiques propriétaire (021) — le
DELETE efface pour de vrai aujourd'hui (le commentaire « 200 sans ligne » de `deleteVintedAccount` date d'avant 021).
La règle ne le croit pas sur parole : elle demande les ids effacés (`return=representation`) et, s'il n'en rend pas,
**vide** la ligne (`{supprime:true}`, le chemin historique).

## Ce qui part, ce qui reste

- **Part** : toutes les lignes ci-dessus du compte (préfixe EXACT : « 35 » ne touche jamais « 352… »), ses brouillons, sa
  ligne `vinted_accounts` (jetons), ses entrées des cartes de `main`.
- **Reste, toujours** :
  - les **N°** et leurs fiches (`vinted_used_numeros`, `vinted_annonce_numeros`) : un N° est sur un carton, aucun n'est
    libéré, renuméroté ou redonné ; la fiche reste, son annonce n'est plus lue (le compte est écarté partout). Aucun
    doublon possible : rien n'est numéroté ni dénuméroté ;
  - le registre « J'ai déclaré » (`vrm_urssaf_declare`) : ses mois gardent leur montant ; les **factures émises**
    (`email_invoice_*`) : pièces légales.
- **Reste par défaut** (interrupteur « Garder ses ventes et achats », allumé) : ventes (`orders_sold`, `txn_*`), achats
  (`orders_purchased`, `orders_bought`, `receipt_*`), versements (`billing`, `releve_*`, `versement_*`, `forme_releve`) —
  le livre des achats-reventes et la preuve de ce qu'il a déclaré. Gardés en base, hors de ses totaux (§5 : un compte
  exclu n'entre dans aucun total), retrouvés s'il rajoute le compte. Éteint : la feuille dit « Ses ventes déclarées ne
  seront plus prouvables. » et elles partent aussi.

## L'ordre (src/compteToutSupprimer.js)

1. **Écarter d'abord** : `vrm_blocked_accounts` (uid, login, `conserver[uid] = { compta, at }`). Liste illisible ou
   écriture refusée ⇒ RIEN effacé. L'extension ne recapte plus ce compte, même ouvert dans Chrome, jusqu'à « Tout
   réafficher » (Comptes liés). Ce qu'elle aurait réécrit dans ses 5 min de cache est vidé au démarrage suivant par
   `purgerComptesSupprimes`, qui **ne vide jamais la compta gardée** (`conserver`).
2. Inventaire complet (toutes les pages, `owner=eq.lui`, motif LIKE échappé, id revérifié). Lecture ratée ⇒ rien effacé.
3. `DELETE … id=in.(…)&owner=eq.lui` par lots de 100 ; repli « vider » si la base n'efface pas.
4. `vinted_accounts` (owner), puis les cartes de `main` (file d'envoi, fusion à trois).
5. **Relire** : « Tout est supprimé » seulement si tout a réussi ET plus rien ne reste ; sinon « Pas tout supprimé · N
   éléments restent » et « Réessayer » (rejouable, rien effacé deux fois).

Refus de départ : le compte « rallumé » dans le panneau de l'extension (`panel_accounts_off[uid] === false`) — elle le
reprendrait ; la feuille dit de le masquer là d'abord. « Pas su » ⇒ réessayer.

## La feuille (src/ToutSupprimerCompte.jsx)

1. « Supprimé pour de bon » (les nombres LUS : annonces, archivées, brouillons, conversations, bordereaux ; ventes et
   achats si l'interrupteur est éteint ; « — » si pas su) · « Gardé » (N°, déclarations et factures, l'interrupteur) ·
   « L'extension ne le reprendra plus › » (le pourquoi replié) · **« Télécharger une copie d'abord »** (la sauvegarde de
   « Télécharger toutes mes données », `lireSauvegarde({ seulement })`, gardée aux lignes de l'inventaire ; tableaux
   ventes/achats filtrés sur le compte ; PDF des bordereaux encore présents) · « Continuer ».
2. « C'est définitif. Tape « nom » pour confirmer. » — le bouton n'arme qu'avec le nom exact (casse et espaces ignorés).
3. Fin : « Tout est supprimé. N éléments effacés. M gardés pour ta compta. » ou l'échec nommé + « Réessayer ».

Aucun rouge (§7), un seul bouton plein par étape, aucun chemin automatique : seul son toucher lance.

## Preuves

- `node scripts/audit-compte-tout-supprimer.cjs` (vrai module, vraie `apiToutSupprimer`, vrais `lireTout` et
  `purgerComptesSupprimes` en `vm`, base inventée à la forme de PostgREST, 2 vendeurs, comptes 35/352/3500, 1 200 txn) :
  tout vert ; sur `main` sans ce lot rouge ; `--prouve` : 8 mutations, toutes rouges.
- `scripts/bancs/compte-tout-supprimer.cjs` : 390 tactile et 1512, clair et sombre, 45 contrôles (nombres, nom tapé,
  DELETE refusé ⇒ « Pas tout supprimé » ⇒ « Réessayer », 352 intact octet pour octet, exclusion avant effacement,
  pool inchangé, carte retirée). Captures regardées.
- `audit-purge-compte` mis à jour (la purge lit `conserver`) : vert (sa mutation « demi-liste rendue » était déjà
  « sans effet » avant ce lot). Les deux bases inventées paginent comme `lireTout` depuis le 5 déc. (`limit=`/`offset=` dans l'adresse, `Range` gardé).

## Limites

- Les lignes tenues par l'extension (`panel_comptes_etat`, `vrm_avis_bas`, `relais_ext`, `panel_accounts_off`) gardent
  une entrée inerte pour ce compte.
- Les cartes de `main` partent par la file d'envoi : « Tout est supprimé » dit que CET appareil les a retirées ; le nuage
  suit à l'envoi (comme tout réglage).
- `backup_incident_*` et les sauvegardes serveur gardent leurs copies (secours).
- Rien n'est supprimé sur Vinted lui-même.

## 7 déc. — depuis « Mes comptes » (brancher-vrm)

La carte « Gérer » vit dans la fiche du compte (Mes comptes › compte, `VintedAccounts mode='fiche'`). Un compte
écarté : « Fermer » ramène sur « Mes comptes » (`onRetour` passé par `ReglagesCompte`), sa rangée partie, l'autre là.
L'île « tout est supprimé » est retirée (la feuille le dit déjà ; elle était capturée vide pendant son entrée).
Le banc touche la rangée `[data-adist-compte="vinted:35"]`, puis juge les rangées et capture `*-4-mes-comptes.png`.
