# 1er déc. 2026 — Installer VRM sur le téléphone, puis les notifications (branche `claude/installer-iphone`)

**Demande de Julien (1er déc.)** : guide « Ajouter à l'écran d'accueil » (Safari iPhone : partage →
Sur l'écran d'accueil, avec une illustration animée ; Android : l'invite native), proposé une seule fois
au bon moment (après la 2e visite sur téléphone, jamais au premier écran), manifeste et icônes à jour,
puis les notifications en un toucher.

## L'existant (11 nov., `2026-11-11-app-installable.md`) — gardé
`src/aideInstallation.js` (une fois, jamais si installée, à partir de la 2e ouverture, 20 s après),
`src/AppInstallable.jsx` (iPhone : 2 gestes ; Android : `beforeinstallprompt`), manifeste et icônes v5
vérifiés par `audit-app-installable` (pixels lus), guide complet dans Paramètres → Notifications.

## Ce qui est ajouté
- **Le geste dessiné qui bouge** (iPhone) : `IllustrationIphone`, SVG + CSS seuls (boucle de 6 s :
  Partager s'allume, la feuille monte, « Sur l'écran d'accueil » choisi, l'icône VRM se pose) ; nommé
  pour un lecteur d'écran ; `prefers-reduced-motion` ⇒ la dernière image, immobile.
- **Tous les textes par `tr()`** (5 langues, `src/i18n/langues/*/installer.js`), « Mettre à jour » compris.
  Ces cartes vivent HORS de l'app (src/main.jsx) : elles peuvent s'afficher avant le français de l'app, et
  `useLangue` ne redessine qu'au changement de langue — leurs textes arrivent donc avec elles
  (`ajouterTextes`, ≈ 2 Ko). (Le banc l'a montré : la pilule affichait « installer.maj.texte ».)
- **Puis les notifications en un toucher** (`PushInstallee`, règle `pushInstalleeVisible`) : VRM ouverte
  DEPUIS l'écran d'accueil, session présente, navigateur qui demande encore (`default`), pas déjà « non »
  dans VRM ⇒ au bout de 8 s, une carte « Être prévenu de chaque vente · Activer les notifications ». La
  permission n'est demandée QUE dans le toucher (§3) ; l'appareil est abonné au nom de la SESSION (jeton
  rangé, `/api/push` `subscribe`) ; une fois par appareil (`vrm_push_installee`). Refus ⇒ le chemin des
  Réglages de l'iPhone est dit. La carte se pose au-dessus de la place de « Mettre à jour ».
- Banc `app-installable` réparé : la barre du bas s'appelle `[data-n-onglets]` (A1 rougissait sur main).

## Preuves
| contrôle | résultat |
|---|---|
| `node scripts/audit-app-installable.cjs` | 82 verts (61 avant) ; mutations à la main : 9/9 rougissent (vue, installée, `default`, permission au montage, texte en dur, carte pas rendue, mouvement réduit, « non » dans VRM, textes pas embarqués) |
| banc `scripts/bancs/app-installable.cjs` (BANC_PARTIE=A) | 48 verts : A6 dessin (240×144, 5 animations ; immobile en mouvement réduit), A7 390 clair/sombre et 1512 : proposé après 8 s, rien demandé avant, UN toucher ⇒ permission + abonnement avec le jeton de la session, « C'est activé », jamais deux fois, jamais sans installation, « Mettre à jour » ne couvre pas la carte |
| captures regardées | `aide-iphone-clair.png`, `push-installee-390-sombre.png`, `push-installee-1512.png` |

## ÉTAT À LA REPRISE
Fini. Geste de Julien : aucun (les clés VAPID sont déjà en place). À voir sur un vrai iPhone : le
dessin animé et la demande de permission d'iOS (le banc simule `Notification` et `PushManager`).
