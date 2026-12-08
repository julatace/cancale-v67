# 7 déc. 2026 — lot « reglages-donnees » (9 bugs confirmés)

Branche `claude/fix-reglages-donnees`. Contrôle commun : `node scripts/audit-reglages-donnees.cjs`
(sections A à G, rouge sur `origin/main` : `AUDIT_RACINE=<arbre d'avant> node scripts/audit-reglages-donnees.cjs`
⇒ 28 rouges), plus `audit-vinted-pro.cjs` D5/D6.

| # | bug | cause | correctif | preuve |
|---|---|---|---|---|
| 5 (majeur) | « Bloquer définitivement » promettait que le CA du compte restait dans les statistiques | ses lignes sont vidées et le compte écarté de tous les totaux ; `vinted_ca_keep_removed` n'était lu nulle part | la confirmation (par `tr()`, `reglagesDonnees.supprimerCompte.desc`) dit que ses ventes sortent du CA déclaré ; écriture morte retirée | §A |
| 20 (majeur) | un réglage d'automatisation dont la copie vers `vrm_reglages_auto` ratait n'était jamais renvoyé, puis l'ancienne valeur de la ligne l'écrasait (localStorage, `main`) | `ecrireReglagesAutoLigne` lancé sans regarder le résultat ; `appliquerReglagesAutoLigne` ne protégeait que `_saveTimers` | `src/reglagesAutoAttente.js` : le réglage reste « en attente » (stocké sur l'appareil) jusqu'à la ligne confirmée, renvoyé sur échec ; la ligne ne l'écrase jamais | §B (règle exécutée) |
| 21 (majeur) | tables « nouvelle ← ancienne » des republications lues sans pagination (coupées à 1 000 lignes, §4.5) | `fetch`/`fetchMemo` simples dans Comptabilite.jsx et App.jsx | `lireTout` (strict, page ratée ⇒ pas su) ; liste des brouillons aussi | §C |
| 22 (majeur) | `lireStudioTout` en `like studio_photos_3*` téléchargeait les dossiers des N° 30–39, 300–399 | motif préfixe | ligne exacte (`eq`) + ses pages `_s*` seulement ; faux PostgREST des audits/bancs servant le vrai sens de `eq`/`like`/`or` | §D |
| 23 (majeur) | « Marquer mes photos » éteint ignoré | `creerArticleEnAttente` testait seulement la présence de `photosDe` | `marquer` passé par EnAttente ; éteint ⇒ ni marque, ni clé, ni identifiant | §E (fonction exécutée) |
| 24 (majeur) | « Réessayer » réécrivait les photos NON marquées dans un dossier dit marqué | `finales` interne à la création | la création rend `finales`, EnAttente le range | §E |
| 34 (mineur) | Favoris pilotés : réponse de l'ancien compte affichée sous le nouveau | aucune vérification du compte après `await` | `uidRef` vérifié après chaque lecture et avant le dépôt | §F |
| 35 (mineur) | vente Pro au prix pas su sans date de versement comptée « à dater » au prix de la liste (CA de l'année, DAC7) | `if (!t)` avant la garde `_prixPro.compter === false` | garde déplacée avant, miroir `api/_lib/ventes-regle.js` refabriqué (`audit-bilan-semaine --recopie`) | audit-vinted-pro D5 (rouge avant) |
| 36 (mineur) | « Tout réafficher » annonçait le succès sur un 401/5xx | réponse du PATCH jamais lue | base d'abord, réponse lue ; échec ⇒ rien réaffiché, dit (`reglagesDonnees.toutAfficher.echec`) ; `withOwner` | §G (fonction exécutée) |

Aucun geste de Julien.
