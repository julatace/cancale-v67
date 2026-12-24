# 24 déc. 2026 — Arrivée d'un client (propositions 54, 64, 66, 77, 78, 97)

Validées par Julien le 24 déc. Branche `claude/arrivee-client-24dec` (base `claude/train-app-7-23dec`).

## Ce qui est fait

| n° | quoi | où |
|---|---|---|
| 54 | « Première lecture finie » : une île UNE fois par compte VRM (`vrm_premiere_lecture_dite`, SYNC_KEYS), et une notification du système si elle est PERMISE et l'onglet caché (jamais de demande de permission ici). La preuve, c'est une lecture COMPLÈTE d'un dressing (`listings.complets[uid]`). Seulement pour un compte nouveau (moins de 14 jours), jamais pour le propriétaire. | `src/premiereLecture.js`, `BienDemarrerApp` (App.jsx), prop `lectureComplete` (Comptabilite.jsx) |
| 64 | Les navigateurs intégrés de TikTok, Instagram, Facebook et Messenger sont repérés. Une carte en haut dit « Ouvre VRM dans Safari / Chrome », avec le geste de CETTE app sur CE système et le bouton « Copier le lien ». Sur Android, il y a aussi « Ouvrir dans Chrome » (lien `intent://`). Un « × » la ferme pour la visite. Elle apparaît sur l'accueil et dans l'app. | `src/navigateurIntegre.js`, `src/NavigateurIntegre.jsx`, `src/main.jsx` ; textes dans `*-accueil.js` |
| 66 | La bienvenue J+0 suit le site choisi dans « Où vends-tu ? » (`main.vrm_plateformes_affichees`, lu par projection). Vinted : l'extension et 3 astuces (la connecter, garder un onglet vinted.fr ouvert, les premiers gestes dans le panneau), sans image lourde. eBay : relier eBay, importer, publier la 1re annonce. Les deux : un seul e-mail. Une seule bienvenue part (clé commune `bvn-j0:`). Un site fermé aux clients ne compte pas : tant qu'eBay n'est pas ouvert à tous, c'est la bienvenue Vinted. | `api/_lib/bienvenue-mails.js` (`varianteBienvenue`), modèles `bvn-j0e` et `bvn-j0d` |
| 77 | La notification de vente captée par l'extension porte la photo de LA commande, lue dans sa liste de ventes (preuve `meme-commande`). L'adresse doit être une image Vinted, la même règle que le service worker. | `api/_lib/push-capte.js` (`photoCommandeVinted`), `api/_lib/notif-belle.js` (`PREUVES_PHOTO`) |
| 78 | « Préviens-moi quand Leboncoin / Vestiaire ouvre » : un bouton sur l'écran « Bientôt » et un bouton court dans Mes sites. Le jour où le site entre dans `PLATEFORMES_POUR_TOUS`, UN e-mail part (clé `ouvert:<site>:<owner>`). | `src/attente/Previens.jsx`, `api/_lib/arrivee-mails.js`, `api/compte.js?mode=lettre` |
| 97 | La lettre mensuelle des nouveautés, en OPT-IN : un interrupteur éteint par défaut dans Réglages → e-mails. Elle part du 1er au 7 du mois et reprend les lignes PUBLIQUES de « Quoi de neuf » du mois passé, dans SA langue (une nouveauté sans traduction n'y entre pas). La désinscription se fait en un clic (lien signé `mode=lettre&d=` et `List-Unsubscribe-Post`). Elle coupe la lettre et les « préviens-moi ». | `api/_lib/arrivee-mails.js`, `api/_lib/lettre-choix.js`, `LettreMoisSetting` (Reglages.jsx) |

Les nouveaux e-mails ont leurs textes dans les cinq langues (`api/_lib/mail-textes-arrivee.js`), et passent tous par
`envoyerCycle` (registre `cycle_mails`, réservation avant l'envoi). Le passage du matin les lance (`passageNouvelles`
dans `api/ship-reminders.js`). Variable pour les éteindre : `NOUVELLES_MAILS=0`.

## La limite par personne (lot `mails-lissage`)

Elle n'était pas encore poussée à l'heure de ce lot. L'accroche se trouve dans `envoyerCycle`. Tout modèle
`desinscription: true` (non vital) est soumis à `deps.lissage({ owner, type, cle, maintenant })` AVANT la réservation :
- `true` ⇒ l'e-mail part ;
- toute autre réponse ⇒ rien ne part, la clé reste libre, et le passage suivant le refera.

La règle elle-même (1 par jour, 3 par semaine, regroupement) reste au lot `mails-lissage`. Il lui suffit de poser
`lissage` dans `depsReelles`. La fenêtre de la lettre (du 1er au 7) laisse de la place à un report.

## Preuves

- `node scripts/audit-arrivee-client.cjs` : 36 contrôles verts (A1 à A9).
- 17 mutations : chacune rend du rouge.
- Les mutations M2, M4 et M6 survivaient d'abord grâce à une deuxième garde. Des contrôles de la règle elle-même ont été ajoutés.
- Capture regardée : la carte Instagram sur iPhone à 390 px.
- Les autres captures (Android, 1512 px, écran Bientôt, Mes sites) n'ont pas été prises : arrêt des Chromium demandé par l'orchestrateur, machine saturée.
- Banc à lancer à l'intégration : le harnais esbuild de la session (non versionné). Sinon, les bancs `accueil` et Mes sites du train.
