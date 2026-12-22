// ── src/ebay/dsVisible.js — la rubrique Dropshipping se montre-t-elle ? (22 déc., dropshipping-ecrans) ──
// Un drapeau de l'APPAREIL, posé quand la section est LUE chez le serveur (`dslire` : SON réglage allumé, ou un fournisseur saisi ;
// src/ebay/dropshipping.js `sectionVisible`), jamais deviné : il ne fait que montrer ou cacher la rangée de l'onglet eBay. Le
// réglage lui-même vit côté serveur (ligne `ebay_dropship`). Un autre appareil le pose à sa première lecture des Outils.
export const CLE_DS_VISIBLE = 'vrm_ebay_ds_visible';
export const EVT_DS_VISIBLE = 'vrm:ebay-ds-visible';
export const DS_VISIBLE = () => { try { return localStorage.getItem(CLE_DS_VISIBLE) === '1'; } catch (_) { return false; } };
export const poserDsVisible = (v) => {
  try { if (v) localStorage.setItem(CLE_DS_VISIBLE, '1'); else localStorage.removeItem(CLE_DS_VISIBLE); } catch (_) { /* rien */ }
  try { window.dispatchEvent(new CustomEvent(EVT_DS_VISIBLE, { detail: { visible: !!v } })); } catch (_) { /* rien */ }
};
