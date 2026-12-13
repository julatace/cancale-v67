# 11 déc. 2026 · Favoris : « je n'ai plus du tout les messages aux favoris » (ext. 5.602.0)

## Ce que disait Julien
13:52 : « j'ai plus du tout les messages aux favoris », puis « je ne peux plus sélectionner les favoris pour envoyer
les messages ». Sa capture : grand panneau, page Favoris, « 176 favoris lus · du plus récent au plus ancien », longue
liste sans case, sans message, sans bouton d'envoi (extension installée antérieure à la 5.598).

## Cause prouvée (vraie base, lecture seule, aucun pseudo copié)
Le compte de l'onglet (…8253) n'a **aucun article en vente** : son dressing relu à 12:53 UTC = 52 vendus + 1 brouillon
(la lecture publique « en ligne » du 9 déc. donnait 0). Ses 176 favoris : 100 sur 9 articles VENDUS, 49 sur 7 articles
absents du dressing (dernier favori le 7 nov.), 27 sans article. L'aperçu serveur rend donc à bon droit « rien »
(`tous` vide). Ses réglages de message sont bons. **Le défaut était l'écran** : la phrase « Personne à qui écrire… » et
le geste étaient posés SOUS les 176 lignes lues, invisibles ; on voyait une liste nue.

## Rejeu des 6 comptes qui ont des favoris sur des articles EN VENTE
Vraie règle `apercuCarte` + `resoudreCiblesFavoris`, copie anonymisée (scratchpad, jamais versionnée) :

| compte | favoris sur articles en vente | aperçu | cochables |
|---|---|---|---|
| …2614 | 67 | pret | 46 (14 déjà écrits, 4 en cours) |
| …1262 | 50 | pret | 44 |
| …5377 | 22 | pret | 21 |
| …7757 | 18 | pret | 8 |
| …1372 | 15 | pret | 15 |
| …2413 | 11 | bloque / reglages | 0 (n'a jamais écrit de message, jamais envoyé) |

Destinataires tous prouvés par `offering_id`. Deux comptes ont `message:""` : le message par défaut les rend « pret ».
Non mesurable d'ici : le `chrome.storage` local de son extension (registre, file locale).

## Ce qui change (5.602.0)
1. **Panneau** (`vrm-badge.js`, `etatHautFavHtml`) : sans liste à cocher, un bloc EN HAUT, avant la liste lue :
   une phrase ≤ 8 mots, les chiffres (`plus en vente`, `sans article précis`, `déjà écrits`, `attendent une preuve`,
   seulement > 0), « Pourquoi ? » replié et UN bouton (Écrire mon message · Lire tous mes favoris · Relire mes favoris).
   Clés `fh_*` dans `vrm-ui.js`, 5 langues.
2. **`acheteurId` = la personne** (`api/_lib/favoris-carte.js`) : il valait `n.user_id`, qui est l'id du COMPTE (le
   même sur toutes les notifications) ; `marquerDejaContactes` ne reconnaissait donc jamais un favori déjà écrit par
   le registre. Il vient maintenant de `identiteDirecteFavori` (le `recipientId` de l'envoi), seulement si l'article
   correspond.

## Preuves
- `scripts/audit-favoris-apercu-pret.cjs` (réglages présents ⇒ pret ; tout vendu ⇒ rien + chiffres) ; `--prouve` :
  `bloque-malgre-reglages`, `vendu-propose` ⇒ rouges.
- `scripts/audit-favoris-deja-contacte.cjs` : S1 forme mesurée, S2 bout à bout (registre ⇒ « déjà écrit », non
  cochable) ; mutation `acheteur-user-id` ⇒ rouge ; deux mutations périmées sur `main` remises à jour.
- Banc `scripts/bancs/favoris-etat-haut.cjs` (rien, reglages, favoris_absents, pret ; 1512 et 390, clair et sombre) :
  84 verts ; sur l'arbre d'`origin/main` : rouge (pas de bloc, geste sous la liste). Captures regardées.
- `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-carte-extension`,
  `audit-favoris-liste` : verts.

## Gestes de Julien
Installer la 5.602.0 ; pour écrire aux favoris, ouvrir l'onglet d'un compte qui a des articles EN VENTE ; sur …2413,
écrire son message (Automatisations).
