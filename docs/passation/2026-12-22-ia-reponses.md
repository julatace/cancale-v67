# 22 déc. — L'IA de Chrome répond aux acheteurs (branche `claude/ia-reponses-22dec`)

Julien (22 déc.) : « il faudrait que l'intelligence artificielle du navigateur puisse répondre aux acheteurs sur Vinted » ;
« c'est une automatisation… elle regarde le prix, si le prix est supérieur à notre plancher, ça accepte » ; « des négociations
en palier… “je peux peut-être descendre jusqu'à là, ce sera mon minimum” » ; « adaptable en fonction de l'article et de la
personne en face » ; « une conversation par utilisateur… qu'elle devienne de plus en plus intelligente ».

## Ce qui est livré

| pièce | fichier | quoi |
|---|---|---|
| règle | `src/reponseAcheteur.js` `<reponse-acheteur-regle>` (copie dans `background.js`) | type de question, plan (répondre / contre-offre à la marche / dernier prix / à Julien / « je vérifie »), marches strictement décroissantes du prix au plancher, jamais sous le plancher ni sous la proposition, montant écrit retenu seulement si l'IA et la règle lisent le même, 5 profils, prompt, filtre de sortie (aucun lien, téléphone, paiement hors Vinted, montant autre que celui du plan), modèles de secours 5 langues |
| contexte | `src/iaContexte.js` `<ia-contexte-regle>` | `construireContexte()` : faits AVEC leur source (annonce, commande, offre, fil, dressing, ventes, mémoire, savoir commun) ; plancher / prix mini / date limite = privés, jamais dans le prompt ; prompt borné à 4 000 caractères ; `iacManques()` : une question sans fait connu ⇒ « je vérifie », à Julien, sujet nommé |
| mémoire | `src/iaMemoire.js` `<ia-memoire-regle>` | `vrm_ia_memoire` dans la ligne `main` du vendeur (SYNC_KEYS) ; cloisonnée par owner (une mémoire d'un autre owner se lit VIDE) ; corrections, réponses gardées, refus, règles (les siennes, ou déduites et confirmées), ton ; 180 j, 120 exemples, 30 règles ; e-mails/liens/téléphones retirés ; `iamPrompt()` injecte les règles + 3 meilleurs exemples, borné à 1 400 ; `memoireVendeur()` exposé |
| app | `src/reponseAcheteurApp.js` `proposerReponse()` | même chemin pour l'essai, la réponse proposée et les bancs (IA injectable) |
| réglages | `src/automatisations/ReglagesReponses.jsx` dans la feuille « Répondre aux acheteurs » (Automatismes, groupe Offres) | par compte : Essai (défaut) / Réel (SA confirmation), profil + 3 exemples, style, paliers, plancher %, l'exemple des marches, refus, « Essayer sur un message », « Ce que l'IA a appris » (voir, confirmer, oublier, ajouter, « Effacer la mémoire de l'IA »), diagnostic de l'IA de Chrome sous « Pourquoi ? » (prête / Télécharger sur son toucher / en cours / « L'IA marche sur Chrome pour ordinateur. ») |
| Messages | `src/messages/ReponseProposee.jsx` + Comptabilité (conversation Vinted) + `FilsTous.jsx` | « Réponse proposée » au-dessus du champ (Utiliser / Pas comme ça) ; l'envoi reste `ComposerReponse` ; ce qui part après « Utiliser » est appris (`vrm:agir-envoye`) ; pilule « À répondre (N) » |
| extension | `background.js` `raTick` (commits `[ext]`, version NON montée) | éteint par défaut, par compte ; essai ⇒ journal « J'aurais envoyé : … (offre X €) » ; réel ⇒ plafonds, pause au hasard, arrêt captcha, une réponse par message ; offres formelles par `autoAccepterOffres` ; lots, litiges, retours, messages agressifs ⇒ à Julien ; journal annulable dans le panneau (`vrm-badge.js`) |
| relance | `src/relancesAcheteurs.js` (existant) | offre acceptée pas payée : un rappel, aucun après paiement |
| RGPD | `public/legal/confidentialite.html` | ligne du tableau §2 + durée §5 |

## Preuves
- `audit-reponse-acheteur` 38 verts ; `audit-ia-memoire` 22 verts, `--prouve` 13/13 mutations rouges (copie témoin verte).
- Banc `scripts/bancs/ia-reponses.cjs` (faux modèle Chrome, 390/1512, clair/sombre).

## Ce qui reste
- **Version d'extension** : `EXT_CAPACITES.reponsesia = '5.756.0'` ; `audit-coherence` reste rouge tant que le train n'a pas monté le manifeste à ≥ 5.756.0.
- L'IA dans le service worker : `LanguageModel` y est supposé (même profil que vrm.center) ; s'il manque, l'extension répond par les modèles sûrs seulement.
- Description et mesures ne sont pas dans les données du dressing : ces questions partent en « je vérifie ».
- Contexte côté extension : l'annonce et le fil ; commande, autres articles, habitudes d'envoi = à brancher.
