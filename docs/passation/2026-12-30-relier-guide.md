# 30 déc. — « Relier ma boîte » : un guide par messagerie, et un démarrage qui ne parle que des sites choisis

> ⚠️ **31 déc.** : l’écran du guide décrit ici a été REFUSÉ par Julien (30 déc., 21 h 28 : « pour les tutos, j’aime pas du tout… les vraies images de Gmail ») et remplacé par le tuto aux libellés exacts (`2026-12-30-lancement-structure.md`). Seul le démarrage « sites choisis » est dans la version ; le guide reste sur la branche `claude/v18-mails-30dec`.

Branche `claude/v18-mails-30dec` (pas fusionnée).

## Pourquoi
Julien : « on ne comprend rien au tuto » ; ses amis n'arrivent pas à relier leur boîte à VRM.
Mesuré en lecture seule le 30 déc. (comptes uniquement, aucune donnée lue) :
- 11 comptes, 2 adresses VRM uniques en tout (la sienne, et une créée le 24 déc. qui n'a jamais rien reçu, pas même le code de Gmail) ;
- 0 code de confirmation, 0 e-mail d'essai, 0 preuve d'adresse réussie (10 en attente depuis le 26 oct., un seul vendeur) ;
- 3 700 e-mails, tous du même vendeur : 3 699 par le script Gmail (boîte collective), 1 par l'adresse unique (Cloudflare) ;
- quarantaine : 31 sur 30 jours (24 « expéditeur non authentifié » par la boîte collective, 5 « adresse personnelle absente du transfert »).

## Ce qui change
- `src/guideMessageries.js` (pur) : les étapes de chaque messagerie (Gmail filtre ou tout, Outlook, iCloud, Orange, SFR, Free,
  La Poste, Bouygues, GMX, Yahoo, Proton, autre), son accès (`gratuit` · `payant` Yahoo · `impossible` Proton · `a-verifier`),
  son aide officielle et une vidéo au plus (lien youtube.com, jamais intégrée) ; `avancement()` : les preuves vues par le
  serveur (code reçu, e-mail d'essai reçu, premier e-mail transféré) et la première qui manque.
- `src/GuideMessagerie.jsx` + `src/guide-messageries.css` : l'écran de la messagerie REDESSINÉ à la main (cadre de navigateur,
  « Exemple », adresse inventée, nom en texte, aucun logo ni capture), les endroits à toucher cerclés et numérotés (pastille qui
  bat, arrêtée en mouvement réduit) ; « Où tu en es » ; le code de Gmail en grand avec « Copier ».
- `src/RelierMaBoite.jsx` branché dessus ; textes `guide.*` dans les 5 langues (`src/i18n/langues/*/guideMessageries.js`).
- Démarrage (`src/parcoursNouveau/Demarrage.jsx`) : « Sans l'extension, déjà · eBay » n'est proposé que si eBay est coché
  (avant : à tout vendeur Vinted, et la rangée ouvrait « Réglages eBay »).

## Contrôles
- `node scripts/bancs/relier-guide.cjs` (banc léger, le vrai composant, la forme réelle de `/api/email-rattacher`) — vert ; rouge sur origin/main.
- `node scripts/audit-demarrage-sites-choisis.cjs` (rendu serveur du vrai Démarrage) — vert ; rouge sur origin/main et par mutation.
- `node scripts/bancs/demarrage-sites-choisis.cjs` (l'app entière, `BANC_DIST`) — rouge sur un build du 29 déc. ; pas rejoué
  sur un build de la branche : la machine a tué trois builds faute de mémoire. À rejouer en CI.
- `audit-traduction`, `audit-politique-hotes`, `audit-quoi-de-neuf`, `audit-article-pas-paire` verts.

## Gestes de Julien
- Cloudflare → Email Routing → Activity, et les journaux du Worker : l'adresse créée le 24 déc. n'a rien reçu.
- Envoyer un e-mail de test vers une adresse VRM, depuis une autre boîte.
- Recoller `scripts/gmail-forwarder.gs` (avec sa clé), comme déjà demandé dans CLAUDE.md.
