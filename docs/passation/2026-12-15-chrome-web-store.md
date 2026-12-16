# 15 déc. 2026 — Chrome Web Store, « non répertoriée » (lot `chrome-web-store`)

**Décision de Julien (15 déc.)** : publier AUSSI l'extension sur le Chrome Web Store, en « non répertoriée », pour
qu'elle se mette à jour toute seule — EN GARDANT le zip (§2.6) et les paquets Orion / Kops, inchangés.
Claude ne peut pas publier (compte développeur à SON nom, 5 $) : tout est prêt pour qu'il n'ait qu'à cliquer.

## Ce qui a été fait

| quoi | où |
|---|---|
| Le paquet de la boutique : `manifest.json` à la racine, mêmes fichiers que le zip servi octet pour octet (README mis à part), même version, fabrication déterministe (date fixe, ordre trié) | `public/VRM-extension-webstore.zip` ; `paquetWebStore` dans `scripts/zip-extension.cjs` (la chaîne des zips le refait avec les autres ; `--store` donne le même) |
| L'outil de Julien / des sessions : fabrique puis VÉRIFIE (MV3, version = `CODE_VERSION`, ni `key` ni `update_url`, nom ≤ 75, résumé ≤ 132, icônes, CSP `script-src 'self'`, aucun code distant jugé sur l'ARBRE du code (acorn), chaque `<script>` posé dans une page vient du paquet, chaque autorisation SERT (table `USAGES`) et chaque autorisation/site est justifié dans les deux fiches) | `scripts/paquet-web-store.cjs` |
| Nouvel audit, rouge sur `main` (paquet absent) et prouvé par 15 mutations | `scripts/audit-web-store.cjs` |
| `audit-extension-zip` §8 : les deux paquets portent le même code, même version, manifeste à la racine | `scripts/audit-extension-zip.cjs` |
| Fiches à coller FR + EN (nom, résumé, description, catégorie, objectif unique, 10 autorisations, 23 sites, code distant « non », données, certifications, instructions de test, distribution) | `docs/web-store/fiche-fr.md`, `fiche-en.md` |
| Images : icône 128, 5 captures 1280 × 800 FR + 5 EN, tuiles 440 × 280 et 1400 × 560 (mode exemple, données inventées, photos libres de droits, aucune requête sortie) | `docs/web-store/images/` (`node scripts/boutiques-visuels.cjs --sortie docs/web-store/images [--langue en]`) |
| Pas à pas de Julien, en français simple (compte, 5 $, envoi, textes, « non répertoriée », examen ; chaque nouvelle version ; ce que VRM affichera ; refus possibles ; l'identifiant) | `docs/web-store/LISEZMOI.md` |
| Lien de l'app : `EXTENSION_STORE_URL` reste VIDE ⇒ le zip ; une fois remplie, seule une fiche bien formée (`https://chromewebstore.google.com/detail/<nom>/<32 lettres a-p>`) s'affiche, autre chose ⇒ le zip (jamais un lien mort) ; même garde pour `LIENS_BOUTIQUES.chrome` et la page publique /aide/extension | `src/extensionLien.js` (`ficheStoreValide`, `ficheStore`), `src/navigateursServis.js`, `scripts/aide-generer.cjs` |
| Politique de l'extension : sites facultatifs (getkops.com, kops.gg, v-tools.com), notifications, ordinateur éveillé, menu de l'icône ; date 15 déc. | `public/legal/extension.html` |
| Anciens documents pointés vers le nouveau | `docs/chrome-web-store/README.md`, `docs/boutiques/chrome-web-store.md` |

**Aucun changement de l'extension** (ni code ni manifeste) : la version reste **5.655.0**, aucun numéro consommé
(5.656 #2107, 5.657 #2100, 5.658 republier-photos restent libres pour leurs chantiers).

## Conformité — ce qui a été mesuré

- **Autorisations** (10) : chacune a un usage prouvé dans le code du paquet (`USAGES`) : `cookies`
  (`chrome.cookies.get/onChanged`), `storage`, `unlimitedStorage` (sans API : élève le plafond de 10 Mo de
  `storage.local`, que l'extension remplit), `alarms`, `scripting`, `tabs`, `downloads`, `contextMenus`, `power`
  (`requestKeepAwake`), `notifications`. **Rien à retirer.**
- **Sites** (17 obligatoires + 6 facultatifs) : chacun visé par le code ou un script de contenu. **Rien à retirer.**
  Le plus large, `https://*.amazonaws.com/*`, sert les bordereaux de Vinted (`svc-shipping-labels.s3.eu-central-1…`) ET
  de Vestiaire (`vc-inject.js`, `vc.js` : n'importe quel `*.amazonaws.com` en `.pdf`) : le restreindre demande d'abord de
  mesurer le stockage exact de Vestiaire — pas fait (risque de casser les bordereaux Vestiaire), noté comme réponse prête
  si Google le refuse.
- **Code distant** : aucun `eval`, `Function(…)`, `import()`, `importScripts`, minuterie à chaîne, `executeScript({code})`,
  `chrome.userScripts` (arbre du code de chaque fichier, `pdf-lib.min.js` compris) ; les 5 `createElement('script')`
  (`content.js`, `lbc-inject.js`, `vc-inject.js`, `popup.js` ×2) ont pour source un fichier du paquet ; `popup.html` et
  `tiers.html` ne chargent que des fichiers du paquet. La configuration signée de vrm.center et les commandes de l'app
  sont des DONNÉES (liste blanche) : « code distant : non » est vrai.
- **Chargement** : le zip de la boutique, dézippé, se charge dans Chromium (`Extensions.loadUnpacked`), le service worker
  démarre en 5.655.0 sous l'identifiant donné par le navigateur, `popup.html` s'ouvre sans erreur. Aucune requête ne sort
  (proxy local mort : les lectures du service worker vers vrm.center partaient sans lui — mesuré).
- **Identifiant** : aucune fonction n'en dépend (le pont l'annonce, `externally_connectable` = l'origine vrm.center,
  le serveur admet toute origine d'extension, aucun identifiant en dur). **Choix : ni `key` ni liste d'identifiants**
  (détail : `docs/web-store/LISEZMOI.md`, « L'identifiant »).

## Pièges rencontrés

- Charger l'extension par `--load-extension` ET `Extensions.loadUnpacked` : Chrome recharge le dossier, le premier service
  worker meurt, l'évaluation attendait pour toujours (une fois sur deux). Le protocole seul, et la fenêtre de l'icône
  ouverte d'abord (elle réveille le service worker) : stable.
- `--no-proxy-server` + `--host-resolver-rules` ne suffisaient pas dans le conteneur (connexions vues par le proxy de la
  session) : `--proxy-server=http://127.0.0.1:9` (mort) les coupe toutes.
- `scripts/tests/paquets-portables.py` lit `public/*.zip` : il contrôle maintenant 9 archives (droits 644/755, version).

## Risques (dits à Julien dans le pas à pas)

1. **Automatisation d'un site tiers** : les conditions de Vinted interdisent les robots ; Vinted peut signaler l'extension,
   Google peut retirer la fiche. Le zip reste, rien n'est perdu.
2. **Examen long** (cookies + nombreux sites), refus possible sur `*.amazonaws.com` ou sur les sites facultatifs.
3. **Deux copies dans un même Chrome** (non empaquetée + boutique) ⇒ l'app coupe les commandes : retirer l'ancienne dans
   chaque profil. Nouvelle copie = stockage local neuf (session, compteurs) : se reconnecter une fois ; les réglages
   reviennent du compte VRM.
4. **Une version qui ajoute un droit** désactive l'extension chez chacun jusqu'à acceptation ; **une correction urgente**
   attend l'examen (le zip, lui, part au déploiement).
5. La fiche n'a qu'**une langue** (français) tant que le paquet n'a pas `_locales` (une version à venir, si Julien veut une
   fiche anglaise).

## Gestes de Julien

`docs/web-store/LISEZMOI.md` : étape 0 (editeur.js, contact.js, compte de démonstration), compte développeur 5 $, envoi de
`https://vrm.center/VRM-extension-webstore.zip`, textes, « non répertoriée », examen ; puis donner l'adresse de la fiche à
une session (→ `EXTENSION_STORE_URL`, `node scripts/aide-generer.cjs`, déploiement).
