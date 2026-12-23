# 23 déc. 2026 — Extension 5.782.0 « qualité des annonces » (branche `claude/ext-qualite-23dec`)

Quatre idées validées par Julien le 23 déc. (« vas-y fais tout »). Base : `claude/ext-mesure-23dec` (5.779, train 17).
Numéros pris par d'autres : 5.780 (train 16, PR #2416), 5.781 (ext-mesure). La branche `claude/ext-publication-23dec`
(« Avant de publier ») n'est PAS dans la base : « Tes photos » est posé à la place équivalente (étape « Vérifier » de Publier),
sur sa PROPRE ligne — au merge, un petit conflit attendu sur la ligne `etape === 'verifier'` de `src/atelier/Publier.jsx`
et dans la liste d'entrée de `scripts/recopier-gardes-extension.cjs` (garder les deux, puis relancer le script).

| idée | ce qui est fait | où | contrôle |
|---|---|---|---|
| 4. Ne plaisent pas | Règle `<annonces-froides-regle>` : vues et favoris LUS par l'extension, **≥ 150 vues, ≤ 1 favori, en ligne depuis ≥ 7 jours** ; vues, favoris ou date pas lus ⇒ pas jugée (comptée « pas su »), rien signalé ; dressing « à confirmer » (> 24 h) ⇒ rien. Conseil : « Change la 1re photo ou revois le prix. » — **aucun prix chiffré** (le refus du 11 oct. tient). Une liste REPLIÉE (jamais une carte qui revient) : Annonces (en ligne / toutes) et le panneau (Annonces, Vinted). Rien n'est lu chez Vinted pour ça (le dressing rangé). | `src/qualite/annonces.js` `annoncesFroides`, `src/qualite/AnnoncesFroides.jsx`, `carteListes` (`annonces.froides`), `vrm-badge.js` `qualiteHtml6` | `audit-ext-qualite` A, E |
| 5. Photos sombres, floues, petites | Chaque photo mesurée DANS le navigateur, sans IA : la règle existante `src/qualitePhoto.js` (luminance, variance du Laplacien) + **petite sous 600 px de côté court** (`jugerTaille`). Un conseil NOMMÉ par photo (« Photo 3 · petite · 300 × 300 px »), jamais bloquant ; illisible ⇒ rien dit. App : Publier (étape Vérifier) et Nouvel article (étape photos), code de mesure chargé à la demande (import dynamique). Panneau : fiche « À publier » (le fond mesure le dossier studio du N°, OffscreenCanvas, aucune requête). | `src/qualite/PhotosAvantPublier.jsx`, `qualitePhotosPanneau`, `vrm-publier.js` `qualPhotosHtml` | `audit-ext-qualite` B, G ; `audit-qualite-photo` |
| 6. Publiée deux fois | Par IDENTITÉ seulement : la même PHOTO EXACTE (`photosEnDouble`, clé de fichier) sur deux annonces EN VENTE du même compte ; « ce n'est pas un doublon » respecté ; stock auto (exemplaires) écarté. **Le même N° seul n'est PAS une preuve** (§5 : c'est « deux articles sous un même N° », le bloc rouge existant) — choix délibéré. App : « Garder celle-ci » sur chaque annonce du segment « Photo en double » ⇒ le panneau s'ouvre sur l'AUTRE, action « supprimer ». Panneau : liste repliée, « Garder celle-ci » ⇒ le chemin de suppression existant (UNE annonce, SA confirmation « sans retour »). Rien d'automatique. | `deuxFoisDuCompte`, `PhotoEnDouble.jsx` `onGarder`, `carteListes` (`annonces.deuxFois`) | `audit-ext-qualite` C (50 articles identiques ⇒ aucun), E ; `audit-identite` vert |
| 7. Exporter mes annonces | Sur SON toucher (panneau → Annonces → « Exporter mes annonces »), un ZIP téléchargé par le navigateur : `annonces.csv` (BOM, « ; »), `annonces.json`, `LISEZMOI.txt`, `photos/N{num}_{id}_{titre}/01.jpg`. Colonnes : plateforme, compte, id, N°, titre, description, prix, devise, marque, taille, état, statut, lien, mise en ligne, lu le, photos, fichiers, manquantes. Données : le dressing RANGÉ + `vinted_item_details` (aucune page Vinted relue) ; photos par `requeteVinted('image')` UNE à la fois, sans cookie, pause au hasard ; 429 ⇒ « coupé » (rien relancé seul), pause Vinted ⇒ rien ne part ; avancement et photos dans `chrome.storage.local` ⇒ « Reprendre » ; une même adresse récupérée une fois ; parties de 28 Mo ; photos rangées effacées à la fin. Ce qui manque est dit (« 3 photos pas récupérées · 1 description pas lue »). Rien n'est écrit dans la base, aucun envoi programmé, l'export RGPD n'est pas touché. | `exportCarte`, `exportPreparer`, `exportBoucle`, `vrm-badge.js` `exportHtml6` | `audit-ext-qualite` D, F |

Version : 5.782.0 (`CODE_VERSION`, manifeste, `EXT_ATTENDUE`, `EXT_CAPACITES` : `annoncesfroides`, `deuxfoispanneau`,
`exportannonces`, `photosavant` ; `extension-version.json`, capteur et relais Leboncoin, zips refaits par
`node scripts/zip-extension.cjs`). Règles de l'app empaquetées dans le fond (GARDES_APP, `recopier-gardes-extension.cjs`).
Quoi de neuf : « Les annonces qui ne plaisent pas », « Exporter mes annonces en zip ». Textes en 5 langues (app `tr()`,
panneau `vrm-ui.js`).

Contrôles :
- `scripts/audit-ext-qualite.cjs` — vrai `background.js` (`_fond-vm`) : 57 verts ; `--prouve` : 9 mutations rouges
  (seuil, pas su ⇒ 0, doublon par titre, 429, file Vinted, reprise, effacement, « à confirmer », seuil « petite ») et rouge sur
  le code d'avant (5.779).
- `scripts/bancs/ext-qualite-app.cjs` — Annonces (Ne plaisent pas replié/ouvert), Photo en double (Garder celle-ci ⇒ l'autre),
  Tes photos (4 photos fabriquées au canvas : sombre, petite, floue nommées), 390/1512, clair/sombre : 62 verts, captures regardées.
- `scripts/bancs/panneau-qualite.cjs` — le vrai panneau (vrm-badge + vrm-ui + vrm-publier) : Ne plaisent pas, Publiée deux
  fois (la suppression de l'AUTRE par le chemin existant), Exporter (rien / en cours / coupé + Reprendre / fait + manques),
  Tes photos dans la fiche À publier (Publier reste possible), 390/1512, clair/sombre : 68 verts, captures regardées ; sans
  `qualiteHtml6`/`exportHtml6` (BANC_EXT) ⇒ 40 rouges.
- `audit-identite`, `audit-qualite-photo`, `audit-traduction`, `audit-coherence`, `audit-quoi-de-neuf`,
  `recopier-gardes-extension --verifie` : verts. Build vert.

Limites dites :
- « Ne plaisent pas » ne voit que les vues et favoris de la DERNIÈRE lecture complète du dressing ; une annonce dont Vinted ne
  donne pas la date (ni « ajouté il y a », ni la date de la photo) n'est pas jugée.
- L'export ne contient que ce que l'extension a déjà capté : une annonce jamais ouverte n'a que sa photo de couverture et pas de
  description (comptées dans le bilan et le LISEZMOI). Vinted seulement pour l'instant (le panneau des autres sites ne l'affiche pas).
- « Tes photos » dans le panneau mesure les photos du dossier studio du N° ; une fiche sans dossier studio ne montre rien.

Geste de Julien : installer la 5.782 quand elle sera servie.
