# 29 déc. 2026 — revue « compte » : corrections

Branche `claude/v18-rv-compte-29dec` (partie de `claude/v18-suite-28dec`, extension inchangée en 5.818.0).
La revue complète de la zone « compte » (abonnement, Paramètres, export, pages légales) avait relevé 28 points.
Chacun a été revérifié dans le code avant d'être corrigé. Aucune décision de Julien (§2, §3, §5) n'est touchée.

## Données et sécurité
- **Export de mes données** (navigateur et RGPD serveur) : la ligne `main` partait avec `vrm_widget_token` et
  `vrm_sms_token` (la clé du widget suffit à lire ses chiffres). `sansSecrets` retire désormais aussi les champs
  nommés comme les lignes secrètes (`CLE_SECRETE_LIGNE`, les deux copies identiques). Banc : `audit-export-rgpd` R3b
  + mutation « clé du widget laissée dans main ».
- **Essai sans carte** (le seul depuis le 20 déc.) : le rappel J-3 / J-1 promis par les CGV ne partait jamais (l'état
  ne lisait que `statut === 'trialing'`). `etatAbonnement` porte `essaiSansCarte` (jours, fin) ; `rappelEssai` dit
  « rien ne sera prélevé, VRM repasse ensuite en Gratuit » (`abo.rappel.sansCarte`) ; `periodeEssai` lit
  `essaiServeur` (île de fin d'essai et bilan). L'état d'écran ne change pas (rien à résilier). Banc :
  `audit-abonnement-propre` (rouge sur l'ancien code).
- **Après Résilier / Reprendre** : la réponse BRUTE (`eLu`) est publiée puis relue — jamais la vue d'affichage
  `avecPlanPaye` (son `plan` bridait les ventes et fermait des écrans tant que VRM est ouvert à tous).
  `audit-v18-demarrage` D8 renforcé (plan brut exigé, mutation prouvée).
- **Changement de site** (offre à un site) : la porte relit le serveur (`droits.app`, `plateformes` à jour).
- `lireAbonnement({ frais: true })` réutilise une relecture partie il y a moins d'une seconde (la porte et Paramètres
  écoutaient le même signal : deux requêtes, deux rendus).
- **Résilier depuis le menu** avec l'écran Abonnement déjà ouvert : signal `vrm:resilier-demande`
  (`src/abonnement/resilierDirect.js`), la confirmation s'ouvre.
- Factures relues dès que l'abonnement lu le permet (plus seulement à la première lecture).
- `dateLisible` : heure de Paris, date illisible ⇒ '' (jamais « Invalid Date ») ; « jusqu'au la fin » corrigé
  (`abo.jusqua.*`, `td.abo.resilieSansDate`).
- Retour de Stripe (`?abonnement=merci`) : pris pour la première visite de Paramètres seulement.

## Textes
- En pause, l'export fermé et le refus d'écriture parlent de la pause (`abo.ls.*`, `abo.exportFerme.*`), jamais
  « ton abonnement a pris fin ». Banc : `audit-abonnement-propre`.
- Impayé : « le prélèvement est retenté pendant 14 jours, ensuite VRM passe en aperçu » (plus « nouvel essai »).
- Rétractation : chaque refus dit sa raison (arrêté, essai, rien payé) ; la panne a un bouton « Réessayer ».
- Conseil du jour n° 7 (la langue) : se tait tant que le choix de langue est fermé. `audit-accueil-reste` C2b + mutation.

## Dessin
- Mensuel / Annuel : 44 px ; « 2 mois offerts » et le lien de parrainage en gris (le bleu-vert = carte allumée seule).
- Le prix dit une fois : plus sur les rangées « Ton site » ni dans le titre du panneau de paiement.
- Point de l'essai (parcours) neutre au lieu de vert.
- Pages légales et pages statiques (`public/legal/legal.css`) au dessin de l'app : page neutre, carte carrée, liens à
  l'encre, plus de vert ni d'ambre. Captures : 390 / 1512, clair / sombre. ⚠️ Le banc `verre-extension-site` (hors CI)
  décrit encore le « Verre dépoli » retiré le 19 nov. : sa partie « site » ne correspond plus au dessin voulu.

## Vitesse
- La coque ne garde que l'état DÉRIVÉ de l'abonnement (`usePorteeApp`, `useStockOuvert`, `useCalculsEtat`,
  `useCalculsOuverts`) : une publication qui ne le change pas ne redessine plus l'app.
- Aperçu flouté : un changement sous une zone déjà floutée ne relance plus le marquage de tout l'écran.
- Paramètres : Sécurité des données, Équipe, Appareils, Double vérification, Journal montés à l'ouverture
  (`paresseux`) ; la recherche filtre en différé (`useDeferredValue`).
- IA en ligne : la place est gardée pendant la lecture ; l'éditeur (mention TVA) se charge avec le module ;
  aperçu des ventes hors offre : quelques lignes floutées seulement, `inert` reposé quand elles changent.

## Pas fait
- Cache de 60 s du compteur d'IA en ligne ; mémos côté coque de `VentesHorsPlan` ; script des pages légales dans
  `<head>` (même moment d'exécution, aucun gain).

Geste de Julien : aucun.
