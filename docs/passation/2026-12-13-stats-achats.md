# 13 déc. 2026 — Statistiques d'achats

Demande de Julien : « je veux bien voir combien est-ce que je dépense par jour. Genre
faire des statistiques sur ça, faire des évolutions. Pareil, je dépense combien par
marque. Vraiment faire des dépenses un peu de tout. Des statistiques sur mes achats. »

## Ce qui est livré

- **Où** : Achats → « ⋯ » → « Statistiques d'achats » ; Argent → Statistiques (une
  rangée au téléphone, une rangée sous les tuiles à l'ordinateur). Une feuille, un écran
  (`src/natif/ecrans/StatsAchats.jsx`), chargée à la demande (`StatsAchatsFeuille`).
- **Quoi** : 7 jours · 30 jours · 12 mois (choix gardé, `vrm_sa_periode`) ; dépensé
  sur la période, nombre d'achats, marque dominante, écart en % avec la période d'avant
  (vert seulement pour une BAISSE) ; courbe par jour (par mois sur 12 mois) ; « par
  jour » et « par achat » ; par marque (barres, montant + nombre), par site, par compte
  (s'il y en a plus d'un) ; bonus « Marge par marque · ventes ».

## Une seule source (§11)

Achats publie `vrm_achats_stats` (`CLE_STATS_ACHATS`, `src/achats/statsAchats.js`),
dans l'effet qui publie déjà `vrm_achats_jours` et sous les mêmes gardes (achats lus,
Leboncoin lu, eBay lu). Ligne publiée : `[t, site, compte, centimes|null, devise,
marque, annulé]`, avec `owner` et `depuis` (24 mois). L'écran ne relit que ça
(`statsAchats(pub, {periode})`, règle pure).

- Dépensé = les règles déjà en place : `achatAnnule` + `coutAchatNet` (remboursement
  partiel ⇒ le reste) pour Vinted ; `lbcAnnulee` ; `EBAY_ANNULE` ; hors plateforme
  `prixAchatHorsNombre`. Date = date d'achat.
- Annulés/remboursés : écartés et comptés (« 1 achat annulé, écarté »).
- Prix inconnu : jamais 0 — « ≥ 430 € » (« au moins », lu par le lecteur d'écran) et
  « N achats sans prix, pas comptés ». Vestiaire n'a pas de prix ⇒ toujours « sans prix ».
- Autre devise : écartée et dite, jamais convertie.
- Évolution : « — » avec la raison si la période d'avant n'est pas lue (avant `depuis`),
  si des prix manquent, ou s'il n'y avait rien avant.
- Marque : le champ marque de la commande s'il existe, sinon le NOM de marque écrit dans
  le titre (`extractBrand`, la règle du filtre « Marque » d'Achats), sinon « Autres ·
  marque pas lue ». Jamais devinée par ressemblance.
- Marge par marque : ventes reliées par identité du relevé `vrm_stats_ventes`
  (`lignesReleve` + `margesPar`), groupées par la marque lue de l'annonce vendue.

## Preuves

- `scripts/audit-stats-achats.cjs` : 37 contrôles sur des achats inventés ; `--prouve`
  applique 11 mutations (annulé compté, prix manquant = 0, autre devise comptée, raison
  d'évolution, courbe, sans-marque mêlée, période d'avant non lue, propriétaire ignoré,
  par compte toujours, 12 mois coupé, publication qui compte les annulés) ⇒ toutes rouges.
- `scripts/bancs/stats-achats.cjs` (dans le LOT de `lancer-bancs.cjs`) : 390 et 1512,
  clair et sombre ; ouverture par Achats ⋯ et par Argent → Statistiques ; nombres
  rendus (`data-sa-*`), pastilles ≥ 44 px, rien ne déborde, aucune erreur. 47 OK.
  `SHOTS=dossier` pour les captures.

## Ce qui manque faute de données

- Les commandes Vinted ne portent pas de champ marque : la marque vient du titre, sinon
  « pas lue ».
- Vestiaire : aucun prix d'achat lu.
- La publication vit sur l'appareil : Argent dit « Ouvre Achats » tant qu'Achats n'a pas
  publié une fois sur cet appareil.
- La marge par marque ne voit que les ventes reliées à leur achat.
