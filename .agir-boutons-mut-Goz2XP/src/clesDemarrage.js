// (4 déc., audit-vitesse) LES CLÉS SEULES de modules dont la coque (src/App.jsx) ne lit qu'une clé de rangement.
// Importée depuis son module, une clé tirait TOUT le module dans le morceau du démarrage (un module vit dans un seul
// morceau, avec tout ce que les autres écrans lui empruntent). Chaque module ré-exporte la sienne : rien ne change pour
// ses lecteurs. Garde : scripts/audit-cles-demarrage.cjs.

export const CLE_BILAN_MINUTE = 'vrm_bilan_minute';   // src/bilanMinute.js
export const CLE_MARGE = 'vrm_marge_mini';   // src/idees29/prixMiniCalcul.js
export const CLE_NOTIFS_DEMANDE = 'vrm_notifs_demande';   // src/notifsBonMoment.js
