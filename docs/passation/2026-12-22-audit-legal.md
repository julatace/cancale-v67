# 22 déc. 2026 — Audit légal : les six pièges d'une app faite avec l'IA

Branche `claude/audit-legal-22dec`, partie de `main`. Aucune écriture en base, aucune migration, PR ouverte, **pas fusionnée**.
Garde statique : `scripts/audit-six-pieges.cjs` (44 contrôles ; `--mutations` : 18 sur 18 tombent ; sur le code de `main`,
13 rouges, P1 et P5). Banc de rendu : `scripts/bancs/six-pieges.cjs` (390 px tactile et 1512 px, captures regardées).

> ⚠️ **Ce travail ne remplace pas un avocat.** Il dit ce que le code fait et ce qu'on a corrigé. Il ne dit pas si c'est assez
> au regard de la loi française. Les CGU, les CGV, la politique de confidentialité et le choix du médiateur sont à faire relire.

## Le tableau

| # | piège | statut | preuve | ce qui a été fait / ce qui reste |
|---|---|---|---|---|
| 1 | **Moins de 15 ans** (RGPD art. 8, loi du 20 juin 2018 : consentement parental sous 15 ans) | **corrigé** | `src/ecrans/Connexion.jsx:183` (`CaseMajeur`), `:603` (refus sans la case), `:889` (case à l'inscription), `:252` (case sur la porte d'un nouveau compte Google/Discord), `:149` (`majeur_declare` daté dans les métadonnées du compte) ; `public/legal/cgu.html:27` ; `public/legal/confidentialite.html` §8 ; banc A1–A4, captures `390-A-refus.png` | Case « J'ai 18 ans ou plus », décochée ; sans elle rien ne part et l'écran dit pourquoi. Les CGU réservent VRM aux majeurs et disent qu'un compte de mineur est fermé. **Ce n'est pas une preuve d'âge** (déclaration seulement, choix voulu : ni date de naissance ni pièce). Les comptes déjà ouverts n'ont pas déclaré : rien n'est rétroactif. |
| 2 | **Polices et scripts chargés depuis Google ou un CDN avant tout clic** (TJ Munich, Google Fonts) | **conforme avant un clic** ; un reste **à faire** | `index.html` : aucune police ni script externe (seul `preconnect` vers la base Supabase de VRM) ; polices `@fontsource` + `src/design/polices/*.woff2` dans `dist/` ; banc T : 10 pages (accueil, inscription, 6 pages légales, aide, statut) × 2 largeurs, **aucune requête hors du site, aucun cookie** ; `public/sw.js` ne précharge rien d'externe (audit P2e) | **Après un geste** : pdf.js, tesseract, onnxruntime, zxing viennent de jsDelivr (`src/App.jsx` `PDFJS_BASE`, `src/depensesTicket.js:171`, `src/studioPhoto.js:33`, `src/ScannerColis.jsx:27`), déclarés `confidentialite.html:77`. **À faire (chantier séparé)** : les héberger chez VRM — 28 bancs servent ces adresses, d'où un lot à part. **Corrigé (suite du 22 déc.)** : la carte des ventes (Argent, `src/CarteVentes.jsx`) ne charge son fond OpenFreeMap qu'après « Afficher la carte » (`data-cv-afficher`), comme la carte des points relais (`src/natif/RetraitsPoints.jsx:791`) ; `cookies.html:38` le dit ; audit P2g/P2h, mutation `carte-sans-toucher`. La recherche de ville (Base Adresse Nationale) part quand il choisit la vue « France ». |
| 3 | **Cookie, pixel, enregistrement de session avant « Accepter »** (art. 82 loi Informatique et Libertés) | **conforme** ; un point **à juger** | Aucun pixel ni traceur (audit P3a–P3d), aucune écriture de `document.cookie`, pas de Stripe.js (paiement par redirection) ; banc T : `ctx.cookies()` vide partout ; `public/legal/cookies.html` | Turnstile (Cloudflare) sur l'écran de connexion : anti-robot, strictement nécessaire, déclaré `confidentialite.html:67`. **À juger par Julien / l'avocat** : « Aider à améliorer VRM » (`src/usage/regle.js:26`) est **allumé par défaut** — compteurs agrégés, pseudonymisés côté serveur, 13 mois, interrupteur dans Paramètres, décrit `cookies.html:24` ; c'est l'exemption « mesure d'audience » de la CNIL, gardée telle quelle (sa décision du 18 déc.). Le bandeau du **code créateur** est sur la branche `claude/partenaires-createurs-22dec` (pas refait ici). |
| 4 | **E-mails commerciaux sans expéditeur ni désinscription** (L34-5 CPCE) | **conforme** ; information **ajoutée** | Nom « VRM » sur tous les envois ; `List-Unsubscribe` + `List-Unsubscribe-Post` : `api/_lib/cycle-mails.js:393`, `api/_lib/bilan-semaine-mail.js:217`, `api/_lib/bilan-mois.js:427`, relances d'essai (`api/compte.js:2308`) ; la page de désinscription n'écrit rien en GET, désinscrit sur son bouton (POST) ; en production, un jeton faux rend **400** sur `mode=relances`, `mode=bilan-mois`, `mode=bilan-semaine-mail` (vérifié par `curl`, lecture seule) ; jeton valide : `audit-relances-essai` (31 verts), `audit-bilan-mois` (51 verts) | Ajouté : une phrase à l'inscription (« Quelques e-mails de conseils : désinscription en un clic. ») et une ligne dans la politique de confidentialité (base : intérêt légitime / L34-5, opposition par le lien ou Paramètres → Notifications). Il n'existe **aucun** e-mail « nouveautés » ni « communauté » aujourd'hui. |
| 5 | **Paiement** : prix, durée, renouvellement juste avant le bouton ; bouton sans ambiguïté (L221-14) ; rétractation 14 j et renonciation expresse (L221-28) ; « Résilier » facile (L215-1-1) | **corrigé** (Résilier compris) | Récap `src/abonnement/recapPaiement.js` + `RecapPaiement` `src/ecrans/Reglages.jsx:4452`, posé juste avant « S'abonner » `:4806`, `:4853` ; phrase sur la page Stripe `api/compte.js:1036` (`MESSAGE_PAIEMENT_STRIPE`, « commande avec obligation de paiement », renouvellement, où résilier, rétractation) envoyée `:1162`, même sans adresse de CGV ; deux cases CGV + accès immédiat (renonciation) déjà là ; banc P1, capture `1512-P-offres.png` | « 20 € par mois, renouvelé chaque mois jusqu'à résiliation. Le paiement se valide sur la page suivante (Stripe). » ; à l'année, le total de l'année. Le bouton final est celui de Stripe (« S'abonner ») avec notre phrase dessous. **Résilier en 3 touchers** (L215-1-1, « résiliation en trois clics », une obligation) : Menu (téléphone) ou carte du compte (ordinateur) → « Résilier mon abonnement » (`data-resilier-direct`, à un abonnement vivant seul, `src/abonnement/resilierDirect.js`) → la confirmation, qui s'ouvre seule sur l'écran Abonnement (`src/ecrans/Reglages.jsx`, `prendreDemandeResiliation`). Avant : 6 touchers. Banc R1 : 3 touchers à 390 et 1512 ; R3 : un compte gratuit ne voit pas l'entrée ; audit P5j compte les touchers sur le code, mutation `resilier-4-touchers` ⇒ « 4 touchers », rouge. |
| 6 | **Images sans licence, mentions légales** | **conforme** pour les images ; mentions **à faire par Julien** | Logos : `public/brands`/`marques` (Vinted, eBay : Simple Icons, CC0 ; Leboncoin, Vestiaire : dessinés pour VRM, le README dit « pas les logos officiels ») ; photos d'exemple CC0/domaine public avec `CREDITS.md` ; captures de l'accueil en mode exemple (`captures.json`) ; film d'accueil `film-45s.json` « inventé » ; scènes des e-mails dessinées (`scripts/mails-neuf`) ; mention d'affiliation au pied de l'accueil ; audit P6a–P6e | `public/legal/editeur.js` sur `main` : **téléphone et médiateur vides**, tous deux obligatoires ⇒ paiement fermé. La branche `claude/editeur-telephone-22dec` pose le téléphone et « médiateur en cours de désignation » : **pas touché ici**. « Signaler un problème » envoie un rapport technique ; le contact DSA (e-mail) est dans `mentions-legales.html:33`. |

## Ce qu'on n'a pas pu vérifier

- La page Stripe réelle (mode test fermé ici) : la phrase est envoyée (`custom_text.submit`), son rendu ne se voit que chez Stripe.
- La production après un clic (jsDelivr, OpenFreeMap) : vérifiée dans le code et le CSP, pas sur vrm.center.
- Le contenu des 12 modèles d'e-mail de Supabase (recollés à la main par Julien) : transactionnels, hors L34-5.
- Si l'exemption CNIL couvre bien la mesure d'usage telle qu'elle est faite : question de droit.

## Conflits avec les autres branches du jour

- `claude/gratuits-legers-22dec` (prix 9,99/19,99/24,99 €) : **conflit dans `api/compte.js`** (même objet `custom_text` ; garder les deux : notre `submit` ET leurs `billing_address_collection` / `tax_id_collection`) et dans `CLAUDE.md` (§9). `Reglages.jsx` et `nouveautes.js` se fusionnent seuls. Le récap lit `PRIX_OFFRES_CENTIMES` : il suivra leurs prix sans retouche.
- `claude/partenaires-createurs-22dec` : conflits dans `Connexion.jsx`, `Reglages.jsx`, `confidentialite.html`, `nouveautes.js` (mêmes zones touchées : à fusionner à la main, rien d'incompatible sur le fond).
- `claude/editeur-telephone-22dec` : aucun fichier commun.

## Ce qui reste à Julien

1. Choisir le médiateur de la consommation et fusionner la branche du téléphone.
2. Poser l'adresse des CGV dans Stripe (la case « J'accepte » de Stripe en dépend).
3. Rien à décider sur la mesure d'usage : elle reste allumée par défaut (exemption de mesure d'audience, confirmé le 22 déc.).
4. Faire relire CGU, CGV, confidentialité par un avocat.

## Contrôles

`node scripts/audit-six-pieges.cjs` · `node scripts/audit-six-pieges.cjs --mutations` · `node scripts/bancs/six-pieges.cjs` (après `npm run build`).
Les bancs qui inscrivent un compte cochent la case par `scripts/bancs/_case-majeur.cjs`.
`audit-traduction`, `audit-quoi-de-neuf`, `audit-relances-essai`, `audit-bilan-mois`, `audit-mails-cycle-inscription` : verts.
`scripts/bancs/frais-carte.cjs` touche maintenant « Afficher la carte » avant de mesurer ; il était déjà rouge sur `main` (24 rouges, données de banc : « Tout », une bulle par pays, lieux + sans lieu) et l'est autant ici (21), le fond OpenFreeMap dessiné après le toucher.
`audit-avis-negatif` est rouge sur sa garde réseau (une requête Node vers `vinted_accounts`), sans lien avec ce lot.

## Note sur l'historique des commits

Le commit `d7198b0ac0` dit « la ligne du 21 déc. (Nouvel article) déplacée telle quelle dans historique-divers.md » : c'est
**inexact**, le déplacement a échoué (la ligne n'était déjà plus dans `CLAUDE.md`) ; ce commit n'a fait que raccourcir la ligne
de cet audit dans §9. La règle de taille est 60 000 octets (`wc -c`) : la ligne a été raccourcie encore (59 948 octets).
