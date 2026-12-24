# 24 déc. 2026 · Compta juste (propositions 151 à 167 validées, sauf 159)

Branche `claude/compta-juste-24dec` (depuis `claude/train-app-7-23dec`). Audit : `node scripts/audit-compta-juste.cjs --prouve`
(68 contrôles, 13 mutations rouges ; 21 rouges sur l'arbre d'avant).

## Fait
- **152 · date de début d'activité** : Argent → Déclarer → profil URSSAF, champ « Début d'activité » (`vrm_debut_activite`,
  'AAAA-MM-JJ', l'ancienne forme 'AAAA-MM' lue). Écrite par SON geste seul. Calendrier fiscal (CFE de l'année de création) la lit.
- **156 · ACRE** (`src/acre.js`) : seulement si IL l'a dite ; fin = dernier jour du 3e trimestre civil suivant le début
  (urssaf.fr « régime micro-social », service-public F11677, guide Urssaf : 15 janv. 2024 ⇒ 31 déc. 2024 ; juillet ⇒ 30 juin) ;
  variante par la date (décret 2026-69 : avant le 1er juillet 2026 50 %, ensuite 25 %). Le taux remonte seul, sans écriture.
  Sans date : « Fin de l'ACRE : — ». Un taux posé à la main n'est jamais remplacé.
- **153 · taux daté** : `tauxUrssaf(jour|ym)` ; période URSSAF au taux de SON premier mois (app, miroir `urssaf-regle.js`
  refabriqué, rappel et bilan serveur), récap mensuel au taux de chaque mois. ⚠️ Seule l'ACRE est datée : les taux d'avant
  2026 n'ont pas été relus sur un texte officiel, donc pas codés (un changement de taux par la loi reste à faire).
- **155 · prorata de la première année** (`microEntreprise.js`, `alertesSeuils.js`) : plafond micro × jours/365 (CGI 50-0) ;
  TVA : année N sans ajustement, CA de N ramené à 365 jours pour N+1 (293 B, BOFiP BOI-TVA-DECLA-40-10-10, exemple
  12 juin / 203 j / 65 000 € ⇒ 116 872 € rejoué). Jour inconnu ⇒ rien, dit.
- **158 · ventes UE et 10 000 €** (`src/ventesDistanceUE.js`, carte dans Argent → répartitions) : autres pays de l'UE
  seulement, année en cours et précédente, pays inconnu ⇒ « au moins », marge ⇒ « à faire vérifier », statut pro choisi seulement.
  Source : directive 2006/112/CE art. 59 quater + BOFiP BOI-TVA-CHAMP-20-20-30 ; l'art. 258 A CGI a été abrogé par
  l'ordonnance 2025-1247 (recodification CIBS) : l'article du nouveau code n'a pas été relu.
- **161 · prix d'achat suspect** (`src/prixAchatSuspect.js`, feuille « Combien tu l'avais payée ? ») : question une fois,
  le montant tapé enregistré tel quel au second toucher.
- **167 · écart de l'inventaire tournant en euros** (`valeurEcarts`) : « 3 à chercher = 214 € · 1 sans prix ».

## Pas fait (trop large pour ce lot, à reprendre)
151 sortie de stock sans vente · 154 tarifs datés des abonnements · 157 charges face aux 71 % · 160 journal du prix d'achat ·
162 coût des retours en euros · 163 moyen de paiement des achats · 164 douane à l'achat · 165 vente « affaire personnelle » ·
166 lecture du rapport DAC7 (extension).

## Vérifications
Sources fiscales lues par la recherche le 24 déc. : urssaf.fr, service-public.gouv.fr, legifrance.gouv.fr, bofip.impots.gouv.fr
n'étaient pas joignables directement depuis la session (réseau), seulement leurs extraits indexés. À faire relire.
Build et bancs non lancés (consigne machine) : à faire à l'intégration.
