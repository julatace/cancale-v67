// ═══════════════════════════════════════════════════════════════════════════
// AIDE « TÉLÉPHONE OU ORDINATEUR ? » (15 déc. 2026, choix de Julien après l'étude des concurrents :
// « mieux le dire que le découvrir »). Paramètres → Aide → « Téléphone ou ordinateur ? ».
// ═══════════════════════════════════════════════════════════════════════════
// Une ligne = un geste, une phrase (≤ 8 mots), une icône du jeu de l'app (ICON_PATHS). Rien n'est promis
// que le code ne tient : chaque ligne porte SA preuve, et scripts/audit-telephone-ordinateur.cjs la vérifie :
//   · `cap`   : une capacité de l'extension (`EXT_CAPACITES` de src/App.jsx — la même table que la porte `peutAgir`) ;
//   · `peux`  : la ligne « Ici, je peux » du panneau de l'extension (vinted-sync-extension/vrm-accueil.js, `PEUX`) :
//               au téléphone (paquet Orion, `VRM_UI.telephone()`), une ligne marquée « série » y est dite
//               « — depuis l'ordinateur » ; une ligne du téléphone ne doit JAMAIS l'être, une ligne de l'ordinateur
//               qui y figure DOIT l'être ;
//   · `dist`  : le geste existe dans la file « à distance » (src/aDistance.js `ADIST_GESTES`) ;
//   · `fichier` : l'écran de l'app qui le fait sans extension (il existe).
// ⚠️ Aucune mention d'IA ici : l'aide se lit aussi sur l'iPhone (décision : pas d'IA annoncée au téléphone).
// ⚠️ Pas d'« imprimer » dans une colonne : selon l'imprimante, l'iPhone peut imprimer un PDF déjà rangé — on ne dit
//    pas ce qu'on ne sait pas.
// Module PUR (aucun rendu, aucune langue) : les mots sont des clés `tlo.*` (src/i18n/langues/*/telephoneOrdinateur.js).

export const TELEPHONE = Object.freeze([
  Object.freeze({ id: 'voir', ic: 'truck', fichier: 'src/ecrans/VentesToutes.jsx' }),
  Object.freeze({ id: 'notifs', ic: 'bell2', fichier: 'api/push.js', sous: true }),
  Object.freeze({ id: 'lire', ic: 'eye', peux: ['vinted:p_lire', 'leboncoin:p_lire_lbc', 'vestiaire:p_lire'], sous: true }),
  Object.freeze({ id: 'repondre', ic: 'chat', peux: ['vinted:p_repondre', 'leboncoin:p_repondre', 'vestiaire:p_repondre'], cap: 'messagerie', sous: true }),
  Object.freeze({ id: 'studio', ic: 'camera', fichier: 'src/StudioPhoto.jsx' }),
  Object.freeze({ id: 'distance', ic: 'ordi', cap: 'adistance', dist: ['republier', 'favoris', 'accepter', 'contreOffre', 'prix', 'modifier'], sous: true }),
]);

export const ORDINATEUR = Object.freeze([
  Object.freeze({ id: 'publier', ic: 'plus', cap: 'creervinted', peux: ['leboncoin:p_publier', 'vestiaire:p_publier'] }),
  Object.freeze({ id: 'republier', ic: 'sync', cap: 'repubrequetes', peux: ['vinted:p_republier'] }),
  Object.freeze({ id: 'favoris', ic: 'heart', cap: 'favoris', peux: ['vinted:p_favoris'] }),
  Object.freeze({ id: 'offres', ic: 'tag', cap: 'contreoffrepage' }),
  Object.freeze({ id: 'modifier', ic: 'pencil', cap: 'modifannonce' }),
  Object.freeze({ id: 'baisse', ic: 'euro', cap: 'baisseregle' }),
  Object.freeze({ id: 'retirer', ic: 'trash', cap: 'retirerpartout' }),
]);

// Les clés de texte d'une ligne (titre, et sous-titre quand `sous`).
export const clesLigne = (cote, l) => ({ titre: `tlo.${cote}.${l.id}`, sous: l.sous ? `tlo.${cote}.${l.id}.sous` : null });
