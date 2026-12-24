# 24 déc. 2026 — Extension 5.800 : installation, désinstallation, accord pour la session (Chrome Web Store)

Branche `claude/ext-installation-24dec`, partie de `claude/train-ext-18-24dec` (PR #2419). Version gardée : **5.800.0**.
Pourquoi : le dossier Store (`docs/passation/2026-12-24-chrome-web-store.md`, branche `claude/chrome-web-store-24dec`)
classe l'envoi des jetons de session Vinted comme risque de refus **R2** et demande une arrivée et un départ propres.

## Ce qui existait déjà (vérifié avant de coder)
- **L'accord pour la session Vinted existe depuis le 18 déc.** (`accordJetons`, `vrmAccordJetons`, capacité `accordjetons`
  5.706) : sans réponse, **aucun** jeton ne part (`lignesSelonAccord` sur toute écriture de `vinted_accounts`, la route
  `vinted-connect` jamais appelée) ; « Refuser » ⇒ les jetons rangés sont effacés (null). La question est posée par la
  carte du logo sur vinted.fr et par la fenêtre de l'extension. Le dossier Store disait « aucun écran trouvé dans
  popup.js » : il a été relu sur une version plus ancienne. `audit-accord-jetons` le prouve (vert).
- Le parcours « premiers pas » est déjà armé à la première installation (`premiersPasInstalle`), mais **rien n'ouvrait
  de page** : il fallait cliquer l'icône.
- Aucune page de désinstallation.

## Ce qui a été fait
1. **Première installation** (`bienvenueInstalle`, `<installation-regle>` dans `background.js`) : `reason === 'install'`
   ⇒ le panneau de connexion sur vinted.fr s'ouvre seul (`ouvrirPanneauConnexion`, le même que l'icône pas connectée —
   jamais vrm.center, décision du 27 nov.). **Une fois** : drapeau `vrmBienvenueOuverte` posé AVANT d'ouvrir ; mise à
   jour, mise à jour de Chrome, déjà connecté ou stockage illisible ⇒ rien. Capacité `bienvenueinstall` (5.800.0).
2. **Désinstallation** (`poserPageDesinstallation`) : `chrome.runtime.setUninstallURL` vers
   `https://vrm.center/extension-desinstallee.html?v=<version>` (la version seule, aucun identifiant). Page publique
   `public/extension-desinstallee.html` + `.js`, 5 langues (celle du navigateur) : « tes données restent dans VRM »,
   « Réinstaller l'extension » (→ `/aide/extension`, qui suit `EXTENSION_STORE_URL`), « Pourquoi tu pars ? »
   facultatif. **Aucune route existante ne reçoit un message sans session** (`aide`, `signalement`, `avis`,
   `rapport-extension` exigent tous une session) ⇒ pas d'envoi : le bouton ouvre SON e-mail (mailto vers l'adresse de
   `/legal/editeur.js`) avec son texte et la version. Aucune fonction `api/` ajoutée. Capacité `pagedesinstall`.
3. **Accord plus explicite** (carte du logo et fenêtre) : dit CE qui part (« tes jetons de connexion Vinted »), OÙ
   (« ton espace VRM »), POURQUOI (« pour agir depuis l'app »), « Rien ne part sans ton accord », lien
   « Confidentialité » vers `/legal/extension.html`. La porte au fond n'a pas changé.

## Preuves
- `scripts/audit-installation-extension.cjs` (vrai `background.js` dans `_fond-vm`, qui note maintenant les écouteurs
  `onInstalled` et `setUninstallURL`) : 20 contrôles verts ; **rouge sur le code d'avant** (`git archive HEAD~2`) et
  **par mutation** (`--mutation` : le drapeau n'est plus lu ⇒ deux onglets ⇒ rouge).

## Gestes de Julien
- Aucun pour le code. Après publication sur le Store : coller la fiche dans `src/extensionLien.js` (le lien
  « Réinstaller » de la page suit).
