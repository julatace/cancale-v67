# 29 déc. — revue « coque » : les corrections

Branche `claude/v18-rv-coque-29dec` (base `claude/v18-suite-28dec`). 20 constats de la revue complète (zone coque), revérifiés
dans le code avant chaque correction. Extension non touchée (reste 5.818.0).

## Corrigé
| constat | correction | contrôle |
|---|---|---|
| Temps réel : l'erreur d'une ANCIENNE prise fermait la nouvelle (`ws.onerror` sur la variable du module) — deux constats | chaque gestionnaire tient SA prise ; `reprendre()`/`morte()` détachent aussi `onerror`/`onopen` | `audit-prise-ancienne` A1 (nouveau ; rouge sur le code d'avant et par mutation) |
| Temps réel : un jeton EXPIRÉ à la jonction = refus définitif | `RE_JETON` : fermé, réessayé plus tard ; un refus de DROITS reste un refus | `audit-prise-ancienne` A2/A3 |
| Pastilles Ventes/Achats/icône : nombre partiel présenté comme complet, publication contradictoire montrée | même règle que la carte (`aExpedierPourCarte`, `invariantsColisRetirer`) : partiel ⇒ un point (rien sur l'icône), contradictoire ⇒ rien ; fraîcheur 12 h rejugée au retour et toutes les 10 min | audits pastilles, coque-parametres, reprise-ecran, aujourdhui |
| « Recharger » (Réglages → Version) vidait les réserves hors connexion (QR, codes, bordereaux) | garde `vrm-hl-*` ; sans réseau ne vide rien | — |
| « Repartir propre » effaçait les gestes faits hors ligne | garde `vrm_gestes_faits` et les clés de `REGLES_GESTES` (chargées à la demande) | — |
| Écran de dernier recours tout clair, 📋, boutons < 44 px, « Copier » muet | couleurs v4 selon l'apparence, 44 px, « Copié ✓ » / copie refusée ⇒ texte sélectionné et dit (tr, 5 langues) | traduction |
| Écran tombé : « change d'écran en bas » à l'ordinateur | « dans le menu » (5 langues) | traduction |
| Contrôle de version de la minute page cachée consommait `cacheeA` | consommé seulement page visible | — |
| Page « hors réseau » du service worker : claire, « Connexion en cours… », rechargement toutes les 4 s sans fin | « Pas de réseau » + le geste, sombre (clair si SON choix), un seul essai seul puis à `online` | banc `hors-reseau` (repère `data-vrm-sw-secours`) |
| `pushsubscriptionchange` envoyait sans session ⇒ 401 muet | `action: 'renouveler'` prouvée par l'ANCIEN point d'envoi (oldSubscription, sinon le dernier vu par le service worker) ; acceptée seulement si ce point est inscrit chez UN vendeur | `audit-push-renouveler` (nouveau, exécute `api/push.js` ; rouge avant et par mutation) |
| Démarrage : seuil 759 px ≠ règle de coque (iPhone couché gris, iPad mini mélangé) ; barre de titre ardoise à l'ordinateur | `index.html` et `public/demarrage-theme.js` recopient MQ_TELEPHONE mot pour mot ; BOOT_* = FOND_V4 ; meta #0B0B0D | `audit-ouverture` jugé sur FOND_V4 et MQ_TELEPHONE (mutations rouges) |
| Bouton réglages d'un site dans la barre latérale 26 px à l'iPad | zone de 44 px au doigt (`::after`) | — |
| Geste hors ligne d'un lien Vestiaire nommé « C'est écrit » + noms de champs | `quoi: 'lienvc'` « Lien Vestiaire », valeur « N°230 · Vestiaire » | gestes-hors-ligne, traduction |
| Point du mode présentation illisible en sombre choisi dans l'app | la règle suit `data-theme="dark"` | — |
| Réglages, mode sombre Automatique/Le soir : texte hors tr(), « iphone » | `reglages.sombre.descAuto` / `descSoir` (5 langues) | traduction |

## Pas fait
- `public/demarrage-titres.js` garde un seuil 759 (pas dans les constats ; son audit simule ce seuil) — à aligner sur MQ_TELEPHONE au besoin.
- Le message brut de l'erreur (anglais technique) reste affiché tel quel (c'est ce qu'on copie pour le support).

## Rouges déjà là avant (pas de cette branche)
`audit-ouverture` (React.lazy nu dans `src/RelierMaBoite.jsx`), `audit-coque-tablette` (copie de règle dans `src/argent/quatre.css`, ordre de `styles-tablette.css`), `audit-landing-seo`.

## Bancs lancés (build de la branche ET de la base, même banc)
- `hors-reseau` : 45 rouges, les MÊMES sur la base (l'écran « Colis » du banc n'existe plus) ; « hors réseau, l'app s'ouvre » vert.
- `chargement-couleurs` : 5 rouges, les MÊMES sur la base (clair à l'ordinateur #F2F2F4 ≠ #FAFAFA de la refonte ; carte d'attente).
- Page « Pas de réseau » regardée à 390 et 1512, sombre et clair.
