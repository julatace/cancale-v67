# Revue design 4 — Paramètres, Abonnement, Comptes, Menu, « Tout va bien ? » (24 déc. 2026)

Julien (24 déc.) : « regarde toute l'application, les défauts de cohérence, les bugs visuels… plus simple et plus
minimaliste… c'est une application que les gens payeront ». Branche `claude/revue-design-4-24dec` (depuis
`claude/train-app-7-23dec`, d4755cac0).

⚠️ **Machine partagée saturée** (charge 150 sur 4 cœurs, 19 builds et 67 Chromium en même temps, mémoire commune tuée
par le noyau). Sur ordre de l'orchestrateur : **aucun build ni Chromium de plus**. Seules 5 captures (390 sombre)
ont pu être prises avant l'arrêt ; le reste de la revue visuelle est à faire avec le banc ci-dessous, sur une machine calme.

## Corrigé (prouvé sans capture)

| défaut | correction | preuve |
|---|---|---|
| « Offres acceptées seules » (`offres-auto-sites`) rangée DEUX fois : Automatisations → Automatismes ET Prix et offres (reste du merge du train 6) | une seule place : Prix et offres (`src/parametres/categories.js`) | `audit-parametres` 18/20 avant → 20/20 après |
| Double vérification (Paramètres → Compte → Connexion et sécurité) : tout le panneau en français en dur (≈45 phrases, boutons compris) pour un vendeur en anglais, espagnol, italien, allemand | 59 clés `mfa2.*` dans `connexionErreurs.js` (fr, en, es, it, de) ; `DoubleVerification` ajouté aux écrans migrés d'`audit-traduction` (une phrase qui revient en dur rougit F1) | `audit-traduction` (voir le commit) |
| Le bandeau « pas su » de la double vérification était teinté d'AMBRE (`C.warn`) | neutre (comme « fait ») : l'ambre n'est jamais un état | `grep C.warn` dans `DoubleVerification` : 0 |
| La page des plateformes s'annonçait « Mes plateformes » au lecteur d'écran, alors que son titre est « Comptes et sites » | `aria-label` = le titre (`v4.pm.cat.plateformes`) | `src/ChoixPlateformes.jsx` |

## Proposé (une phrase par point)

1. **La barre du bas saute de 3 à 4 onglets** au chargement (« Vinted » arrive après coup, captures
   `tel-sombre-parametres-barre-3-onglets.png` puis `tel-sombre-compte.png`) : garder la place de l'onglet de site dès le premier rendu.
2. **Le bouton « Réglages » de la ligne de fraîcheur** (`LigneFraicheur`, `.vrm-bandeau-abo-geste`) : le banc mesure 78 px de texte dans une
   boîte de 44 px sur Compte et Comptes et sites — à regarder à l'œil (s'il est visible, lui donner `flex: 0 0 auto` dans `styles-fraicheur.css`).
3. **« Automatisations » contient un groupe « Automatisations »** (`v4.pm.g.auto`) : le titre se répète, nommer le groupe par ce qu'il range (« Règles »).
4. **Deux tables de noms pour les mêmes catégories** : les titres viennent de `v4.pm.cat.*` (« Comptes et sites », « Aide »), les sous-titres
   d'ordinateur de `parametres.cat.*.desc` (écrits pour « Mes plateformes », « Aide et Tout va bien ? ») : n'en garder qu'une.
5. **605 textes JSX encore en dur dans `Reglages.jsx`** (plafond d'`audit-traduction`) : les plus vus sont « Tes types de bordereaux »
   (Imprimante) et « Gérer · Tout supprimer · Annonces retirées » (comptes) — même méthode que la double vérification.
6. **Erreurs de la double vérification en rouge** (`C.danger`) : le rouge est réservé au doublon de N° ; un refus peut être à l'encre.
7. **La pastille « Envoi en cours · nouvel essai » reste posée sur la liste** dans le banc (captures Paramètres et Comptes et sites) :
   à vérifier hors banc (le banc répond `[]` aux écritures) ; si l'app la garde, elle ne doit jamais couvrir une rangée.
8. **Leboncoin, Vestiaire et eBay « Arrive bientôt »** dans Comptes et sites (décision du 22 déc., plateformes fermées) : les agents eBay
   doivent savoir que la page dit « bientôt » pendant qu'ils livrent l'écran eBay unifié — signalé, pas touché.
9. **Abonnement / comparatif des offres** : pas capturé ici (machine) ; l'agent de `claude/offres-par-site-24dec` le refait — pas touché.
10. **Hors périmètre, rouge sur la base** : `audit-article-pas-paire` S1 (`src/ConfigurationDepart.jsx:238`, le mot « paire » en dur).

## Captures à faire (machine calme)

```bash
npm run build
# 390 tactile et 1512, clair et sombre ; Paramètres (chaque catégorie, chaque sous-page), Abonnement, Comptes, Menu, Tout va bien, eBay
VUES=tel,tel-sombre,ordi,ordi-sombre SORTIE=/tmp/revue4 node scripts/bancs/revue-design-4.cjs
# machine chargée : BANC_LEGER=1 (un processus) BANC_DSF=1 (échelle 1) REPRENDRE=1 (reprend où le navigateur a été tué) SOUS=0 (sans sous-pages)
```

Le banc juge aussi C (cibles ≥ 44 px au téléphone, zone agrandie par `::after` comprise), D (texte qui sort de son bouton) et E (erreurs).
