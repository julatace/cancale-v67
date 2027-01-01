# 30 déc. 2026 · Le filigrane VISIBLE des photos, dans l'extension (lot v18-filigrane)

Julien : « mets en place également le filigrane, donc la possibilité d'ajouter un filigrane sur les photos dans l'extension ».

## Ce qui existait
- La marque **invisible** de VRM (`src/enAttente/filigraneCle.js`, « Tout VRM ») : posée par l'app (studio, préparer mes photos),
  lue par l'extension et par « Scanner une photo » (`src/scanner/`) pour reconnaître un article. Elle ne se voit pas, elle ne
  change pas. **Rien** ne posait un filigrane visible (texte, logo) sur une photo.

## Ce qui est fait
- **Une règle** : `src/filigraneVisible.js` (réglage normalisé, place proportionnelle au petit côté, dessin sur une toile 2D,
  « déjà posé » par corrélation en passe-haut). Recopiée TELLE QUELLE dans `background.js` (l'envoi) et `vrm-filigrane.js`
  (l'aperçu) par `node scripts/audit-filigrane-visible.cjs --recopie` ; l'audit refuse une copie qui dérive.
- **Réglage** : `vrm_filigrane_visible` = `{ v: 1, comptes: { [uid Vinted]: { actif, texte, logo, position, opacite, taille, couleur, at } } }`
  dans la ligne `vrm_reglages_auto` (synchronisée ; le serveur la range pour le Gratuit : `api/_lib/automatismes-cles.js`
  `CLES_LIGNE`, `CLES_AUTOMATISMES_SERVEUR`). **Éteint par défaut**, un réglage PAR compte vendeur. Logo : PNG/JPEG/WebP en `data:`,
  réduit à 256 px, 60 000 caractères au plus (la ligne est relue par chaque moteur).
- **Panneau** : Paramètres → Ce compte → « Filigrane des photos » (`vrm-filigrane.js`, chargé à la demande, `FICHIERS_PANNEAU`) :
  interrupteur, aperçu vivant (une photo d'annonce du compte, sinon un échantillon dessiné), texte, logo, 5 places, taille
  4–30 %, opacité 20–100 %, blanc / noir, « Enregistrer » (une écriture `reglageAuto`, relue). Textes 5 langues (`FG_MOTS`).
- **Où il est posé** (fond, `filigranePour(uid)` une fois par série, posé EN DERNIER sur la toile avant l'encodage) :
  republication par la page et par le formulaire, retouche par photo (5.740), publication d'une fiche (`photosFicheFormulaire`),
  aperçu de l'atelier (`atelierApercuPhoto`, ce qui part). Éteint ⇒ la photo part à l'octet près comme avant.
- **Jamais deux filigranes** : à la republication, les photos relues portent déjà le filigrane ; `fvPoserSurToile` le reconnaît
  et ne le repose pas. Mesuré (banc `filigrane-visible`) : 100 photos sans lui ≤ 0,07, avec lui (relues, réduites à 800 px,
  JPEG 0,85 comme Vinted) ≥ 0,68 ; seuil 0,4.
- **Aucun hasard** (CLAUDE.md §3, pas de « photos anti-doublon ») : la règle n'appelle ni `Math.random` ni l'horloge ; deux photos
  ont le même calque au pixel près. La marque invisible se lit encore sur une photo filigranée (banc, P3).
- Lecture du réglage ratée ⇒ le dernier réglage lu dans CE navigateur (`vrmFiligraneVisible`, chrome.storage.local), compté
  (`filigrane_visible_pas_lu`).

## Limites connues (à dire, pas cachées)
- Leboncoin, Vestiaire, eBay : pas encore posé (seuls les envois Vinted passent par `photoPourEnvoi` / `photoReglee`).
- Une republication qui CHANGE le filigrane (autre texte, autre place) ou qui tourne/zoome la photo : l'ancien n'est plus
  reconnu à sa place et le nouveau s'ajoute (l'original rangé, lui, n'en a aucun).
- Les empreintes de photo des annonces publiées avec filigrane sont celles du fichier PRODUIT (comme avant).
- L'app n'a pas d'écran pour ce réglage (il se règle dans le panneau ; la ligne est synchronisée).

## Contrôles
- `node scripts/audit-filigrane-visible.cjs` (33 ✅ ; rouge sur le `background.js` d'avant : clé refusée, `filigranePour` absent ;
  rouge par mutation « éteint ⇒ photo neutre non réencodée »).
- `node scripts/bancs/filigrane-visible.cjs [--sortie dossier]` (18 ✅ ; `--mutation=seuil` ⇒ 4 ❌).
- `node scripts/bancs/filigrane-panneau.cjs [--sortie dossier]` (12 ✅ : rendu 1100 / 390 px, sombre et clair, 5 langues).

Geste de Julien : installer l'extension qui porte ce lot, puis Paramètres → Filigrane des photos (éteint tant qu'il ne l'allume pas).
