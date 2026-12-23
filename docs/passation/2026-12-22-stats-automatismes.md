# 22 déc. 2026 · « Mes automatismes » — ce que font ses automatismes, par compte

Julien (22 déc.) : « essaye de faire des statistiques aussi sur le taux de republication, les messages favoris, etc. ;
c'est pas déjà fait pour les utilisateurs ». Un groupe **« Mes automatismes »** dans « Mes chiffres » (Argent → Statistiques
→ Mes chiffres), sur **7, 30 ou 90 jours**, **tous les comptes ou un seul** (rangée « Par compte », ou la puce Compte).

## Où
| pièce | fichier |
|---|---|
| règle pure (aucune lecture) | `src/statsAutomatismes.js` (`statsAutomatismes(donnees, periode)`, normaliseurs `gestesDesJournaux`, `baissesDesCommandes`, `reponsesIA`) |
| lectures (projetées, `lireTout`, 10 min) | `src/statsVendeurLecture.js` : `lireGestesAutomatismes`, `lireBaissesRegle`, `lireReponsesIA` (+ le journal brut partagé avec « après une republication ») |
| l'écran | `src/natif/ecrans/StatsVendeur.jsx` → `MesAutomatismes` (avant « Articles ») ; styles `.sva-*` en fin de `src/natif/v4-argent.css` |
| comptes exclus | `src/ecrans/Stats.jsx` `MesChiffresOuvert` : `outils.ecarte(site, compte)` = LE prédicat des totaux (Vinted) et `excluAutre` (Vestiaire) |
| textes | `src/i18n/langues/{fr,en,es,it,de}/statsAutomatismes.js` (clés `sva.*`) ; Quoi de neuf `mes-automatismes` |
| preuves | `scripts/audit-stats-automatismes.cjs` (39 contrôles, `--prouve` : 17 mutations) · `scripts/bancs/stats-automatismes.cjs` |

## Ce qui est réutilisé (aucune seconde règle)
- Ventes : les articles du relevé de Ventes (`articlesVendus`) — finalisées, comptes hors totaux déjà retirés.
- Messages aux favoris : `ventesApresFavoris` → `fvEnvoiDeVente` (même annonce, envoi le plus récent ≤ 14 j avant, même acheteur).
- Prix obtenu / affiché : `venteParOffre` (la transaction projetée de Statistiques › Offres).
- Republications : le journal de l'extension (`republiee` a → b) et `vrm_repub_journal` (`entreesDe` : favoris/vues de l'ancienne lus au lancement).

## Les règles
- **Lien geste → vente par IDENTITÉ seulement** : la nouvelle annonce (et la CHAÎNE des republications suivantes, d'identifiant
  en identifiant, 20 au plus), la transaction (offres du moteur, IA), l'annonce + l'acheteur (favoris). Jamais un titre.
- **Chaque nombre = la longueur de la liste qu'il ouvre** (`{ n, liste }`) ; la feuille dit le même nombre (`data-sva-liste-n`).
- **Couverture** : l'extension garde 30 j de journal et 60 j de messages aux favoris ⇒ 90 j se dit « Sur les 30 (60) derniers
  jours » ; journal pas lu ⇒ republication partielle (le journal de VRM seul).
- **Pas su** : une source pas lue ⇒ `null` ⇒ « — » dans SA section, rien à toucher ; un taux/une médiane : 3 cas au moins, base dite (« 7 sur 11 »).
- **Offres** : seulement les gestes `auto: true` (moteur des offres, Vinted et Vestiaire) ; une vente une fois par transaction
  (trois paliers de contre-offre = une vente).
- **Baisses par règle** : les commandes `cmd_prix_*` `source = 'regle'`, état « fait » (lues dans `meta`) ; « vendue sous 7 j »
  compte toutes, le TAUX ne prend que celles qui ont 7 j de recul.
- **IA** (point d'entrée, branche `ia-reponses` pas encore fusionnée) : `vrm_ra_{uid}.j` — réponses `fait`, passées au vendeur
  `a_julien`, ventes par SA transaction ; le texte est jeté à la lecture. Aucune ligne ⇒ « L'IA n'a encore rien répondu ».
- **Sites** : Vinted (tout), Vestiaire (offres du moteur). Leboncoin n'écrit pas de journal ; celui des automatismes eBay est
  dans `ebay_tokens_automatismes` (fermé au navigateur) ⇒ pas compté, dit dans « Pourquoi ? ».
- **Porte des offres** : le groupe vit dans « Mes chiffres », que l'aperçu sans abonnement n'ouvre pas (son entrée est un geste
  arrêté par `bloquerGestes`) — la même porte que le reste de la page.

## Gestes de Julien
Aucun. Ouvrir Argent → Statistiques → « Mes chiffres », descendre à « Mes automatismes ».
