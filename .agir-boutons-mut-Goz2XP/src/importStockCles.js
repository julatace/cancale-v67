// (4 déc., audit-vitesse) Les clés des lignes de l'import (Paramètres → Importer), seules : la coque (src/App.jsx) n'a
// besoin que d'elles. Importées depuis src/importStock.js, elles tiraient TOUT le module (lecture des fichiers, aperçu,
// écritures) dans le morceau du démarrage. src/importStock.js les ré-exporte : rien ne change pour ses lecteurs.
export const CLE_STOCK_IMPORTE = 'vrm_stock_importe';
export const CLE_VENTES_IMPORTEES = 'vrm_ventes_importees';
export const CLE_IMPORTS = 'vrm_imports';
