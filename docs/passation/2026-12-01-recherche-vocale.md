# Recherche vocale « parfaite, sans friction » — 1er déc. 2026

Branche `claude/recherche-vocale`. Demande de Julien : la recherche vocale « parfaite, sans
friction » — « numéro 124 », « N 124 », « B125 », « Samba 42 », « vente Nike d'hier »…
⇒ le bon résultat ; nombres en lettres ; un N° ouvre sa fiche (identité `cleNum`) ; un texte
= une recherche (jamais une action) ; retour visuel, arrêt au silence, erreurs claires ;
5 langues ; iPhone Safari et Chrome ; rien envoyé ailleurs qu'à la reconnaissance du navigateur (§2.9).

## Ce qui existait (3 et 11 nov., `2026-11-11-recherche-vocale.md`)

Micro sur la loupe et sur les champs de liste, moteur commun `src/dicteeNavigateur.js`
(Web Speech du navigateur, en direct), `requeteDeLaVoix` (français seulement), `ficheDeLaVoix`
(un N° unique ouvre sa fiche), appui long sur la loupe, phrase du micro refusé, « Pourquoi ? ».
Il manquait :
- la loupe écoutait **toujours en fr-FR**, même dans une autre langue (le `lang` n'était passé que par Mains libres) ;
- aucun nombre en lettres hors français ; « number 124 », « Nummer 124 », « N. 124 », « Nr. 124 » restaient du texte ;
- « un deux quatre » donnait **7** (additionné) : un N° faux ;
- « Hey numéro 12 », « numéro 12 s'il te plaît » ne trouvaient pas le N° ;
- « vente Nike d'hier » : « d'hier » était cherché comme un mot (le jour n'était pas compris) ;
- aucun arrêt au silence piloté par VRM (Safari iPhone n'arrête pas toujours seul), pas de « rien entendu » dans ce cas ;
- « service-not-allowed » (iPhone : app de l'écran d'accueil, dictée coupée) disait « Micro refusé… cadenas » : faux conseil ;
- textes en dur en français (ligne de la loupe, erreurs) ; pas d'onde.

## Ce qui change

| fichier | quoi |
|---|---|
| `src/rechercheVocale.js` | `requeteDeLaVoix(texte, { langue })` (défaut : `VOIX_LANGUE.l`, la langue de l'app) ; lexiques en/es/it/de (`nombreDit`, `morceauxNombre` : mots collés « centoventiquattro », « hundertvierundzwanzig », tout le mot ou rien) ; chiffre par chiffre (`chiffreParChiffre`) ; `sansPolitesse` (hey, cherche, montre-moi… / s'il te plaît, merci, please, bitte… — seulement s'il reste quelque chose) ; mots d'appel des 5 langues (number, Nummer, Nr., número, fiche…) ; « N. 124 » ; « bee/bi 125 » ⇒ B125 ; tailles dites en/es/it/de |
| `src/recherchePhrase.js` | l'élision « d' » colle au jour (« d'hier », « d'aujourd'hui ») — vaut aussi au clavier |
| `src/dicteeNavigateur.js` | arrêt au silence (2,2 s sans mot nouveau), rien entendu en 8 s ⇒ `aucun-son`, 20 s au plus, la tranche finale arrête ; `parle` (onspeechstart) ; codes `service` et `langue` ; `VOIX.lang` (défaut d'`ecouter`), `VOIX.raison` |
| `src/composants/voix.jsx` + `voix.css` | `OndeVoix` (5 barres, plus amples quand une voix est entendue, fixes si mouvement réduit), « Je t'écoute… », `phraseVoix(code)` (tr), `alignerLangueVoix` (suit Paramètres → Langue) |
| `src/composants/ChampRecherche.jsx` | l'onde remplace la loupe pendant l'écoute, erreur traduite, langue de l'app |
| `src/App.jsx` | `MicDictee` et l'appui long : langue de l'app, erreur traduite |
| `src/i18n/langues/*/rechercheVoix.js` | 14 textes × 5 langues (le français = les phrases du moteur, contrôlé) |
| `src/nouveautes.js` | « Chercher à la voix, sans friction » |

Rien ne part ailleurs qu'à la reconnaissance du navigateur : aucun `fetch`, `getUserMedia`,
`MediaRecorder`, `AudioContext` (l'onde est une animation, pas le niveau du micro — ouvrir le
micro une seconde fois gênerait la reconnaissance sur iPhone). Un N° n'ouvre une fiche que si
`ficheDeLaVoix` la trouve UNIQUE (inchangé) ; un texte est une recherche proposée.

## Preuves

- `scripts/audit-voix-parfaite.cjs` (nouveau) : 60 contrôles verts ; `--prouve` **18/18 mutations rouges** ;
  sur `origin/main` (`git archive`) : **49 rouges**.
- `audit-parler-loupe` : porté sur la règle (phrase traduite `phraseVoix`, raison du refus) ; ses deux
  ancres de mutation périmées sur main (`loupe_sans_fiche`, `champ_brut`) réparées : `--prouve` 15/15 (13/15 sur main).
- `audit-recherche-vocale` vert, 8/8 ; `audit-traduction`, `audit-quoi-de-neuf`, `audit-listes-recherche`,
  `audit-vendeur-generaliste`, `audit-vocabulaire-article`, `audit-raccourcis-siri`, `audit-saisie-rapide`, `audit-inventaire` verts.
- Banc `scripts/bancs/voix-parfaite.cjs` (nouveau, reconnaissance simulée) et `parler-loupe` : voir ÉTAT À LA REPRISE.

## Ce qui reste

- La vraie reconnaissance ne tourne pas dans le Chromium du banc : à essayer sur Chrome ordinateur et
  Safari iPhone (dire « numéro cent vingt-quatre », « vente Nike d'hier », se taire).
- Safari iPhone en app de l'écran d'accueil refuse la reconnaissance : la phrase `service` le dit et
  propose d'ouvrir VRM dans Safari.

## Geste de Julien

Aucun.

## ÉTAT À LA REPRISE
